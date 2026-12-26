import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo da edge. Cada regra abaixo veio, uma a uma, do validador
// declarativo legado que morava inline em `extract-crm-fields/index.ts:49-53`
// (`validate(body, { ... })` de `_shared/validate-schema.ts`):
//
//   callSessionId: string({ min: 1, max: 64 })     -> obrigatorio, 1..64
//   transcript:    string({ min: 20, max: 50000 }) -> obrigatorio, 20..50000
//   contactId:     optional(string({ max: 64 }))   -> opcional, ate 64
//
// Nada foi apertado: `transcript` segue com o piso de 20 que ja existia e
// `contactId` segue aceitando string vazia (o handler converte '' em null em
// `handler.ts`, igual a antes). Propositalmente NAO e `.strict()`: o validador
// legado ignorava chave extra (`validate-schema.ts:93`, so itera o schema), e
// recusa-las agora quebraria chamador em producao.
export const ExtractCrmFieldsBodySchema = z.object({
  callSessionId: z.string({
    required_error: "O campo 'callSessionId' e obrigatorio",
    invalid_type_error: "O campo 'callSessionId' deve ser texto",
  })
    .min(1, "O campo 'callSessionId' e obrigatorio")
    .max(64, "O campo 'callSessionId' deve ter no maximo 64 caracteres"),
  transcript: z.string({
    required_error: "O campo 'transcript' e obrigatorio",
    invalid_type_error: "O campo 'transcript' deve ser texto",
  })
    .min(20, "O campo 'transcript' deve ter ao menos 20 caracteres")
    .max(50000, "O campo 'transcript' deve ter no maximo 50000 caracteres"),
  // `optional()` do validador legado aceitava `null` e o convertia em
  // `undefined` (`validate-schema.ts:48-53`). `.optional()` puro do Zod recusaria
  // `null` — apertaria o criterio —, por isso `.nullish()` + transform.
  contactId: z.string({ invalid_type_error: "O campo 'contactId' deve ser texto" })
    .max(64, "O campo 'contactId' deve ter no maximo 64 caracteres")
    .nullish()
    .transform((valor) => valor ?? undefined),
});

export type ExtractCrmFieldsBody = z.infer<typeof ExtractCrmFieldsBodySchema>;
