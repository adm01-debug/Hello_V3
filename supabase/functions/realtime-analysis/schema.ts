import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo da edge. Regras copiadas uma a uma do validador declarativo
// legado que morava inline em `realtime-analysis/index.ts:40-44`
// (`validate(body, { ... })` de `_shared/validate-schema.ts`):
//
//   latestMessage:        string({ min: 1, max: 5000 })   -> obrigatorio, 1..5000
//   conversationContext:  optional(string({ max: 10000 })) -> opcional, ate 10000
//   speakerRole:          optional(string({ max: 20 }))    -> opcional, ate 20
//
// `speakerRole` NAO vira enum: o handler so compara com 'agent' e trata todo o
// resto como 'Cliente' (`handler.ts`), entao restringir a lista recusaria com 422
// um valor que hoje responde 200. Propositalmente NAO e `.strict()`: o validador
// legado ignorava chave extra (`validate-schema.ts:93`).
export const RealtimeAnalysisBodySchema = z.object({
  latestMessage: z.string({
    required_error: "O campo 'latestMessage' e obrigatorio",
    invalid_type_error: "O campo 'latestMessage' deve ser texto",
  })
    .min(1, "O campo 'latestMessage' e obrigatorio")
    .max(5000, "O campo 'latestMessage' deve ter no maximo 5000 caracteres"),
  // `optional()` do validador legado aceitava `null` e o convertia em `undefined`
  // (`validate-schema.ts:48-53`); `.optional()` puro do Zod recusaria `null`.
  conversationContext: z.string({ invalid_type_error: "O campo 'conversationContext' deve ser texto" })
    .max(10000, "O campo 'conversationContext' deve ter no maximo 10000 caracteres")
    .nullish()
    .transform((valor) => valor ?? undefined),
  speakerRole: z.string({ invalid_type_error: "O campo 'speakerRole' deve ser texto" })
    .max(20, "O campo 'speakerRole' deve ter no maximo 20 caracteres")
    .nullish()
    .transform((valor) => valor ?? undefined),
});

export type RealtimeAnalysisBody = z.infer<typeof RealtimeAnalysisBodySchema>;
