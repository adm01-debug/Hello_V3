// O texto do fax so e extraido para quem enxerga o fax e o arquivo.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { chamar } from "../../_shared/__tests__/banco-por-acesso.ts";

const LIGACAO = "11111111-1111-4111-8111-111111111111";
const funcao = () => import("../index.ts");
const corpo = { fax_id: LIGACAO };
const linhas = { virtual_fax: [{ id: LIGACAO, file_path: "fax/a.pdf", subject: "x" }] };
const ia = { choices: [{ message: { content: "texto do fax" } }] };

Deno.test("fax que a pessoa nao enxerga: 404, nada vai para a IA nem e gravado", async () => {
  const r = await chamar(funcao, { corpo, linhas, enxerga: false, ia });
  assertEquals([r.status, r.corpo.code], [404, "NOT_FOUND"]);
  assertEquals([r.enviadoParaIa, r.gravacoes], [[], []]);
});

Deno.test("quem enxerga continua extraindo o texto", async () => {
  const r = await chamar(funcao, { corpo, linhas, enxerga: true, ia });
  assertEquals([r.status, r.corpo.chars], [200, 12]);
  assertEquals(r.gravacoes, ["virtual_fax"]);
});
