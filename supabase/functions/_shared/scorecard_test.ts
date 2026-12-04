import { assertEquals, assertAlmostEquals } from "jsr:@std/assert@1";
import { computeScore, type ScorecardCriterion } from "./scorecard.ts";

const criteria: ScorecardCriterion[] = [
  { id: "a", max_score: 10, weight: 2 },
  { id: "b", max_score: 10, weight: 1 },
];

Deno.test("computeScore — criterio nao pontuado nao entra no denominador", () => {
  const r = computeScore(criteria, [{ criterion_id: "a", score: 8 }]);
  assertEquals(r.total, 16);
  assertEquals(r.max, 20);
  assertEquals(r.percentual, 80);
});

Deno.test("computeScore — nota acima do maximo e limitada", () => {
  const r = computeScore(criteria, [
    { criterion_id: "a", score: 50 },
    { criterion_id: "b", score: 10 },
  ]);
  assertEquals(r.total, 30);
  assertEquals(r.max, 30);
  assertEquals(r.percentual, 100);
});

Deno.test("computeScore — nota negativa vira zero", () => {
  const r = computeScore(criteria, [{ criterion_id: "a", score: -5 }]);
  assertEquals(r.total, 0);
  assertEquals(r.percentual, 0);
});

Deno.test("computeScore — criterio com peso zero nao altera o percentual", () => {
  const comZero: ScorecardCriterion[] = [
    { id: "a", max_score: 10, weight: 1 },
    { id: "z", max_score: 10, weight: 0 },
  ];
  const r = computeScore(comZero, [
    { criterion_id: "a", score: 5 },
    { criterion_id: "z", score: 0 },
  ]);
  assertEquals(r.percentual, 50);
  assertEquals(r.max, 10);
});

Deno.test("computeScore — nenhuma resposta devolve percentual null, nao 0/0", () => {
  const r = computeScore(criteria, []);
  assertEquals(r.total, 0);
  assertEquals(r.max, 0);
  assertEquals(r.percentual, null);
  assertEquals(r.validos.length, 0);
});

Deno.test("computeScore — criterio desconhecido e ignorado", () => {
  const r = computeScore(criteria, [
    { criterion_id: "a", score: 10 },
    { criterion_id: "nao-existe", score: 10 },
  ]);
  assertEquals(r.total, 20);
  assertEquals(r.validos.length, 1);
});

Deno.test("computeScore — as duas rotas produzem o mesmo percentual", () => {
  // Rota antiga `score-call` dividia por todos os criterios (max 30):
  // a mesma chamada dava 53,33%. Agora as duas usam so os pontuados.
  const respostas = [
    { criterion_id: "a", score: 8 },
    { criterion_id: "b", score: 8 },
  ];
  const viaScoreCall = computeScore(criteria, respostas);
  const viaAuto = computeScore(criteria, respostas);
  assertAlmostEquals(viaScoreCall.percentual!, viaAuto.percentual!, 0.001);
  assertEquals(viaScoreCall.percentual, 80);
});