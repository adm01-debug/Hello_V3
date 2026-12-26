// Testes Deno para edge function request-password-reset.
// `normalizarEmail` e a constante de resposta generica sao as regras reais do
// handler; o resto e smoke contra o Supabase local.

import { assertEquals, assert } from "https://deno.land/std@0.224.0/assert/mod.ts";

import { normalizarEmail, RESPOSTA_GENERICA, TAMANHO_MAXIMO_EMAIL } from "../email.ts";
import { edgeLocalDisponivel } from "../../_shared/__tests__/local-supabase.ts";

/** O Kong do stack local responde 503/502 para edge que ele nao tem: nao e "disponivel". */
async function edgeServida(slug: string): Promise<boolean> {
  if (!(await edgeLocalDisponivel(slug))) return false;
  try {
    const res = await fetch(`http://localhost:54321/functions/v1/${slug}`, {
      method: "OPTIONS",
      signal: AbortSignal.timeout(2000),
    });
    return res.status !== 502 && res.status !== 503;
  } catch {
    return false;
  }
}

const SEM_LOCAL = !(await edgeServida("request-password-reset"));
const FN_URL = "http://localhost:54321/functions/v1/request-password-reset";

Deno.test({
  name: "request-password-reset: CORS preflight responde",
  ignore: SEM_LOCAL,
  fn: async () => {
    const res = await fetch(FN_URL, { method: "OPTIONS", headers: { Origin: "https://lovable.dev" } });
    assert([200, 204].includes(res.status));
    await res.text();
  },
});

Deno.test({
  name: "request-password-reset: email ausente devolve 400",
  ignore: SEM_LOCAL,
  fn: async () => {
    const res = await fetch(FN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    assertEquals(res.status, 400);
    await res.text();
  },
});

Deno.test({
  name: "request-password-reset: email desconhecido devolve a mesma resposta generica",
  ignore: SEM_LOCAL,
  fn: async () => {
    const res = await fetch(FN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "ninguem-existe@exemplo.invalid" }),
    });
    assertEquals(res.status, 200);
    assertEquals(await res.json(), RESPOSTA_GENERICA);
  },
});

Deno.test("request-password-reset: normaliza caixa e espacos", () => {
  assertEquals(normalizarEmail("  Joaquim.Ataides@Exemplo.COM "), "joaquim.ataides@exemplo.com");
});

Deno.test("request-password-reset: recusa valor vazio ou que nao e string", () => {
  assertEquals(normalizarEmail(""), null);
  assertEquals(normalizarEmail(undefined), null);
  assertEquals(normalizarEmail(null), null);
  assertEquals(normalizarEmail(42), null);
  assertEquals(normalizarEmail({ email: "a@b.c" }), null);
  assertEquals(normalizarEmail(["a@b.c"]), null);
});

Deno.test("request-password-reset: recusa email acima do limite", () => {
  const noLimite = `${"a".repeat(TAMANHO_MAXIMO_EMAIL - 2)}@x`;
  assertEquals(noLimite.length, TAMANHO_MAXIMO_EMAIL);
  assertEquals(normalizarEmail(noLimite), noLimite);

  const acima = `${noLimite}a`;
  assertEquals(acima.length, TAMANHO_MAXIMO_EMAIL + 1);
  assertEquals(normalizarEmail(acima), null);
});

Deno.test("request-password-reset: resposta generica nao revela existencia da conta", () => {
  assert(RESPOSTA_GENERICA.success);
  assert(!/senha|criada|criado|enviado agora/i.test(RESPOSTA_GENERICA.message));
});

Deno.test({
  name: "request-password-reset: corpo ausente, nao-JSON ou sem email nao vira 500",
  ignore: SEM_LOCAL,
  fn: async () => {
    // Desde o contrato unico (_shared/contract.ts): corpo que nem e JSON = 400
    // INVALID_JSON; corpo JSON reprovado pelo schema = 422 VALIDATION_ERROR.
    for (const [init, esperado] of [
      [{ method: "POST", headers: { "Content-Type": "application/json" } }, 400],
      [{ method: "POST", headers: { "Content-Type": "application/json" }, body: "{nao e json" }, 400],
      [{ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) }, 422],
    ] as const) {
      const res = await fetch(FN_URL, init);
      await res.text();
      assertEquals(res.status, esperado);
    }
  },
});
