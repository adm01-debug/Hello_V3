// Contrato da edge export-data-lake depois da E163.
//
// A exportacao foi desativada: os dados ficam no sistema. A porta continua no ar
// respondendo de forma explicita (410 `EXPORTACAO_DESATIVADA`) para o navegador
// antigo nao receber 404 sem explicacao. O que este arquivo prova:
//   1. a resposta de desativacao tem o mesmo contrato para qualquer corpo;
//   2. sem Authorization a edge nem chega a responder desativacao (401);
//   3. o schema de corpo continua carregando (evita quebra de import em outro lugar).
// As regras de 422/400 do extrator de dados sairam junto com a exportacao.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import { ExportDataLakeBodySchema } from "../../_shared/numeric-body-schemas.ts";

/** Isola o ambiente: o valor semeado volta ao original no unload. */
function semear(nome: string, valor: string) {
  const anterior = Deno.env.get(nome);
  Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

// handler.ts:24-26 le as tres. Valores obviamente falsos: nenhuma e credencial de verdade.
semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/export-data-lake";
const { handler } = await import("../handler.ts");

/**
 * Chamada autenticada como admin: `user_roles` responde o papel que handler.ts:33-36 exige,
 * `data_lake_exports` responde o registro criado e cada dataset responde lista vazia.
 */
function chamar(body?: unknown): Promise<Response> {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
  });
  return comBackendFalso(
    {
      tabelas: { user_roles: { body: { role: "admin" } } },
      insercoes: { data_lake_exports: { id: "exp-1" } },
    },
    () => handler(req),
  );
}

// 1. Desativada: todo corpo recebe o mesmo 410 com o mesmo contrato.
Deno.test("export-data-lake (handler): corpo valido recebe 410 EXPORTACAO_DESATIVADA", async () => {
  const res = await chamar({ dataset: "call_sessions", format: "ndjson" });
  assertEquals(res.status, 410);
  const corpo = await res.json();
  assertEquals(corpo.code, "EXPORTACAO_DESATIVADA");
  assert(typeof corpo.error === "string" && corpo.error.length > 0, "error precisa explicar");
});

Deno.test("export-data-lake (handler): os 410 nao dizem qual dado existiria", async () => {
  for (const body of [{}, { dataset: 1 }, { dataset: "tabela_que_nao_existe" }, "isto nao e json {"]) {
    const res = await chamar(body);
    assertEquals(res.status, 410, `corpo ${JSON.stringify(body)} nao virou 410`);
    const texto = await res.clone().text();
    assert(!texto.includes("export_id"), "resposta nao pode trazer export_id");
    assert(!texto.includes("file_path"), "resposta nao pode trazer file_path");
  }
});

Deno.test("export-data-lake (handler): corpo ausente tambem recebe 410", async () => {
  const res = await chamar();
  assertEquals(res.status, 410);
  assertEquals((await res.json()).code, "EXPORTACAO_DESATIVADA");
});

// 2. Sem Authorization a porta continua exigindo sessao.
Deno.test("export-data-lake (handler): sem Authorization responde 401, nao 410", async () => {
  const req = new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dataset: "deals" }),
  });
  const res = await comBackendFalso(
    { tabelas: { user_roles: { body: { role: "admin" } } } },
    () => handler(req),
  );
  assertEquals(res.status, 401);
  assertEquals((await res.json()).code, "UNAUTHORIZED");
});

// 3. O schema de corpo continua no pacote compartilhado.
Deno.test("export-data-lake: schema de corpo continua carregando", () => {
  const r = ExportDataLakeBodySchema.safeParse({ dataset: "call_sessions", format: "csv" });
  assertEquals(r.success, true);
});
