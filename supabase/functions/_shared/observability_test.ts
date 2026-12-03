import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comCorrelacao, logRequest } from "./observability.ts";

function capturar(): { linhas: Record<string, unknown>[]; restaurar: () => void } {
  const original = console.log;
  const linhas: Record<string, unknown>[] = [];
  console.log = (msg: unknown) => linhas.push(JSON.parse(String(msg)));
  return { linhas, restaurar: () => (console.log = original) };
}

Deno.test("logRequest: registra o correlation id enviado pelo chamador", () => {
  const cap = capturar();
  try {
    const req = new Request("https://exemplo.test/fn", {
      method: "POST",
      headers: { "x-correlation-id": "corr-123" },
    });
    logRequest(req, 200, 12.5);
    assertEquals(cap.linhas.length, 1);
    assertEquals(cap.linhas[0].correlation_id, "corr-123");
    assertEquals(cap.linhas[0].event, "request");
  } finally {
    cap.restaurar();
  }
});

Deno.test("logRequest: sem header ainda registra um id (nao fica sem rastro)", () => {
  const cap = capturar();
  try {
    logRequest(new Request("https://exemplo.test/fn"), 500, 3);
    assert(typeof cap.linhas[0].correlation_id === "string");
    assert((cap.linhas[0].correlation_id as string).length > 0);
  } finally {
    cap.restaurar();
  }
});

Deno.test("comCorrelacao: devolve o id do chamador no header da resposta", async () => {
  const req = new Request("https://exemplo.test/fn", { headers: { "x-correlation-id": "corr-9" } });
  const res = comCorrelacao(req, new Response("falhou", { status: 400 }));
  assertEquals(res.status, 400);
  assertEquals(res.headers.get("x-correlation-id"), "corr-9");
  assertEquals(await res.text(), "falhou");
});

Deno.test("comCorrelacao: nao sobrescreve um header ja posto pela edge", () => {
  const req = new Request("https://exemplo.test/fn", { headers: { "x-correlation-id": "do-chamador" } });
  const res = comCorrelacao(req, new Response(null, { headers: { "x-correlation-id": "da-edge" } }));
  assertEquals(res.headers.get("x-correlation-id"), "da-edge");
});
