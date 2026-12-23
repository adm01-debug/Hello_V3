import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { WebhookEventSchema } from "./external-payload-schemas.ts";

// ─── WebhookEventSchema ────────────────────────────────────────────────────
Deno.test("WebhookEventSchema aceita evento canônico", () => {
  const r = WebhookEventSchema.safeParse({
    id: "evt_1",
    type: "call.completed",
    timestamp: "2026-07-23T12:00:00Z",
    attempt: 1,
    latency_ms: 250,
    data: { foo: "bar" },
  });
  assertEquals(r.success, true);
});

Deno.test("WebhookEventSchema rejeita latency_ms Infinity", () => {
  const r = WebhookEventSchema.safeParse({
    id: "e",
    type: "t",
    latency_ms: Number.POSITIVE_INFINITY,
  });
  assertEquals(r.success, false);
});

Deno.test("WebhookEventSchema rejeita attempt não-inteiro/NaN", () => {
  const r = WebhookEventSchema.safeParse({ id: "e", type: "t", attempt: Number.NaN });
  assertEquals(r.success, false);
});

Deno.test("WebhookEventSchema rejeita retry_count negativo", () => {
  const r = WebhookEventSchema.safeParse({ id: "e", type: "t", retry_count: -5 });
  assertEquals(r.success, false);
});

Deno.test("WebhookEventSchema exige id e type", () => {
  assertEquals(WebhookEventSchema.safeParse({ type: "t" }).success, false);
  assertEquals(WebhookEventSchema.safeParse({ id: "e" }).success, false);
});

// ─── Fuzz determinístico ──────────────────────────────────────────────
Deno.test("Fuzz: 200 payloads hostis nunca lançam exceção", () => {
  const hostile: unknown[] = [
    null, undefined, 0, "", [], {}, true, false,
    { id: null, type: 123 },
    { id: "e", type: "t", latency_ms: "NaN" },
    { id: "e", type: "t", attempt: Number.NaN },
    { id: "e", type: "t", timestamp: Number.POSITIVE_INFINITY },
  ];
  // Amplia p/ 200 tentativas com variações
  for (let i = 0; i < 200; i++) {
    const sample = hostile[i % hostile.length];
    // resultado booleano é aceitável; o que importa é não lançar
    assertEquals(typeof WebhookEventSchema.safeParse(sample).success, "boolean");
  }
});
