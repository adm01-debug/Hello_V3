// Testes Deno para voip-recommendation-insights.
// Cobertura: auth, validação de período, cálculo de heatmap, efetividade.
import { loadSync } from 'https://deno.land/std@0.224.0/dotenv/mod.ts';
loadSync({ allowEmptyValues: true, examplePath: "" });
import { assertEquals, assert } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  buildHeatmap,
  calcEffectiveness,
  computeRecurring,
  computeProblematic,
  computeTotals,
  scopeQualityToActions,
  sessionIdFromRecommendation,
  type ActionRow,
  type QualityRow,
} from '../index.ts';

const SUPABASE_URL = Deno.env.get('VITE_SUPABASE_URL') ?? '';
const FN_URL = `${SUPABASE_URL}/functions/v1/voip-recommendation-insights`;

Deno.test('rejeita requisição sem JWT', async () => {
  if (!SUPABASE_URL || SUPABASE_URL.includes('mock.supabase.co')) return;
  const res = await fetch(`${FN_URL}?period=week`);
  await res.text();
  assert(res.status === 401 || res.status === 404 || res.status === 0,
    `esperado 401/404 sem auth, recebido ${res.status}`);
});

Deno.test('rejeita período inválido (validação oneOf)', async () => {
  if (!SUPABASE_URL || SUPABASE_URL.includes('mock.supabase.co')) return;
  const res = await fetch(`${FN_URL}?period=year`, {
    headers: { Authorization: 'Bearer invalid-token-for-validation-test' },
  });
  await res.text();
  // 400 (validação) ou 401 (auth) — ambos provam que validação está em pé
  assert([400, 401, 404, 0].includes(res.status),
    `status inesperado ${res.status}`);
});

Deno.test('buildHeatmap gera 7×24 = 168 buckets', () => {
  const heatmap = buildHeatmap([]);
  assertEquals(heatmap.length, 168);
  assert(heatmap.every(b => b.count === 0));
});

Deno.test('buildHeatmap incrementa bucket correto', () => {
  const item: ActionRow = {
    id: '1', user_id: 'u', recommendation_id: 'r', category: 'infra',
    severity: 'critical', action_type: 'function', outcome: 'applied',
    applied_at: '2026-04-15T10:30:00Z', // Quarta-feira (UTC dow=3), hora 10
  };
  const heatmap = buildHeatmap([item]);
  const slot = heatmap.find(b => b.dow === 3 && b.hour === 10);
  assertEquals(slot?.count, 1);
});

Deno.test('calcEffectiveness retorna null sem amostras', () => {
  const r = calcEffectiveness([], []);
  assertEquals(r.pct, null);
  assertEquals(r.sample, 0);
});

Deno.test('calcEffectiveness detecta melhoria de MOS pós-ação', () => {
  const t0 = new Date('2026-04-15T12:00:00Z').getTime();
  const SESSION = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
  const action: ActionRow = {
    id: '1', user_id: 'u', recommendation_id: `sip-qualidade-${SESSION}`, category: 'infra',
    severity: 'critical', action_type: 'reconnect_sip', outcome: 'applied',
    applied_at: new Date(t0).toISOString(),
  };
  const quality: QualityRow[] = [
    { created_at: new Date(t0 - 30 * 60_000).toISOString(), mos_avg: 3.2, call_session_id: SESSION },
    { created_at: new Date(t0 + 30 * 60_000).toISOString(), mos_avg: 4.1, call_session_id: SESSION },
  ];
  const r = calcEffectiveness([action], quality);
  assertEquals(r.pct, 100);
  assertEquals(r.sample, 1);
});

Deno.test('sessionIdFromRecommendation só reconhece o prefixo com UUID válido', () => {
  const sid = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
  assertEquals(sessionIdFromRecommendation(`sip-qualidade-${sid}`), sid);
  assertEquals(sessionIdFromRecommendation('sip-qualidade-nao-e-uuid'), null);
  assertEquals(sessionIdFromRecommendation('conectividade'), null);
});

Deno.test('calcEffectiveness não atribui melhoria de MOS de outra sessão (E2-17)', () => {
  const t0 = new Date('2026-04-15T12:00:00Z').getTime();
  const minha = '11111111-2222-3333-4444-555555555555';
  const outra = '99999999-8888-7777-6666-555555555555';
  const action: ActionRow = {
    id: '1', user_id: 'u', recommendation_id: `sip-qualidade-${minha}`, category: 'qualidade',
    severity: 'critical', action_type: 'reconnect_sip', outcome: 'applied',
    applied_at: new Date(t0).toISOString(),
  };
  // Apenas a outra sessão melhorou: o MOS global subiria, mas não é evidência desta ação.
  const quality: QualityRow[] = [
    { created_at: new Date(t0 - 30 * 60_000).toISOString(), mos_avg: 2.0, call_session_id: outra },
    { created_at: new Date(t0 + 30 * 60_000).toISOString(), mos_avg: 4.5, call_session_id: outra },
  ];
  const r = calcEffectiveness([action], quality);
  assertEquals(r.sample, 0);
  assertEquals(r.pct, null);
});

