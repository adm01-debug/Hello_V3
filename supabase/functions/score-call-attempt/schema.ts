import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo da edge. Regras copiadas uma a uma do validador declarativo
// legado que morava inline em `score-call-attempt/index.ts:26-30`
// (`validate(body, { ... })` de `_shared/validate-schema.ts`):
//
//   contact_id:  optional(string())            -> opcional, texto sem teto
//   phone:       string({ min: 6, max: 30 })   -> OBRIGATORIO, 6..30
//   region_code: optional(string({ max: 5 }))  -> opcional, ate 5
//
// `phone` era o unico obrigatorio e segue sendo: a edge pontua a tentativa de
// ligacao a partir do numero (RPC `check_dnc`). `phone` NAO ganhou formato (E.164
// ou so digitos): o legado aceitava qualquer texto de 6 a 30 e o front manda o
// numero como o usuario digitou; exigir formato recusaria com 422 chamada que
// hoje responde 200. `region_code` segue sem enum pelo mesmo motivo (o handler
// cai em 'BR' quando ausente e repassa o resto a RPC `check_calling_hours`).
// Propositalmente NAO e `.strict()`: o validador legado ignorava chave extra
// (`validate-schema.ts:93`, que so itera as chaves do schema).
//
// `optional()` do legado aceitava `null` e o convertia em `undefined`
// (`validate-schema.ts:48-53`). `.optional()` puro do Zod recusaria `null`, e o
// handler depende do `undefined` para o default `region_code = 'BR'` —
// dai `.nullish()` + transform nos opcionais.
const opcional = <T extends z.ZodTypeAny>(schema: T) =>
  schema.nullish().transform((valor) => valor ?? undefined);

export const ScoreCallAttemptBodySchema = z.object({
  contact_id: opcional(z.string({ invalid_type_error: "O campo 'contact_id' deve ser texto" })),
  phone: z.string({
    required_error: "O campo 'phone' e obrigatorio",
    invalid_type_error: "O campo 'phone' deve ser texto",
  })
    .min(6, "O campo 'phone' deve ter ao menos 6 caracteres")
    .max(30, "O campo 'phone' deve ter no maximo 30 caracteres"),
  region_code: opcional(
    z.string({ invalid_type_error: "O campo 'region_code' deve ser texto" })
      .max(5, "O campo 'region_code' deve ter no maximo 5 caracteres"),
  ),
});

export type ScoreCallAttemptBody = z.infer<typeof ScoreCallAttemptBodySchema>;
