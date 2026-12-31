// Corpo do handler da edge whatsapp-rewrite, separado de `index.ts` so para ser
// testavel: `index.ts` chama `serve(...)` no topo do modulo, entao importa-lo em
// teste subiria uma porta. O corpo veio inteiro de `index.ts`; alem da mudanca de
// transporte, so entraram as desta etapa — o schema de corpo saiu para `schema.ts`
// e as falhas de validacao passaram a sair no formato unico de `_shared/contract.ts`
// (422 VALIDATION_ERROR / 400 INVALID_JSON) no lugar do
// `400 { code: "BAD_REQUEST" }` so desta edge.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { invalidJsonResponse, parseContract } from "../_shared/contract.ts";
import { WhatsappRewriteBodySchema } from "./schema.ts";
import { checkRateLimitDB, getClientIp } from "../_shared/rate-limit.ts";
import { fetchComPrazo } from "../_shared/resilience.ts";
import { GENERIC_INTERNAL_MESSAGE, getCorrelationId } from '../_shared/errors.ts';
import { AI_CHAT_DEFAULTS, AI_CHAT_URL } from '../_shared/ai-gateway.ts';
import { chavePublica } from "../_shared/chaves.ts";

type Tone = "profissional" | "amigavel" | "conciso" | "empatico";

const TONE_INSTRUCTIONS: Record<Tone, string> = {
  profissional: "Reescreva a mensagem em português (PT-BR) com tom profissional, cordial e objetivo. Corrija ortografia e pontuação.",
  amigavel: "Reescreva a mensagem em português (PT-BR) com tom amigável, acolhedor e próximo, sem gírias excessivas. Corrija ortografia.",
  conciso: "Reescreva a mensagem em português (PT-BR) de forma clara, direta e curta. Remova redundâncias e mantenha o sentido.",
  empatico: "Reescreva a mensagem em português (PT-BR) com tom empático, demonstrando escuta ativa e compreensão do problema do cliente.",
};

export async function handler(req: Request): Promise<Response> {
  const cors = buildCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: "Não autorizado" }), {
        status: 401,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      chavePublica()!,
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: "Não autorizado" }), {
        status: 401,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const rl = await checkRateLimitDB(getClientIp(req), "whatsapp-rewrite", user.id, { onError: 'deny' });
    if (!rl.allowed) {
      return new Response(JSON.stringify({ code: "RATE_LIMITED", error: "Limite excedido" }), {
        status: 429,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    // Corpo que nem chega a ser JSON tem resposta propria no contrato unico (400
    // INVALID_JSON): sem o try/catch o `req.json()` estourava no catch generico do
    // handler e virava 500, como se o erro fosse do servidor.
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return invalidJsonResponse(cors);
    }

    const parsed = parseContract(WhatsappRewriteBodySchema, body, cors);
    if (!parsed.ok) return parsed.response;

    const message = parsed.data.message;
    const requestedTone = parsed.data.tone ?? "profissional";
    const tone: Tone = (requestedTone in TONE_INSTRUCTIONS ? requestedTone : "profissional") as Tone;
    const context = parsed.data.context ?? "";

    const DEEPSEEK_API_KEY = Deno.env.get("DEEPSEEK_API_KEY");
    if (!DEEPSEEK_API_KEY) {
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: "Serviço indisponível" }), {
        status: 503,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const systemPrompt = `Você reescreve mensagens de WhatsApp para atendimento de call center. ${TONE_INSTRUCTIONS[tone]} Nunca invente informações. Responda APENAS com a mensagem reescrita, sem prefixos ou explicações.`;
    const userPrompt = context
      ? `Contexto do atendimento: ${context}\n\nMensagem original:\n${message}`
      : `Mensagem original:\n${message}`;

    let response: Response;
    try { response = await fetchComPrazo(AI_CHAT_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${DEEPSEEK_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...AI_CHAT_DEFAULTS,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    }); } catch (err) {
      console.error("[whatsapp-rewrite] IA sem resposta no prazo:", err);
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: "Serviço de IA indisponível" }), {
        status: 503,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    if (!response.ok) {
      const errText = await response.text();
      console.error("[whatsapp-rewrite] AI gateway error", response.status, errText.slice(0, 300));
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: "Serviço de IA indisponível" }), {
        status: 503,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const rewritten = (data?.choices?.[0]?.message?.content ?? "").toString().trim();

    if (!rewritten) {
      return new Response(JSON.stringify({ code: "UPSTREAM_ERROR", error: "Resposta vazia da IA" }), {
        status: 502,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({ rewritten, tone, originalLength: message.length, rewrittenLength: rewritten.length }),
      { status: 200, headers: { ...cors, "Content-Type": "application/json" } },
    );
  } catch (error) {
    console.error("[whatsapp-rewrite] error:", error);
    return new Response(JSON.stringify({ code: 'internal_error', message: GENERIC_INTERNAL_MESSAGE, correlation_id: getCorrelationId(req) }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }
}
