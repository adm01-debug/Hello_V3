import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { buildCorsHeaders } from '../_shared/cors.ts';
import { fetchComPrazo } from "../_shared/resilience.ts";
import { getCorrelationId, internalErrorResponse } from "../_shared/errors.ts";
import { validateBody } from '../_shared/validator.ts';
import { TranslateUtteranceBodySchema } from '../_shared/ai-body-schemas.ts';
import { AI_CHAT_DEFAULTS, AI_CHAT_MODEL, AI_CHAT_URL } from '../_shared/ai-gateway.ts';

const SUPPORTED = ['pt','en','es','fr','it','de','ja','zh'];

Deno.serve(async (req) => {
  const cors = buildCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

  const startedAt = Date.now();
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Unauthorized' }), { status: 401, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: userData } = await supabase.auth.getUser();
    if (!userData?.user) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Unauthorized' }), { status: 401, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const bodyParsed = await validateBody(req, TranslateUtteranceBodySchema, cors, { endpoint: 'translate-utterance' });
    if (bodyParsed.errorResponse) return bodyParsed.errorResponse;
    const body = bodyParsed.data!;
    if (!body?.callSessionId || !body?.text || !body?.targetLang) {
      return new Response(JSON.stringify({ code: "BAD_REQUEST", error: 'callSessionId, text e targetLang obrigatórios' }), { status: 400, headers: { ...cors, 'Content-Type': 'application/json' } });
    }
    if (!SUPPORTED.includes(body.targetLang)) {
      return new Response(JSON.stringify({ code: "BAD_REQUEST", error: `Idioma não suportado: ${body.targetLang}` }), { status: 400, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const apiKey = Deno.env.get('DEEPSEEK_API_KEY');
    if (!apiKey) {
      return new Response(JSON.stringify({ code: "INTERNAL_ERROR", error: 'DEEPSEEK_API_KEY not configured' }), { status: 500, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const sourceLangHint = body.sourceLang ?? 'auto';
    const sys = `Você é um tradutor profissional para call centers. Responda APENAS com a tradução, sem comentários, sem aspas, sem prefixos. Preserve nomes próprios, números e tom.`;
    const usr = `Idioma de origem: ${sourceLangHint}\nIdioma de destino: ${body.targetLang}\nTexto: ${body.text}`;

    let aiRes: Response;
    try { aiRes = await fetchComPrazo(AI_CHAT_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...AI_CHAT_DEFAULTS,
        messages: [{ role: 'system', content: sys }, { role: 'user', content: usr }],
      }),
    }); } catch (err) {
      console.error('[translate-utterance] IA sem resposta no prazo:', err);
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço de IA indisponível' }), { status: 503, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    if (!aiRes.ok) {
      const t = await aiRes.text();
      console.error('[translate-utterance] AI gateway error', aiRes.status, t);
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço de IA indisponível' }), { status: 503, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const json = await aiRes.json();
    const translated: string = (json.choices?.[0]?.message?.content ?? '').trim();
    const latency = Date.now() - startedAt;

    const service = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { error: insertErr } = await service.from('call_translations').insert({
      call_session_id: body.callSessionId,
      segment_id: body.segmentId ?? null,
      speaker: body.speaker,
      source_lang: body.sourceLang ?? 'auto',
      target_lang: body.targetLang,
      original_text: body.text,
      translated_text: translated,
      confidence: 0.92,
      detected_lang: body.sourceLang ?? null,
      model_used: AI_CHAT_MODEL,
      latency_ms: latency,
    });
    if (insertErr) console.error('[translate-utterance] falha ao gravar a traducao', insertErr);

    return new Response(JSON.stringify({ translated, latency_ms: latency, target_lang: body.targetLang }), {
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return internalErrorResponse(e, getCorrelationId(req), cors, { fn: 'translate-utterance' });
  }
});
