// E196: verificar voz le a biometria com chave de servico. Antes bastava estar
// logado; agora so o dono (user_id/agent_id do corpo) ou um papel de gestao passa.
// Nada toca banco nem rede: o backend e falso (comBackendFalso).

import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import { handler } from "../handler.ts";

function semear(nome: string, valor: string) {
  Deno.env.set(nome, valor);
}

semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/verify-voice";
const VETOR = Array.from({ length: 16 }, (_, i) => (i % 7) / 10 + 0.1);

const TABELAS = {
  voice_prints: {
    body: { id: "vp-1", embedding: VETOR, confidence_baseline: 0.85, sample_count: 3 },
  },
};

function post(campos: { user_id?: string; agent_id?: string }, comBearer = true): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(comBearer ? { Authorization: "Bearer jwt-de-teste" } : {}),
    },
    body: JSON.stringify({ embedding: VETOR, ...campos }),
  });
}

function chamar(papel: string | null, campos: { user_id?: string; agent_id?: string }, comBearer = true): Promise<Response> {
  return comBackendFalso(
    {
      usuario: { id: "u-teste-1", email: "chamador@exemplo.com" },
      tabelas: TABELAS,
      rpc: { get_user_role: { body: papel } },
    },
    () => handler(post(campos, comBearer)),
  );
}

Deno.test("verify-voice: sem Bearer responde 401", async () => {
  const res = await chamar("admin", { user_id: "u-de-outra-pessoa" }, false);
  assertEquals(res.status, 401);
});

Deno.test("verify-voice: usuario comum nao verifica voz de outro (403)", async () => {
  for (const papel of [null, "agent", "viewer"]) {
    for (const campos of [{ user_id: "u-de-outra-pessoa" }, { agent_id: "ag-de-outro" }] as Record<string, string>[]) {
      const res = await chamar(papel, campos);
      assertEquals(res.status, 403, `papel ${papel} com ${JSON.stringify(campos)} deveria ser recusado`);
      assertEquals((await res.json()).code, "FORBIDDEN");
    }
  }
});

Deno.test("verify-voice: usuario comum verifica a propria voz", async () => {
  for (const campos of [{ user_id: "u-teste-1" }, { agent_id: "u-teste-1" }] as Record<string, string>[]) {
    const res = await chamar("agent", campos);
    assertEquals(res.status, 200, `${JSON.stringify(campos)} deveria entrar`);
  }
});

Deno.test("verify-voice: papel de gestao verifica voz de qualquer usuario", async () => {
  for (const papel of ["admin", "supervisor"]) {
    const res = await chamar(papel, { user_id: "u-de-outra-pessoa" });
    assertEquals(res.status, 200, `papel ${papel} deveria entrar`);
  }
});
