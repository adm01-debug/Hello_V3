import { assertEquals, assert } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { computeScorecard } from "../_shared/scorecard.ts";

const criteria = [
  { id: "a", max_score: 10, weight: 2 },
  { id: "b", max_score: 5, weight: 1 },
];

// A-029: a IA pode devolver nota acima do max_score do critério; o total
// exibido não pode passar de 100% (mesma rubrica de auto-scorecard).
Deno.test("score-call — limita a nota ao max_score do critério", () => {
  const { total, max } = computeScorecard(
    [{ criterion_id: "a", score: 100 }, { criterion_id: "b", score: 5 }],
    criteria,
  );
  assertEquals(total, 25); // 10*2 + 5*1, não 100*2 + 5*1
  assertEquals(max, 25);
  assert(total <= max, `total ${total} não pode passar de max ${max}`);
});

Deno.test("score-call — nota negativa vira zero", () => {
  const { total } = computeScorecard([{ criterion_id: "a", score: -5 }], criteria);
  assertEquals(total, 0);
});

Deno.test("score-call — soma ponderada normal", () => {
  const { total, max } = computeScorecard(
    [{ criterion_id: "a", score: 8 }, { criterion_id: "b", score: 3 }],
    criteria,
  );
  assertEquals(total, 19); // 8*2 + 3*1
  assertEquals(max, 25);
});

Deno.test("score-call — critério desconhecido é ignorado", () => {
  const { total } = computeScorecard([{ criterion_id: "zzz", score: 999 }], criteria);
  assertEquals(total, 0);
});

// Etapa 107: o denominador é a soma dos critérios PONTUADOS, não de todos.
// Antes desta etapa, uma resposta só dava 19/25 = 76% mesmo com as duas notas
// máximas; agora dá 100%.
Deno.test("score-call — critério sem resposta não entra no denominador", () => {
  const { max, percent } = computeScorecard([{ criterion_id: "a", score: 10 }], criteria);
  assertEquals(max, 20); // 10*2, sem o "b"
  assertEquals(percent, 100);
});
