import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo de analyze-live-utterance.
//
// Cada regra saiu do validador declarativo que estava embutido no handler
// (antes desta etapa, `index.ts:59-66`):
//   callSessionId:     string({ min: 1, max: 64 })    -> obrigatorio
//   latestUtterance:   string({ min: 1, max: 3000 })  -> obrigatorio
//   recentContext:     optional(string({ max: 8000 }))
//   speaker:           optional(string({ max: 20 }))
//   agentName:         optional(string({ max: 120 }))
//   timestampSeconds:  optional(number())
// Sao exatamente os campos que o handler le do corpo (hoje `handler.ts`, bloco
// do `parsed.data`), entao o schema nao inventa campo novo nem promove opcional
// a obrigatorio — `speaker` ausente vira 'customer' no handler, e cobra-lo
// quebraria o chamador `src/hooks/useLiveAssist.ts:102`, que manda so o que tem.
//
// Os opcionais sao `.nullish()`, nao `.optional()`: o `optional()` legado
// (`../_shared/validate-schema.ts:44-49`) tratava `null` como AUSENTE, e o
// handler ja trata `null` igual a ausente (`|| ''`, `|| 'customer'`, `?? 0`).
//
// NAO e estrito: `validate` (`../_shared/validate-schema.ts:78-103`) so olhava as
// chaves do schema e ignorava o resto.
export const AnalyzeLiveUtteranceBodySchema = z.object({
  callSessionId: z
    .string({ required_error: "Expected string", invalid_type_error: "Expected string" })
    .min(1, "Min length 1")
    .max(64, "Max length 64"),
  latestUtterance: z
    .string({ required_error: "Expected string", invalid_type_error: "Expected string" })
    .min(1, "Min length 1")
    .max(3000, "Max length 3000"),
  recentContext: z
    .string({ invalid_type_error: "Expected string" })
    .max(8000, "Max length 8000")
    .nullish(),
  speaker: z.string({ invalid_type_error: "Expected string" }).max(20, "Max length 20").nullish(),
  agentName: z.string({ invalid_type_error: "Expected string" }).max(120, "Max length 120").nullish(),
  // `number()` legado aceitava numero finito (e string numerica, que chamador
  // nenhum manda: `src/hooks/useLiveAssist.ts` envia `timestampSeconds` numerico).
  timestampSeconds: z.number({ invalid_type_error: "Expected number" }).finite("Expected number").nullish(),
});

export type AnalyzeLiveUtteranceBody = z.infer<typeof AnalyzeLiveUtteranceBodySchema>;
