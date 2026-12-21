import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { validate, uuid } from "../_shared/validator.ts";
import { checkRateLimitDB, getClientIp } from "../_shared/rate-limit.ts";
import { fetchComPrazo } from "../_shared/resilience.ts";
import { AI_CHAT_DEFAULTS, AI_CHAT_URL } from "../_shared/ai-gateway.ts";

serve(async (req) => {
  const cors = buildCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Não autorizado' }), { status: 401, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabase = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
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

    const body = await req.json();
    const parsed = validate(body, { contactId: uuid() });
    if (!parsed.ok) {
      return new Response(JSON.stringify({ code: "BAD_REQUEST", error: 'Dados inválidos', details: parsed.errors }), { status: 400, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const contactId = parsed.data.contactId as string;

    const DEEPSEEK_API_KEY = Deno.env.get('DEEPSEEK_API_KEY');
    if (!DEEPSEEK_API_KEY) {
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço indisponível' }), { status: 503, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const supabaseAdmin = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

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
});
