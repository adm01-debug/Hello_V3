import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { computeScorecard } from "./scorecard.ts";

const crit = [
  { id: "a", weight: 1, max_score: 10 },
  { id: "b", weight: 2, max_score: 5 },
  { id: "c", weight: 1, max_score: 10 },
];

Deno.test("scorecard: criterio nao pontuado nao entra no denominador", () => {
  // a=10/10, b=5/5, c NAO pontuado. Denominador = 10 + 10 = 20, nao 30.
  const r = computeScorecard(
    [{ criterion_id: "a", score: 10 }, { criterion_id: "b", score: 5 }],
    crit,
  );
  assertEquals(r.total, 20);
  assertEquals(r.max, 20);
  assertEquals(r.percent, 100);
});

Deno.test("scorecard: criterio em branco nao baixa a nota (regressao da rota score-call)", () => {
  // Formula antiga de score-call: 20 / 30 = 66.7%. Rubrica unica: 100%.
  const r = computeScorecard(
    [{ criterion_id: "a", score: 10 }, { criterion_id: "b", score: 5 }],
    crit,
  );
  assertEquals(Math.round(r.percent), 100);
});

Deno.test("scorecard: nota acima do maximo e limitada ao maximo", () => {
  const r = computeScorecard([{ criterion_id: "b", score: 99 }], crit);
  assertEquals(r.total, 10); // max_score 5 * peso 2
  assertEquals(r.max, 10);
  assertEquals(r.responses[0].score, 5);
});

Deno.test("scorecard: nota negativa vira zero", () => {
  const r = computeScorecard([{ criterion_id: "a", score: -7 }], crit);
  assertEquals(r.total, 0);
  assertEquals(r.max, 10);
  assertEquals(r.percent, 0);
});

Deno.test("scorecard: peso zero nao muda o total nem o maximo", () => {
  const r = computeScorecard(
    [{ criterion_id: "a", score: 10 }],
    [{ id: "a", weight: 0, max_score: 10 }],
  );
  assertEquals(r.total, 0);
  assertEquals(r.max, 0);
  assertEquals(r.percent, 0);
});

Deno.test("scorecard: nenhuma resposta devolve zero e percentual zero", () => {
  const r = computeScorecard([], crit);
  assertEquals(r.total, 0);
  assertEquals(r.max, 0);
  assertEquals(r.percent, 0);
  assertEquals(r.responses.length, 0);
});

Deno.test("scorecard: resposta de criterio inexistente e descartada", () => {
  const r = computeScorecard(
    [{ criterion_id: "zzz", score: 10 }, { criterion_id: "a", score: 5 }],
    crit,
  );
  assertEquals(r.responses.length, 1);
  assertEquals(r.max, 10);
  assertEquals(r.percent, 50);
});

Deno.test("scorecard: nota nao numerica vira zero", () => {
  const r = computeScorecard(
    [{ criterion_id: "a", score: Number.NaN }],
    crit,
  );
  assertEquals(r.total, 0);
  assertEquals(r.max, 10);
});

Deno.test("scorecard: comentario e truncado em 500 caracteres", () => {
  const r = computeScorecard(
    [{ criterion_id: "a", score: 1, comment: "x".repeat(900) }],
    crit,
  );
  assertEquals(r.responses[0].comment.length, 500);
});
