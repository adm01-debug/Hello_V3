// E196: cadastrar voz mexe em biometria com chave de servico. Antes bastava estar
// logado; agora so o dono (user_id do corpo) ou um papel de gestao passa.
// Nada toca banco nem rede: o backend e falso (comBackendFalso).

import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import { handler } from "../handler.ts";

function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
}

semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/enroll-voice";
const VETOR = [0.11, 0.12, 0.13, 0.14, 0.15, 0.16, 0.17, 0.18];

function post(user_id?: string, comBearer = true): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(comBearer ? { Authorization: "Bearer jwt-de-teste" } : {}),
    },
    body: JSON.stringify(user_id === undefined ? { embedding: VETOR } : { embedding: VETOR, user_id }),
  });
}

function chamar(papel: string | null, user_id?: string, comBearer = true): Promise<Response> {
  return comBackendFalso(
    {
      usuario: { id: "u-teste-1", email: "chamador@exemplo.com" },
      rpc: { get_user_role: { body: papel } },
      insercoes: { voice_prints: { id: "vp-1" } },
    },
    () => handler(post(user_id, comBearer)),
  );
}

Deno.test("enroll-voice: sem Bearer responde 401", async () => {
  const res = await chamar("admin", undefined, false);
  assertEquals(res.status, 401);
});

Deno.test("enroll-voice: usuario comum nao cadastra voz de outro (403)", async () => {
  for (const papel of [null, "agent", "viewer"]) {
    const res = await chamar(papel, "u-de-outra-pessoa");
    assertEquals(res.status, 403, `papel ${papel} deveria ser recusado`);
    assertEquals((await res.json()).code, "FORBIDDEN");
  }
});

Deno.test("enroll-voice: usuario comum cadastra a propria voz", async () => {
  const res = await chamar("agent", "u-teste-1");
  assertEquals(res.status, 200);
  assertEquals((await res.json()).success, true);
});

Deno.test("enroll-voice: papel de gestao cadastra voz de qualquer usuario", async () => {
  for (const papel of ["admin", "supervisor"]) {
    const res = await chamar(papel, "u-de-outra-pessoa");
    assertEquals(res.status, 200, `papel ${papel} deveria entrar`);
  }
});
