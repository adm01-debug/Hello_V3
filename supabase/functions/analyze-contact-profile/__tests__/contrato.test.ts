// Contrato de corpo da edge analyze-contact-profile.
//
// Antes desta etapa a edge respondia `400 { code: "BAD_REQUEST", details }` com um
// formato so dela, e corpo que nem era JSON virava 500 (o `await req.json()` cru
// estourava no catch generico). Agora toda falha de validacao de corpo sai no
// formato unico (`422 VALIDATION_ERROR` / `400 INVALID_JSON`).
//
// Cobre o SCHEMA e o HANDLER: so o schema deixaria passar a fiacao errada
// (validacao removida do handler, ou 400 antigo mantido). Nada toca banco nem
// rede: `comBackendFalso` troca o `fetch` global.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { AnalyzeContactProfileBodySchema } from "../schema.ts";
import { handler } from "../handler.ts";

/** Isola o ambiente: o valor semeado volta ao original no unload. */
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
semear("DEEPSEEK_API_KEY", "chave-de-teste");

const URL_FN = "https://test.invalid/functions/v1/analyze-contact-profile";
const CONTACT_ID = "3f2504e0-4f89-11d3-9a0c-0305e82c3301";

/** Contato e historico suficientes para o caminho feliz chegar ao 200. */
const CENARIO = {
  tabelas: {
    contacts: { body: { id: CONTACT_ID, name: "Fulano", company: "Acme", position: null, notes: null } },
    contact_interactions: { body: [{ interaction_type: "call", direction: "in", summary: "ok", sentiment: "positivo", topics: [], duration_seconds: 10, created_at: "2026-01-01T00:00:00Z" }] },
  },
};

function post(corpo: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer token-de-teste",
    },
    body: typeof corpo === "string" ? corpo : JSON.stringify(corpo),
  });
}

/** Roda o handler com Supabase falso (a RPC de rate limit libera por padrao). */
function chamar(corpo: unknown): Promise<Response> {
  return comBackendFalso(CENARIO, () => handler(post(corpo)));
}

/** Consistencia do formato unico: code, message e todo item de fields preenchido. */
// deno-lint-ignore no-explicit-any
function assertFormatoUnico(corpo: any) {
  assertEquals(corpo.code, VALIDATION_ERROR_CODE);
  assertEquals(corpo.message, VALIDATION_ERROR_MESSAGE);
  assert(Array.isArray(corpo.fields), "fields precisa ser lista");
  assert(corpo.fields.length > 0, "fields nunca pode vir vazio");
  for (const campo of corpo.fields) {
    assert(typeof campo.field === "string" && campo.field.length > 0, `field vazio: ${JSON.stringify(campo)}`);
    assert(typeof campo.message === "string" && campo.message.length > 0, `message vazia: ${JSON.stringify(campo)}`);
    assert(typeof campo.error === "string" && campo.error.length > 0, `error vazio: ${JSON.stringify(campo)}`);
  }
}

// 1. Payload valido.
Deno.test("analyze-contact-profile: payload valido passa no schema", () => {
  const r = AnalyzeContactProfileBodySchema.safeParse({ contactId: CONTACT_ID });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.contactId, CONTACT_ID);
});

Deno.test("analyze-contact-profile: uuid fora do padrao 1-5 segue aceito", () => {
  // O `uuid()` legado (validate-schema.ts:20-22) so cobrava o formato hexadecimal:
  // trocar pelo `z.string().uuid()` recusaria id que a edge aceita hoje.
  for (const id of ["11111111-1111-1111-1111-111111111111", "0190f3c2-7b8a-7c3d-9e2f-1a2b3c4d5e6f"]) {
    assertEquals(AnalyzeContactProfileBodySchema.safeParse({ contactId: id }).success, true, `${id} recusado`);
  }
});

Deno.test("analyze-contact-profile: chave extra continua ignorada", () => {
  assertEquals(
    AnalyzeContactProfileBodySchema.safeParse({ contactId: CONTACT_ID, extra: 1 }).success,
    true,
  );
});

Deno.test("analyze-contact-profile: payload valido nao cai em 422 nem 400", async () => {
  const res = await chamar({ contactId: CONTACT_ID });
  assert(res.status !== 422 && res.status !== 400, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  assertEquals((await res.json()).success, true);
});

// 2. Campo obrigatorio ausente.
Deno.test("analyze-contact-profile: contactId ausente devolve 422 apontando o campo", async () => {
  const res = await chamar({});
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["contactId"]);
});

// 3. Tipo incorreto.
Deno.test("analyze-contact-profile: contactId de tipo errado devolve 422", async () => {
  for (const valor of [42, true, [CONTACT_ID], { id: CONTACT_ID }]) {
    const res = await chamar({ contactId: valor });
    assertEquals(res.status, 422, `contactId ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "contactId");
  }
});

// 4. Valor vazio e formato invalido.
Deno.test("analyze-contact-profile: contactId vazio ou fora do formato devolve 422", async () => {
  for (const valor of ["", "   ", "nao-e-uuid", `${CONTACT_ID}-extra`]) {
    const res = await chamar({ contactId: valor });
    assertEquals(res.status, 422, `contactId ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "contactId");
  }
});

// 5. Corpo que nao e objeto.
Deno.test("analyze-contact-profile: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("analyze-contact-profile: corpo nao-JSON devolve 400 INVALID_JSON, nao 500", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("analyze-contact-profile: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso(CENARIO, () =>
    handler(new Request(URL_FN, {
      method: "POST",
      headers: { "Authorization": "Bearer token-de-teste" },
    })));
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
