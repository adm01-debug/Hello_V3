// E196: a funcao usa chave de servico depois de `requireUser`; antes so o
// `getUser` manual conferia o token e nenhum papel era exigido. Aqui se prova
// que sem token nao passa (401) e que qualquer papel logado passa.
// Nada toca banco nem rede: o backend e falso (comBackendFalso).

import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import { handler } from "../handler.ts";

Deno.env.set("SUPABASE_URL", "https://test.invalid");
Deno.env.set("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");

function pedido(comBearer = true): Request {
  return new Request("https://test.invalid/functions/v1/compute-deal-health", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(comBearer ? { Authorization: "Bearer jwt-de-teste" } : {}),
    },
    body: JSON.stringify({ dealId: "deal-1" }),
  });
}

function chamar(comBearer = true, papel = "agent"): Promise<Response> {
  return comBackendFalso(
    { usuario: { id: "u-teste-1", email: "chamador@exemplo.com" }, rpc: { get_user_role: { body: papel } } },
    () => handler(pedido(comBearer)),
  );
}

Deno.test("compute-deal-health: sem Bearer responde 401", async () => {
  assertEquals((await chamar(false)).status, 401);
});

Deno.test("compute-deal-health: token invalido responde 401", async () => {
  const res = await comBackendFalso(
    { falhas: [{ contem: "/auth/v1/user", status: 401 }] },
    () => handler(pedido()),
  );
  assertEquals(res.status, 401);
});

Deno.test("compute-deal-health: usuario logado passa da conferencia de acesso", async () => {
  const res = await chamar();
  assertEquals(res.status === 401, false, "usuario logado nao pode ser recusado");
});
