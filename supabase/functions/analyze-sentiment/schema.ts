import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo de analyze-sentiment.
//
// Cada regra saiu do validador declarativo que estava embutido no handler
// (antes desta etapa, `index.ts:36-39`):
//   transcription: string({ min: 1, max: 50000 })  -> obrigatorio
//   callSessionId: optional(string({ max: 100 }))  -> opcional
// Sao os dois unicos campos que o handler le do corpo (hoje `handler.ts`, bloco
// do `parsed.data`), entao o schema nao inventa campo novo nem promove opcional
// a obrigatorio.
//
// `callSessionId` e `.nullish()`, nao `.optional()`: o `optional()` legado
// (`../_shared/validate-schema.ts:44-49`) tratava `null` como AUSENTE e o unico
// chamador manda exatamente isso — `src/hooks/useRecordings.ts:163` envia
// `currentTranscription.recording?.call_session_id`, coluna anulavel. Com
// `.optional()` puro esse pedido passaria a receber 422 em producao.
//
// NAO e estrito: `validate` (`../_shared/validate-schema.ts:78-103`) so olhava as
// chaves do schema e ignorava o resto, e virar estrito aqui recusaria com 422 o
// payload que hoje responde 200.
export const AnalyzeSentimentBodySchema = z.object({
  transcription: z
    .string({ required_error: "Expected string", invalid_type_error: "Expected string" })
    .min(1, "Min length 1")
    .max(50000, "Max length 50000"),
  callSessionId: z
    .string({ invalid_type_error: "Expected string" })
    .max(100, "Max length 100")
    .nullish(),
});

export type AnalyzeSentimentBody = z.infer<typeof AnalyzeSentimentBodySchema>;
