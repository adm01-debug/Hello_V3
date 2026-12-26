import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo da edge. Cada regra veio, uma a uma, do validador declarativo
// legado que morava inline em `send-notification/index.ts:6-18`
// (`validate(body, notificationSchema)` de `_shared/validate-schema.ts`):
//
//   user_id:      uuid()                                        -> obrigatorio, uuid
//   title:        string({ min: 1, max: 500 })                  -> obrigatorio, 1..500
//   message:      string({ min: 1, max: 5000 })                 -> obrigatorio, 1..5000
//   type:         optional(oneOf('info','warning','error','success'))
//   category:     optional(string({ max: 100 }))
//   severity:     optional(oneOf('info','warning','critical'))
//   action_url:   optional(string({ max: 2000 }))
//   action_label: optional(string({ max: 200 }))
//   source_type:  optional(string({ max: 100 }))
//   source_id:    optional(string({ max: 100 }))
//   expires_at:   optional(string({ max: 50 }))
//
// Nada foi apertado: os dois `oneOf` viraram `z.enum` com os MESMOS valores, os
// pisos de `title`/`message` sao os que ja existiam e nenhum campo opcional virou
// obrigatorio. Propositalmente NAO e `.strict()`: o validador legado ignorava chave
// extra (`validate-schema.ts:93`) e `src/lib/notifications/index.ts:35` manda
// `metadata`, que nunca esteve no schema — recusa-la agora quebraria a tela.
// `expires_at` segue como texto livre de ate 50: o handler o repassa cru para a
// coluna (`index.ts:128`) e exigir ISO aqui recusaria formato hoje aceito pelo banco.
export const SendNotificationBodySchema = z.object({
  // `uuid()` do legado (`validate-schema.ts:18-20`) e hex puro em cada bloco. O
  // `.uuid()` do Zod exige versao 1-5 e variante 8/9/a/b, ou seja, recusaria id
  // que hoje passa; por isso o regex e o mesmo do legado.
  user_id: z.string({
    required_error: "O campo 'user_id' e obrigatorio",
    invalid_type_error: "O campo 'user_id' deve ser texto",
  }).regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    "O campo 'user_id' deve ser um uuid",
  ),
  title: z.string({
    required_error: "O campo 'title' e obrigatorio",
    invalid_type_error: "O campo 'title' deve ser texto",
  })
    .min(1, "O campo 'title' e obrigatorio")
    .max(500, "O campo 'title' deve ter no maximo 500 caracteres"),
  message: z.string({
    required_error: "O campo 'message' e obrigatorio",
    invalid_type_error: "O campo 'message' deve ser texto",
  })
    .min(1, "O campo 'message' e obrigatorio")
    .max(5000, "O campo 'message' deve ter no maximo 5000 caracteres"),
  // `optional()` do legado aceitava `null` e o convertia em `undefined`
  // (`validate-schema.ts:48-53`); `.optional()` puro recusaria `null`.
  type: z.enum(["info", "warning", "error", "success"], {
    invalid_type_error: "O campo 'type' deve ser um de: info, warning, error, success",
    required_error: "O campo 'type' deve ser um de: info, warning, error, success",
  })
    .nullish()
    .transform((valor) => valor ?? undefined),
  category: z.string({ invalid_type_error: "O campo 'category' deve ser texto" })
    .max(100, "O campo 'category' deve ter no maximo 100 caracteres")
    .nullish()
    .transform((valor) => valor ?? undefined),
  severity: z.enum(["info", "warning", "critical"], {
    invalid_type_error: "O campo 'severity' deve ser um de: info, warning, critical",
    required_error: "O campo 'severity' deve ser um de: info, warning, critical",
  })
    .nullish()
    .transform((valor) => valor ?? undefined),
  action_url: z.string({ invalid_type_error: "O campo 'action_url' deve ser texto" })
    .max(2000, "O campo 'action_url' deve ter no maximo 2000 caracteres")
    .nullish()
    .transform((valor) => valor ?? undefined),
  action_label: z.string({ invalid_type_error: "O campo 'action_label' deve ser texto" })
    .max(200, "O campo 'action_label' deve ter no maximo 200 caracteres")
    .nullish()
    .transform((valor) => valor ?? undefined),
  source_type: z.string({ invalid_type_error: "O campo 'source_type' deve ser texto" })
    .max(100, "O campo 'source_type' deve ter no maximo 100 caracteres")
    .nullish()
    .transform((valor) => valor ?? undefined),
  source_id: z.string({ invalid_type_error: "O campo 'source_id' deve ser texto" })
    .max(100, "O campo 'source_id' deve ter no maximo 100 caracteres")
    .nullish()
    .transform((valor) => valor ?? undefined),
  expires_at: z.string({ invalid_type_error: "O campo 'expires_at' deve ser texto" })
    .max(50, "O campo 'expires_at' deve ter no maximo 50 caracteres")
    .nullish()
    .transform((valor) => valor ?? undefined),
});

export type SendNotificationBody = z.infer<typeof SendNotificationBodySchema>;
