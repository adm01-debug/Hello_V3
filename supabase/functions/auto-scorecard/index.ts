// Auto-Scorecard — Gera scorecard automático via IA para chamadas com resumo
// Invocado por trigger em call_summaries (pg_net) ou manualmente.
import { buildCorsHeaders } from "../_shared/cors.ts";
import { createClient } from 'npm:@supabase/supabase-js@2';
import { fetchComPrazo } from "../_shared/resilience.ts";
import { getCorrelationId, internalErrorResponse } from "../_shared/errors.ts";
import { requireRole, requireCronToken } from "../_shared/auth.ts";
import { computeScore } from "../_shared/scorecard.ts";
import { AI_CHAT_DEFAULTS, AI_CHAT_URL } from "../_shared/ai-gateway.ts";
import { invalidJsonResponse, parseContract } from "../_shared/contract.ts";
import { createErrorResponse } from "../_shared/validator.ts";
import { checkRateLimitDB, getClientIp } from "../_shared/rate-limit.ts";
import { AutoScorecardBodySchema } from "./schema.ts";
import { chaveServico } from "../_shared/chaves.ts";

/**
 * Chamador aceito: trigger via pg_net (`AUTO_SCORECARD_CRON_TOKEN`) ou supervisor/admin logado.
 *
 * E069/etapa 006: qualquer usuario logado passava, e a funcao gasta credito de IA
 * (DeepSeek) e grava scorecard com service_role - um viewer conseguia disparar
 * analise em qualquer sesao. O manual so existe para supervisor/admin conferir
 * uma chamada; o resto entra pelo trigger com o token de cron.
 * Devolve a resposta de recusa ja pronta (401 sem sessao, 403 sem papel).
 */
async function recusaDoChamador(req: Request): Promise<Response | null> {
  const doCron = await requireCronToken(req, 'AUTO_SCORECARD_CRON_TOKEN') === true;
  if (doCron) return null;
  const acesso = await requireRole(req, ['admin', 'supervisor']);
  if (acesso instanceof Response) return acesso;
  // A funcao paga modelo de IA: supervisor/admin disparando em serie tem o
  // mesmo custo de qualquer outro chamador. O trigger com token de cron fica
  // de fora porque ele mesmo ja e o lote controlado.
  const limite = await checkRateLimitDB(getClientIp(req), 'auto-scorecard', acesso.user.id, { onError: 'deny' });
  if (!limite.allowed) {
    return createErrorResponse('Limite de requisicoes excedido', 'RATE_LIMITED', undefined, 429, buildCorsHeaders(req));
  }
  return null;
}

interface Criterion {
  id: string;
  label: string;
  description: string | null;
  weight: number;
  max_score: number;
}

interface AIScore {
  criterion_id: string;
  score: number;
  comment: string;
}

