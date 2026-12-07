import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  detectTrackerMatches,
  matchSignature,
  normalizeForMatch,
  TRACKER_QUOTE_MAX,
  type TrackerRule,
} from './tracker-detection.ts';

const rule = (over: Partial<TrackerRule> = {}): TrackerRule => ({
  id: 't1',
  keywords: ['prazo'],
  match_type: 'any',
  is_active: true,
  ...over,
});

Deno.test('normaliza caixa e acento', () => {
  assertEquals(normalizeForMatch('  ATRASO   na Entrega '), 'atraso na entrega');
  assertEquals(normalizeForMatch('Prazo é curto'), 'prazo e curto');
  assertEquals(normalizeForMatch(null), '');
});

Deno.test('any: casa qualquer palavra-chave e devolve o trecho com o segundo', () => {
  const out = detectTrackerMatches(
    [rule({ keywords: ['prazo', 'atraso'] })],
    [
      { text: 'O prazo prometido era outro', start_time: 12.5 },
      { text: 'Sem problema aqui', start_time: 20 },
      { text: 'Atraso de novo', start_time: 31 },
    ],
  );
  assertEquals(out.length, 2);
  assertEquals(out[0].matched_keyword, 'prazo');
  assertEquals(out[0].quote, 'O prazo prometido era outro');
  assertEquals(out[0].timestamp_seconds, 12.5);
  assertEquals(out[1].matched_keyword, 'atraso');
  assertEquals(out[1].timestamp_seconds, 31);
});

Deno.test('all: so casa quando todas as palavras aparecem', () => {
  const regra = rule({ keywords: ['insatisfeito', 'reembolso'], match_type: 'all' });
  const parcial = detectTrackerMatches([regra], [{ text: 'Estou insatisfeito', start_time: 1 }]);
  assertEquals(parcial, []);

  const completa = detectTrackerMatches(
    [regra],
    [
      { text: 'Estou insatisfeito', start_time: 1 },
      { text: 'Quero reembolso', start_time: 5 },
    ],
  );
  assertEquals(completa.map((m) => m.matched_keyword), ['insatisfeito', 'reembolso']);
});

Deno.test('tracker inativo, sem palavra-chave ou com match_type invalido nao casa', () => {
  assertEquals(detectTrackerMatches([rule({ is_active: false })], [{ text: 'prazo' }]), []);
  assertEquals(detectTrackerMatches([rule({ keywords: [] })], [{ text: 'prazo' }]), []);
  assertEquals(detectTrackerMatches([rule({ keywords: null })], [{ text: 'prazo' }]), []);
  assertEquals(
    detectTrackerMatches([rule({ keywords: ['prazo'], match_type: 'qualquer' })], [{ text: 'prazo' }])
      .length,
    1,
  );
});

Deno.test('ignora segmento vazio e nao inventa timestamp', () => {
  const out = detectTrackerMatches([rule()], [{ text: '   ', start_time: 3 }, { text: 'prazo', start_time: null }]);
  assertEquals(out.length, 1);
  assertEquals(out[0].timestamp_seconds, null);
});

Deno.test('trecho longo e cortado no limite', () => {
  const longoTrecho = `prazo ${'x'.repeat(400)}`;
  const out = detectTrackerMatches([rule()], [{ text: longoTrecho }]);
  assertEquals(out[0].quote.length <= TRACKER_QUOTE_MAX, true);
  assertEquals(out[0].quote.endsWith('…'), true);
});

Deno.test('assinatura de idempotencia distingue trecho e segundo', () => {
  const base = { tracker_id: 't1', matched_keyword: 'prazo', timestamp_seconds: 4, quote: 'a' };
  assertEquals(matchSignature(base), matchSignature({ ...base }));
  assertEquals(matchSignature(base) === matchSignature({ ...base, timestamp_seconds: 5 }), false);
  assertEquals(matchSignature({ ...base, quote: 'b' }) === matchSignature(base), false);
  assertEquals(matchSignature({ ...base, timestamp_seconds: null }), 't1|prazo||a');
});
