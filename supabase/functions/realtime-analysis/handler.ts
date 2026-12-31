import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { invalidJsonResponse, parseContract } from "../_shared/contract.ts";
import { checkRateLimitDB, getClientIp } from "../_shared/rate-limit.ts";
import { fetchComPrazo } from "../_shared/resilience.ts";
import { AI_CHAT_DEFAULTS, AI_CHAT_URL } from "../_shared/ai-gateway.ts";
import { RealtimeAnalysisBodySchema } from "./schema.ts";
import { chavePublica } from "../_shared/chaves.ts";

// Corpo separado de `index.ts` so para ser testavel: `index.ts` chama `serve(...)`
// no topo do modulo, entao importa-lo em teste subiria uma porta de verdade.
// Nenhuma linha de logica mudou na separacao.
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

    const rl = await checkRateLimitDB(getClientIp(req), 'realtime-analysis', user.id, { onError: 'deny' });
    if (!rl.allowed) {
      return new Response(JSON.stringify({ code: "RATE_LIMITED", error: 'Limite excedido' }), { status: 429, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const DEEPSEEK_API_KEY = Deno.env.get('DEEPSEEK_API_KEY');
    if (!DEEPSEEK_API_KEY) {
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço indisponível' }), { status: 503, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    // Corpo que nem e JSON tem resposta propria no contrato unico (400
    // INVALID_JSON): sem o try/catch o `req.json()` estourava no catch generico
    // do handler e virava 500, como se o erro fosse do servidor.
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return invalidJsonResponse(cors);
    }

    const parsed = parseContract(RealtimeAnalysisBodySchema, body, cors);
    if (!parsed.ok) return parsed.response;

    const latestMessage = parsed.data.latestMessage;
    const conversationContext = parsed.data.conversationContext || 'Início da chamada';
    const speakerRole = parsed.data.speakerRole === 'agent' ? 'Agente' : 'Cliente';

    const systemPrompt = `Você é um assistente de análise em tempo real para agentes de call center.
Analise a última mensagem no contexto da conversa e forneça feedback instantâneo.

Responda APENAS com um JSON válido:
{
  "sentiment": "positive" | "neutral" | "negative",
  "urgency": "low" | "medium" | "high",
  "emotion": "calmo" | "satisfeito" | "frustrado" | "irritado" | "ansioso" | "confuso",
  "suggestion": "sugestão curta para o agente (máx 50 palavras)",
  "keywords": ["palavra1", "palavra2"],
  "riskAlert": true/false,
  "riskReason": "motivo do alerta se houver"
}`;

    let response: Response;
    try { response = await fetchComPrazo(AI_CHAT_URL, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${DEEPSEEK_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...AI_CHAT_DEFAULTS,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Contexto:\n${conversationContext.slice(0, 2000)}\n\nÚltima mensagem (${speakerRole}):\n"${latestMessage.slice(0, 1000)}"` }
        ],
      }),
    }); } catch (err) {
      console.error('[realtime-analysis] IA sem resposta no prazo:', err);
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço de IA indisponível' }), { status: 503, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    if (!response.ok) {
      console.error('[realtime-analysis] AI gateway error', response.status);
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço de IA indisponível' }), { status: 503, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices?.[0]?.message?.content;
    let analysis;
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      analysis = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
    } catch {
      analysis = { sentiment: 'neutral', urgency: 'low', emotion: 'calmo', suggestion: '', keywords: [], riskAlert: false, riskReason: '' };
    }

    return new Response(JSON.stringify(analysis), { headers: { ...cors, 'Content-Type': 'application/json' } });
  } catch {
    return new Response(JSON.stringify({ code: "INTERNAL_ERROR", error: 'Erro interno' }), { status: 500, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } });
  }
}
