// Contrato de corpo da edge notify-new-device.
//
// A edge ja respondia 422, mas com `message: "Dados invalidos"` e com o schema
// inline no `index.ts`. Agora o schema e Zod (`../schema.ts`) e a resposta e a
// mesma dos outros endpoints: 422 VALIDATION_ERROR / 400 INVALID_JSON de
// `_shared/contract.ts`. Nada aqui toca banco nem rede: o Supabase e falso
// (comBackendFalso) e o handler vem do `Deno.serve` capturado.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { NotifyNewDeviceBodySchema } from "../schema.ts";

function semear(nome: string, valor: string | null) {
  const anterior = Deno.env.get(nome);
  if (valor === null) Deno.env.delete(nome);
  else Deno.env.set(nome, valor);
  addEventListener("unload", () => {
    if (anterior === undefined) Deno.env.delete(nome);
    else Deno.env.set(nome, anterior);
  });
}

semear("SUPABASE_URL", "https://test.invalid");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");
// Sem remetente o caminho feliz para em 200 sem chamar o Resend (index.ts:134).
semear("FROM_EMAIL", null);

const handler = await capturarHandler(() => import("../index.ts"));
const URL_FN = "https://test.invalid/functions/v1/notify-new-device";

const CORPO_VALIDO = {
  ip: "198.51.100.7",
  country: "Brasil",
  city: "Rio de Janeiro",
  browser: "Chrome 140",
  os: "Windows 11",
  device: "Desktop",
  timestamp: "2026-12-26T12:00:00.000Z",
  isNewIP: true,
  isNewBrowser: false,
};

function post(body: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // A validacao so roda depois do requireUser (index.ts:97).
      Authorization: "Bearer jwt-de-teste",
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function chamar(body: unknown): Promise<Response> {
  return comBackendFalso({}, () => handler(post(body)) as Promise<Response>);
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

// deno-lint-ignore no-explicit-any
const campos = (corpo: any): string[] => corpo.fields.map((f: { field: string }) => f.field);

// 1. Payload valido.
Deno.test("notify-new-device: payload valido passa no schema", () => {
  const r = NotifyNewDeviceBodySchema.safeParse(CORPO_VALIDO);
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.isNewIP, true);
});

Deno.test("notify-new-device: payload valido nao cai em 422", async () => {
  const res = await chamar(CORPO_VALIDO);
  assert(res.status !== 422, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  assertEquals((await res.json()).emailSent, false); // sem FROM_EMAIL nao envia
});

Deno.test("notify-new-device: opcional ausente ou null segue aceito", () => {
  // `optional()` legado tratava null como ausente (validate-schema.ts:48-53).
  for (const valor of [undefined, null]) {
    const r = NotifyNewDeviceBodySchema.safeParse({
      ip: "198.51.100.7",
      timestamp: "2026-12-26T12:00:00.000Z",
      browser: valor,
      isNewIP: valor,
    });
    assertEquals(r.success, true, `browser/isNewIP ${String(valor)} foi recusado`);
    if (r.success) assertEquals(r.data.isNewIP, undefined);
  }
});

// 2. Campo obrigatorio ausente.
Deno.test("notify-new-device: ip e timestamp ausentes devolvem 422 apontando os dois", async () => {
  const res = await chamar({});
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo).sort(), ["ip", "timestamp"]);
});

Deno.test("notify-new-device: so o ip devolve 422 apontando timestamp", async () => {
  const res = await chamar({ ip: "198.51.100.7" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["timestamp"]);
});

// 3. Tipo incorreto.
Deno.test("notify-new-device: timestamp numero devolve 422", async () => {
  const res = await chamar({ ...CORPO_VALIDO, timestamp: 1766750400000 });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["timestamp"]);
});

Deno.test("notify-new-device: isNewIP em texto devolve 422 (booleano estrito)", async () => {
  // `boolean()` legado (validate-schema.ts:41-46) tambem recusava "true".
  const res = await chamar({ ...CORPO_VALIDO, isNewIP: "true" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["isNewIP"]);
});

// 4. Valor vazio.
Deno.test("notify-new-device: timestamp null devolve 422 (obrigatorio nao aceita vazio)", async () => {
  const res = await chamar({ ...CORPO_VALIDO, timestamp: null });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["timestamp"]);
});

Deno.test("notify-new-device: user_id vazio devolve 422 apontando user_id", async () => {
  const res = await chamar({ ...CORPO_VALIDO, user_id: "" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["user_id"]);
});

Deno.test("notify-new-device: ip string vazia continua aceita", () => {
  // O validador legado so tinha `max` em `ip` e `timestamp` (index.ts:16,22).
  const r = NotifyNewDeviceBodySchema.safeParse({ ...CORPO_VALIDO, ip: "", timestamp: "" });
  assertEquals(r.success, true);
});

Deno.test("notify-new-device: browser acima do teto devolve 422", async () => {
  const res = await chamar({ ...CORPO_VALIDO, browser: "x".repeat(101) });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(campos(corpo), ["browser"]);
});

// 5. Corpo que nao e objeto.
Deno.test("notify-new-device: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123", "true"]) {
    const res = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
  }
});

// 6. Corpo que nem e JSON.
Deno.test("notify-new-device: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const res = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("notify-new-device: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso({}, () =>
    handler(new Request(URL_FN, { method: "POST", headers: { Authorization: "Bearer jwt-de-teste" } })) as Promise<Response>);
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
