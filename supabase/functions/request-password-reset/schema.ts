import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';
import { normalizarEmail, TAMANHO_MAXIMO_EMAIL } from './email.ts';

// Pedido publico de reset de senha. O handler le UM unico campo do corpo —
// `email` — e ele e obrigatorio de fato: sem email utilizavel a edge respondia
// 400 antes de qualquer consulta (index.ts, trecho do `sanitizedEmail`).
//
// O `transform` reusa `normalizarEmail` para o trim/lowercase nao ganhar uma
// segunda implementacao aqui; o `refine` existe porque ela devolve `null` para
// valor que nao serve e o handler precisa receber string ja normalizada.
//
// O `.trim()` vem ANTES do `.min(1)` (como em login-attempt/schema.ts:23-24):
// sem ele `{"email":"   "}` passava pelo `min(1)` com os espacos, so era aparado
// no `transform` e chegava ao handler como string vazia — que varre ate 20
// paginas de `auth.admin.listUsers` (index.ts:58-73) por pedido anonimo.
export const RequestPasswordResetBodySchema = z.object({
  email: z
    .string({ required_error: 'Email e obrigatorio', invalid_type_error: 'Email deve ser texto' })
    // `.max()` ANTES do `.trim()`: `normalizarEmail` (email.ts:15) media o valor
    // CRU, entao medir o aparado aceitaria 256 caracteres com espaco na ponta num
    // endpoint anonimo que varre ate 20 paginas de `auth.admin.listUsers`.
    .max(TAMANHO_MAXIMO_EMAIL, `Email deve ter no maximo ${TAMANHO_MAXIMO_EMAIL} caracteres`)
    .trim()
    .min(1, 'Email e obrigatorio')
    .transform(normalizarEmail)
    // Inalcancavel depois do `.trim().min(1).max(...)` (nao sobra valor para o
    // qual `normalizarEmail` devolva `null`); fica porque e ele que estreita o
    // tipo de `string | null` para `string` — sem ele o handler quebra.
    .refine((valor): valor is string => valor !== null, { message: 'Email invalido' }),
});

export type RequestPasswordResetBody = z.infer<typeof RequestPasswordResetBodySchema>;
