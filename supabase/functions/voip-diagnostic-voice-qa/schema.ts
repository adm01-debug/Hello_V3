import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo da edge voip-diagnostic-voice-qa.
//
// Regras copiadas do validador declarativo legado inline em `index.ts:79-82`:
//   question: string({ min: 5, max: 500 })        -> obrigatorio, 5..500 caracteres
//   period:   optional(oneOf('day','week','month')) -> opcional; ausente vira 'week'
//     no proprio handler (`index.ts:87`), por isso o default NAO entra no schema:
//     poria `period` no dado validado onde o legado deixava `undefined`.
// O criterio de aceitacao nao muda nesta etapa; muda so o corpo do erro
// (400 BAD_REQUEST -> 422 VALIDATION_ERROR de `_shared/contract.ts`).
//
// `optional()` do legado (`_shared/validate-schema.ts:48-53`) trata `null` como
// AUSENTE; `.optional()` puro do Zod recusaria `null` e quebraria chamador que
// hoje manda `"period": null`. Dai `.nullish()` + transform para `undefined`.
//
// Sem `.trim()`: `string()` do legado (`validate-schema.ts:8-16`) mede o valor
// cru, entao aparar aqui recusaria `"  ola  "`, que hoje passa.
//
// Propositalmente NAO e `.strict()`: chave extra sempre foi ignorada
// (`validate-schema.ts:93` so itera as chaves do schema).
export const VoipDiagnosticVoiceQaBodySchema = z.object({
  question: z.string({
    required_error: "O campo 'question' e obrigatorio",
    invalid_type_error: "O campo 'question' deve ser texto",
  })
    .min(5, "O campo 'question' deve ter ao menos 5 caracteres")
    .max(500, "O campo 'question' deve ter no maximo 500 caracteres"),
  period: z.enum(["day", "week", "month"], {
    invalid_type_error: "O campo 'period' deve ser 'day', 'week' ou 'month'",
  })
    .nullish()
    .transform((valor) => valor ?? undefined),
});

export type VoipDiagnosticVoiceQaBody = z.infer<typeof VoipDiagnosticVoiceQaBodySchema>;
