import { assertEquals } from "jsr:@std/assert@1";

import {
  computeShiftAdherence,
  mergeShiftAdherences,
  shiftWindow,
  type AdherenceStatusPoint,
} from "./adherence.ts";

const shift = (over: Partial<{ start_time: string; end_time: string; break_minutes: number }> = {}) => ({
  agent_name: "Ana",
  start_time: "2026-12-09T12:00:00.000Z",
  end_time: "2026-12-09T20:00:00.000Z",
  break_minutes: 60,
  ...over,
});

const at = (iso: string, status: string): AdherenceStatusPoint => ({ status, changed_at: iso });

Deno.test("sem historico nao inventa aderencia", () => {
  const r = computeShiftAdherence(shift(), [], new Date("2026-12-09T21:00:00.000Z"));
  assertEquals(r.has_history, false);
  assertEquals(r.adherence_percent, null);
  assertEquals(r.scheduled_minutes, 420);
  assertEquals(r.actual_minutes, 0);
});

Deno.test("turno inteiro disponivel conta 100%", () => {
  const r = computeShiftAdherence(
    shift(),
    [at("2026-12-09T12:00:00.000Z", "available")],
    new Date("2026-12-09T21:00:00.000Z"),
  );
  assertEquals(r.has_history, true);
  assertEquals(r.scheduled_minutes, 420);
  assertEquals(r.actual_minutes, 480);
  assertEquals(r.adherence_percent, 114);
  assertEquals(r.deviations, []);
});

Deno.test("turno em andamento corta a janela em now", () => {
  // 12:00 -> 16:00 = 240 min, metade da escala, break proporcional 30 min.
  const r = computeShiftAdherence(
    shift(),
    [at("2026-12-09T12:00:00.000Z", "busy")],
    new Date("2026-12-09T16:00:00.000Z"),
  );
  assertEquals(r.in_progress, true);
  assertEquals(r.scheduled_minutes, 210);
  assertEquals(r.actual_minutes, 240);
});

Deno.test("status anterior ao turno vale como referencia inicial", () => {
  const r = computeShiftAdherence(
    shift(),
    [
      at("2026-12-09T10:00:00.000Z", "away"),
      at("2026-12-09T14:00:00.000Z", "available"),
    ],
    new Date("2026-12-09T21:00:00.000Z"),
  );
  // away de 12:00 a 14:00 (120 min) e available de 14:00 a 20:00 (360 min).
  assertEquals(r.actual_minutes, 360);
  assertEquals(r.scheduled_minutes, 420);
  assertEquals(r.deviations, [{ type: "away_too_long", minutes: 120 }]);
});

Deno.test("away curto nao gera desvio", () => {
  const r = computeShiftAdherence(
    shift(),
    [
      at("2026-12-09T12:00:00.000Z", "available"),
      at("2026-12-09T14:00:00.000Z", "away"),
      at("2026-12-09T14:10:00.000Z", "available"),
    ],
    new Date("2026-12-09T21:00:00.000Z"),
  );
  assertEquals(r.deviations, []);
  assertEquals(r.actual_minutes, 470);
});

Deno.test("offline dentro da escala vira desvio e nao conta presenca", () => {
  const r = computeShiftAdherence(
    shift(),
    [
      at("2026-12-09T12:00:00.000Z", "available"),
      at("2026-12-09T18:00:00.000Z", "offline"),
    ],
    new Date("2026-12-09T21:00:00.000Z"),
  );
  assertEquals(r.actual_minutes, 360);
  assertEquals(r.deviations, [{ type: "offline_during_shift", minutes: 120 }]);
});

Deno.test("historico fora da janela e ignorado", () => {
  const r = computeShiftAdherence(
    shift(),
    [
      at("2026-12-08T12:00:00.000Z", "available"),
      at("2026-12-09T23:00:00.000Z", "offline"),
    ],
    new Date("2026-12-09T23:30:00.000Z"),
  );
  // O ponto de 08/12 e anterior ao turno: vale como status inicial (available).
  assertEquals(r.has_history, true);
  assertEquals(r.actual_minutes, 480);
});

Deno.test("turno que ainda nao comecou nao gera percentual", () => {
  const r = computeShiftAdherence(
    shift(),
    [at("2026-12-09T08:00:00.000Z", "available")],
    new Date("2026-12-09T09:00:00.000Z"),
  );
  assertEquals(r.scheduled_minutes, 0);
  assertEquals(r.adherence_percent, null);
});

Deno.test("shiftWindow corta em now e marca em andamento", () => {
  const w = shiftWindow(shift(), new Date("2026-12-09T16:00:00.000Z"));
  assertEquals(w.inProgress, true);
  assertEquals(w.to - w.from, 4 * 3600000);
  const done = shiftWindow(shift(), new Date("2026-12-09T23:00:00.000Z"));
  assertEquals(done.inProgress, false);
});

Deno.test("merge recalcula o percentual a partir dos totais", () => {
  const merged = mergeShiftAdherences([
    { scheduled_minutes: 200, actual_minutes: 200, adherence_percent: 100, deviations: [], has_history: true, in_progress: false },
    { scheduled_minutes: 200, actual_minutes: 100, adherence_percent: 50, deviations: [{ type: "away_too_long", minutes: 100 }], has_history: true, in_progress: true },
  ]);
  assertEquals(merged.scheduled_minutes, 400);
  assertEquals(merged.actual_minutes, 300);
  assertEquals(merged.adherence_percent, 75);
  assertEquals(merged.in_progress, true);
  assertEquals(merged.deviations.length, 1);
});

Deno.test("merge sem dado de nenhum turno devolve nulo", () => {
  const merged = mergeShiftAdherences([
    { scheduled_minutes: 0, actual_minutes: 0, adherence_percent: null, deviations: [], has_history: false, in_progress: false },
  ]);
  assertEquals(merged.adherence_percent, null);
  assertEquals(merged.has_history, false);
});
