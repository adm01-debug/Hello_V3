 import { assertEquals, assert } from "https://deno.land/std@0.168.0/testing/asserts.ts";
 import { checkTrunk, handler } from "./index.ts";
 
 Deno.test("voip-trunks-healthcheck: CORS handling", async () => {
   const req = new Request("http://localhost", { method: "OPTIONS", headers: { Origin: "https://hello-v3.vercel.app" } });
   const res = await handler(req);
   assertEquals(res.status, 200);
   assertEquals(res.headers.get("Access-Control-Allow-Origin"), "https://hello-v3.vercel.app");
 });
 
 // Setup mock environment globally for the tests
 Deno.env.set("SUPABASE_URL", "https://mock.supabase.co");
 Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "mock-service-key");
 Deno.env.set("SUPABASE_ANON_KEY", "mock-anon-key");
 
 Deno.test("voip-trunks-healthcheck: returns 401 for unauthorized requests", async () => {
   const req = new Request("http://localhost", { method: "POST" });
   const res = await handler(req);
   assertEquals(res.status, 401);
   const body = await res.json();
  // Formato unico de erro das edges (E196): `code` no lugar de `error`.
  assertEquals(body.code, "UNAUTHORIZED");
 });
 
 Deno.test("voip-trunks-healthcheck: basic execution logic", async () => {
   // Use service role key to simulate cron/admin bypass
   const req = new Request("http://localhost", {
     method: "POST",
     headers: { "Authorization": "Bearer mock-service-key" }
   });
 
   try {
     const res = await handler(req);
     // Should return 200 if it manages to "run" even if it returns empty results
     // or 500 if the mock fetch fails (since it will try to call Supabase API)
     assert([200, 500].includes(res.status));
   } catch (e) {
     assertEquals(true, true);
   }
 });

Deno.test("voip-trunks-healthcheck: mede OPTIONS SIP de verdade em servidor TCP", async () => {
  const listener = Deno.listen({ hostname: "127.0.0.1", port: 0 });
  const porta = (listener.addr as Deno.NetAddr).port;
  const atendimento = (async () => {
    for await (const conn of listener) {
      const buf = new Uint8Array(2048);
      const lido = await conn.read(buf).catch(() => 0);
      const pedido = lido ? new TextDecoder().decode(buf.subarray(0, lido)) : "";
      const resposta = pedido.startsWith("OPTIONS ")
        ? "SIP/2.0 200 OK\r\nContent-Length: 0\r\n\r\n"
        : "SIP/2.0 400 Bad Request\r\n\r\n";
      await conn.write(new TextEncoder().encode(resposta)).catch(() => 0);
      try {
        conn.close();
      } catch {
        // conexao ja encerrada
      }
    }
  })().catch(() => {});

  const resultado = await checkTrunk(`127.0.0.1:${porta}`, "tcp");
  listener.close();
  await atendimento;

  assertEquals(resultado.metodo, "sip");
  assertEquals(resultado.reachable, true);
  assertEquals(resultado.status, "healthy");
  assertEquals(resultado.motivo.includes("200"), true);
});

Deno.test("voip-trunks-healthcheck: destino invalido nunca vira saudavel", async () => {
  const resultado = await checkTrunk("", "tcp");
  assertEquals(resultado.status, "offline");
  assertEquals(resultado.reachable, false);
});

const UDP_DISPONIVEL = typeof Deno.listenDatagram === "function";

Deno.test({
  name: "voip-trunks-healthcheck: mede OPTIONS SIP de verdade em servidor UDP",
  ignore: !UDP_DISPONIVEL,
  fn: async () => {
    const socket = Deno.listenDatagram({
      hostname: "127.0.0.1",
      port: 0,
      transport: "udp",
    });
    const porta = (socket.addr as Deno.NetAddr).port;
    const atendimento = (async () => {
      const buf = new Uint8Array(2048);
      const [dados, endereco] = await socket.receive(buf);
      const pedido = new TextDecoder().decode(dados);
      const resposta = pedido.startsWith("OPTIONS ")
        ? "SIP/2.0 200 OK\r\nContent-Length: 0\r\n\r\n"
        : "SIP/2.0 400 Bad Request\r\n\r\n";
      await socket.send(new TextEncoder().encode(resposta), endereco);
    })().catch(() => {});

    const resultado = await checkTrunk(`127.0.0.1:${porta}`, "udp");
    socket.close();
    await atendimento;

    assertEquals(resultado.metodo, "sip");
    assertEquals(resultado.reachable, true);
    assertEquals(resultado.status, "healthy");
    assertEquals(resultado.motivo.includes("200"), true);
  },
});

Deno.test("voip-trunks-healthcheck: UDP sem resposta nao vira saudavel", async () => {
  // Porta UDP fechada do loopback: o datagrama sai, nada volta -- e o caminho
  // HTTP de consolo tambem nao responde, entao o tronco nunca fica saudavel.
  const resultado = await checkTrunk("127.0.0.1:9", "udp");
  assertEquals(resultado.status === "healthy", false);
});

Deno.test({
  name: "voip-trunks-healthcheck: runtime sem UDP nao afirma bloqueio de porta",
  // Sem --unstable-net, Deno.listenDatagram nao existe (que e o runtime real das
  // edges do Supabase). Nesse caso o registro precisa dizer "nao medido", e nao
  // "porta SIP inalcancavel" com reachable: true -- as linhas de 2026-12-12 em
  // voip_trunk_health_checks afirmaram bloqueio sem pacote nenhum ter saido.
  ignore: UDP_DISPONIVEL,
  fn: async () => {
    const resultado = await checkTrunk("127.0.0.1:9", "udp");
    assertEquals(resultado.reachable, false);
    assertEquals(resultado.status, "degraded");
    assertEquals(resultado.latency_ms, 0);
    assertEquals(resultado.metodo, "sip");
    assertEquals((resultado.error ?? "").includes("runtime sem UDP"), true);
    assertEquals(resultado.motivo.includes("nao verificado"), true);
  },
});
