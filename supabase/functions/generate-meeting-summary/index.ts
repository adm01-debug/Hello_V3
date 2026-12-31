import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { checkRateLimitDB, getClientIp } from "../_shared/rate-limit.ts";
import { fetchComPrazo } from "../_shared/resilience.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { validateBody } from "../_shared/validator.ts";
import { GenerateMeetingSummaryBodySchema } from "../_shared/ai-body-schemas.ts";
import { AI_CHAT_DEFAULTS, AI_CHAT_MODEL, AI_CHAT_URL } from "../_shared/ai-gateway.ts";
import { chavePublica, chaveServico } from "../_shared/chaves.ts";

const SYSTEM_PROMPT = `Você é um assistente especializado em gerar notas executivas de reuniões e chamadas de atendimento em português brasileiro.
Analise a transcrição fornecida e extraia, de forma estruturada e objetiva:
- Resumo executivo (2-3 parágrafos densos)
- Pontos-chave (máx. 7)
- Itens de ação (com responsável quando mencionado e prazo sugerido)
- Decisões tomadas
- Próximos passos
- Sentimento por participante (positivo/neutro/negativo + nota 0-10)
- Tópicos discutidos (tags curtas)
- Necessidade de follow-up (boolean + razão concisa)
Seja preciso, evite repetições e use linguagem profissional.`;

const TOOL_SCHEMA = {
  type: "function" as const,
  function: {
    name: "save_meeting_summary",
    description: "Salva o resumo estruturado da reunião/chamada",
    parameters: {
      type: "object",
      properties: {
        summary: { type: "string", description: "Resumo executivo de 2-3 parágrafos" },
        key_points: { type: "array", items: { type: "string" } },
        action_items: {
          type: "array",
          items: {
            type: "object",
            properties: {
              description: { type: "string" },
              owner: { type: "string" },
              due_suggestion: { type: "string" },
              priority: { type: "string", enum: ["low", "medium", "high"] },
            },
            required: ["description", "priority"],
          },
        },
        decisions: { type: "array", items: { type: "string" } },
        next_steps: { type: "array", items: { type: "string" } },
        participants_sentiment: {
          type: "array",
          items: {
            type: "object",
            properties: {
              speaker: { type: "string" },
              sentiment: { type: "string", enum: ["positive", "neutral", "negative"] },
              score: { type: "number" },
            },
            required: ["speaker", "sentiment", "score"],
          },
        },
        topics_discussed: { type: "array", items: { type: "string" } },
        follow_up_required: { type: "boolean" },
        follow_up_reason: { type: "string" },
        confidence: { type: "number", description: "Confiança 0-1 na qualidade do resumo" },
      },
      required: [
        "summary",
        "key_points",
        "action_items",
        "decisions",
        "next_steps",
        "participants_sentiment",
        "topics_discussed",
        "follow_up_required",
        "confidence",
      ],
    },
  },
};

