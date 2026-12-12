import { assertEquals } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import {
  classificarSaude,
  codigoRespostaSip,
  montarOptionsSip,
  parseSipServer,
} from "./sip-health.ts";

Deno.test("parseSipServer: host puro com transporte tcp usa 5060", () => {
  assertEquals(parseSipServer("sip.falefacilvoip.com.br", "tcp"), {
    host: "sip.falefacilvoip.com.br",
    porta: 5060,
    transporte: "tcp",
  });
});

Deno.test("parseSipServer: parametro transport do servidor vence a coluna", () => {
  assertEquals(
    parseSipServer("sip.falefacilvoip.com.br;transport=tls", "tcp"),
    {
      host: "sip.falefacilvoip.com.br",
      porta: 5061,
      transporte: "tls",
    },
  );
});

Deno.test("parseSipServer: porta explicita e schema sip://", () => {
  assertEquals(parseSipServer("sip:10.0.0.5:5070", "udp"), {
    host: "10.0.0.5",
    porta: 5070,
    transporte: "udp",
  });
});

Deno.test("parseSipServer: vazio ou porta invalida devolve null", () => {
  assertEquals(parseSipServer("", "tcp"), null);
  assertEquals(parseSipServer(null, "tcp"), null);
  assertEquals(parseSipServer("host:99999", "tcp"), null);
});

Deno.test("montarOptionsSip: primeiro e ultimo conteudo formam o OPTIONS valido", () => {
  const msg = montarOptionsSip({
    host: "sip.exemplo.com",
    porta: 5060,
    transporte: "tcp",
  });
  assertEquals(msg.split("\r\n")[0], "OPTIONS sip:sip.exemplo.com SIP/2.0");
  assertEquals(msg.includes("CSeq: 1 OPTIONS"), true);
  assertEquals(msg.includes("Content-Length: 0"), true);
  assertEquals(msg.endsWith("\r\n\r\n"), true);
});

Deno.test("codigoRespostaSip: le a linha de status e ignora lixo", () => {
  assertEquals(codigoRespostaSip("SIP/2.0 200 OK\r\nVia: ..."), 200);
  assertEquals(codigoRespostaSip("SIP/2.0 401 Unauthorized\r\n"), 401);
  assertEquals(codigoRespostaSip("<html>nao e sip</html>"), null);
  assertEquals(codigoRespostaSip(""), null);
});

Deno.test("classificarSaude: SIP 200 responde em menos de 300ms e healthy", () => {
  assertEquals(
    classificarSaude({
      metodo: "sip",
      conectou: true,
      codigoSip: 200,
      latenciaMs: 120,
    }).status,
    "healthy",
  );
});

Deno.test("classificarSaude: SIP 200 lento vira degraded", () => {
  assertEquals(
    classificarSaude({
      metodo: "sip",
      conectou: true,
      codigoSip: 200,
      latenciaMs: 900,
    }).status,
    "degraded",
  );
});

Deno.test("classificarSaude: SIP 401/403 ainda prova que o tronco esta vivo", () => {
  assertEquals(
    classificarSaude({
      metodo: "sip",
      conectou: true,
      codigoSip: 401,
      latenciaMs: 80,
    }).status,
    "healthy",
  );
});

Deno.test("classificarSaude: SIP 503 e falha do servidor, nao saude", () => {
  const r = classificarSaude({
    metodo: "sip",
    conectou: true,
    codigoSip: 503,
    latenciaMs: 90,
  });
  assertEquals(r.status, "offline");
  assertEquals(r.motivo.includes("503"), true);
});

Deno.test("classificarSaude: conectou sem resposta SIP nao vira healthy", () => {
  const r = classificarSaude({
    metodo: "sip",
    conectou: true,
    codigoSip: null,
    latenciaMs: 50,
  });
  assertEquals(r.status, "degraded");
  assertEquals(r.motivo.includes("sem resposta SIP"), true);
});

Deno.test("classificarSaude: caminho HTTP nunca promete saude do SIP", () => {
  const r = classificarSaude({
    metodo: "http",
    conectou: true,
    codigoSip: null,
    latenciaMs: 40,
  });
  assertEquals(r.status, "degraded");
  assertEquals(r.motivo.includes("nao foi medido"), true);
});

Deno.test("classificarSaude: sem conexao e offline com o erro medido", () => {
  const r = classificarSaude({
    metodo: "sip",
    conectou: false,
    codigoSip: null,
    latenciaMs: 4000,
    erro: "no response",
  });
  assertEquals(r.status, "offline");
  assertEquals(r.motivo, "no response");
});
