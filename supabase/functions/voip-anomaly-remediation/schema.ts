import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo da edge voip-anomaly-remediation.
//
// Cada regra abaixo e a MESMA que o validador declarativo legado aplicava inline
// em `index.ts:131-137` antes desta etapa:
//   anomalyId: string({ min: 4, max: 128 })      -> obrigatorio, 4..128 caracteres
//   metric:    oneOf('mos','jitter','volume')    -> obrigatorio
//   kind:      oneOf('spike','drift','outage')   -> obrigatorio
//   dryRun:    optional(boolean())               -> opcional, boolean de verdade
//   notes:     optional(string({ max: 500 }))    -> opcional, ate 500 caracteres
// O que muda nesta etapa e so o CORPO da resposta de erro (400 BAD_REQUEST ->
// 422 VALIDATION_ERROR de `_shared/contract.ts`), nunca o criterio de aceitacao.
//
// `optional()` do legado (`_shared/validate-schema.ts:48-53`) trata `null` como
// AUSENTE. `.optional()` puro do Zod recusa `null`, o que apertaria o criterio e
// passaria a recusar chamador que hoje manda `"dryRun": null`. Dai `.nullish()`
// + transform para `undefined`, que reproduz o comportamento atual.
//
// Nao ha `.trim()`: `string()` do legado (`validate-schema.ts:8-16`) mede o
// comprimento do valor cru, entao aparar aqui aceitaria `"   a"` em anomalyId.
//
// Propositalmente NAO e `.strict()`: `validate` so itera as chaves do schema
// (`validate-schema.ts:93`), ou seja, chave extra sempre foi ignorada em silencio.
export const VoipAnomalyRemediationBodySchema = z.object({
  anomalyId: z.string({
    required_error: "O campo 'anomalyId' e obrigatorio",
    invalid_type_error: "O campo 'anomalyId' deve ser texto",
  })
    .min(4, "O campo 'anomalyId' deve ter ao menos 4 caracteres")
    .max(128, "O campo 'anomalyId' deve ter no maximo 128 caracteres"),
  metric: z.enum(["mos", "jitter", "volume"], {
    required_error: "O campo 'metric' e obrigatorio",
    invalid_type_error: "O campo 'metric' deve ser 'mos', 'jitter' ou 'volume'",
  }),
  kind: z.enum(["spike", "drift", "outage"], {
    required_error: "O campo 'kind' e obrigatorio",
    invalid_type_error: "O campo 'kind' deve ser 'spike', 'drift' ou 'outage'",
  }),
  dryRun: z.boolean({ invalid_type_error: "O campo 'dryRun' deve ser booleano" })
    .nullish()
    .transform((valor) => valor ?? undefined),
  notes: z.string({ invalid_type_error: "O campo 'notes' deve ser texto" })
    .max(500, "O campo 'notes' deve ter no maximo 500 caracteres")
    .nullish()
    .transform((valor) => valor ?? undefined),
});

export type VoipAnomalyRemediationBody = z.infer<typeof VoipAnomalyRemediationBodySchema>;
