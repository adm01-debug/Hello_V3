// Etapa 248 — o cálculo por contato precisa dar o mesmo resultado de antes, agora sem o
// laço de consultas e com hora/dia no fuso da operação (etapa 116).
import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  aggregateContact,
  answeredCall,
  patternFromRows,
  pickBest,
  type CallSample,
} from './call-patterns.ts';

const SP = 'America/Sao_Paulo';

const chamada = (started_at: string, duration_seconds: number | null, status = 'completed'): CallSample => ({
  started_at,
  duration_seconds,
  status,
});

Deno.test('hora e dia sao os do fuso da operacao, nao UTC', () => {
  // 2026-03-10T13:30Z = 10:30 em Sao Paulo (terca)
  const p = aggregateContact('c1', [chamada('2026-03-10T13:30:00Z', 60)], SP, '2026-03-11T00:00:00Z');
  assertEquals(p?.hourly_distribution[10]?.attempts, 1);
  assertEquals(p?.hourly_distribution[13], undefined);
  assertEquals(p?.daily_distribution[2]?.attempts, 1); // terça = 2
});

Deno.test('hora perto da virada do dia nao escorrega para o dia seguinte', () => {
  // 2026-03-10T02:30Z = 23:30 de segunda-feira (09/03) em Sao Paulo
  const p = aggregateContact('c1', [chamada('2026-03-10T02:30:00Z', 60)], SP, '2026-03-11T00:00:00Z');
  assertEquals(p?.hourly_distribution[23]?.attempts, 1);
  assertEquals(p?.daily_distribution[1]?.attempts, 1); // segunda = 1
});

Deno.test('meia-noite do fuso vira hora 0 e nao hora 24', () => {
  // 2026-03-10T03:00Z = 00:00 em Sao Paulo
  const p = aggregateContact('c1', [chamada('2026-03-10T03:00:00Z', 60)], SP, '2026-03-11T00:00:00Z');
  assertEquals(p?.hourly_distribution[0]?.attempts, 1);
  assertEquals(p?.hourly_distribution[24], undefined);
});

Deno.test('atendida exige mais de 5 s e status diferente de failed', () => {
  assertEquals(answeredCall(chamada('2026-03-10T13:00:00Z', 6)), true);
  assertEquals(answeredCall(chamada('2026-03-10T13:00:00Z', 5)), false);
  assertEquals(answeredCall(chamada('2026-03-10T13:00:00Z', null)), false);
  assertEquals(answeredCall(chamada('2026-03-10T13:00:00Z', 60, 'failed')), false);
});

Deno.test('melhor hora: pelo menos 2 tentativas e a maior taxa', () => {
  const samples = [
    chamada('2026-03-10T13:00:00Z', 60), // 10h, atendida
    chamada('2026-03-10T13:10:00Z', 60), // 10h, atendida
    chamada('2026-03-10T14:00:00Z', 0), // 11h, não
    chamada('2026-03-10T14:10:00Z', 0), // 11h, não
    chamada('2026-03-10T15:00:00Z', 60), // 12h, 1 tentativa só
  ];
  const p = aggregateContact('c1', samples, SP, '2026-03-11T00:00:00Z');
  assertEquals(p?.best_hour, 10);
  assertEquals(p?.total_attempts, 5);
  assertEquals(p?.total_answered, 3);
  assertEquals(p?.answer_rate, 0.6);
});

Deno.test('melhor hora: empate fica com a primeira chave numerica (contrato de pickBest)', () => {
  const dist = {
    14: { attempts: 2, answered: 1 },
    9: { attempts: 2, answered: 1 },
  };
  assertEquals(pickBest(dist), 9);
});

Deno.test('melhor hora: nenhuma hora com 2 tentativas devolve null', () => {
  const p = aggregateContact('c1', [chamada('2026-03-10T13:00:00Z', 60)], SP, '2026-03-11T00:00:00Z');
  assertEquals(p?.best_hour, null);
});

