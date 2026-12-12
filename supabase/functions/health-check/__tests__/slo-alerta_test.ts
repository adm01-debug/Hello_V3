import { assertEquals } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import {
  bucketDe,
  decidirAlerta,
  deveReceber,
  filtrarDestinatarios,
} from "../slo-alerta.ts";

const agora = new Date("2026-12-12T10:07:00.000Z");

Deno.test("bucketDe: mesma janela devolve a mesma chave", () => {
  const a = bucketDe(new Date("2026-12-12T10:00:00.000Z"), 15);
  const b = bucketDe(new Date("2026-12-12T10:14:59.000Z"), 15);
  const c = bucketDe(new Date("2026-12-12T10:15:00.000Z"), 15);
  assertEquals(a, b);
  assertEquals(c, a + 1);
});

Deno.test("decidirAlerta: operational sem budget esgotado nao alerta", () => {
  assertEquals(
    decidirAlerta({
      overall: "operational",
      componentesFora: [],
      componentesBudgetEsgotado: [],
      agora,
      janelaMinutos: 15,
    }),
    null,
  );
});

Deno.test("decidirAlerta: outage e critico e nomeia o componente", () => {
  const alerta = decidirAlerta({
    overall: "outage",
    componentesFora: ["trunks"],
    componentesBudgetEsgotado: [],
    agora,
    janelaMinutos: 15,
  });
  assertEquals(alerta?.severidade, "critical");
  assertEquals(alerta?.mensagem.includes("troncos VoIP"), true);
  assertEquals(alerta?.categoria, "slo");
  assertEquals(alerta?.chave, `slo:outage:${bucketDe(agora, 15)}`);
});

Deno.test("decidirAlerta: degraded e aviso, nao critico", () => {
  const alerta = decidirAlerta({
    overall: "degraded",
    componentesFora: ["webhooks", "database"],
    componentesBudgetEsgotado: [],
    agora,
    janelaMinutos: 15,
  });
  assertEquals(alerta?.severidade, "warning");
  assertEquals(alerta?.mensagem.includes("webhooks, banco de dados"), true);
});

Deno.test("decidirAlerta: unknown nao alerta por si so", () => {
  assertEquals(
    decidirAlerta({
      overall: "unknown",
      componentesFora: [],
      componentesBudgetEsgotado: [],
      agora,
      janelaMinutos: 15,
    }),
    null,
  );
});

Deno.test("decidirAlerta: budget esgotado alerta mesmo com status operational", () => {
  const alerta = decidirAlerta({
    overall: "operational",
    componentesFora: [],
    componentesBudgetEsgotado: ["trunks"],
    agora,
    janelaMinutos: 15,
  });
  assertEquals(alerta?.chave, `slo:budget:${bucketDe(agora, 15)}`);
  assertEquals(alerta?.severidade, "warning");
});

Deno.test("deveReceber: sem preferencia recebe", () => {
  assertEquals(deveReceber(undefined, "warning", agora), true);
});

Deno.test("deveReceber: categoria slo desligada nao recebe", () => {
  assertEquals(
    deveReceber(
      { user_id: "u1", categories: { slo: false } },
      "critical",
      agora,
    ),
    false,
  );
});

Deno.test("deveReceber: horario silencioso barra aviso e deixa passar critico", () => {
  const prefs = {
    user_id: "u1",
    quiet_hours_enabled: true,
    quiet_hours_start: "00:00",
    quiet_hours_end: "23:59",
  };
  assertEquals(deveReceber(prefs, "warning", agora), false);
  assertEquals(deveReceber(prefs, "critical", agora), true);
});

Deno.test("deveReceber: horario silencioso que cruza meia-noite funciona", () => {
  const prefs = {
    user_id: "u1",
    quiet_hours_enabled: true,
    quiet_hours_start: "22:00",
    quiet_hours_end: "06:00",
  };
  assertEquals(
    deveReceber(prefs, "warning", new Date("2026-12-12T02:30:00.000Z")),
    false,
  );
  assertEquals(
    deveReceber(prefs, "warning", new Date("2026-12-12T12:30:00.000Z")),
    true,
  );
});

Deno.test("filtrarDestinatarios: mantem quem nao desligou e remove quem desligou", () => {
  const ids = ["u1", "u2", "u3"];
  const prefs = [
    { user_id: "u1", categories: { slo: false } },
    { user_id: "u2", categories: { slo: true } },
  ];
  assertEquals(filtrarDestinatarios(ids, prefs, "warning", agora), [
    "u2",
    "u3",
  ]);
});
