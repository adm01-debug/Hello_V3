import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

import { buildCorsHeaders } from "../_shared/cors.ts";
import { validateBody } from "../_shared/validator.ts";
import { ScoreCallBodySchema } from "../_shared/ai-body-schemas.ts";
import { computeScore } from "../_shared/scorecard.ts";
import { AI_CHAT_DEFAULTS, AI_CHAT_URL } from "../_shared/ai-gateway.ts";
import { checkRateLimitDB, getClientIp } from "../_shared/rate-limit.ts";
import { chavePublica, chaveServico } from "../_shared/chaves.ts";

Deno.serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req);

function json(b: unknown, status = 200) {
  return new Response(JSON.stringify(b), {
    status, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Missing auth" }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = chaveServico()!;

    // Valida o JWT de fato. Checar so a presenca do header permitia que
    // qualquer string passasse e a funcao operasse com service_role,
    // expondo dados que a RLS esconderia.
    const { data: authData, error: authError } = await createClient(supabaseUrl, serviceKey)
      .auth.getUser(authHeader.replace("Bearer ", ""));
    if (authError || !authData?.user) return json({ error: "Unauthorized" }, 401);

    // Toda chamada daqui para baixo paga modelo de IA. Sem teto, uma conta
    // valida podia disparar em serie e a fatura so aparecia depois.
    const rate = await checkRateLimitDB(getClientIp(req), "score-call", authData.user.id, { onError: 'deny' });
    if (!rate.allowed) return json({ error: "Limite de requisicoes excedido", code: "RATE_LIMITED" }, 429);

    const supabase = createClient(supabaseUrl, serviceKey);
    // Ligacao, transcricao e resumo sao lidos com a sessao de quem pede: as regras das tabelas decidem
    // o que ela enxerga. A chave de servico fica para a rubrica e para guardar a avaliacao.
    const comoUsuario = createClient(supabaseUrl, chavePublica()!, {
      global: { headers: { Authorization: authHeader } },
    });

    const bodyParsed = await validateBody(req, ScoreCallBodySchema, corsHeaders, { endpoint: 'score-call' });
    if (bodyParsed.errorResponse) return bodyParsed.errorResponse;
    const { callSessionId, templateId } = bodyParsed.data!;
    if (!callSessionId || !templateId) return json({ error: "callSessionId and templateId required" }, 400);

    const { data: session } = await comoUsuario
      .from("call_sessions").select("id, agent_name").eq("id", callSessionId).maybeSingle();
    if (!session) return json({ error: "Call not found" }, 404);

    const { data: criteria } = await supabase
      .from("scorecard_criteria").select("*").eq("template_id", templateId).order("display_order");
    if (!criteria?.length) return json({ error: "Template has no criteria" }, 400);

    const { data: transcript } = await comoUsuario
      .from("call_transcripts_searchable").select("full_text").eq("call_session_id", callSessionId).maybeSingle();
    const { data: summary } = await comoUsuario
      .from("call_summaries").select("*").eq("call_session_id", callSessionId).maybeSingle();

    const text = (transcript?.full_text ?? "").slice(0, 8000);
    const ctx = `Resumo: ${summary?.summary ?? "N/D"}\nSentimento: ${summary?.overall_sentiment ?? "N/D"}\nTranscrição (parcial):\n${text}`;

    const rubric = criteria.map((c) =>
      `- id="${c.id}" "${c.label}" (max ${c.max_score}): ${c.description ?? ""}`
    ).join("\n");

    const { resilientFetch } = await import('../_shared/resilience.ts');
    const aiResp = await resilientFetch('ai-gateway-score', AI_CHAT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${Deno.env.get("DEEPSEEK_API_KEY")}`,
      },
      body: JSON.stringify({
        ...AI_CHAT_DEFAULTS,
        messages: [
          { role: "system", content: "Você é um avaliador imparcial de chamadas de vendas. Devolva APENAS JSON válido." },
          { role: "user", content:
`Avalie a chamada usando esta rubrica:
${rubric}

Contexto:
${ctx}

Responda em JSON: {"responses":[{"criterion_id":"<id>","score":<num>,"comment":"<texto curto pt-BR>"}],"feedback":"<resumo geral pt-BR>"}` },
        ],
      }),
    }, { retry: { retries: 2, baseDelayMs: 400 }, breaker: { failureThreshold: 5, openDurationMs: 30_000 } });

    if (!aiResp.ok) {
      const txt = await aiResp.text();
      return json({ error: "AI failed", details: txt }, 502);
    }
    const aiData = await aiResp.json();
    const content = aiData.choices?.[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(content.replace(/```json|```/g, "").trim());

    const responses = (parsed.responses ?? []) as Array<{ criterion_id: string; score: number; comment?: string }>;
    const validIds = new Set(criteria.map((c) => c.id));
    const validResponses = responses.filter((r) => validIds.has(r.criterion_id));

    const { total, max } = computeWeightedTotal(validResponses, criteria);

    const { data: scorecard, error: scErr } = await supabase
      .from("call_scorecards").insert({
        call_session_id: callSessionId,
        template_id: templateId,
        agent_name: session.agent_name,
        total_score: total,
        max_total: max,
        status: "draft",
        ai_generated: true,
        feedback: parsed.feedback ?? null,
      }).select().single();
    if (scErr) return json({ error: scErr.message }, 500);

    if (validResponses.length) {
      const { error: responsesErr } = await supabase.from("scorecard_responses").insert(
        validResponses.map((r) => ({
          scorecard_id: scorecard.id,
          criterion_id: r.criterion_id,
          score: r.score,
          comment: r.comment ?? null,
        })),
      );
      if (responsesErr) {
        console.error('score-call: falha ao gravar respostas do scorecard', responsesErr);
        return json({ error: responsesErr.message }, 500);
      }
    }

    return json({ scorecard, responses: validResponses });
  } catch (e) {
    console.error("score-call error", e);
    return json({ error: String(e) }, 500);
  }
});

/**
 * Soma ponderada das respostas do scorecard (etapa 107 / A-029).
 *
 * A conta vive em `_shared/scorecard.ts`, que e a MESMA usada por
 * `auto-scorecard`. Antes havia duas copias e a mesma chamada recebia
 * percentuais diferentes conforme a rota. Este export existe so para os testes
 * de `score-call` continuarem chamando a conta pelo modulo da edge.
 */
export function computeWeightedTotal(
  responses: Array<{ criterion_id: string; score: number }>,
  criteria: Array<{ id: string; max_score: number; weight: number }>,
): { total: number; max: number } {
  const { total, max } = computeScore(criteria, responses);
  return { total, max };
}
