import { assertEquals } from "jsr:@std/assert@1";
import { horaLocal, FUSO_PADRAO } from "./fuso-operacao.ts";

const SP = 'America/Sao_Paulo';

Deno.test("horaLocal — 17h UTC de 10/03/2026 e 14h em Sao Paulo", () => {
  // A-033: `getHours()` devolveria 17; a operacao esta em UTC-3.
  const { hora } = horaLocal('2026-03-10T17:00:00Z', SP);
  assertEquals(hora, 14);
});

Deno.test("horaLocal — meia-noite UTC de segunda ainda e domingo 21h local", () => {
  const { hora, diaDaSemana } = horaLocal('2026-03-09T00:00:00Z', SP);
  assertEquals(hora, 21);
  assertEquals(diaDaSemana, 0);
});

Deno.test("horaLocal — hora e dia vem do mesmo instante", () => {
  const { hora, diaDaSemana } = horaLocal('2026-03-10T14:00:00Z', SP);
  assertEquals(hora, 11);
  assertEquals(diaDaSemana, 2);
});

Deno.test("horaLocal — respeita horario de verao de outro fuso IANA", () => {
  // Nova York em janeiro e UTC-5; em julho, UTC-4.
  assertEquals(horaLocal('2026-01-15T17:00:00Z', 'America/New_York').hora, 12);
  assertEquals(horaLocal('2026-07-15T17:00:00Z', 'America/New_York').hora, 13);
});

Deno.test("horaLocal — fuso padrao da operacao e Sao Paulo", () => {
  assertEquals(FUSO_PADRAO, SP);
});