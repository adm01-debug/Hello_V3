import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo da edge. Regras copiadas uma a uma do validador declarativo
// legado que morava inline em `record-consent/index.ts:31-39`
// (`validate(body, { ... })` de `_shared/validate-schema.ts`):
//
//   contact_id:   optional(string())           -> opcional, texto sem teto
//   phone:        optional(string({ max: 30 })) -> opcional, ate 30
//   channel:      oneOf('voice','sms','whatsapp','email')                      -> OBRIGATORIO
//   consent_type: oneOf('marketing','transactional','recording','data_processing') -> OBRIGATORIO
//   granted:      optional(boolean())           -> opcional (handler assume true quando ausente)
//   source:       optional(string({ max: 60 }))  -> opcional, ate 60
//   notes:        optional(string({ max: 500 })) -> opcional, ate 500
//
// So `channel` e `consent_type` eram exigidos; nada foi acrescentado a essa lista
// (exigir `phone` ou `contact_id`, por exemplo, quebraria chamador que grava
// consentimento so pelo contato). `contact_id` segue SEM `.uuid()` e sem teto,
// como o legado. Propositalmente NAO e `.strict()`: o validador legado ignorava
// chave extra (`validate-schema.ts:93`, que so itera as chaves do schema).
//
// `optional()` do legado aceitava `null` e o convertia em `undefined`
// (`validate-schema.ts:48-53`). `.optional()` puro do Zod recusaria `null`, e o
// handler depende do `undefined` para aplicar os defaults (`granted ?? true`,
// `source ?? 'manual'`) — dai `.nullish()` + transform em todo campo opcional.
const opcional = <T extends z.ZodTypeAny>(schema: T) =>
  schema.nullish().transform((valor) => valor ?? undefined);

export const RecordConsentBodySchema = z.object({
  contact_id: opcional(z.string({ invalid_type_error: "O campo 'contact_id' deve ser texto" })),
  phone: opcional(
    z.string({ invalid_type_error: "O campo 'phone' deve ser texto" })
      .max(30, "O campo 'phone' deve ter no maximo 30 caracteres"),
  ),
  channel: z.enum(['voice', 'sms', 'whatsapp', 'email'], {
    required_error: "O campo 'channel' e obrigatorio",
    invalid_type_error: "O campo 'channel' deve ser 'voice', 'sms', 'whatsapp' ou 'email'",
  }),
  consent_type: z.enum(['marketing', 'transactional', 'recording', 'data_processing'], {
    required_error: "O campo 'consent_type' e obrigatorio",
    invalid_type_error: "O campo 'consent_type' deve ser 'marketing', 'transactional', 'recording' ou 'data_processing'",
  }),
  granted: opcional(z.boolean({ invalid_type_error: "O campo 'granted' deve ser booleano" })),
  source: opcional(
    z.string({ invalid_type_error: "O campo 'source' deve ser texto" })
      .max(60, "O campo 'source' deve ter no maximo 60 caracteres"),
  ),
  notes: opcional(
    z.string({ invalid_type_error: "O campo 'notes' deve ser texto" })
      .max(500, "O campo 'notes' deve ter no maximo 500 caracteres"),
  ),
});

export type RecordConsentBody = z.infer<typeof RecordConsentBodySchema>;
