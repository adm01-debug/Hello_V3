import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { invalidJsonResponse, parseContract } from "../_shared/contract.ts";
import { DetectKeyMomentsBodySchema } from "./schema.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { AI_CHAT_DEFAULTS, AI_CHAT_URL } from '../_shared/ai-gateway.ts';
import { checkRateLimitDB, getClientIp } from '../_shared/rate-limit.ts';
import { chavePublica, chaveServico } from "../_shared/chaves.ts";

const DEEPSEEK_API_KEY = Deno.env.get("DEEPSEEK_API_KEY");

const SYSTEM_PROMPT =
  `Você é um analista especialista em vendas e atendimento. Analise a transcrição de uma chamada e identifique momentos-chave.

Retorne APENAS um JSON válido com este formato:
{
  "moments": [
    {
      "type": "price|competitor|objection|next_step|commitment|churn_risk|question|positive",
      "timestamp_seconds": <número>,
      "quote": "<citação curta exata da transcrição>",
      "speaker": "agent|customer",
      "confidence": <0.0 a 1.0>,
      "context": "<breve contexto>"
    }
  ]
}

Tipos:
- price: Menção de preço, custo, orçamento, valor
- competitor: Menção a concorrente
- objection: Objeção/resistência do cliente
- next_step: Próximo passo combinado
- commitment: Compromisso firme do cliente
- churn_risk: Sinal de churn ou insatisfação
- question: Pergunta importante não respondida
- positive: Momento positivo (entusiasmo, elogio)`;

Deno.serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  const negado = await exigirSessao(
    req,
    Deno.env.get("SUPABASE_URL")!,
    corsHeaders,
  );
  if (negado) return negado;

  try {
    if (!DEEPSEEK_API_KEY) {
      return new Response(
        JSON.stringify({ code: "INTERNAL_ERROR", error: "DEEPSEEK_API_KEY not configured" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Corpo que nem chega a ser JSON responde 400 INVALID_JSON do contrato unico;
    // antes o `await req.json()` cru estourava e caia no catch generico (500).
    let corpoCru: unknown;
    try {
      corpoCru = await req.json();
    } catch {
      return invalidJsonResponse(corsHeaders);
    }

    const parsed = parseContract(DetectKeyMomentsBodySchema, corpoCru, corsHeaders);
    if (!parsed.ok) return parsed.response;

    const { callSessionId, transcript } = parsed.data;
    const persist = parsed.data.persist !== "false";

    const { resilientFetch } = await import("../_shared/resilience.ts");
    const aiResp = await resilientFetch(
      "ai-gateway-keymoments",
      AI_CHAT_URL,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${DEEPSEEK_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...AI_CHAT_DEFAULTS,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: `Transcrição:\n\n${transcript}` },
          ],
          response_format: { type: "json_object" },
        }),
      },
      {
        retry: { retries: 2, baseDelayMs: 400 },
        breaker: { failureThreshold: 5, openDurationMs: 30_000 },
      },
    );

    if (!aiResp.ok) {
      const errText = await aiResp.text();
      console.error("[detect-key-moments] AI error:", aiResp.status, errText);
      return new Response(
        JSON.stringify({ code: "UPSTREAM_ERROR", error: "AI request failed", status: aiResp.status }),
        {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const aiData = await aiResp.json();
    const content = aiData.choices?.[0]?.message?.content || '{"moments":[]}';
    let parsedContent: { moments: Array<Record<string, unknown>> };
    try {
      parsedContent = JSON.parse(content);
    } catch {
      parsedContent = { moments: [] };
    }
    const moments = Array.isArray(parsedContent.moments)
      ? parsedContent.moments
      : [];

    if (persist && moments.length > 0) {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const serviceKey = chaveServico()!;
      const supabase = createClient(supabaseUrl, serviceKey);

      const rows = moments.map((m) => ({
        call_session_id: callSessionId,
        moment_type: typeof m.type === "string" ? m.type : "positive",
        timestamp_seconds: typeof m.timestamp_seconds === "number"
          ? m.timestamp_seconds
          : 0,
        quote: typeof m.quote === "string" ? m.quote.slice(0, 1000) : "",
        speaker: typeof m.speaker === "string" ? m.speaker : null,
        confidence: typeof m.confidence === "number" ? m.confidence : 0.7,
        metadata: { context: m.context ?? null },
      })).filter((r) => r.quote.length > 0);

      if (rows.length > 0) {
        const { error: insErr } = await supabase.from("call_key_moments")
          .insert(rows);
        if (insErr) console.error("[detect-key-moments] insert error:", insErr);
      }
    }

    return new Response(
      JSON.stringify({ callSessionId, moments, count: moments.length }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      },
    );
  } catch (err) {
    console.error("[detect-key-moments] error:", err);
    return internalErrorResponse(err, getCorrelationId(req), corsHeaders, { fn: 'detect-key-moments' });
  }
});

// Rejeita chamada sem JWT valido. As edges abaixo escrevem com service_role,
// entao a anon key publica nao pode ser suficiente para invoca-las.
async function exigirSessao(
  req: Request,
  supabaseUrl: string,
  headers: Record<string, string>,
): Promise<Response | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: "Nao autorizado" }), {
      status: 401,
      headers: { ...headers, "Content-Type": "application/json" },
    });
  }
  const comoUsuario = createClient(
    supabaseUrl,
    chavePublica() ?? "",
    { global: { headers: { Authorization: authHeader } } },
  );
  const { data: { user }, error } = await comoUsuario.auth.getUser();
  if (error || !user) {
    return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: "Nao autorizado" }), {
      status: 401,
      headers: { ...headers, "Content-Type": "application/json" },
    });
  }
  // A chamada seguinte paga modelo de IA: sem teto, uma conta valida dispara
  // em serie e o gasto so aparece na fatura do fim do mes.
  const rate = await checkRateLimitDB(getClientIp(req), "detect-key-moments", user.id, { onError: 'deny' });
  if (!rate.allowed) {
    return new Response(JSON.stringify({ code: "RATE_LIMITED", error: "Limite de requisicoes excedido" }), {
      status: 429,
      headers: { ...headers, "Content-Type": "application/json" },
    });
  }
  return null;
}
