import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo da edge. Cada regra veio, uma a uma, do validador declarativo
// legado que morava inline em `search-calls/index.ts:35-44` (`validate(body, {...})`
// de `_shared/validate-schema.ts`):
//
//   query:              string({ min: 1, max: 200 })        -> obrigatorio, 1..200
//   agentName:          optional(string({ max: 100 }))      -> opcional, ate 100
//   limit:              optional(number({ min: 1, max: 100 }))
//   offset:             optional(number({ min: 0, max: 10000 }))
//   dateFrom:           optional(string({ max: 40 }))
//   dateTo:             optional(string({ max: 40 }))
//   minDurationSeconds: optional(number({ min: 0, max: 36000 }))
//   momentType:         optional(string({ max: 50 }))
//
// Nada foi apertado. Propositalmente NAO e `.strict()`: o validador legado so
// iterava as chaves do proprio schema (`validate-schema.ts:93`), entao chave extra
// era ignorada — e o unico chamador do repo espalha um objeto de filtros no corpo
// (`src/hooks/useCallSearch.ts:40-45`, `...filters`), logo recusar chave extra
// quebraria a busca em producao.
//
// `dateFrom`/`dateTo` seguem como texto livre de ate 40 caracteres: o handler
// passa o valor cru para `.gte('created_at', ...)` (index.ts:91-92) e exigir
// ISO-8601 aqui recusaria formato que o Postgres hoje aceita.

/**
 * Numero no mesmo criterio do `number()` legado (`validate-schema.ts:22-39`):
 * aceita numero de verdade OU string numerica nao vazia (`Number(valor)`),
 * exige finito e aplica min/max. `.nullish()` porque o `optional()` legado
 * (`validate-schema.ts:48-53`) tratava `null` como ausente, e `.optional()` puro
 * do Zod recusaria `null` — apertaria o criterio.
 *
 * NAO usa `z.preprocess`, pelo mesmo motivo que `voip-recommendation-simulate`
 * (`voip-recommendation-simulate/schema.ts:30-35`) evita: medido em 26/12/2026
 * com este schema, o `preprocess` do Zod 3.22 pula o parse interno quando JA
 * existe issue no contexto, entao `{"query":"ok","limit":999,"offset":-5}`
 * devolvia `fields` com APENAS `limit` e `{"query":123,"limit":"abc"}` com
 * APENAS `query` — o cliente corrigia um campo por vez. Com uniao + `transform`
 * o contexto de cada campo e independente e `fields` nomeia todos.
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

/** Texto opcional com teto, no criterio do `optional(string({ max }))` legado. */
const textoOpcional = (nome: string, max: number) =>
  z
    .string({ invalid_type_error: `O campo '${nome}' deve ser texto` })
    .max(max, `O campo '${nome}' deve ter no maximo ${max} caracteres`)
    .nullish()
    .transform((valor) => valor ?? undefined);

export const SearchCallsBodySchema = z.object({
  query: z
    .string({
      required_error: "O campo 'query' e obrigatorio",
      invalid_type_error: "O campo 'query' deve ser texto",
    })
    .min(1, "O campo 'query' e obrigatorio")
    .max(200, "O campo 'query' deve ter no maximo 200 caracteres"),
  agentName: textoOpcional("agentName", 100),
  limit: numeroOpcional("limit", 1, 100),
  offset: numeroOpcional("offset", 0, 10000),
  dateFrom: textoOpcional("dateFrom", 40),
  dateTo: textoOpcional("dateTo", 40),
  minDurationSeconds: numeroOpcional("minDurationSeconds", 0, 36000),
  momentType: textoOpcional("momentType", 50),
});

export type SearchCallsBody = z.infer<typeof SearchCallsBodySchema>;
