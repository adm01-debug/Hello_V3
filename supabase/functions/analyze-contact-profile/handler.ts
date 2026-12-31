// Handler de analyze-contact-profile, separado de `index.ts` so para ser
// testavel: `index.ts` chama `serve(...)` no topo do modulo, entao importa-lo em
// teste subiria uma porta de verdade. O corpo veio inteiro de `index.ts`; alem da
// mudanca de transporte, so mudou a validacao do corpo (schema Zod + formato
// unico de erro de `../_shared/contract.ts`).

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { invalidJsonResponse, parseContract } from "../_shared/contract.ts";
import { checkRateLimitDB, getClientIp } from "../_shared/rate-limit.ts";
import { fetchComPrazo } from "../_shared/resilience.ts";
import { AI_CHAT_DEFAULTS, AI_CHAT_URL } from "../_shared/ai-gateway.ts";
import { AnalyzeContactProfileBodySchema } from "./schema.ts";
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

    const rl = await checkRateLimitDB(getClientIp(req), 'analyze-contact-profile', user.id, { onError: 'deny' });
    if (!rl.allowed) {
      return new Response(JSON.stringify({ code: "RATE_LIMITED", error: 'Limite excedido' }), { status: 429, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    // Corpo que nem chega a ser JSON responde 400 INVALID_JSON do contrato unico;
    // antes o `await req.json()` cru estourava e caia no catch generico (500).
    let corpoCru: unknown;
    try {
      corpoCru = await req.json();
    } catch {
      return invalidJsonResponse(cors);
    }

    const parsed = parseContract(AnalyzeContactProfileBodySchema, corpoCru, cors);
    if (!parsed.ok) return parsed.response;

    const contactId = parsed.data.contactId as string;

    const DEEPSEEK_API_KEY = Deno.env.get('DEEPSEEK_API_KEY');
    if (!DEEPSEEK_API_KEY) {
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço indisponível' }), { status: 503, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const supabaseAdmin = createClient(supabaseUrl, chaveServico()!);

    const { data: contact, error: contactError } = await supabaseAdmin
      .from('contacts').select('id, name, company, position, notes').eq('id', contactId).single();

    if (contactError || !contact) {
      return new Response(JSON.stringify({ code: "NOT_FOUND", error: 'Contato não encontrado' }), { status: 404, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const { data: interactions } = await supabaseAdmin
      .from('contact_interactions')
      .select('interaction_type, direction, summary, sentiment, topics, duration_seconds, created_at')
      .eq('contact_id', contactId).order('created_at', { ascending: true }).limit(50);

    if (!interactions || interactions.length === 0) {
      return new Response(JSON.stringify({ code: "BAD_REQUEST", error: 'Sem histórico suficiente' }), { status: 400, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const interactionsSummary = interactions.map((i, idx) =>
      `${idx + 1}. ${i.interaction_type} - ${i.sentiment || 'neutro'} - ${i.summary || 'sem resumo'}`
    ).join('\n').slice(0, 4000);

    const response = await fetchComPrazo(AI_CHAT_URL, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${DEEPSEEK_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...AI_CHAT_DEFAULTS,
        messages: [{
          role: 'user',
          content: `Analise o perfil do cliente ${contact.name} (${contact.company || ''}) com ${interactions.length} interações:\n${interactionsSummary}\n\nRetorne JSON: {"personality_traits":[],"communication_style":"","engagement_level":"baixo|médio|alto","sentiment_trend":"positivo|neutro|negativo","recommendations":[],"summary":""}`
        }],
      }),
    });

    if (!response.ok) {
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço indisponível' }), { status: 503, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const aiData = await response.json();
    let profile;
    try {
      const jsonMatch = aiData.choices?.[0]?.message?.content?.match(/\{[\s\S]*\}/);
      profile = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
    } catch { profile = { summary: 'Análise não disponível' }; }

    const { error: insightsErr } = await supabaseAdmin.from('contacts').update({ personality_insights: profile }).eq('id', contactId);
    if (insightsErr) console.error('analyze-contact-profile: falha ao salvar insights do contato', insightsErr);

    return new Response(JSON.stringify({ success: true, profile, interactions_analyzed: interactions.length }), {
      headers: { ...cors, 'Content-Type': 'application/json' }
    });
  } catch {
    return new Response(JSON.stringify({ code: "INTERNAL_ERROR", error: 'Erro interno' }), { status: 500, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } });
  }
}
