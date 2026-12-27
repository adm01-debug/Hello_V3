import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo da edge. Cada regra veio, uma a uma, do validador declarativo
// legado que morava inline em `notify-new-device/index.ts:14-25`
// (`validate(body, { ... })` de `_shared/validate-schema.ts`):
//
//   user_id:       optional(uuid())               -> opcional, formato uuid
//   ip:            string({ max: 60 })            -> obrigatorio, ate 60
//   country:       optional(string({ max: 100 })) -> opcional, ate 100
//   city:          optional(string({ max: 100 })) -> opcional, ate 100
//   browser:       optional(string({ max: 100 })) -> opcional, ate 100
//   os:            optional(string({ max: 100 })) -> opcional, ate 100
//   device:        optional(string({ max: 100 })) -> opcional, ate 100
//   timestamp:     string({ max: 40 })            -> obrigatorio, ate 40
//   isNewIP:       optional(boolean())            -> opcional, booleano estrito
//   isNewBrowser:  optional(boolean())            -> opcional, booleano estrito
//
// Nada foi apertado: `ip` e `timestamp` seguem SEM piso (o legado so tinha `max`,
// entao string vazia era e continua aceita), os booleanos seguem estritos (o
// legado recusava "true" em texto, `validate-schema.ts:41-46`) e nenhum campo
// opcional virou obrigatorio. Propositalmente NAO e `.strict()`: o validador legado
// ignorava chave extra (`validate-schema.ts:93`) e recusa-las agora quebraria
// chamador em producao.
export const NotifyNewDeviceBodySchema = z.object({
  // `uuid()` do legado (`validate-schema.ts:18-20`) e hex puro em cada bloco. O
  // `.uuid()` do Zod exige versao 1-5 e variante 8/9/a/b, ou seja, recusaria id
  // que hoje passa; por isso o regex e o mesmo do legado.
  user_id: z.string({ invalid_type_error: "O campo 'user_id' deve ser texto" })
    .regex(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      "O campo 'user_id' deve ser um uuid",
    )
    // `optional()` do legado aceitava `null` e o convertia em `undefined`
    // (`validate-schema.ts:48-53`); `.optional()` puro recusaria `null`.
    .nullish()
    .transform((valor) => valor ?? undefined),
  ip: z.string({
    required_error: "O campo 'ip' e obrigatorio",
    invalid_type_error: "O campo 'ip' deve ser texto",
  }).max(60, "O campo 'ip' deve ter no maximo 60 caracteres"),
  country: z.string({ invalid_type_error: "O campo 'country' deve ser texto" })
    .max(100, "O campo 'country' deve ter no maximo 100 caracteres")
    .nullish()
    .transform((valor) => valor ?? undefined),
  city: z.string({ invalid_type_error: "O campo 'city' deve ser texto" })
    .max(100, "O campo 'city' deve ter no maximo 100 caracteres")
    .nullish()
    .transform((valor) => valor ?? undefined),
  browser: z.string({ invalid_type_error: "O campo 'browser' deve ser texto" })
    .max(100, "O campo 'browser' deve ter no maximo 100 caracteres")
    .nullish()
    .transform((valor) => valor ?? undefined),
  os: z.string({ invalid_type_error: "O campo 'os' deve ser texto" })
    .max(100, "O campo 'os' deve ter no maximo 100 caracteres")
    .nullish()
    .transform((valor) => valor ?? undefined),
  device: z.string({ invalid_type_error: "O campo 'device' deve ser texto" })
    .max(100, "O campo 'device' deve ter no maximo 100 caracteres")
    .nullish()
    .transform((valor) => valor ?? undefined),
  timestamp: z.string({
    required_error: "O campo 'timestamp' e obrigatorio",
    invalid_type_error: "O campo 'timestamp' deve ser texto",
  }).max(40, "O campo 'timestamp' deve ter no maximo 40 caracteres"),
  isNewIP: z.boolean({ invalid_type_error: "O campo 'isNewIP' deve ser booleano" })
    .nullish()
    .transform((valor) => valor ?? undefined),
  isNewBrowser: z.boolean({ invalid_type_error: "O campo 'isNewBrowser' deve ser booleano" })
    .nullish()
    .transform((valor) => valor ?? undefined),
});

export type NotifyNewDeviceBody = z.infer<typeof NotifyNewDeviceBodySchema>;
