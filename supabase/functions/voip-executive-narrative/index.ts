// Edge Function: voip-executive-narrative (Onda 20)
// Gera resumo executivo narrativo PT-BR (≤400 palavras) sobre o estado VoIP.
// Agrega KPIs, top recomendações e padrões; usa Lovable AI para a narrativa.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { buildCorsHeaders } from '../_shared/cors.ts';
import { invalidJsonResponse, parseContract } from '../_shared/contract.ts';
import { VoipExecutiveNarrativeBodySchema } from './schema.ts';
import { fetchComPrazo } from "../_shared/resilience.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { AI_CHAT_DEFAULTS, AI_CHAT_URL } from '../_shared/ai-gateway.ts';
import { checkRateLimitDB, getClientIp } from '../_shared/rate-limit.ts';
import { chavePublica } from "../_shared/chaves.ts";

const PERIOD_DAYS: Record<string, number> = { week: 7, month: 30 };

export interface ExecKpis {
  mosAvg: number | null;
  totalCalls: number;
  totalAlerts: number;
  criticalAlerts: number;
  appliedActions: number;
  effectivenessPct: number | null;
}

export interface ExecutiveNarrativeResponse {
  summary: string;
  kpis: ExecKpis;
  topApplied: Array<{ category: string; count: number }>;
  pendingHints: string[];
  generatedAt: string;
  period: 'week' | 'month';
  format: NarrativeFormat;
  requestId: string;
}

export type NarrativeFormat = 'markdown' | 'plain';

/** Converte markdown em texto simples para quem vai colar o resumo em e-mail/WhatsApp. */
export function toPlainText(markdown: string): string {
  return markdown
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/(^|[^*])\*(?!\s)([^*]+?)\*/g, '$1$2')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*[-*+]\s+/gm, '- ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const SYSTEM_PROMPT = `Você é diretor de operações VoIP e produz resumos executivos para liderança não-técnica. Escreva SEMPRE em português brasileiro, em no máximo 400 palavras. Estrutura obrigatória: 1) Visão geral (2-3 frases sobre saúde da operação), 2) Principais sinais positivos, 3) Riscos e pontos de atenção, 4) Próximos passos recomendados (lista 2-4 itens). Use os números fornecidos entre <kpis>...</kpis> exatamente como estão; nunca invente. Tom profissional, claro, acionável.`;

