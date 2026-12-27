// Contrato de corpo da edge ocr-virtual-fax.
//
// A validacao de corpo acontece em `handler.ts:36` (`validateBody` com
// `OcrVirtualFaxBodySchema`; antes desta etapa a mesma linha era `index.ts:32`),
// e o 422 do formato unico ja sai de `_shared/validator.ts:88-119`. O que faltava
// era a matriz de casos — e ela cobre o HANDLER, nao so o schema: o schema
// sozinho deixaria passar a fiacao errada (validacao removida, ou 400 antigo
// mantido no lugar do 422).
//
// Fato medido (nao e o que a entrada da ALLOWLIST_TESTE sugere): o unico campo do
// schema, `fax_id`, e `optional()` (`_shared/ai-body-schemas.ts:80-82`), entao
// `fax_id` AUSENTE nao vira 422 — cai no guard proprio da edge (`handler.ts:39`),
// que responde `400 { code: "BAD_REQUEST", error: "fax_id obrigatório" }`.
//
// A edge checa auth e a presenca de OPENROUTER_API_KEY ANTES da validacao de
// corpo (`handler.ts:17-34`): por isso todo request leva `Authorization` e a chave
// vai semeada — a ordem das checagens da edge nao foi tocada.
//
// Nada toca banco, storage nem rede: `comBackendFalso` troca o `fetch` global e o
// handler e funcao exportada de `handler.ts`.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso, type Cenario } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { ID_MAX, OcrVirtualFaxBodySchema } from "../../_shared/ai-body-schemas.ts";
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
semear("OPENROUTER_API_KEY", "openrouter-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/ocr-virtual-fax";
const VALIDO = { fax_id: "fax-0001" };

// O fax precisa existir e ter arquivo, senao o caminho valido para no 404 de
// `handler.ts:43-45`.
const CENARIO: Cenario = {
  tabelas: {
    virtual_fax: { body: { id: "fax-0001", file_path: "2026/fax-0001.pdf", subject: "Contrato" } },
  },
};

function post(corpo: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    body: typeof corpo === "string" ? corpo : JSON.stringify(corpo),
  });
}

function chamar(corpo: unknown): Promise<Response> {
  return comBackendFalso(CENARIO, () => handler(post(corpo)));
}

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
Deno.test("ocr-virtual-fax: payload valido passa no schema", () => {
  const r = OcrVirtualFaxBodySchema.safeParse(VALIDO);
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.fax_id, "fax-0001");
});

Deno.test("ocr-virtual-fax (handler): payload valido responde 200 com o fax e a contagem", async () => {
  const res = await chamar(VALIDO);
  assertEquals(res.status, 200);
  const corpo = await res.json();
  assertEquals(corpo.fax_id, "fax-0001");
  assertEquals(typeof corpo.chars, "number");
});

// 2. Campo "obrigatorio" ausente: schema aceita, guard da edge recusa com 400.
Deno.test("ocr-virtual-fax: corpo vazio passa no schema e para no guard 400 da edge", async () => {
  assertEquals(OcrVirtualFaxBodySchema.safeParse({}).success, true);
  const res = await chamar({});
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, "BAD_REQUEST");
  assertEquals(corpo.error, "fax_id obrigatório");
});

// 3. Tipo incorreto -> 422.
Deno.test("ocr-virtual-fax: fax_id de tipo errado devolve 422", async () => {
  for (const valor of [42, true, ["fax-0001"], { id: "fax-0001" }]) {
    const res = await chamar({ fax_id: valor });
    assertEquals(res.status, 422, `fax_id ${JSON.stringify(valor)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "fax_id");
  }
});

// 4. Valor vazio: NAO e 422 (schema sem `min(1)`) — "" e falsy e cai no guard 400;
// "   " e truthy, passa o guard e vira busca por um id que nao existe (404).
Deno.test("ocr-virtual-fax: fax_id vazio passa no schema e para em 400, nao em 422", async () => {
  assertEquals(OcrVirtualFaxBodySchema.safeParse({ fax_id: "" }).success, true);
  const res = await chamar({ fax_id: "" });
  assertEquals(res.status, 400);
  assertEquals((await res.json()).error, "fax_id obrigatório");
});

Deno.test("ocr-virtual-fax: fax_id so com espacos passa o guard e cai em 404 de fax inexistente", async () => {
  const res = await comBackendFalso({ tabelas: { virtual_fax: { body: null } } }, () =>
    handler(post({ fax_id: "   " })));
  assertEquals(res.status, 404);
  assertEquals((await res.json()).code, "NOT_FOUND");
});

// 5. Valor acima do limite do schema -> 422.
Deno.test("ocr-virtual-fax: fax_id acima de ID_MAX devolve 422", async () => {
  const res = await chamar({ fax_id: "f".repeat(ID_MAX + 1) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "fax_id");
});

Deno.test("ocr-virtual-fax: fax_id exatamente no teto segue aceito pelo schema", () => {
  assertEquals(OcrVirtualFaxBodySchema.safeParse({ fax_id: "f".repeat(ID_MAX) }).success, true);
});

// Fidelidade: chave extra nunca foi erro.
Deno.test("ocr-virtual-fax: chave extra segue aceita (schema nao-estrito)", async () => {
  const res = await chamar({ ...VALIDO, sobra: 1 });
  assertEquals(res.status, 200);
});

// 6. Corpo que nao e objeto.
Deno.test("ocr-virtual-fax: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 7. Corpo que nem e JSON.
Deno.test("ocr-virtual-fax: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("ocr-virtual-fax: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso(
    CENARIO,
    () => handler(new Request(URL_FN, { method: "POST", headers: { Authorization: "Bearer token-de-teste" } })),
  );
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
