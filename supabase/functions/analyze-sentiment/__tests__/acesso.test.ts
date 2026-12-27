// O sentimento so vai para o resumo de uma ligacao que quem pede pode ouvir.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { chamar } from "../../_shared/__tests__/banco-por-acesso.ts";

const LIGACAO = "11111111-1111-4111-8111-111111111111";
const funcao = () => import("../index.ts");
const ia = { choices: [{ message: { content: JSON.stringify({ overall_sentiment: "positive", customer_satisfaction_estimate: 9 }) } }] };
const corpo = { transcription: "texto", callSessionId: LIGACAO };

Deno.test("ligacao de outra pessoa: 404, sem gastar IA nem mudar o resumo dela", async () => {
  const r = await chamar(funcao, { corpo, linhas: {}, enxerga: false, ia });
  assertEquals([r.status, r.corpo.code], [404, "NOT_FOUND"]);
  assertEquals([r.enviadoParaIa, r.gravacoes], [[], []]);
});

Deno.test("quem pode ouvir recebe a analise e o resumo e guardado", async () => {
  const r = await chamar(funcao, { corpo, linhas: {}, enxerga: true, ia });
  assertEquals([r.status, r.corpo.overall_sentiment], [200, "positive"]);
  assertEquals(r.gravacoes, ["call_summaries"]);
});

Deno.test("texto sem ligacao continua sendo analisado, sem guardar nada", async () => {
  const r = await chamar(funcao, { corpo: { transcription: "texto" }, linhas: {}, enxerga: false, ia });
  assertEquals([r.status, r.gravacoes], [200, []]);
});
