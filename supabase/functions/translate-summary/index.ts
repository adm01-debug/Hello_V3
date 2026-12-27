import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { buildCorsHeaders } from '../_shared/cors.ts';
import { resilientFetch } from '../_shared/resilience.ts';
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { validateBody } from '../_shared/validator.ts';
import { TranslateSummaryBodySchema } from '../_shared/ai-body-schemas.ts';
import { conversarComIa, IaIndisponivelError } from '../_shared/ai-chat.ts';

const SUPPORTED = ['pt','en','es','fr','it','de','ja','zh'];

Deno.serve(async (req) => {
  const cors = buildCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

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

    const bodyParsed = await validateBody(req, TranslateSummaryBodySchema, cors, { endpoint: 'translate-summary' });
    if (bodyParsed.errorResponse) return bodyParsed.errorResponse;
    const body = bodyParsed.data!;
    if (!body?.callSessionId || !body?.targetLang) {
      return new Response(JSON.stringify({ code: "BAD_REQUEST", error: 'callSessionId e targetLang obrigatórios' }), { status: 400, headers: { ...cors, 'Content-Type': 'application/json' } });
    }
    if (!SUPPORTED.includes(body.targetLang)) {
      return new Response(JSON.stringify({ code: "BAD_REQUEST", error: 'Idioma não suportado' }), { status: 400, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const { data: summary, error: sumErr } = await supabase
      .from('call_summaries')
      .select('*')
      .eq('call_session_id', body.callSessionId)
      .maybeSingle();
    if (sumErr || !summary) {
      return new Response(JSON.stringify({ code: "NOT_FOUND", error: 'Resumo não encontrado' }), { status: 404, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const existing = (summary.translated_summary ?? {}) as Record<string, unknown>;
    if (existing[body.targetLang]) {
      return new Response(JSON.stringify({ translation: existing[body.targetLang], cached: true }), {
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const payload = {
      summary: summary.summary,
      main_topics: summary.main_topics,
      next_steps: summary.next_steps,
      overall_sentiment: summary.overall_sentiment,
    };

    const sys = `Traduza o resumo de chamada abaixo para o idioma alvo. Responda em JSON com as MESMAS chaves: summary (string), main_topics (array string), next_steps (array string), overall_sentiment (string). Sem markdown, sem comentários.`;
    const usr = `Idioma alvo: ${body.targetLang}\nResumo:\n${JSON.stringify(payload)}`;

    let aiRes: Response;
    try {
      ({ resposta: aiRes } = await conversarComIa('translate-summary', {
        messages: [{ role: 'system', content: sys }, { role: 'user', content: usr }],
        response_format: { type: 'json_object' },
      }, {
        enviar: (url, init, provedor) => resilientFetch(`ia:translate-summary:${provedor}`, url, init, {
          retry: { retries: 2, baseDelayMs: 400 },
          breaker: { failureThreshold: 5, openDurationMs: 30_000 },
        }),
      }));
    } catch (err) {
      if (!(err instanceof IaIndisponivelError)) throw err;
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: err.message }), { status: 503, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const json = await aiRes.json();
    let translation: unknown = {};
    try {
      translation = JSON.parse(json.choices?.[0]?.message?.content ?? '{}');
    } catch {
      translation = { summary: json.choices?.[0]?.message?.content ?? '' };
    }

    const service = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const merged = { ...existing, [body.targetLang]: translation };
    const { error: cacheErr } = await service.from('call_summaries').update({ translated_summary: merged }).eq('id', summary.id);
    // A traducao ja vai no corpo; sem persistir, a proxima chamada paga o modelo de novo.
    if (cacheErr) console.error('[translate-summary] falha ao gravar a traducao no resumo', cacheErr);

    return new Response(JSON.stringify({ translation, cached: false }), { headers: { ...cors, 'Content-Type': 'application/json' } });
  } catch (e) {
    console.error('translate-summary error', e);
    return internalErrorResponse(e, getCorrelationId(req), cors, { fn: 'translate-summary' });
  }
});