Deno.test('contato sem nenhuma chamada nao gera padrao', () => {
  assertEquals(aggregateContact('c1', [], SP, '2026-03-11T00:00:00Z'), null);
});

Deno.test('duracao media conta so as atendidas', () => {
  const p = aggregateContact(
    'c1',
    [chamada('2026-03-10T13:00:00Z', 30), chamada('2026-03-10T14:00:00Z', 90), chamada('2026-03-10T15:00:00Z', 0)],
    SP,
    '2026-03-11T00:00:00Z',
  );
  assertEquals(p?.total_answered, 2);
  assertEquals(p?.avg_call_duration_seconds, 60);
  assertEquals(p?.last_answered_at, '2026-03-10T14:00:00Z');
  assertEquals(p?.last_attempt_at, '2026-03-10T15:00:00Z');
});

Deno.test('patternFromRows: monta as distribuicoes a partir das linhas agrupadas', () => {
  // 10h-11h BRT em 2 chamadas (1 atendida), 11h 1 nao atendida; terça (2) e quarta (3)
  const rows = [
    {
      contact_id: 'c1',
      hour_bucket: 10,
      day_bucket: 2,
      attempts: 2,
      answered: 1,
      last_attempt_at: '2026-03-10T13:10:00Z',
      last_answered_at: '2026-03-10T13:00:00Z',
      avg_answered_seconds: 60,
    },
    {
      contact_id: 'c1',
      hour_bucket: 11,
      day_bucket: 3,
      attempts: 1,
      answered: 0,
      last_attempt_at: '2026-03-11T14:00:00Z',
      last_answered_at: null,
      avg_answered_seconds: null,
    },
  ];
  const p = patternFromRows('c1', rows, SP, '2026-03-12T00:00:00Z');
  assertEquals(p?.total_attempts, 3);
  assertEquals(p?.total_answered, 1);
  assertEquals(p?.best_hour, 10);
  assertEquals(p?.hourly_distribution[11], { attempts: 1, answered: 0 });
  assertEquals(p?.daily_distribution[3], { attempts: 1, answered: 0 });
  assertEquals(p?.avg_call_duration_seconds, 60);
  assertEquals(p?.last_attempt_at, '2026-03-11T14:00:00Z');
  assertEquals(p?.last_answered_at, '2026-03-10T13:00:00Z');
  assertEquals(p?.timezone, SP);
});

Deno.test('patternFromRows: linhas de hora e dia do mesmo registro concordam com a versao em memoria', () => {
  const samples = [
    chamada('2026-03-10T13:00:00Z', 60),
    chamada('2026-03-10T13:20:00Z', 90),
    chamada('2026-03-11T13:30:00Z', 0),
  ];
  const emMemoria = aggregateContact('c1', samples, SP, '2026-03-12T00:00:00Z')!;
  const rows = [
    { contact_id: 'c1', hour_bucket: 10, day_bucket: 2, attempts: 2, answered: 2, last_attempt_at: '2026-03-10T13:20:00Z', last_answered_at: '2026-03-10T13:20:00Z', avg_answered_seconds: 75 },
    { contact_id: 'c1', hour_bucket: 10, day_bucket: 3, attempts: 1, answered: 0, last_attempt_at: '2026-03-11T13:30:00Z', last_answered_at: null, avg_answered_seconds: null },
  ];
  const daRpc = patternFromRows('c1', rows, SP, '2026-03-12T00:00:00Z')!;
  for (const campo of ['best_hour', 'best_day_of_week', 'answer_rate', 'total_attempts', 'total_answered', 'avg_call_duration_seconds', 'last_attempt_at', 'last_answered_at'] as const) {
    assertEquals(daRpc[campo], emMemoria[campo], campo);
  }
});

Deno.test('patternFromRows: contato sem linhas nao gera padrao', () => {
  assertEquals(patternFromRows('c1', [], SP), null);
});