import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo da edge voip-executive-narrative.
//
// Regras copiadas do validador declarativo legado inline em `index.ts:76-79`:
//   period: oneOf('week','month')                  -> OBRIGATORIO (sem default:
//     `PERIOD_DAYS` so tem 'week' e 'month', e `index.ts:84` usa o valor direto)
//   format: optional(oneOf('markdown','plain'))    -> opcional; ausente vira
//     'markdown' no proprio handler (`index.ts:85`), por isso o default NAO entra
//     no schema: poria `format` no dado validado onde o legado deixava `undefined`.
// O criterio de aceitacao nao muda nesta etapa; muda so o corpo do erro
// (400 BAD_REQUEST -> 422 VALIDATION_ERROR de `_shared/contract.ts`).
//
// `optional()` do legado (`_shared/validate-schema.ts:48-53`) trata `null` como
// AUSENTE; `.optional()` puro do Zod recusaria `null` e quebraria chamador que
// hoje manda `"format": null`. Dai `.nullish()` + transform para `undefined`.
//
// Propositalmente NAO e `.strict()`: chave extra sempre foi ignorada
// (`validate-schema.ts:93` so itera as chaves do schema).
export const VoipExecutiveNarrativeBodySchema = z.object({
  period: z.enum(["week", "month"], {
    required_error: "O campo 'period' e obrigatorio",
    invalid_type_error: "O campo 'period' deve ser 'week' ou 'month'",
  }),
  format: z.enum(["markdown", "plain"], {
    invalid_type_error: "O campo 'format' deve ser 'markdown' ou 'plain'",
  })
    .nullish()
    .transform((valor) => valor ?? undefined),
});

export type VoipExecutiveNarrativeBody = z.infer<typeof VoipExecutiveNarrativeBodySchema>;
