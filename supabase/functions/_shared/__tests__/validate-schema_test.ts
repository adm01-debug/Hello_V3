import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { number, optional, string, validate } from "../validator.ts";

Deno.test("number aceita numero e string numerica", () => {
  assertEquals(number()(42), { ok: true, data: 42 });
  assertEquals(number()("3.5"), { ok: true, data: 3.5 });
});

Deno.test("number recusa coercao crua (vazio, booleano, array, NaN)", () => {
  for (const cru of ["", "   ", true, false, [], {}, "abc"]) {
    assertEquals(number()(cru).ok, false, `deveria recusar ${JSON.stringify(cru)}`);
  }
});

Deno.test("number recusa Infinity", () => {
  assertEquals(number()(Infinity).ok, false);
});

Deno.test("validate mantem o contrato { ok, errors }", () => {
  const r = validate({ nome: "a", idade: "" }, { nome: string(), idade: number() });
  assertEquals(r.ok, false);
  if (!r.ok) assertEquals(Object.keys(r.errors), ["idade"]);
});

Deno.test("optional deixa undefined passar", () => {
  assertEquals(optional(number())(undefined), { ok: true, data: undefined });
});

// As edges leem o corpo com `req.json().catch(() => null)`: corpo ausente, vazio ou
// que nao seja JSON chega aqui como `null` e precisa produzir 400, nunca 500.
Deno.test("validate recusa corpo ausente (null) sem lancar", () => {
  for (const cru of [null, undefined]) {
    const r = validate(cru, { phone: string({ min: 6 }) });
    assertEquals(r.ok, false);
    if (!r.ok) assertEquals(Object.keys(r.errors), ["_body"]);
  }
});