Deno.serve(async (req) => {
  const cors = buildCorsHeaders(req);
  const requestId = req.headers.get('x-request-id') ?? crypto.randomUUID();
  const headers = { ...cors, 'Content-Type': 'application/json', 'x-request-id': requestId };

  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ code: "METHOD_NOT_ALLOWED", error: 'Method not allowed', requestId }), { status: 405, headers });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Unauthorized', requestId }), { status: 401, headers });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      chavePublica()!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: userData, error: authError } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''));
    if (authError || !userData?.user) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Unauthorized', requestId }), { status: 401, headers });
    }
    // A geração seguinte paga modelo de IA: sem teto, uma conta válida dispara
    // em série e o gasto só aparece na fatura do fim do mês.
    const limite = await checkRateLimitDB(getClientIp(req), 'voip-executive-narrative', userData.user.id, { onError: 'deny' });
    if (!limite.allowed) {
      return new Response(JSON.stringify({ code: "RATE_LIMITED", error: 'Limite de requisições excedido', requestId }), { status: 429, headers });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return invalidJsonResponse(headers, requestId);
    }

    const validation = parseContract(VoipExecutiveNarrativeBodySchema, body, headers, requestId);
    if (!validation.ok) return validation.response;

    const period = validation.data.period as 'week' | 'month';
    const format = (validation.data.format as NarrativeFormat | undefined) ?? 'markdown';
    const days = PERIOD_DAYS[period];
    const since = new Date(Date.now() - days * 86_400_000).toISOString();

    const [qualityRes, alertsRes, actionsRes] = await Promise.all([
      supabase.from('call_quality_metrics').select('mos_avg, created_at').gte('created_at', since).limit(2000),
      supabase.from('voip_quality_alerts').select('alert_type, acknowledged_at').gte('created_at', since).limit(500),
      supabase.from('voip_recommendation_actions').select('category, outcome, applied_at').gte('applied_at', since).limit(500),
    ]);

    const quality = (qualityRes.data ?? []) as Array<{ mos_avg: number | null }>;
    const alerts = (alertsRes.data ?? []) as Array<{ alert_type: string; acknowledged_at: string | null }>;
    const actions = (actionsRes.data ?? []) as Array<{ category: string; outcome: string }>;

    const mosVals = quality.map(q => q.mos_avg).filter((v): v is number => v !== null);
    const mosAvg = mosVals.length ? Number((mosVals.reduce((s, v) => s + v, 0) / mosVals.length).toFixed(2)) : null;

    const criticalAlerts = alerts.filter(a => a.alert_type === 'poor' || a.alert_type === 'offline').length;
    const appliedActions = actions.filter(a => a.outcome === 'applied' || a.outcome === 'auto_applied').length;
    // Etapa 177: 'suggested' é a IA propondo, nada foi executado — não entra no KPI de efetividade.
    const suggestedActions = actions.filter(a => a.outcome === 'suggested').length;
    const effectivenessPct = actions.length - suggestedActions > 0
      ? Number(((appliedActions / (actions.length - suggestedActions)) * 100).toFixed(1))
      : null;

    const catMap = new Map<string, number>();
    for (const a of actions.filter(x => x.outcome === 'applied' || x.outcome === 'auto_applied')) {
      catMap.set(a.category, (catMap.get(a.category) ?? 0) + 1);
    }
    const topApplied = Array.from(catMap.entries())
      .sort((a, b) => b[1] - a[1]).slice(0, 3)
      .map(([category, count]) => ({ category, count }));

    const pendingHints: string[] = [];
    const snoozed = actions.filter(a => a.outcome === 'snoozed').length;
    const dismissed = actions.filter(a => a.outcome === 'dismissed').length;
    if (snoozed > 0) pendingHints.push(`${snoozed} recomendações adiadas aguardam revisão`);
    if (dismissed > 5) pendingHints.push(`${dismissed} dispensas — reavaliar relevância das sugestões`);
    if (mosAvg !== null && mosAvg < 3.6) pendingHints.push(`MOS abaixo do alvo (${mosAvg}) — investigar infra`);
    if (criticalAlerts > 10) pendingHints.push(`${criticalAlerts} alertas críticos — priorizar mitigação`);

    const kpis: ExecKpis = {
      mosAvg, totalCalls: quality.length, totalAlerts: alerts.length,
      criticalAlerts, appliedActions, effectivenessPct,
    };

    const apiKey = Deno.env.get('DEEPSEEK_API_KEY');
    if (!apiKey) {
      return new Response(JSON.stringify({ code: "INTERNAL_ERROR", error: 'AI gateway não configurado', requestId }), { status: 500, headers });
    }

    const kpiBlock = [
      `Período: ${period === 'week' ? 'última semana' : 'último mês'} (desde ${since})`,
      `MOS médio: ${mosAvg !== null ? mosAvg : 'sem dados'} de 5.0`,
      `Chamadas analisadas: ${quality.length}`,
      `Alertas totais: ${alerts.length} (${criticalAlerts} críticos)`,
      `Ações aplicadas: ${appliedActions} (effectiveness ${effectivenessPct ?? '—'}%)`,
      topApplied.length ? `Top recomendações aplicadas: ${topApplied.map(t => `${t.category} (${t.count})`).join(', ')}` : '',
      pendingHints.length ? `Pontos de atenção: ${pendingHints.join('; ')}` : '',
    ].filter(Boolean).join('\n');

    let aiRes: Response;
    try { aiRes = await fetchComPrazo(AI_CHAT_URL, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...AI_CHAT_DEFAULTS,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: `<kpis>\n${kpiBlock}\n</kpis>\n\nGere o resumo executivo agora.` },
        ],
      }),
    }); } catch (err) {
      console.error('[voip-executive-narrative] IA sem resposta no prazo:', err);
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço de IA indisponível', requestId }), { status: 503, headers });
    }

    if (!aiRes.ok) {
      const text = await aiRes.text().catch(() => '');
      console.error('[voip-executive-narrative] AI gateway error', aiRes.status, text.slice(0, 200));
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço de IA indisponível', requestId }), { status: 503, headers });
    }

    const aiJson = await aiRes.json();
    const summary: string = aiJson?.choices?.[0]?.message?.content ?? 'Não foi possível gerar o resumo.';

    const response: ExecutiveNarrativeResponse = {
      summary: format === 'plain' ? toPlainText(summary) : summary,
      kpis, topApplied, pendingHints,
      generatedAt: new Date().toISOString(),
      period, format, requestId,
    };

    return new Response(JSON.stringify(response), { status: 200, headers });
  } catch (err) {
    return internalErrorResponse(err, getCorrelationId(req), headers, { fn: 'voip-executive-narrative' });
  }
});
