// Etapa 116 (A-033): a hora de parede tem que sair do fuso da operacao.
// Antes, `getHours()` devolvia UTC: 14 h em Sao Paulo viravam 17 h.
import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { offsetMs } from "../_shared/business-hours.ts";

function horaLocal(instante: string, timeZone: string): { hour: number; dow: number } {
  const d = new Date(instante);
  const local = new Date(d.getTime() + offsetMs(d, timeZone));
  return { hour: local.getUTCHours(), dow: local.getUTCDay() };
}

Deno.test("compute-best-time: 17h UTC e 14h em Sao Paulo", () => {
  assertEquals(horaLocal("2026-12-04T17:00:00Z", "America/Sao_Paulo"), { hour: 14, dow: 5 });
});

Deno.test("compute-best-time: virada de dia respeita o fuso", () => {
  // 02h UTC de sabado = 23h de sexta em Sao Paulo.
  assertEquals(horaLocal("2026-12-05T02:00:00Z", "America/Sao_Paulo"), { hour: 23, dow: 5 });
});

Deno.test("compute-best-time: horario de verao de outra regiao continua certo", () => {
  // Nova York em julho esta em UTC-4 (EDT), nao em UTC-5.
  assertEquals(horaLocal("2026-07-15T17:00:00Z", "America/New_York"), { hour: 13, dow: 3 });
});

Deno.test("compute-best-time: getHours do runtime nao serve de referencia", () => {
  const instante = "2026-12-04T17:00:00Z";
  assert(new Date(instante).getUTCHours() === 17, "sanidade do instante");
  assert(horaLocal(instante, "America/Sao_Paulo").hour !== 17, "14h locais nao podem virar 17h");
});
