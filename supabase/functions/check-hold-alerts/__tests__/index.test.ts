// Testes Deno para edge function check-hold-alerts.
// A regra de severidade e exercitada na funcao real (../severity.ts) usada pelo
// handler; o resto e smoke contra o Supabase local, ignorado quando ele nao serve a edge.

import { assertEquals, assert } from "https://deno.land/std@0.224.0/assert/mod.ts";

import { classificarSeveridade, LIMIAR_PADRAO, limiarDeSettings } from "../severity.ts";
import { edgeLocalDisponivel } from "../../_shared/__tests__/local-supabase.ts";

/** O Kong do stack local responde 503/502 para edge que ele nao tem: nao e "disponivel". */
async function edgeServida(slug: string): Promise<boolean> {
  if (!(await edgeLocalDisponivel(slug))) return false;
  try {
    const res = await fetch(`http://localhost:54321/functions/v1/${slug}`, {
      method: "OPTIONS",
      signal: AbortSignal.timeout(2000),
    });
    return res.status !== 502 && res.status !== 503;
  } catch {
    return false;
  }
}

const SEM_LOCAL = !(await edgeServida("check-hold-alerts"));
const FN_URL = "http://localhost:54321/functions/v1/check-hold-alerts";

Deno.test({
  name: "check-hold-alerts: CORS preflight responde",
  ignore: SEM_LOCAL,
  fn: async () => {
    const res = await fetch(FN_URL, { method: "OPTIONS", headers: { Origin: "https://lovable.dev" } });
    assert([200, 204].includes(res.status));
    await res.text();
  },
});

Deno.test({
  name: "check-hold-alerts: sem Authorization devolve 401",
  ignore: SEM_LOCAL,
  fn: async () => {
    const res = await fetch(FN_URL, { method: "POST", headers: { "Content-Type": "application/json" } });
    assertEquals(res.status, 401);
    const body = await res.json();
    assertEquals(body.code, "UNAUTHORIZED");
  },
});

Deno.test({
  name: "check-hold-alerts: JWT invalido nao passa como usuario",
  ignore: SEM_LOCAL,
  fn: async () => {
    const res = await fetch(FN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer invalid.token" },
    });
    assert([401, 403].includes(res.status));
    await res.text();
  },
});

Deno.test("check-hold-alerts: abaixo do limiar de aviso nao gera alerta", () => {
  assertEquals(classificarSeveridade(59, null), null);
});

Deno.test("check-hold-alerts: limiar de aviso gera warning", () => {
  assertEquals(classificarSeveridade(60, null), "warning");
  assertEquals(classificarSeveridade(179, undefined), "warning");
});

Deno.test("check-hold-alerts: limiar critico gera critical", () => {
  assertEquals(classificarSeveridade(180, null), "critical");
});

Deno.test("check-hold-alerts: warning existente e promovido a critical", () => {
  assertEquals(classificarSeveridade(200, "warning"), "critical");
});

Deno.test("check-hold-alerts: nao repete alerta no mesmo nivel", () => {
  assertEquals(classificarSeveridade(200, "critical"), null);
  assertEquals(classificarSeveridade(90, "warning"), null);
});

Deno.test("check-hold-alerts: limiar configurado substitui o padrao", () => {
  const limiar = { warningThresholdSeconds: 10, criticalThresholdSeconds: 20 };
  assertEquals(classificarSeveridade(9, null, limiar), null);
  assertEquals(classificarSeveridade(10, null, limiar), "warning");
  assertEquals(classificarSeveridade(20, "warning", limiar), "critical");
});

Deno.test("check-hold-alerts: settings vazio usa 60/180", () => {
  assertEquals(limiarDeSettings(null), LIMIAR_PADRAO);
  assertEquals(limiarDeSettings({}), LIMIAR_PADRAO);
  assertEquals(limiarDeSettings({ warning_threshold_seconds: 0, critical_threshold_seconds: null }), LIMIAR_PADRAO);
});

Deno.test("check-hold-alerts: settings preenchido e respeitado", () => {
  assertEquals(
    limiarDeSettings({ warning_threshold_seconds: 30, critical_threshold_seconds: 120 }),
    { warningThresholdSeconds: 30, criticalThresholdSeconds: 120 },
  );
});