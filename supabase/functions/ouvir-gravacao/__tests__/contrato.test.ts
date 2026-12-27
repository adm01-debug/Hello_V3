// Contrato da ouvir-gravacao: o corpo e validado por `Corpo` (`index.ts:20`,
// `z.object({ gravacao_id: z.string().uuid() })`) dentro do `validateBody`
// (`index.ts:62-65`), que responde no formato unico de erro de validacao
// (`_shared/contract.ts`: code/message/fields). Cada status abaixo foi medido
// chamando o `handler` real com dependencias locais — nada de banco nem rede.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { type Dependencias, handler, VALIDADE_SEGUNDOS } from "../index.ts";
import {
  INVALID_JSON_CODE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";

const ID = "11111111-1111-4111-8111-111111111111";
const LINK = "https://exemplo.invalid/arquivo?token=x";

/** Caminho feliz montado: autentica, acha o arquivo, assina e a escuta e liberada. */
function deps(): Dependencias {
  return {
    // deno-lint-ignore no-explicit-any
    autenticar: (() => Promise.resolve({
      user: { id: "u1" },
      supabase: {
        rpc: () => Promise.resolve({ data: { permitido: true, escuta_id: "e1" }, error: null }),
      },
    })) as any,
    arquivo: () => Promise.resolve({ caminho: "recordings/b.webm" }),
    assinar: () => Promise.resolve(LINK),
  };
}

function pedir(body: string, metodo = "POST"): Request {
  return new Request("http://localhost/functions/v1/ouvir-gravacao", {
    method: metodo,
    headers: { "Content-Type": "application/json", Authorization: "Bearer x" },
    ...(metodo === "POST" ? { body } : {}),
  });
}

async function chamar(body: string) {
  const res = await handler(pedir(body), deps());
  return { status: res.status, corpo: await res.json() };
}

// 1. Payload valido.
Deno.test("ouvir-gravacao: payload valido devolve 200 com link e validade", async () => {
  const { status, corpo } = await chamar(JSON.stringify({ gravacao_id: ID }));
  assertEquals(status, 200);
  assertEquals(corpo.url, LINK);
  assertEquals(corpo.expira_em_segundos, VALIDADE_SEGUNDOS);
  assertEquals(corpo.escuta_id, "e1");
});

// 2. Campo ausente.
Deno.test("ouvir-gravacao: corpo vazio devolve 422 apontando gravacao_id", async () => {
  const { status, corpo } = await chamar("{}");
  assertEquals([status, corpo.code, corpo.message], [422, VALIDATION_ERROR_CODE, VALIDATION_ERROR_MESSAGE]);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["gravacao_id"]);
  assertEquals(corpo.fields[0].message, "Required");
});

// 3. Valor vazio e valor fora do formato: o schema cobra UUID, nao so string.
Deno.test("ouvir-gravacao: gravacao_id vazio ou fora de UUID devolve 422", async () => {
  for (const valor of ["", "abc", "11111111-1111-4111-8111"]) {
    const { status, corpo } = await chamar(JSON.stringify({ gravacao_id: valor }));
    assertEquals([status, corpo.code], [422, VALIDATION_ERROR_CODE], `valor: ${JSON.stringify(valor)}`);
    assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["gravacao_id"]);
    assertEquals(corpo.fields[0].message, "Invalid uuid");
  }
});

// 4. Tipo incorreto.
Deno.test("ouvir-gravacao: gravacao_id de tipo errado devolve 422 apontando o campo", async () => {
  for (const valor of [42, null, true, ["x"], { id: ID }]) {
    const { status, corpo } = await chamar(JSON.stringify({ gravacao_id: valor }));
    assertEquals([status, corpo.code], [422, VALIDATION_ERROR_CODE], `valor: ${JSON.stringify(valor)}`);
    assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["gravacao_id"]);
  }
});

// 5. Corpo que nao e objeto: o erro aponta `_body`, nao um campo inventado.
Deno.test("ouvir-gravacao: corpo nao-objeto devolve 422 apontando _body", async () => {
  for (const body of ["[]", '"x"', "123", "true", "null"]) {
    const { status, corpo } = await chamar(body);
    assertEquals([status, corpo.code], [422, VALIDATION_ERROR_CODE], `corpo: ${body}`);
    assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["_body"]);
  }
});

// 6. Corpo que nem e JSON: 400 INVALID_JSON, antes da validacao de campo.
Deno.test("ouvir-gravacao: corpo nao-JSON devolve 400 INVALID_JSON sem fields", async () => {
  const { status, corpo } = await chamar("{nao-json");
  assertEquals([status, corpo.code], [400, INVALID_JSON_CODE]);
  assertEquals(corpo.fields, undefined);
});

// 7. Campo desconhecido NAO e recusado (`z.object` sem `.strict()`): documenta o
// comportamento atual para que uma mudanca de schema apareca aqui.
Deno.test("ouvir-gravacao: campo extra e ignorado, nao vira 422", async () => {
  const { status, corpo } = await chamar(JSON.stringify({ gravacao_id: ID, extra: 1 }));
  assertEquals(status, 200);
  assertEquals(corpo.url, LINK);
});

// 8. Metodo errado nao cai na validacao de corpo.
Deno.test("ouvir-gravacao: GET devolve 405 METODO_INVALIDO", async () => {
  const res = await handler(pedir("", "GET"), deps());
  assertEquals(res.status, 405);
  assertEquals((await res.json()).code, "METODO_INVALIDO");
});