Deno.serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: "Não autorizado" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = chaveServico()!;
    const deepseekKey = Deno.env.get("DEEPSEEK_API_KEY");

    if (!deepseekKey) {
      return new Response(JSON.stringify({ code: "INTERNAL_ERROR", error: "DEEPSEEK_API_KEY não configurada" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Auth do usuário (extrai do JWT)
    const userClient = createClient(supabaseUrl, chavePublica()!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: "Sessão inválida" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = userData.user.id;

    // Rate limit
    const ip = getClientIp(req);
    const rl = await checkRateLimitDB(ip, "generate-meeting-summary", userId, { onError: 'deny' });
    if (!rl.allowed) {
      return new Response(
        JSON.stringify({ code: "RATE_LIMITED", error: "Limite de requisições atingido", retryAfter: rl.retryAfter }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const bodyParsed = await validateBody(req, GenerateMeetingSummaryBodySchema, corsHeaders, { endpoint: 'generate-meeting-summary' });
    if (bodyParsed.errorResponse) return bodyParsed.errorResponse;
    const callSessionId: string | undefined = bodyParsed.data!.callSessionId;
    const force: boolean = bodyParsed.data!.force === true;
    if (!callSessionId) {
      return new Response(JSON.stringify({ code: "BAD_REQUEST", error: "callSessionId obrigatório" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // O resumo conta o que foi dito: so para quem pode ouvir a ligacao. O texto e lido com a sessao de
    // quem pede; a chave de servico entra depois, para os dados da ligacao e para guardar o resumo.
    const { data: podeOuvir, error: acessoErr } = await userClient.rpc("ligacao_ouvivel", { p_ligacao: callSessionId });
    if (acessoErr) throw acessoErr;
    const admin = createClient(supabaseUrl, serviceKey);
    const { data: session, error: sessionErr } = podeOuvir === true
      ? await admin.from("call_sessions").select("*").eq("id", callSessionId).maybeSingle()
      : { data: null, error: null };
    if (sessionErr) throw sessionErr;
    if (!session) {
      return new Response(JSON.stringify({ code: "NOT_FOUND", error: "Sessão não encontrada" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verifica se já existe resumo (idempotência)
    const { data: existing } = await admin
      .from("meeting_summaries")
      .select("id, status")
      .eq("call_session_id", callSessionId)
      .maybeSingle();

    if (existing && !force && existing.status === "completed") {
      return new Response(JSON.stringify({ skipped: true, id: existing.id }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: linhas, error: transcriptsErr } = await userClient
      .from("call_transcriptions")
      .select("speaker, text, start_time")
      .eq("call_session_id", callSessionId)
      .order("start_time", { ascending: true, nullsFirst: false });
    if (transcriptsErr) throw transcriptsErr;
    const transcripts = linhas ?? [];

    if (transcripts.length === 0) {
      return new Response(JSON.stringify({ code: "BAD_REQUEST", error: "Sem transcrição disponível" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Marca como gerando
    const { error: marcacaoErr } = await admin
      .from("meeting_summaries")
      .upsert(
        {
          call_session_id: callSessionId,
          status: "generating",
          generated_by: userId,
        },
        { onConflict: "call_session_id" }
      );
    if (marcacaoErr) {
      console.error("[generate-meeting-summary] falha ao marcar o resumo como em geracao", marcacaoErr);
      return internalErrorResponse(marcacaoErr, getCorrelationId(req), corsHeaders, { fn: 'generate-meeting-summary' });
    }

    const transcriptText = transcripts
      .map((t: { speaker: string; text: string }) => `[${t.speaker === "agent" ? "Agente" : "Cliente"}] ${t.text}`)
      .join("\n");

    const userPrompt = `Chamada com ${session.caller_name ?? "cliente"} (${session.caller_phone ?? "sem telefone"}).
Agente: ${session.agent_name ?? "não identificado"}.
Duração: ${session.duration_seconds ?? 0}s.

Transcrição completa:
${transcriptText}

Gere o resumo estruturado chamando a função save_meeting_summary.`;

    let aiResp: Response;
    try { aiResp = await fetchComPrazo(AI_CHAT_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${deepseekKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...AI_CHAT_DEFAULTS,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        tools: [TOOL_SCHEMA],
        tool_choice: { type: "function", function: { name: "save_meeting_summary" } },
      }),
    }); } catch (err) {
      console.error("[generate-meeting-summary] IA sem resposta no prazo:", err);
      await admin
        .from("meeting_summaries")
        .update({ status: "failed", error_message: "Timeout IA" })
        .eq("call_session_id", callSessionId);
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: "Serviço de IA indisponível" }), {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!aiResp.ok) {
      const t = await aiResp.text();
      console.error("[generate-meeting-summary] AI gateway error", aiResp.status, t);
      await admin
        .from("meeting_summaries")
        .update({ status: "failed", error_message: `AI ${aiResp.status}` })
        .eq("call_session_id", callSessionId);
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: "Serviço de IA indisponível" }), {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiJson = await aiResp.json();
    const toolCall = aiJson?.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall?.function?.arguments) {
      await admin
        .from("meeting_summaries")
        .update({ status: "failed", error_message: "Sem tool call" })
        .eq("call_session_id", callSessionId);
      return new Response(JSON.stringify({ code: "INTERNAL_ERROR", error: "Resposta inválida da IA" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const args = JSON.parse(toolCall.function.arguments);

    const { data: saved, error: saveErr } = await admin
      .from("meeting_summaries")
      .upsert(
        {
          call_session_id: callSessionId,
          summary: args.summary,
          key_points: args.key_points ?? [],
          action_items: args.action_items ?? [],
          decisions: args.decisions ?? [],
          next_steps: args.next_steps ?? [],
          participants_sentiment: args.participants_sentiment ?? [],
          topics_discussed: args.topics_discussed ?? [],
          follow_up_required: args.follow_up_required ?? false,
          follow_up_reason: args.follow_up_reason ?? null,
          ai_model: AI_CHAT_MODEL,
          ai_confidence: args.confidence ?? null,
          generated_by: userId,
          generated_at: new Date().toISOString(),
          status: "completed",
          error_message: null,
        },
        { onConflict: "call_session_id" }
      )
      .select()
      .single();

    if (saveErr) {
      console.error("save error", saveErr);
      return new Response(JSON.stringify({ code: "INTERNAL_ERROR", error: "Falha ao salvar" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true, summary: saved }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate-meeting-summary fatal", e);
    return internalErrorResponse(e, getCorrelationId(req), corsHeaders, { fn: 'generate-meeting-summary' });
  }
});
