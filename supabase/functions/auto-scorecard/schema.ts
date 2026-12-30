import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo da edge. Esta edge NAO tinha schema nenhum: o handler lia
// `body.call_session_id ?? body.callSessionId` e checava a mao em
// `auto-scorecard/index.ts:56-57`, respondendo `400 { error: "call_session_id
// required" }` (sem `code`) quando o valor era vazio.
//
// Por isso o schema aceita AS DUAS grafias, cada uma opcional, e exige pelo menos
// uma no `.refine` — exatamente o que o `??` fazia. Aceitar so `call_session_id`
// (a grafia que o trigger `trigger_auto_scorecard` manda, migration
// 20261126100000_edge_function_urls_from_vault.sql:141) quebraria quem chama com
// `callSessionId`, que hoje funciona.
//
// Pisos e tetos: `.min(1)` reproduz o `!callSessionId` de antes (string vazia ja
// era recusada). O `.max(100)` e NOVO — antes nao havia teto —, e o mesmo teto de
// id usado em `_shared/numeric-body-schemas.ts:7`; um id de chamada e um uuid de 36.
// Propositalmente NAO e `.strict()`: o corpo do trigger pode ganhar chave nova sem
// derrubar o enfileiramento.
const idDaSessao = (campo: string) =>
  z.string({ invalid_type_error: `O campo '${campo}' deve ser texto` })
    .min(1, `O campo '${campo}' nao pode ser vazio`)
    .max(100, `O campo '${campo}' deve ter no maximo 100 caracteres`)
    // Chamador que manda `"call_session_id": null` nao pode virar 422 de tipo: o
    // `??` de antes tratava null como ausente e caia no 400 de obrigatoriedade.
    .nullish()
    .transform((valor) => valor ?? undefined);

export const AutoScorecardBodySchema = z.object({
  call_session_id: idDaSessao("call_session_id"),
  callSessionId: idDaSessao("callSessionId"),
}).refine((corpo) => (corpo.call_session_id ?? corpo.callSessionId) !== undefined, {
  // `path` aponta a grafia canonica (a do trigger) para o 422 nunca sair com
  // `fields[].field` vazio.
  path: ["call_session_id"],
  message: "Informe 'call_session_id' (ou 'callSessionId')",
});

export type AutoScorecardBody = z.infer<typeof AutoScorecardBodySchema>;
