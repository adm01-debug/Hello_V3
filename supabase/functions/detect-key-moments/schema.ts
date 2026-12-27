import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo de detect-key-moments.
//
// Cada regra saiu do validador declarativo que estava embutido no handler
// (antes desta etapa, `index.ts:60-64`):
//   callSessionId: string({ min: 1 })                -> obrigatorio
//   transcript:    string({ min: 10, max: 50000 })   -> obrigatorio
//   persist:       optional(string())                -> opcional
// Sao exatamente os campos lidos do corpo (`index.ts`, bloco do `parsed.data`).
//
// `persist` continua STRING: o handler decide com `parsed.data.persist !== "false"`
// (`index.ts`, logo apos a validacao), entao aceitar booleano aqui mudaria o
// comportamento de sucesso — `persist: false` seguiria gravando. Era string no
// validador legado e segue string.
//
// Os opcionais sao `.nullish()`: o `optional()` legado
// (`../_shared/validate-schema.ts:44-49`) tratava `null` como AUSENTE, e
// `null !== "false"` mantem o padrao de gravar, igual a ausencia.
//
// NAO e estrito: `validate` (`../_shared/validate-schema.ts:78-103`) so olhava as
// chaves do schema e ignorava o resto.
export const DetectKeyMomentsBodySchema = z.object({
  callSessionId: z
    .string({ required_error: "Expected string", invalid_type_error: "Expected string" })
    .min(1, "Min length 1"),
  transcript: z
    .string({ required_error: "Expected string", invalid_type_error: "Expected string" })
    .min(10, "Min length 10")
    .max(50000, "Max length 50000"),
  persist: z.string({ invalid_type_error: "Expected string" }).nullish(),
});

export type DetectKeyMomentsBody = z.infer<typeof DetectKeyMomentsBodySchema>;
