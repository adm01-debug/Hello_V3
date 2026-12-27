// A avaliacao so usa a ligacao, a transcricao e o resumo que quem pede enxerga.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { chamar } from "../../_shared/__tests__/banco-por-acesso.ts";

const LIGACAO = "11111111-1111-4111-8111-111111111111";
const funcao = () => import("../index.ts");
const MODELO = "22222222-2222-4222-8222-222222222222";
const corpo = { callSessionId: LIGACAO, templateId: MODELO };
const linhas = {
  call_sessions: [{ id: LIGACAO, agent_name: "Ana" }],
  scorecard_criteria: [{ id: "c1", label: "Saudacao", max_score: 10, weight: 1, description: "" }],
  call_transcripts_searchable: [{ full_text: "conteudo reservado" }],
  call_summaries: [{ summary: "resumo reservado" }],
};
const ia = { choices: [{ message: { content: JSON.stringify({ responses: [{ criterion_id: "c1", score: 8 }], feedback: "ok" }) } }] };

Deno.test("ligacao que a pessoa nao enxerga: 404, nada vai para a IA nem e gravado", async () => {
  const r = await chamar(funcao, { corpo, linhas, enxerga: false, ia });
  assertEquals(r.status, 404);
  assertEquals([r.enviadoParaIa, r.gravacoes], [[], []]);
});

Deno.test("quem enxerga continua avaliando com o texto e o resumo", async () => {
  const r = await chamar(funcao, { corpo, linhas, enxerga: true, ia });
  assertEquals(r.status, 200);
  assertEquals(["conteudo reservado", "resumo reservado"].every((t) => r.enviadoParaIa[0].includes(t)), true);
  assertEquals(r.gravacoes, ["call_scorecards", "scorecard_responses"]);
});
