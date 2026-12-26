import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo da edge. Cada regra veio, uma a uma, do validador declarativo
// legado que morava inline em `notify-blocked-ip/index.ts:14-22`
// (`validate(body, { ... })` de `_shared/validate-schema.ts`):
//
//   user_id:   optional(uuid())              -> opcional, formato uuid, sem teto
//   ip:        string({ max: 60 })           -> obrigatorio, ate 60
//   email:     optional(string({ max: 254 }))-> opcional, ate 254
//   country:   optional(string({ max: 100 }))-> opcional, ate 100
//   city:      optional(string({ max: 100 }))-> opcional, ate 100
//   userAgent: optional(string({ max: 300 }))-> opcional, ate 300
//   timestamp: string({ max: 40 })           -> obrigatorio, ate 40
//
// Nada foi apertado: `ip` e `timestamp` seguem SEM piso (o legado so tinha `max`,
// entao string vazia era e continua aceita) e nenhum campo opcional virou
// obrigatorio. Propositalmente NAO e `.strict()`: o validador legado ignorava
// chave extra (`validate-schema.ts:93`, so itera as chaves do schema) e recusa-las
// agora quebraria chamador em producao — `Login.tsx` manda o corpo montado na tela.
export const NotifyBlockedIpBodySchema = z.object({
  // `uuid()` do legado (`validate-schema.ts:18-20`) e um `string({ pattern })` com
  // hex puro em cada bloco. O `.uuid()` do Zod exige versao 1-5 e variante 8/9/a/b,
  // ou seja, recusaria id que hoje passa; por isso o regex e o mesmo do legado.
  user_id: z.string({ invalid_type_error: "O campo 'user_id' deve ser texto" })
    .regex(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      "O campo 'user_id' deve ser um uuid",
    )
    // `optional()` do legado aceitava `null` e o convertia em `undefined`
    // (`validate-schema.ts:48-53`). `.optional()` puro do Zod recusaria `null` —
    // apertaria o criterio —, por isso `.nullish()` + transform.
    .nullish()
    .transform((valor) => valor ?? undefined),
  ip: z.string({
    required_error: "O campo 'ip' e obrigatorio",
    invalid_type_error: "O campo 'ip' deve ser texto",
  }).max(60, "O campo 'ip' deve ter no maximo 60 caracteres"),
  email: z.string({ invalid_type_error: "O campo 'email' deve ser texto" })
    .max(254, "O campo 'email' deve ter no maximo 254 caracteres")
    .nullish()
    .transform((valor) => valor ?? undefined),
  country: z.string({ invalid_type_error: "O campo 'country' deve ser texto" })
    .max(100, "O campo 'country' deve ter no maximo 100 caracteres")
    .nullish()
    .transform((valor) => valor ?? undefined),
  city: z.string({ invalid_type_error: "O campo 'city' deve ser texto" })
    .max(100, "O campo 'city' deve ter no maximo 100 caracteres")
    .nullish()
    .transform((valor) => valor ?? undefined),
  userAgent: z.string({ invalid_type_error: "O campo 'userAgent' deve ser texto" })
    .max(300, "O campo 'userAgent' deve ter no maximo 300 caracteres")
    .nullish()
    .transform((valor) => valor ?? undefined),
  timestamp: z.string({
    required_error: "O campo 'timestamp' e obrigatorio",
    invalid_type_error: "O campo 'timestamp' deve ser texto",
  }).max(40, "O campo 'timestamp' deve ter no maximo 40 caracteres"),
});

export type NotifyBlockedIpBody = z.infer<typeof NotifyBlockedIpBodySchema>;
