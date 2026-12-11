// Testes Deno para edge function approve-password-reset.
// As regras de estado do pedido vivem em ../regra.ts e sao as mesmas que o
// handler usa; o resto e smoke contra o Supabase local.

import { assertEquals, assert } from "https://deno.land/std@0.224.0/assert/mod.ts";

import { decidirPedido, marcarExpirado, resolverSiteUrl, urlResetSenha } from "../regra.ts";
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

const SEM_LOCAL = !(await edgeServida("approve-password-reset"));
const FN_URL = "http://localhost:54321/functions/v1/approve-password-reset";
const AGORA = new Date("2026-12-09T12:00:00.000Z");

Deno.test({
  name: "approve-password-reset: CORS preflight responde",
  ignore: SEM_LOCAL,
  fn: async () => {
    const res = await fetch(FN_URL, { method: "OPTIONS", headers: { Origin: "https://lovable.dev" } });
    assert([200, 204].includes(res.status));
    await res.text();
  },
});

Deno.test({
  name: "approve-password-reset: sem Authorization devolve 401",
  ignore: SEM_LOCAL,
  fn: async () => {
    const res = await fetch(FN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId: "00000000-0000-0000-0000-000000000000", action: "approve" }),
    });
    assertEquals(res.status, 401);
    const body = await res.json();
    assertEquals(body.code, "UNAUTHORIZED");
  },
});

Deno.test({
  name: "approve-password-reset: JWT invalido devolve 401",
  ignore: SEM_LOCAL,
  fn: async () => {
    const res = await fetch(FN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer invalid.token" },
      body: JSON.stringify({ requestId: "00000000-0000-0000-0000-000000000000", action: "approve" }),
    });
    assertEquals(res.status, 401);
    await res.text();
  },
});

Deno.test("approve-password-reset: pedido inexistente", () => {
  assertEquals(decidirPedido(null, AGORA), "nao_encontrado");
  assertEquals(decidirPedido(undefined, AGORA), "nao_encontrado");
});

Deno.test("approve-password-reset: pedido pendente dentro do prazo e aprovavel", () => {
  assertEquals(
    decidirPedido({ status: "pending", expires_at: "2026-12-10T12:00:00.000Z" }, AGORA),
    "aprovar",
  );
});

Deno.test("approve-password-reset: pedido ja aprovado nao e reaprovado", () => {
  assertEquals(decidirPedido({ status: "approved", expires_at: "2026-12-10T00:00:00.000Z" }, AGORA), "ja_processado");
  assertEquals(decidirPedido({ status: "expired", expires_at: "2026-12-10T00:00:00.000Z" }, AGORA), "ja_processado");
});

Deno.test("approve-password-reset: pedido vencido e recusado e marcado como expirado", () => {
  const acao = decidirPedido({ status: "pending", expires_at: "2026-12-09T11:59:59.000Z" }, AGORA);
  assertEquals(acao, "expirado");
  assertEquals(marcarExpirado(acao), true);
  assertEquals(marcarExpirado("aprovar"), false);
});

Deno.test("approve-password-reset: vencimento ilegivel segue para aprovacao", () => {
  assertEquals(decidirPedido({ status: "pending", expires_at: null }, AGORA), "aprovar");
  assertEquals(decidirPedido({ status: "pending" }, AGORA), "aprovar");
});

// O link de recuperacao apontava para `*.lovable.app` (dominio da plataforma de
// origem) porque era derivado de SUPABASE_URL. A producao e o dominio da Vercel.
Deno.test("approve-password-reset: sem APP_SITE_URL o link vai para a producao", () => {
  assertEquals(resolverSiteUrl(() => undefined), "https://hello-v3.vercel.app");
  assertEquals(resolverSiteUrl(() => ""), "https://hello-v3.vercel.app");
  assertEquals(resolverSiteUrl(() => "   "), "https://hello-v3.vercel.app");
});

Deno.test("approve-password-reset: APP_SITE_URL declarado vence e perde a barra final", () => {
  assertEquals(resolverSiteUrl(() => "https://app.exemplo.com.br"), "https://app.exemplo.com.br");
  assertEquals(resolverSiteUrl(() => "https://app.exemplo.com.br/"), "https://app.exemplo.com.br");
});

Deno.test("approve-password-reset: o link nunca cai em dominio lovable.app", () => {
  const url = urlResetSenha(resolverSiteUrl(() => undefined));
  assert(!url.includes("lovable.app"));
  assertEquals(url, "https://hello-v3.vercel.app/reset-password");
});