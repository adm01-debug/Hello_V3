// Handler de analyze-sentiment, separado de `index.ts` so para ser testavel:
// `index.ts` chama `serve(...)` no topo do modulo, entao importa-lo em teste
// subiria uma porta de verdade. O corpo veio inteiro de `index.ts`; alem da
// mudanca de transporte, so mudou a validacao do corpo (schema Zod + formato
// unico de erro de `../_shared/contract.ts`).

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { buildCorsHeaders } from "../_shared/cors.ts";
import { invalidJsonResponse, parseContract } from "../_shared/contract.ts";
import { checkRateLimitDB, getClientIp } from "../_shared/rate-limit.ts";
import { AI_CHAT_DEFAULTS, AI_CHAT_URL } from "../_shared/ai-gateway.ts";
import { AnalyzeSentimentBodySchema } from "./schema.ts";
import { chavePublica, chaveServico } from "../_shared/chaves.ts";

export async function handler(req: Request): Promise<Response> {
  const cors = buildCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Não autorizado' }), { status: 401, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabase = createClient(supabaseUrl, chavePublica()!, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Não autorizado' }), { status: 401, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const rl = await checkRateLimitDB(getClientIp(req), 'analyze-sentiment', user.id, { onError: 'deny' });
    if (!rl.allowed) {
      return new Response(JSON.stringify({ code: "RATE_LIMITED", error: 'Limite excedido' }), { status: 429, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    // Corpo que nem chega a ser JSON responde 400 INVALID_JSON do contrato unico,
    // nao o catch generico (500) do handler.
    let corpoCru: unknown;
    try {
      corpoCru = await req.json();
    } catch {
      return invalidJsonResponse(cors);
    }

    const parsed = parseContract(AnalyzeSentimentBodySchema, corpoCru, cors);
    if (!parsed.ok) return parsed.response;

    // O resultado e guardado no resumo da ligacao: so por quem pode ouvi-la. Vem antes da IA, que custa.
    if (parsed.data.callSessionId) {
      const { data: podeOuvir, error: acessoErr } = await supabase.rpc('ligacao_ouvivel', { p_ligacao: parsed.data.callSessionId });
      if (acessoErr) throw acessoErr;
      if (podeOuvir !== true) {
        return new Response(JSON.stringify({ code: "NOT_FOUND", error: 'Ligação não encontrada' }), { status: 404, headers: { ...cors, 'Content-Type': 'application/json' } });
      }
    }

    const DEEPSEEK_API_KEY = Deno.env.get('DEEPSEEK_API_KEY');
    if (!DEEPSEEK_API_KEY) {
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço indisponível' }), { status: 503, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const transcription = parsed.data.transcription as string;
    const callSessionId = parsed.data.callSessionId as string | undefined;

    const { resilientFetch } = await import('../_shared/resilience.ts');
    const response = await resilientFetch('ai-gateway-sentiment', AI_CHAT_URL, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${DEEPSEEK_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...AI_CHAT_DEFAULTS,
        messages: [{
          role: 'user',
          content: `Analise o sentimento desta transcrição:\n${transcription.slice(0, 5000)}\n\nRetorne JSON: {"overall_sentiment":"positive|negative|neutral","sentiment_score":-1 a 1,"customer_satisfaction_estimate":1-10,"summary":""}`
        }],
      }),
    }, { retry: { retries: 2, baseDelayMs: 400 }, breaker: { failureThreshold: 5, openDurationMs: 30_000 } });

    if (!response.ok) {
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço indisponível' }), { status: 503, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const data = await response.json();
    let result;
    try {
      const jsonMatch = data.choices?.[0]?.message?.content?.match(/\{[\s\S]*\}/);
      result = jsonMatch ? JSON.parse(jsonMatch[0]) : { overall_sentiment: 'neutral', sentiment_score: 0, customer_satisfaction_estimate: 5 };
    } catch { result = { overall_sentiment: 'neutral', sentiment_score: 0, customer_satisfaction_estimate: 5 }; }

    if (callSessionId) {
      const supabaseAdmin = createClient(supabaseUrl, chaveServico()!);
      const { error: summaryErr } = await supabaseAdmin.from('call_summaries').upsert({
        call_session_id: callSessionId,
        overall_sentiment: result.overall_sentiment,
        customer_satisfaction: result.customer_satisfaction_estimate,
        summary: result.summary,
      }, { onConflict: 'call_session_id' });
      if (summaryErr) console.error('analyze-sentiment: falha ao salvar resumo do sentimento', summaryErr);
    }

    return new Response(JSON.stringify({ success: true, ...result }), { headers: { ...cors, 'Content-Type': 'application/json' } });
  } catch {
    return new Response(JSON.stringify({ code: "INTERNAL_ERROR", error: 'Erro interno' }), { status: 500, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } });
  }
}
