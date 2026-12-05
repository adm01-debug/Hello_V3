import { assertEquals, assert } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { computeWeightedTotal } from "./index.ts";

const criteria = [
  { id: "a", max_score: 10, weight: 2 },
  { id: "b", max_score: 5, weight: 1 },
];

// A-029: a IA pode devolver nota acima do max_score do critério; o total
// exibido não pode passar de 100% (mesma regra de auto-scorecard/index.ts).
Deno.test("computeWeightedTotal — limita a nota ao max_score do critério", () => {
  const { total, max } = computeWeightedTotal(
    [{ criterion_id: "a", score: 100 }, { criterion_id: "b", score: 5 }],
    criteria,
  );
  assertEquals(total, 25); // 10*2 + 5*1, não 100*2 + 5*1
  assertEquals(max, 25);
  assert(total <= max, `total ${total} não pode passar de max ${max}`);
});

Deno.test("computeWeightedTotal — nota negativa vira zero", () => {
  const { total } = computeWeightedTotal([{ criterion_id: "a", score: -5 }], criteria);
  assertEquals(total, 0);
});

Deno.test("computeWeightedTotal — soma ponderada normal", () => {
  const { total, max } = computeWeightedTotal(
    [{ criterion_id: "a", score: 8 }, { criterion_id: "b", score: 3 }],
    criteria,
  );
  assertEquals(total, 19); // 8*2 + 3*1
  assertEquals(max, 25);
});

Deno.test("computeWeightedTotal — critério desconhecido é ignorado", () => {
  const { total } = computeWeightedTotal([{ criterion_id: "zzz", score: 999 }], criteria);
  assertEquals(total, 0);
});

// Etapa 107: o denominador passou a ser o maximo dos criterios EFETIVAMENTE
// pontuados (`_shared/scorecard.ts`). Antes `score-call` dividia pelo maximo de
// TODOS os criterios do template e `auto-scorecard` so pelos pontuados: a mesma
// chamada recebia percentuais diferentes conforme a rota, e um criterio que o
// avaliador nao pode julgar baixava injustamente a nota do agente.
Deno.test("computeWeightedTotal — denominador e o maximo dos criterios pontuados", () => {
  const { max } = computeWeightedTotal([{ criterion_id: "a", score: 10 }], criteria);
  assertEquals(max, 20); // 10*2, so o criterio respondido
  const vazio = computeWeightedTotal([], criteria);
  assertEquals(vazio.max, 0);
  assertEquals(vazio.total, 0);
});