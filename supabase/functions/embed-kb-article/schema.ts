import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

/** Teto de caracteres do texto enviado ao provedor de embeddings. */
export const MAX_TEXT = 20_000;

// Contrato de corpo da edge. As regras vieram, uma a uma, do validador declarativo
// legado que morava inline em `embed-kb-article/index.ts:49-52` (`validate(body,
// {...})` de `_shared/validate-schema.ts`) mais a funcao `recordKb` que ficava no
// mesmo arquivo (`index.ts:16-21`):
//
//   text:   optional(string({ max: MAX_TEXT }))  -> opcional, ate 20000
//   record: optional(recordKb)                   -> opcional; so `record.id` era
//                                                   obrigatorio, e em formato UUID
//
// E o 400 `{ error: "Missing input" }` de `index.ts:68` — que era falha de
// validacao de corpo com corpo de erro proprio, sem `code` — virou o `.refine`
// daqui: sem `text` util e sem `record` nao ha o que indexar, e isso agora sai no
// 422 do formato unico apontando `_body`.
//
// Propositalmente NAO e `.strict()` (nem o `record`): o validador legado so olhava
// as chaves do proprio schema (`validate-schema.ts:93`) e `recordKb` devolvia o
// objeto inteiro sem conferir o resto, entao o `record` que o webhook de banco
// manda (a linha toda de `kb_articles`) seguia valendo. Recusar chave extra agora
// quebraria o trigger em producao.
//
// `null` continua valendo por AUSENTE sem `.transform()`: o `optional()` legado
// convertia `null` em `undefined` (`validate-schema.ts:48-53`) e o handler so testa
// a verdade do valor, entao `null` cai no mesmo ramo. Sem transform a ENTRADA do
// schema e igual a SAIDA, e `parseContract` consegue tipar o dado.

/** Mesmo formato do `uuid()` legado (`validate-schema.ts:18-20`). */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Campos de texto do `record` que o handler le (`index.ts:66`). Aceitam `null`
 * porque a propria consulta do chamador devolve `excerpt: string | null`
 * (`src/hooks/useKnowledgeBase.ts:243`).
 */
const textoDoRegistro = (nome: string) =>
  z.string({ invalid_type_error: `O campo 'record.${nome}' deve ser texto` }).nullable().optional();

export const EmbedKbArticleBodySchema = z
  .object({
    text: z
      .string({ invalid_type_error: "O campo 'text' deve ser texto" })
      .max(MAX_TEXT, `O campo 'text' deve ter no maximo ${MAX_TEXT} caracteres`)
      .nullable()
      .optional(),
    record: z
      .object({
        id: z
          .string({
            required_error: "O campo 'record.id' e obrigatorio",
            invalid_type_error: "O campo 'record.id' deve ser texto",
          })
          .regex(UUID, "O campo 'record.id' deve ser um UUID"),
        title: textoDoRegistro("title"),
        excerpt: textoDoRegistro("excerpt"),
        content: textoDoRegistro("content"),
      }, { invalid_type_error: "O campo 'record' deve ser objeto" })
      .nullable()
      .optional(),
  })
  // Sem texto util e sem registro nao existe nada para indexar: era o
  // `{ error: "Missing input" }` 400 de `index.ts:68`. `text` vazio conta como
  // ausente porque o handler usava `text || record...` — string vazia ja caia no
  // ramo do registro.
  .refine((corpo) => Boolean(corpo.text) || Boolean(corpo.record), {
    message: "Informe 'text' ou 'record' para gerar o embedding",
  });

export type EmbedKbArticleBody = z.infer<typeof EmbedKbArticleBodySchema>;
