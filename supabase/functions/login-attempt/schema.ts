import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Endpoint publico de lockout: antes o corpo era checado na mao e qualquer erro
// virava um 400 generico ("Parametros invalidos") sem dizer qual campo falhou.
// O schema mantem o MESMO criterio de aceitacao da regra antiga de index.ts
// (`email.trim().toLowerCase()`, nao vazio, ate 255 caracteres e contendo "@")
// e a lista de acoes; o que muda e so a resposta, que agora nomeia o campo errado.
//
// O criterio de "@" e proposital: NAO use `.email()` aqui. A regra do Zod recusa
// endereco com dominio interno ou sem TLD (admin@localhost, user@intranet,
// user@10.0.0.25, user@dominio_interno.com, a@b.c) que esta edge sempre aceitou.
// Como `check` e chamado antes do signIn, recusar o corpo vira erro em
// supabase.functions.invoke -> `unknown: true` em src/hooks/useLoginLockout.ts:42
// -> `return` antes do signIn em src/pages/Login.tsx:77, ou seja: a conta fica
// impedida de logar. Apertar para `.email()` exige antes conferir os enderecos
// reais em auth.users e alinhar o criterio do front em src/pages/Login.tsx:67,
// que ainda usa `includes('@')`.
//
// Propositalmente NAO e `.strict()`: chaves extras continuam sendo ignoradas
// para nao quebrar chamador antigo.
export const LoginAttemptBodySchema = z.object({
  email: z.string({ required_error: "O campo 'email' e obrigatorio" })
    .trim()
    .min(1, "O campo 'email' e obrigatorio")
    .max(255, "O campo 'email' deve ter no maximo 255 caracteres")
    .toLowerCase()
    .refine((valor) => valor.includes("@"), "O campo 'email' deve conter '@'"),
  action: z.enum(["login", "check", "fail", "success"], {
    required_error: "O campo 'action' e obrigatorio",
    invalid_type_error: "O campo 'action' deve ser 'login' ou 'check'",
  }),
  // So a acao `login` usa. Vai direto ao Auth: nunca para log, banco ou resposta.
  password: z.string().min(1, "O campo 'password' e obrigatorio").max(256, "O campo 'password' deve ter no maximo 256 caracteres").optional(),
}).refine((c) => c.action !== "login" || c.password !== undefined, {
  path: ["password"],
  message: "O campo 'password' e obrigatorio",
});

export type LoginAttemptBody = z.infer<typeof LoginAttemptBodySchema>;
