// E196: a medicao dos troncos escreve em `voip_trunks` e dispara o failover com
// chave de servico. O chamador de cron continua entrando pelo segredo do Vault;
// quem chama de fora so entra sendo admin, conferido por `requireRole`.
// Nada toca banco nem rede: o backend e falso (comBackendFalso).

import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import { handler } from "../index.ts";

const SERVICE = "service-role-obviamente-falsa";
Deno.env.set("SUPABASE_URL", "https://test.invalid");
Deno.env.set("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", SERVICE);

function pedido(token: string, comBearer = true): Request {
  return new Request("https://test.invalid/functions/v1/voip-trunks-healthcheck", {
    method: "POST",
    headers: comBearer ? { Authorization: `Bearer ${token}` } : {},
  });
}

function chamar(papel: string | null, token = "jwt-de-teste", comBearer = true): Promise<Response> {
  return comBackendFalso(
    {
      usuario: { id: "u-teste-1", email: "chamador@exemplo.com" },
      rpc: {
        get_user_role: { body: papel },
        token_cron_valido: { body: false },
      },
      tabelas: { voip_trunks: { body: [] } },
      insercoes: {},
    } as never,
    () => handler(pedido(token, comBearer)),
  );
}

Deno.test("voip-trunks-healthcheck: sem Bearer responde 401", async () => {
  assertEquals((await chamar("admin", "jwt-de-teste", false)).status, 401);
});

Deno.test("voip-trunks-healthcheck: quem nao e admin nem cron recebe 403", async () => {
  for (const papel of [null, "agent", "supervisor", "viewer"]) {
    const res = await chamar(papel);
    assertEquals(res.status, 403, `papel ${papel} deveria ser recusado`);
    assertEquals((await res.json()).code, "FORBIDDEN");
  }
});

Deno.test("voip-trunks-healthcheck: admin mede os troncos", async () => {
  const res = await chamar("admin");
  assertEquals(res.status, 200);
  assertEquals((await res.json()).checked, 0);
});

Deno.test("voip-trunks-healthcheck: o dono do segredo de servico continua entrando", async () => {
  const res = await chamar(null, SERVICE);
  assertEquals(res.status, 200);
});
