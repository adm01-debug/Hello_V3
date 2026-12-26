import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo da edge voip-recommendation-simulate.
//
// Regras copiadas do validador declarativo legado inline em `index.ts:159-164`:
//   recommendationId: string({ min: 1, max: 200 })     -> obrigatorio, nao vazio
//   mos:              optional(number({ min: -2, max: 2 }))
//   jitter:           optional(number({ min: -200, max: 200 }))
//   packetLoss:       optional(number({ min: -100, max: 100 }))
// O criterio de aceitacao nao muda nesta etapa; muda so o corpo do erro
// (400 BAD_REQUEST -> 422 VALIDATION_ERROR / 400 INVALID_JSON de
// `_shared/contract.ts`).
//
// `optional()` do legado (`_shared/validate-schema.ts:48-53`) trata `null` como
// AUSENTE; `.optional()` puro do Zod recusaria `null` e quebraria chamador que
// hoje manda `"mos": null`. Dai o `null` virar `undefined` dentro do preprocess
// de `numeroOpcional`, preservando o criterio atual.
//
// Propositalmente NAO e `.strict()`: chave extra sempre foi ignorada
// (`validate-schema.ts:93` so itera as chaves do schema).

/**
 * Numero opcional no mesmo criterio do `number()` legado
 * (`_shared/validate-schema.ts:22-39`): aceita numero de verdade OU string
 * numerica nao vazia (`Number(valor)`), exige finito e aplica min/max. Recusar
 * string aqui apertaria o criterio e passaria a recusar chamador que hoje manda
 * `"mos": "1.5"`; string vazia ou so com espaco segue recusada (o legado so
 * convertia quando `valor.trim() !== ''`), e `Infinity` tambem.
 *
 * NAO usa `z.preprocess` (a forma de `search-calls/schema.ts:33-45`) de proposito:
 * medido em 26/12/2026 com este mesmo schema, o `preprocess` do Zod 3.22 pula o
 * parse interno quando JA existe issue no contexto, entao
 * `{ recommendationId: 42, mos: "muito", jitter: true }` devolvia `fields` com
 * APENAS `recommendationId` — o cliente corrigia um campo por vez. Com uniao +
 * `transform` o contexto do campo e independente e `fields` nomeia os quatro.
 */
const numeroOpcional = (nome: string, min: number, max: number) =>
  z
    .union([z.number(), z.string()], {
      errorMap: () => ({ message: `O campo '${nome}' deve ser numero` }),
    })
    .nullish()
    .transform((valor, ctx): number | undefined => {
      if (valor === null || valor === undefined) return undefined;
      const n = typeof valor === "number" ? valor : valor.trim() === "" ? Number.NaN : Number(valor);
      const recusar = (mensagem: string) => {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: mensagem });
        return z.NEVER;
      };
      if (!Number.isFinite(n)) return recusar(`O campo '${nome}' deve ser numero finito`);
      if (n < min) return recusar(`O campo '${nome}' deve ser no minimo ${min}`);
      if (n > max) return recusar(`O campo '${nome}' deve ser no maximo ${max}`);
      return n;
    });

export const VoipRecommendationSimulateBodySchema = z.object({
  recommendationId: z.string({
    required_error: "O campo 'recommendationId' e obrigatorio",
    invalid_type_error: "O campo 'recommendationId' deve ser texto",
  })
    .min(1, "O campo 'recommendationId' e obrigatorio")
    .max(200, "O campo 'recommendationId' deve ter no maximo 200 caracteres"),
  mos: numeroOpcional("mos", -2, 2),
  jitter: numeroOpcional("jitter", -200, 200),
  packetLoss: numeroOpcional("packetLoss", -100, 100),
});

export type VoipRecommendationSimulateBody = z.infer<typeof VoipRecommendationSimulateBodySchema>;
