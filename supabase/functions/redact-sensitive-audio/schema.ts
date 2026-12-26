import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo da edge. A regra veio do validador declarativo legado que
// morava inline em `redact-sensitive-audio/index.ts:46-48`
// (`validate(body, { callSessionId: string({ min: 1, max: 64 }) })` de
// `_shared/validate-schema.ts`): um unico campo, obrigatorio, de 1 a 64.
//
// O id NAO virou `.uuid()`: o validador legado aceitava qualquer texto de ate 64
// e o handler so o usa como filtro em `call_transcriptions.call_session_id`;
// exigir UUID agora recusaria com 422 chamada que hoje responde 200 (sessao sem
// transcricao sai em 200 com `matches: 0`). Propositalmente NAO e `.strict()`:
// o validador legado ignorava chave extra (`validate-schema.ts:93`).
export const RedactSensitiveAudioBodySchema = z.object({
  callSessionId: z.string({
    required_error: "O campo 'callSessionId' e obrigatorio",
    invalid_type_error: "O campo 'callSessionId' deve ser texto",
  })
    .min(1, "O campo 'callSessionId' e obrigatorio")
    .max(64, "O campo 'callSessionId' deve ter no maximo 64 caracteres"),
});

export type RedactSensitiveAudioBody = z.infer<typeof RedactSensitiveAudioBodySchema>;
