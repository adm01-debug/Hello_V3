import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

/** Dimensao aceita em cada amostra de embedding (handler legado, `index.ts:57`). */
export const DIM_MIN = 8;
export const DIM_MAX = 1024;

// Contrato de corpo da edge. As regras vieram, uma a uma, do que o handler lia do
// corpo antes desta etapa (`enroll-voice/index.ts:40-64`):
//
//   label:     optional(string({ max: 64 })) do validador legado (`index.ts:42-44`),
//              aplicado sobre `body.label ?? 'primary'` — ou seja, ausente e `null`
//              ja viravam 'primary'.
//   embedding: checado a mao (`index.ts:52-61`): `number[]` (uma amostra) ou
//              `number[][]` (varias), cada amostra com 8..1024 posicoes.
//   summary:   lido direto (`index.ts:64`): objeto vira `feature_summary`, qualquer
//              outro valor vira `null`. Nunca foi motivo de erro — por isso aqui e
//              `z.unknown()`, e nao um objeto validado: exigir forma agora recusaria
//              chamador que hoje recebe 200.
//
// Propositalmente NAO e `.strict()`, e nenhum campo ganhou `.transform()`: assim a
// ENTRADA do schema e igual a SAIDA e `parseContract` (que recebe `z.ZodType<T>`,
// com entrada e saida no mesmo `T`) consegue tipar o dado.

/**
 * Mesma classificacao do handler legado (`index.ts:52-61`), inclusive o criterio
 * de "e matriz quando o primeiro item e array". As POSICOES seguem sem checagem de
 * tipo de propositio: o codigo antigo so media o tamanho, entao exigir numero aqui
 * recusaria com 422 payload que hoje responde 200 (a coluna `embedding` e JSONB,
 * nao `vector`, entao nem o banco barra).
 */
const embeddingLegado = z.unknown().superRefine((valor, ctx) => {
  const amostras = Array.isArray(valor) && Array.isArray(valor[0])
    ? valor
    : Array.isArray(valor)
    ? [valor]
    : [];

  const valido = amostras.length > 0 &&
    amostras.every((amostra) =>
      Array.isArray(amostra) && amostra.length >= DIM_MIN && amostra.length <= DIM_MAX
    );

  if (!valido) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Embedding invalido (${DIM_MIN}-${DIM_MAX} dims)`,
    });
  }
});

export const EnrollVoiceBodySchema = z.object({
  // `null` continua valendo por ausente (virava 'primary' no handler legado).
  label: z
    .string({ invalid_type_error: "O campo 'label' deve ser texto" })
    .max(64, "O campo 'label' deve ter no maximo 64 caracteres")
    .nullable()
    .optional(),
  embedding: embeddingLegado,
  summary: z.unknown().optional(),
});

export type EnrollVoiceBody = z.infer<typeof EnrollVoiceBodySchema>;
