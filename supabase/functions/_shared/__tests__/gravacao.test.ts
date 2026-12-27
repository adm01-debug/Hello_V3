import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { arquivoDaGravacao, caminhoValido } from "../gravacao.ts";

const L = "11111111-1111-4111-8111-111111111111";

Deno.test("caminhoValido: so nome simples, na raiz ou na pasta de uma ligacao", () => {
  for (const c of [`recordings/${L}/recording_1.webm`, "recordings/recording_1.webm", "bitrix/2025/08/101.mp3"]) {
    assertEquals([c, caminhoValido(c)], [c, true]);
  }
  for (const c of [
    `recordings/${L}/../${L}/a.webm`, `recordings/${L}/../../bitrix/2025/08/101.mp3`, "recordings/../bitrix/2025/08/1.mp3",
    `recordings/${L}/%2e%2e/a.webm`, `recordings//${L}/a.webm`, `recordings/${L}//a.webm`, `recordings/./${L}/a.webm`,
    `recordings/${L}/a.webm?x=1`, `recordings/${L}/a.webm#x`, `recordings/${L}/a..webm`, `recordings/${L}/.a`, `recordings/${L}/a.`,
    `recordings/${L}/a\n`, `recordings/${L}/a\\b`, `recordings/outra-pasta/a.webm`, `recordings/${L}/sub/a.webm`,
    "bitrix/2025/08/../09/1.mp3", "bitrix/2025/08/a.mp3", "/recordings/a.webm", "outro/a.webm", "", null, undefined, 1,
  ]) assertEquals([c, caminhoValido(c)], [c, false]);
});

Deno.test("arquivoDaGravacao: caminho estranho vindo do banco e tratado como sem arquivo", async () => {
  // deno-lint-ignore no-explicit-any
  const banco = (data: unknown, error: unknown = null) => ({ rpc: () => Promise.resolve({ data, error }) }) as any;
  assertEquals(await arquivoDaGravacao(banco(null), L), null);
  assertEquals(await arquivoDaGravacao(banco({ caminho: null }), L), { caminho: null, ligacaoId: null });
  assertEquals(await arquivoDaGravacao(banco({ caminho: "recordings/../bitrix/2025/08/1.mp3" }), L), { caminho: null, ligacaoId: null });
  assertEquals(await arquivoDaGravacao(banco({ caminho: "recordings/a.webm", call_session_id: L }), L), { caminho: "recordings/a.webm", ligacaoId: L });
  let falhou = false;
  try { await arquivoDaGravacao(banco(null, new Error("banco fora")), L); } catch { falhou = true; }
  assertEquals(falhou, true);
});
