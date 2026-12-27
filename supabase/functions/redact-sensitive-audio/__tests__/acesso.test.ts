// A busca de dado sensivel so olha a transcricao que quem pede enxerga.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { chamar } from "../../_shared/__tests__/banco-por-acesso.ts";

const LIGACAO = "11111111-1111-4111-8111-111111111111";
const funcao = () => import("../index.ts");
const linhas = { call_transcriptions: [{ id: "t1", speaker: "x", text: "meu cpf e 529.982.247-25", start_time: 0, end_time: 1 }] };

Deno.test("transcricao que a pessoa nao enxerga: resposta igual a de ligacao sem texto, e nada gravado", async () => {
  const r = await chamar(funcao, { corpo: { callSessionId: LIGACAO }, linhas, enxerga: false });
  assertEquals([r.status, r.corpo.matches, r.corpo.message], [200, 0, "Sem transcrição"]);
  assertEquals(r.gravacoes, []);
});

Deno.test("quem enxerga continua recebendo a contagem, com registro", async () => {
  const r = await chamar(funcao, { corpo: { callSessionId: LIGACAO }, linhas, enxerga: true });
  assertEquals([r.status, r.corpo.matches > 0], [200, true]);
  assertEquals(r.gravacoes, ["redaction_log"]);
});
