import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo da edge. A regra veio do validador declarativo legado que
// morava inline em `compute-best-time/index.ts:31` (`validate(body, {...})` de
// `_shared/validate-schema.ts`):
//
//   contact_id: optional(string())  -> opcional, sem piso e sem teto
//
// O handler le UM unico campo (`index.ts:34-38`): com `contact_id` recalcula so
// aquele contato, sem ele varre ate 200. Corpo vazio e, portanto, chamada valida —
// o unico chamador do repo manda `{}` ou `{ contact_id }`
// (`src/hooks/useBestTimeToContact.ts:60`).
//
// Propositalmente NAO e `.strict()`: o validador legado so olhava as chaves do
// proprio schema (`validate-schema.ts:93`), entao chave extra era ignorada e
// recusa-la agora quebraria chamador em producao.
//
// `null` continua valendo por AUSENTE sem `.transform()`: o legado convertia
// `null` em `undefined` (`validate-schema.ts:48-53`) e o handler so testa a
// verdade do valor (`if (targetContactId)`), entao `null` ja cai no mesmo ramo.
// Sem transform a ENTRADA do schema e igual a SAIDA, e `parseContract` consegue
// tipar o dado (ele recebe `z.ZodType<T>`, onde entrada e saida sao o mesmo `T`).
export const ComputeBestTimeBodySchema = z.object({
  // Teto novo, e o unico: `contact_id` e comparado com a coluna `id` (uuid) em
  // `.eq('id', ...)`, entao 100 caracteres nunca recusam um id real (uuid tem 36)
  // e impedem que string sem limite nenhum siga para a consulta.
  contact_id: z
    .string({ invalid_type_error: "O campo 'contact_id' deve ser texto" })
    .max(100, "O campo 'contact_id' deve ter no maximo 100 caracteres")
    .nullable()
    .optional(),
});

export type ComputeBestTimeBody = z.infer<typeof ComputeBestTimeBodySchema>;
