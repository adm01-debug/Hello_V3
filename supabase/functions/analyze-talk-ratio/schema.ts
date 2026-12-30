import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo de analyze-talk-ratio.
//
// Cada regra saiu do validador declarativo que estava embutido no handler
// (antes desta etapa, `index.ts:45-55`):
//   callSessionId:  string({ min: 1 })                 -> obrigatorio
//   segments:       array(<segmento>, { max: 5000 })   -> obrigatorio
//   totalDuration:  optional(number({ min: 0 }))
// e o validador de segmento, escrito a mao ali mesmo (`index.ts:47-53`), exigia
// objeto com `speaker` string e `start`/`end` numeros de verdade (sem aceitar
// string numerica).
//
// `role` NAO entra: o validador legado nunca o conferia e o handler nao o le
// (os papeis saem da ordem de entrada em `speakers`), entao cobra-lo aqui
// recusaria com 422 payload que hoje responde 200.
//
// NAO e estrito: `validate` (`../_shared/validate-schema.ts:78-103`) ignorava
// chave extra.

/** Segmento de fala. `start`/`end` so aceitam numero de verdade, como no legado. */
export const TalkRatioSegmentSchema = z.object({
  speaker: z.string({ required_error: "speaker required", invalid_type_error: "speaker required" }),
  start: z.number({ required_error: "start/end required", invalid_type_error: "start/end required" })
    .finite("start/end required"),
  end: z.number({ required_error: "start/end required", invalid_type_error: "start/end required" })
    .finite("start/end required"),
});

export const AnalyzeTalkRatioBodySchema = z.object({
  callSessionId: z
    .string({ required_error: "Expected string", invalid_type_error: "Expected string" })
    .min(1, "Min length 1"),
  segments: z
    .array(TalkRatioSegmentSchema, {
      required_error: "Expected array",
      invalid_type_error: "Expected array",
    })
    .max(5000, "Max items 5000"),
  // `number()` legado aceitava numero finito (e string numerica, que chamador
  // nenhum manda: `src/hooks/useCallSession.ts:177-179` e
  // `src/hooks/useTalkRatio.ts:34-36` enviam numero ou nada). `.nullish()` porque
  // o `optional()` legado (`../_shared/validate-schema.ts:44-49`) tratava `null`
  // como ausente, e o handler ja resolve isso com `?? Math.max(...)`.
  totalDuration: z
    .number({ invalid_type_error: "Expected number" })
    .finite("Expected number")
    .min(0, "Min value 0")
    .nullish(),
});

export type AnalyzeTalkRatioBody = z.infer<typeof AnalyzeTalkRatioBodySchema>;
