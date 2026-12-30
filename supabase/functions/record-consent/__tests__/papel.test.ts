// E196: o record-consent grava prova legal com chave de servico. Antes bastava
// estar logado; agora o papel tem que vir de get_user_role (requireRole).
// Nada toca banco nem rede: o backend e falso (comBackendFalso).

import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import { handler } from "../handler.ts";

function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/record-consent";
const CORPO = { channel: "sms", consent_type: "marketing", contact_id: "c-1" };

function post(comBearer = true): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(comBearer ? { Authorization: "Bearer jwt-de-teste" } : {}),
    },
    body: JSON.stringify(CORPO),
  });
}

function chamar(papel: string | null, comBearer = true): Promise<Response> {
  return comBackendFalso(
    {
      rpc: { get_user_role: { body: papel } },
      tabelas: { user_profiles: { body: { email: "quem@exemplo.com" } } },
      insercoes: { consent_records: { id: "cons-1" } },
    },
    () => handler(post(comBearer)),
  );
}

Deno.test("record-consent: sem Bearer responde 401", async () => {
  const res = await chamar("admin", false);
  assertEquals(res.status, 401);
});

Deno.test("record-consent: usuario sem papel de gestao nao grava (403)", async () => {
  for (const papel of [null, "agent", "viewer"]) {
    const res = await chamar(papel);
    assertEquals(res.status, 403, `papel ${papel} deveria ser recusado`);
    assertEquals((await res.json()).code, "FORBIDDEN");
  }
});

Deno.test("record-consent: admin e supervisor passam da checagem de papel", async () => {
  for (const papel of ["admin", "supervisor"]) {
    const res = await chamar(papel);
    assertEquals(res.status, 200, `papel ${papel} deveria passar da checagem`);
  }
});
