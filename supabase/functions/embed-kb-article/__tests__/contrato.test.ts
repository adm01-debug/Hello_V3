// Contrato de corpo da edge embed-kb-article.
//
// A edge ja respondia 422 em dois pontos, mas com o schema escrito a mao dentro do
// `index.ts` e com um terceiro caminho fora do padrao: `400 { error: "Missing
// input" }`, sem `code`, quando nao vinha nem `text` nem `record`
// (`index.ts:68` antes desta etapa). Agora as tres saidas de validacao de corpo sao
// o formato unico de `_shared/contract.ts` (422 VALIDATION_ERROR / 400
// INVALID_JSON). Cobre o schema E o handler; nada aqui toca banco nem rede
// (Supabase falso + handler capturado do `Deno.serve`).

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso, type Cenario } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { EmbedKbArticleBodySchema, MAX_TEXT } from "../schema.ts";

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
semear("OPENROUTER_API_KEY", "chave-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/embed-kb-article";
const ID_VALIDO = "3f9d2b70-2f47-4f0a-9a5e-0f0f0f0f0f0f";
const handler = await capturarHandler(() => import("../index.ts"));

// `requireRole` exige papel de staff (RPC get_user_role) e o provedor de embeddings
// precisa responder algo parseavel no caminho feliz.
const CENARIO: Cenario = {
  rpc: { get_user_role: { body: "admin" } },
  falhas: [{ contem: "openrouter.ai", status: 200, body: { data: [{ embedding: [0.1, 0.2] }] } }],
};

function post(body: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer jwt-falso" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function chamar(body: unknown): Promise<Response> {
  return comBackendFalso(CENARIO, () => handler(post(body)) as Promise<Response>);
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

// 1. Payload valido nos dois modos (texto direto e registro do trigger).
Deno.test("embed-kb-article: payload valido passa no schema nos dois modos", () => {
  assertEquals(EmbedKbArticleBodySchema.safeParse({ text: "como emitir nota" }).success, true);
  assertEquals(
    EmbedKbArticleBodySchema.safeParse({
      record: { id: ID_VALIDO, title: "Como emitir NF", excerpt: null, content: "passo a passo" },
    }).success,
    true,
  );
});

Deno.test("embed-kb-article: text valido nao cai em 422", async () => {
  const res = await chamar({ text: "como emitir nota" });
  assert(res.status !== 422, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  assertEquals((await res.json()).success, true);
});

Deno.test("embed-kb-article: record valido nao cai em 422", async () => {
  const res = await chamar({ record: { id: ID_VALIDO, title: "Como emitir NF", excerpt: null, content: "texto" } });
  assertEquals(res.status, 200);
});

// Chave extra segue ignorada: o webhook de banco manda a linha inteira de
// `kb_articles`, nao so os quatro campos lidos.
Deno.test("embed-kb-article: chave extra no record continua aceita", async () => {
  const res = await chamar({
    record: { id: ID_VALIDO, title: "t", content: "c", status: "published", category_id: null },
  });
  assertEquals(res.status, 200);
});

// 2. Campo obrigatorio ausente: dentro de `record`, `id` e obrigatorio de fato.
Deno.test("embed-kb-article: record sem id devolve 422 apontando record.id", async () => {
  const res = await chamar({ record: { title: "sem id" } });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["record.id"]);
});

// E o antigo `400 { error: "Missing input" }`: nem text nem record.
Deno.test("embed-kb-article: corpo sem text e sem record devolve 422 em _body", async () => {
  for (const corpo of [{}, { text: "" }, { text: null }, { record: null }]) {
    const res = await chamar(corpo);
    assertEquals(res.status, 422, `${JSON.stringify(corpo)} nao virou 422`);
    const lido = await res.json();
    assertFormatoUnico(lido);
    assertEquals(lido.fields[0].field, "_body", `${JSON.stringify(corpo)} nao apontou _body`);
  }
});

// 3. Tipo incorreto.
Deno.test("embed-kb-article: text numero devolve 422", async () => {
  const res = await chamar({ text: 42 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "text");
});

Deno.test("embed-kb-article: record texto devolve 422 apontando record", async () => {
  const res = await chamar({ record: "nao sou objeto" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "record");
});

Deno.test("embed-kb-article: record.id fora do formato UUID devolve 422", async () => {
  for (const id of ["123", 42, "3f9d2b70-2f47-4f0a-9a5e"]) {
    const res = await chamar({ record: { id } });
    assertEquals(res.status, 422, `id ${JSON.stringify(id)} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "record.id");
  }
});

// 4. Valor vazio e acima do teto.
Deno.test("embed-kb-article: record.id vazio devolve 422", async () => {
  const res = await chamar({ record: { id: "" } });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "record.id");
});

Deno.test("embed-kb-article: text acima do teto devolve 422", async () => {
  const res = await chamar({ text: "a".repeat(MAX_TEXT + 1) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "text");
});

// Sao DUAS barreiras diferentes para o teto, e cada uma precisa do seu teste: o
// teste acima passa pelo handler e o `textToEmbed.length > MAX_TEXT` de
// `index.ts:57-65` o satisfaz sozinho — sem este, tirar o `.max` do schema
// (`schema.ts:46`) nao quebraria nada. O `.max` e o que cumpre o
// `optional(string({ max: MAX_TEXT }))` do validador legado
// (`git show HEAD:supabase/functions/embed-kb-article/index.ts`, linhas 49-52).
Deno.test("embed-kb-article: o proprio schema recusa text acima do teto", () => {
  const r = EmbedKbArticleBodySchema.safeParse({ text: "a".repeat(MAX_TEXT + 1) });
  assertEquals(r.success, false);
  if (!r.success) {
    assertEquals(r.error.errors.map((i) => i.path.join(".")), ["text"]);
  }
  assertEquals(EmbedKbArticleBodySchema.safeParse({ text: "a".repeat(MAX_TEXT) }).success, true);
});

// E a barreira do handler cobre o que o schema nao alcanca: no modo trigger o
// texto enviado ao provedor e a CONCATENACAO de `record.title/excerpt/content`
// (`index.ts:53-55`), e nenhum desses campos tem teto no schema.
Deno.test("embed-kb-article: record concatenado acima do teto devolve 422 em text", async () => {
  const res = await chamar({
    record: { id: ID_VALIDO, title: "t", excerpt: null, content: "a".repeat(MAX_TEXT + 1) },
  });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "text");
  // O schema sozinho aceita este corpo: quem recusa e o guard do handler.
  assertEquals(
    EmbedKbArticleBodySchema.safeParse({
      record: { id: ID_VALIDO, title: "t", excerpt: null, content: "a".repeat(MAX_TEXT + 1) },
    }).success,
    true,
  );
});

// 5. Corpo que nao e objeto.
Deno.test("embed-kb-article: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("embed-kb-article: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("embed-kb-article: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso(
    CENARIO,
    () =>
      handler(
        new Request(URL_FN, { method: "POST", headers: { Authorization: "Bearer jwt-falso" } }),
      ) as Promise<Response>,
  );
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
