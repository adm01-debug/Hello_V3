/**
 * Schemas Zod para payloads externos de webhooks genéricos.
 *
 * Toda propriedade numérica usa `.finite()` (do `numeric-schemas.ts`) para
 * bloquear NaN/Infinity que corromperiam cálculos downstream e poderiam
 * burlar validações SQL. Strings recebem `.max()` para conter payloads
 * hostis; enums restringem verbos de ação a valores conhecidos.
 */

import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";
import {
  finiteNumber,
  finiteInt,
  nonNegativeInt,
  positiveInt,
  unixTimestamp,
  durationMs,
} from "./numeric-schemas.ts";

// ─── Webhooks genéricos ────────────────────────────────────────────────────

/**
 * Envelope canônico de eventos de webhook recebidos pelo edge
 * `webhook-handler`. Emissor pode adicionar campos extras via `.catchall`.
 */
export const WebhookEventSchema = z
  .object({
    id: z.string().min(1).max(128),
    type: z.string().min(1).max(128),
    source: z.string().min(1).max(128).optional(),
    // Aceita ISO string ou epoch (seg/ms) — normalização fica com o handler.
    timestamp: z
      .union([z.string().datetime(), unixTimestamp(), unixTimestamp().transform((s) => s * 1000)])
      .optional(),
    attempt: nonNegativeInt().max(100).optional(),
    retry_count: nonNegativeInt().max(100).optional(),
    latency_ms: durationMs().optional(),
    version: z.union([positiveInt().max(1000), z.string().max(16)]).optional(),
    data: z.record(z.unknown()).optional(),
    metadata: z.record(z.unknown()).optional(),
  })
  .catchall(z.unknown());

export type WebhookEvent = z.infer<typeof WebhookEventSchema>;

/** Reexport para uso conveniente pelas edge functions. */
export { finiteInt, finiteNumber };