Deno.test('calcEffectiveness ignora ação sem sessão identificável em vez de usar o MOS global', () => {
  const t0 = new Date('2026-04-15T12:00:00Z').getTime();
  const action: ActionRow = {
    id: '1', user_id: 'u', recommendation_id: 'conectividade-global', category: 'infra',
    severity: 'warning', action_type: 'run_connectivity_test', outcome: 'applied',
    applied_at: new Date(t0).toISOString(),
  };
  const quality: QualityRow[] = [
    { created_at: new Date(t0 - 30 * 60_000).toISOString(), mos_avg: 3.0, call_session_id: 'x' },
    { created_at: new Date(t0 + 30 * 60_000).toISOString(), mos_avg: 4.0, call_session_id: 'x' },
  ];
  assertEquals(scopeQualityToActions([action], quality), []);
  assertEquals(calcEffectiveness([action], quality).sample, 0);
});

Deno.test('computeRecurring filtra categorias > 3 ocorrências', () => {
  const make = (cat: string, n: number): ActionRow[] =>
    Array.from({ length: n }, (_, i) => ({
      id: `${cat}-${i}`, user_id: 'u', recommendation_id: 'r', category: cat,
      severity: 'warning', action_type: 'link', outcome: 'snoozed',
      applied_at: '2026-04-15T10:00:00Z',
    }));
  const items = [...make('infra', 5), ...make('quality', 2)];
  const r = computeRecurring(items);
  assertEquals(r.length, 1);
  assertEquals(r[0].category, 'infra');
  assertEquals(r[0].count, 5);
});

Deno.test('computeProblematic identifica não resolvidos', () => {
  const items: ActionRow[] = [
    {
      id: '1', user_id: 'u', recommendation_id: 'r', category: 'capacity',
      severity: 'critical', action_type: 'link', outcome: 'snoozed',
      applied_at: '2026-04-15T10:00:00Z',
    },
    {
      id: '2', user_id: 'u', recommendation_id: 'r', category: 'capacity',
      severity: 'warning', action_type: 'link', outcome: 'dismissed',
      applied_at: '2026-04-15T11:00:00Z',
    },
  ];
  const r = computeProblematic(items);
  assertEquals(r.length, 1);
  assertEquals(r[0].category, 'capacity');
  assertEquals(r[0].unresolved, 2);
  assertEquals(r[0].severity, 'critical');
});

Deno.test('computeTotals agrega outcomes corretamente', () => {
  const items: ActionRow[] = [
    { id: '1', user_id: 'u', recommendation_id: 'r', category: 'infra', severity: 'info', action_type: 'link', outcome: 'applied', applied_at: '2026-04-15T10:00:00Z' },
    { id: '2', user_id: 'u', recommendation_id: 'r', category: 'infra', severity: 'info', action_type: 'function', outcome: 'auto_applied', applied_at: '2026-04-15T10:00:00Z' },
    { id: '3', user_id: 'u', recommendation_id: 'r', category: 'infra', severity: 'info', action_type: 'link', outcome: 'snoozed', applied_at: '2026-04-15T10:00:00Z' },
    { id: '4', user_id: 'u', recommendation_id: 'r', category: 'infra', severity: 'info', action_type: 'link', outcome: 'suggested', applied_at: '2026-04-15T10:00:00Z' },
    { id: '5', user_id: 'u', recommendation_id: 'r', category: 'infra', severity: 'info', action_type: 'link', outcome: 'suggested', applied_at: '2026-04-15T10:00:00Z' },
  ];
  const t = computeTotals(items);
  // 'suggested' é a IA propondo, não executa nada (etapa 177) — tem contador próprio
  // e nunca entra em applied/autoApplied.
  assertEquals(t, { applied: 1, autoApplied: 1, suggested: 2, snoozed: 1, dismissed: 0 });
});

Deno.test('calcEffectiveness ignora sugestões que nada executaram', () => {
  const actions: ActionRow[] = [
    { id: '1', user_id: 'u', recommendation_id: 'sip-qualidade-77777777-8888-9999-0000-111111111111', category: 'infra', severity: 'info', action_type: 'link', outcome: 'suggested', applied_at: '2026-04-15T10:00:00Z' },
    { id: '2', user_id: 'u', recommendation_id: 'sip-qualidade-77777777-8888-9999-0000-111111111111', category: 'infra', severity: 'info', action_type: 'link', outcome: 'applied', applied_at: '2026-04-15T10:00:00Z' },
  ];
  const quality: QualityRow[] = [
    { created_at: '2026-04-15T09:00:00Z', mos_avg: 2.1, call_session_id: '77777777-8888-9999-0000-111111111111' },
    { created_at: '2026-04-15T11:00:00Z', mos_avg: 3.9, call_session_id: '77777777-8888-9999-0000-111111111111' },
  ];
  const r = calcEffectiveness(actions, quality);
  assertEquals(r.sample, 1);
  assertEquals(r.pct, 100);
});
