// Contrato de corpo da edge record-consent.
//
// Antes desta etapa a edge recusava corpo errado com
// `400 { code: "BAD_REQUEST", error: "Validation failed", details: {...} }` — formato
// so dela. Agora vale o formato unico de `_shared/contract.ts`:
// 422 VALIDATION_ERROR / 400 INVALID_JSON. Aqui o corpo e prova legal (TCPA/LGPD):
// quem erra o pedido precisa saber QUAL campo errou, e nao receber um 500.
//
// Cobre o SCHEMA e o HANDLER: so o schema nao prova o 422. Nada aqui toca banco
// nem rede — o Supabase e falso (comBackendFalso) e o handler e capturado do
// Deno.serve.

import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { comBackendFalso, escritasDeNegocio } from "../../_shared/testing/backend-falso.ts";
import {
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../../_shared/contract.ts";
import { RecordConsentBodySchema } from "../schema.ts";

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
semear("SUPABASE_SERVICE_ROLE_KEY", "service-role-obviamente-falsa");
semear("SUPABASE_ANON_KEY", "anon-obviamente-falsa");

const URL_FN = "https://test.invalid/functions/v1/record-consent";
const handler = await capturarHandler(() => import("../index.ts"));
const VALIDO = { channel: "voice", consent_type: "recording" };

/** Cenario padrao: usuario admin com perfil, para o payload valido chegar ao 200. */
function cenario() {
  return {
    tabelas: { user_profiles: { body: { email: "dono@exemplo.com" } } },
    // E196: o handler confere o papel pela RPC get_user_role (honra is_active/expires_at).
    rpc: { get_user_role: { body: "admin" } },
    insercoes: { consent_records: { id: "cr-1" } },
  };
}

function post(body: unknown): Request {
  return new Request(URL_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

/** Roda o handler com Supabase falso e devolve resposta + escritas registradas. */
async function chamar(body: unknown): Promise<{ res: Response; escritas: number }> {
  let escritas = 0;
  const res = await comBackendFalso(cenario(), async (registro) => {
    const r = await handler(post(body)) as Response;
    escritas = escritasDeNegocio(registro).length;
    return r;
  });
  return { res, escritas };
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
Deno.test("record-consent: payload valido passa no schema", () => {
  const r = RecordConsentBodySchema.safeParse({ ...VALIDO, granted: false, notes: "pediu por telefone" });
  assertEquals(r.success, true);
  if (r.success) assertEquals(r.data.granted, false);
});

Deno.test("record-consent: opcional ausente, null e chave extra seguem aceitos", () => {
  // `optional()` do validador legado aceitava null e convertia em undefined, e o
  // handler depende disso para os defaults (`granted ?? true`, `source ?? 'manual'`).
  for (const payload of [
    VALIDO,
    { ...VALIDO, contact_id: null, phone: null, granted: null, source: null, notes: null },
    { ...VALIDO, sobrando: true },
  ]) {
    const r = RecordConsentBodySchema.safeParse(payload);
    assertEquals(r.success, true, `recusado: ${JSON.stringify(payload)}`);
    if (r.success) {
      assertEquals(r.data.granted, undefined);
      assertEquals(r.data.source, undefined);
    }
  }
});

Deno.test("record-consent: payload valido nao cai em 422", async () => {
  const { res } = await chamar(VALIDO);
  assert(res.status !== 422, `payload valido recusado: ${res.status}`);
  assertEquals(res.status, 200);
  assertEquals((await res.json()).success, true);
});

// 2. Campo obrigatorio ausente.
Deno.test("record-consent: corpo vazio devolve 422 apontando channel e consent_type", async () => {
  const { res, escritas } = await chamar({});
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field).sort(), ["channel", "consent_type"]);
  assertEquals(escritas, 0, "corpo invalido nao pode gravar consentimento");
});

Deno.test("record-consent: consent_type ausente devolve 422 apontando consent_type", async () => {
  const { res } = await chamar({ channel: "voice" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields.map((f: { field: string }) => f.field), ["consent_type"]);
});

// 3. Tipo incorreto.
Deno.test("record-consent: tipo incorreto devolve 422", async () => {
  for (const payload of [
    { ...VALIDO, channel: 42 },
    { ...VALIDO, granted: "sim" },
    { ...VALIDO, notes: ["nota"] },
    { ...VALIDO, contact_id: 7 },
  ]) {
    const { res, escritas } = await chamar(payload);
    assertEquals(res.status, 422, `aceitou ${JSON.stringify(payload)}`);
    assertFormatoUnico(await res.json());
    assertEquals(escritas, 0, "corpo invalido nao pode gravar consentimento");
  }
});

// 4. Valor vazio / fora do enum / acima do teto.
Deno.test("record-consent: channel vazio ou fora do enum devolve 422", async () => {
  for (const channel of ["", "telegram"]) {
    const { res } = await chamar({ ...VALIDO, channel });
    assertEquals(res.status, 422, `canal ${JSON.stringify(channel)} aceito`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "channel");
  }
});

Deno.test("record-consent: consent_type fora do enum devolve 422", async () => {
  const { res } = await chamar({ ...VALIDO, consent_type: "qualquer_coisa" });
  assertEquals(res.status, 422);
  const corpo = await res.json();
  assertFormatoUnico(corpo);
  assertEquals(corpo.fields[0].field, "consent_type");
});

Deno.test("record-consent: campo acima do teto devolve 422", async () => {
  for (const payload of [
    { ...VALIDO, phone: "9".repeat(31) },
    { ...VALIDO, source: "s".repeat(61) },
    { ...VALIDO, notes: "n".repeat(501) },
  ]) {
    const { res } = await chamar(payload);
    assertEquals(res.status, 422, `aceitou campo acima do teto: ${Object.keys(payload)}`);
    assertFormatoUnico(await res.json());
  }
});

// 5. Corpo que nao e objeto.
Deno.test("record-consent: corpo nao-objeto devolve 422 em _body", async () => {
  for (const corpoCru of ['"so-um-texto"', "null", "[]", "123"]) {
    const { res, escritas } = await chamar(corpoCru);
    assertEquals(res.status, 422, `corpo ${corpoCru} nao virou 422`);
    const corpo = await res.json();
    assertFormatoUnico(corpo);
    assertEquals(corpo.fields[0].field, "_body", `corpo ${corpoCru} nao apontou _body`);
    assertEquals(escritas, 0, "corpo invalido nao pode gravar consentimento");
  }
});

// 6. Corpo que nem e JSON.
Deno.test("record-consent: corpo nao-JSON devolve 400 INVALID_JSON", async () => {
  const { res } = await chamar("isto nao e json {");
  assertEquals(res.status, 400);
  const corpo = await res.json();
  assertEquals(corpo.code, INVALID_JSON_CODE);
  assertEquals(corpo.message, INVALID_JSON_MESSAGE);
});

Deno.test("record-consent: corpo ausente devolve 400 INVALID_JSON", async () => {
  const res = await comBackendFalso(
    cenario(),
    () =>
      handler(
        new Request(URL_FN, { method: "POST", headers: { Authorization: "Bearer token-de-teste" } }),
      ) as Promise<Response>,
  );
  assertEquals(res.status, 400);
  assertEquals((await res.json()).code, INVALID_JSON_CODE);
});
