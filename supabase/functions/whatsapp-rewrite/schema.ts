import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo da edge. Cada regra veio, uma a uma, do validador declarativo
// legado que morava inline em `whatsapp-rewrite/index.ts:55-59` (`validate(body,
// {...})` de `_shared/validate-schema.ts`):
//
//   message: string({ min: 1, max: 4000 })  -> obrigatorio, 1..4000
//   tone:    optional(string({ max: 20 }))  -> opcional, ate 20
//   context: optional(string({ max: 500 })) -> opcional, ate 500
//
// `tone` continua TEXTO LIVRE de propositio, e nao `z.enum([...])`: o handler
// aceita qualquer valor e cai em 'profissional' quando nao reconhece
// (`index.ts:70`, `requestedTone in TONE_INSTRUCTIONS ? ... : 'profissional'`).
// Virar enum recusaria com 422 um corpo que hoje responde 200 — e o front pode
// mandar tom novo antes de a edge conhece-lo.
//
// Propositalmente NAO e `.strict()`: o validador legado so olhava as chaves do
// proprio schema (`validate-schema.ts:93`), entao chave extra era ignorada.
//
// Nenhum campo ganhou `.transform()`: `null` ja valia por ausente no `optional()`
// legado (`validate-schema.ts:48-53`) e o handler resolve o default com `??`
// (`index.ts:69,71`), entao `null` cai no mesmo ramo. Sem transform a ENTRADA do
// schema e igual a SAIDA e `parseContract` consegue tipar o dado.
export const WhatsappRewriteBodySchema = z.object({
  message: z
    .string({
      required_error: "O campo 'message' e obrigatorio",
      invalid_type_error: "O campo 'message' deve ser texto",
    })
    .min(1, "O campo 'message' e obrigatorio")
    .max(4000, "O campo 'message' deve ter no maximo 4000 caracteres"),
  tone: z
    .string({ invalid_type_error: "O campo 'tone' deve ser texto" })
    .max(20, "O campo 'tone' deve ter no maximo 20 caracteres")
    .nullable()
    .optional(),
  context: z
    .string({ invalid_type_error: "O campo 'context' deve ser texto" })
    .max(500, "O campo 'context' deve ter no maximo 500 caracteres")
    .nullable()
    .optional(),
});

export type WhatsappRewriteBody = z.infer<typeof WhatsappRewriteBodySchema>;