export const handler = async (req: Request): Promise<Response> => {
  const corsHeaders = buildCorsHeaders(req);

function json(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    status,
  });
}
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const recusa = await recusaDoChamador(req);
    if (recusa) return recusa;

    // Corpo que nem chega a ser JSON: 400 INVALID_JSON do formato unico. O
    // `.catch(() => ({}))` de antes virava corpo vazio e o chamador recebia
    // "call_session_id required" por um JSON quebrado.
    let payload: unknown;
    try {
      payload = await req.json();
    } catch {
      return invalidJsonResponse(corsHeaders);
    }

    // 422 { code: "VALIDATION_ERROR", message: "Validation failed", fields } de
    // `_shared/contract.ts` no lugar do 400 { error: "call_session_id required" }
    // sem `code`. O schema aceita as duas grafias; o `??` so escolhe qual veio.
    const validado = parseContract(AutoScorecardBodySchema, payload, corsHeaders);
    if (!validado.ok) return validado.response;
    const callSessionId = validado.data.call_session_id ?? validado.data.callSessionId;

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      chaveServico()!,
    );

    // Idempotência: se já existe scorecard IA para essa sessão, retorna
    const { data: existing } = await supabase
      .from('call_scorecards')
      .select('id')
      .eq('call_session_id', callSessionId)
      .eq('ai_generated', true)
      .maybeSingle();
    if (existing) return json({ status: 'skipped', reason: 'already_scored', scorecard_id: existing.id });

    // Carrega summary + sessão
    const { data: session, error: sessErr } = await supabase
      .from('call_sessions')
      .select('id, agent_name, duration_seconds, call_summaries(summary, main_topics, overall_sentiment, customer_satisfaction, agent_performance_score)')
      .eq('id', callSessionId)
      .maybeSingle();
    if (sessErr) throw sessErr;
    if (!session) return json({ error: 'session_not_found' }, 404);

    const summaryRow = Array.isArray(session.call_summaries) ? session.call_summaries[0] : session.call_summaries;
    if (!summaryRow?.summary) return json({ status: 'skipped', reason: 'no_summary' });
    if ((session.duration_seconds ?? 0) < 10) {
      return json({ status: 'skipped', reason: 'too_short' });
    }

    // Template ativo (primeiro is_active=true)
    const { data: template, error: tplErr } = await supabase
      .from('scorecard_templates')
      .select('id, name')
      .eq('is_active', true)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();
    if (tplErr) throw tplErr;
    if (!template) return json({ status: 'skipped', reason: 'no_active_template' });

    const { data: criteria, error: critErr } = await supabase
      .from('scorecard_criteria')
      .select('id, label, description, weight, max_score')
      .eq('template_id', template.id)
      .order('display_order');
    if (critErr) throw critErr;
    if (!criteria || criteria.length === 0) return json({ status: 'skipped', reason: 'no_criteria' });

    // Chamada IA
    const DEEPSEEK_API_KEY = Deno.env.get('DEEPSEEK_API_KEY');
    if (!DEEPSEEK_API_KEY) return json({ error: 'AI key missing' }, 500);

    const prompt = buildPrompt(summaryRow, criteria as Criterion[]);
    let aiRes: Response;
    try { aiRes = await fetchComPrazo(AI_CHAT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${DEEPSEEK_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...AI_CHAT_DEFAULTS,
        messages: [
          { role: 'system', content: 'Você é um QA sênior de call center. Avalie chamadas objetivamente, JSON estrito.' },
          { role: 'user', content: prompt },
        ],
        response_format: { type: 'json_object' },
      }),
    }); } catch (err) {
      console.error('[auto-scorecard] IA sem resposta no prazo:', err);
      return json({ error: 'Serviço de IA indisponível' }, 503);
    }

    if (!aiRes.ok) {
      const errBody = await aiRes.text();
      console.error(`[auto-scorecard] AI failed [${aiRes.status}]: ${errBody}`);
      // Status e corpo do provedor ficam no log; o cliente nao recebe o erro do terceiro.
      return json({ error: 'Serviço de IA indisponível' }, 503);
    }

    const aiData = await aiRes.json();
    const content = aiData.choices?.[0]?.message?.content ?? '{}';
    const parsed = safeParse(content);
    const scores: AIScore[] = Array.isArray(parsed?.scores) ? parsed.scores : [];
    const feedback: string = typeof parsed?.feedback === 'string' ? parsed.feedback : '';

    if (scores.length === 0) return json({ status: 'skipped', reason: 'ai_no_scores' });

    // Etapa 107: a conta e a mesma de `score-call` (`_shared/scorecard.ts`). Antes
    // cada rota tinha a sua copia e a mesma chamada recebia percentuais diferentes.
    const { total, max: maxTotal, validos } = computeScore(criteria as Criterion[], scores);
    const commentById = new Map(scores.map((s) => [s.criterion_id, s.comment]));
    const validScores: AIScore[] = validos.map((v) => ({
      criterion_id: v.criterion_id,
      score: v.score,
      comment: (commentById.get(v.criterion_id) ?? '').slice(0, 500),
    }));

    if (validScores.length === 0) return json({ status: 'skipped', reason: 'no_valid_scores' });

    // Insert scorecard + responses (transacional via RPC seria ideal, mas duas queries com rollback manual)
    const { data: card, error: cardErr } = await supabase
      .from('call_scorecards')
      .insert({
        call_session_id: callSessionId,
        template_id: template.id,
        agent_name: session.agent_name,
        total_score: Number(total.toFixed(2)),
        max_total: Number(maxTotal.toFixed(2)),
        // Etapa 108: a IA nao publica sozinha. Nasce rascunho e um supervisor
        // revisa e envia — antes esta rota gravava 'submitted' e pulava a
        // revisao humana, enquanto score-call gravava 'draft'.
        status: 'draft',
        ai_generated: true,
        feedback: feedback.slice(0, 2000),
      })
      .select('id')
      .single();
    if (cardErr) throw cardErr;

    const { error: respErr } = await supabase.from('scorecard_responses').insert(
      validScores.map((s) => ({
        scorecard_id: card.id,
        criterion_id: s.criterion_id,
        score: s.score,
        comment: s.comment,
      })),
    );
    if (respErr) {
      const { error: rollbackErr } = await supabase.from('call_scorecards').delete().eq('id', card.id);
      if (rollbackErr) console.error('auto-scorecard: falha ao desfazer scorecard apos falha nas respostas', rollbackErr);
      throw respErr;
    }

    return json({
      status: 'created',
      scorecard_id: card.id,
      template_id: template.id,
      total_score: total,
      max_total: maxTotal,
      criteria_scored: validScores.length,
    });
  } catch (err) {
    return internalErrorResponse(err, getCorrelationId(req), buildCorsHeaders(req), {
      fn: 'auto-scorecard',
    });
  }
};

Deno.serve(handler);

function buildPrompt(summary: {
  summary: string | null;
  main_topics: string[] | null;
  overall_sentiment: string | null;
  customer_satisfaction: number | null;
}, criteria: Criterion[]): string {
  return `Avalie a chamada abaixo em cada critério. Responda APENAS JSON no formato:
{"scores":[{"criterion_id":"uuid","score":<0..max_score>,"comment":"justificativa curta"}], "feedback":"resumo geral 2-3 frases"}

Chamada:
- Sentimento geral: ${summary.overall_sentiment ?? 'desconhecido'}
- CSAT: ${summary.customer_satisfaction ?? 'n/a'}
- Tópicos: ${(summary.main_topics ?? []).join(', ') || 'n/a'}
- Resumo: ${summary.summary?.slice(0, 1500)}

Critérios (score entre 0 e max_score, use o criterion_id EXATO):
${criteria.map((c) => `- id=${c.id} | ${c.label} | max=${c.max_score} | ${c.description ?? ''}`).join('\n')}`;
}

function safeParse(s: string): { scores?: AIScore[]; feedback?: string } | null {
  try { return JSON.parse(s); } catch { return null; }
}

