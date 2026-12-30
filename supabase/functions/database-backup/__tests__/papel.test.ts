// E196: o backup le contagens e grava auditoria com chave de servico; antes so
// olhava `user_roles` direto. Agora so admin passa, conferido por `requireRole`.
// Nada toca banco nem rede: o backend e falso (comBackendFalso).

import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import { handler } from "../handler.ts";

Deno.env.set("SUPABASE_URL", "https://test.invalid");
Deno.env.set("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");

function pedido(comBearer = true): Request {
  return new Request("https://test.invalid/functions/v1/database-backup", {
    method: "POST",
    headers: comBearer ? { Authorization: "Bearer jwt-de-teste" } : {},
  });
}

function chamar(papel: string | null, comBearer = true): Promise<Response> {
  return comBackendFalso(
    {
      usuario: { id: "u-teste-1", email: "chamador@exemplo.com" },
      rpc: { get_user_role: { body: papel } },
      tabelas: { agents: { body: [{ id: 1 }] }, audit_logs: { body: [] } },
    },
    () => handler(pedido(comBearer)),
  );
}

Deno.test("database-backup: sem Bearer responde 401", async () => {
  assertEquals((await chamar("admin", false)).status, 401);
});

Deno.test("database-backup: quem nao e admin recebe 403", async () => {
  for (const papel of [null, "agent", "supervisor", "viewer"]) {
    const res = await chamar(papel);
    assertEquals(res.status, 403, `papel ${papel} deveria ser recusado`);
    assertEquals((await res.json()).code, "FORBIDDEN");
  }
});

Deno.test("database-backup: admin roda e a auditoria leva quem chamou", async () => {
  const res = await chamar("admin");
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.success, true);
  assertEquals(corpo.backup.triggered_by, "chamador@exemplo.com");
});

Deno.test("database-backup: papel ilegivel no banco falha fechado (500)", async () => {
  const res = await comBackendFalso(
    {
      usuario: { id: "u-teste-1", email: "chamador@exemplo.com" },
      rpc: { get_user_role: { status: 500, body: { message: "boom" } } },
    },
    () => handler(pedido()),
  );
  assertEquals(res.status, 500);
});
