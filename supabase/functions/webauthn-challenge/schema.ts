import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo da edge publica de desafio WebAuthn. A regra veio do validador
// declarativo legado que morava inline em `webauthn-challenge/index.ts:36`
// (`validate(body, { email: optional(string({ max: 254 })) })`):
//
//   email: optional(string({ max: 254 })) -> opcional, ate 254
//
// `email` segue OPCIONAL de proposito: quem decide se a cerimonia precisa de
// e-mail e o HANDLER, que recusa e-mail ausente, vazio ou so com espaco depois do
// `.trim()` (index.ts, logo apos o parse). Desde 26/12/2026 essa recusa sai no
// formato unico — `422 VALIDATION_ERROR` com `fields: [{ field: "email", message:
// "Informe o e-mail para entrar com passkey" }]` —, e nao mais `400 { success:
// false, error }`. Obrigar `email` aqui tiraria do handler a regra que distingue
// "   " de ausente; o schema so garante o formato do campo.
// Propositalmente NAO e `.strict()`: o validador legado ignorava chave extra
// (`validate-schema.ts:93`).
export const WebauthnChallengeBodySchema = z.object({
  // `optional()` do legado aceitava `null` e o convertia em `undefined`
  // (`validate-schema.ts:48-53`); `.optional()` puro do Zod recusaria `null`.
  email: z.string({ invalid_type_error: "O campo 'email' deve ser texto" })
    .max(254, "O campo 'email' deve ter no maximo 254 caracteres")
    .nullish()
    .transform((valor) => valor ?? undefined),
});

export type WebauthnChallengeBody = z.infer<typeof WebauthnChallengeBodySchema>;
