// O resumo so nasce da ligacao e da transcricao que quem pede enxerga.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { chamar } from "../../_shared/__tests__/banco-por-acesso.ts";

const LIGACAO = "11111111-1111-4111-8111-111111111111";
const funcao = () => import("../index.ts");
const linhas = {
  call_sessions: [{ id: LIGACAO, caller_name: "Cliente", agent_name: "Ana", duration_seconds: 30 }],
  call_transcriptions: [{ speaker: "agent", text: "conteudo reservado", start_time: 0 }],
};
const ia = { choices: [{ message: { tool_calls: [{ function: { arguments: JSON.stringify({ summary: "resumo" }) } }] } }] };

Deno.test("ligacao que a pessoa nao enxerga: 404, nada vai para a IA nem e gravado", async () => {
  const r = await chamar(funcao, { corpo: { callSessionId: LIGACAO }, linhas, enxerga: false, ia });
  assertEquals([r.status, r.corpo.code], [404, "NOT_FOUND"]);
  assertEquals([r.enviadoParaIa, r.gravacoes], [[], []]);
});

Deno.test("resumo que ja existe tambem nao e confirmado a quem nao enxerga a ligacao", async () => {
  const pronto = { ...linhas, meeting_summaries: [{ id: "m1", status: "completed" }] };
  const r = await chamar(funcao, { corpo: { callSessionId: LIGACAO }, linhas: pronto, enxerga: false, ia });
  assertEquals([r.status, r.texto.includes("m1")], [404, false]);
});

Deno.test("quem enxerga a ligacao continua recebendo o resumo", async () => {
  const r = await chamar(funcao, { corpo: { callSessionId: LIGACAO }, linhas, enxerga: true, ia });
  assertEquals([r.status, r.corpo.success], [200, true]);
  assertEquals(r.enviadoParaIa[0].includes("conteudo reservado"), true);
});

Deno.test("publicada antes da migration: recusa, sem enviar nem gravar nada", async () => {
  const r = await chamar(funcao, { corpo: { callSessionId: LIGACAO }, linhas, enxerga: true, semRegra: true, ia });
  assertEquals([r.status, r.texto.includes("reservado")], [500, false]);
  assertEquals([r.enviadoParaIa, r.gravacoes], [[], []]);
});
