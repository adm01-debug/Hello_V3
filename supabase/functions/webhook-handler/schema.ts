/**
 * Contrato versionado do webhook generico.
 *
 * V1 e o contrato de HOJE, retrocompativel: reusa `WebhookEventSchema` tal como
 * esta (so `id` e `type` obrigatorios, campos extras aceitos pelo catchall e as
 * regras numericas finitas vindas de `_shared/numeric-schemas.ts` — nenhuma delas
 * reescrita aqui). Ele segue aceito enquanto o provedor nao migra: cortar V1
 * agora derrubaria as entregas em producao.
 *
 * V2 deriva de V1 e so aperta o que o consumidor do CRM precisa para nao
 * adivinhar: `source` (vira o provider da inbox), `timestamp` em ISO-8601 e
 * `data` como objeto. Nao abre nenhum catchall alem do que V1 ja permitia.
 *
 * ## RISCO ABERTO: ligar o V2 quebra a idempotencia de quem ja entrega em v1
 *
 * A chave unica da inbox e (provider, event_id)
 * (`supabase/migrations/20261129240000_webhook_inbox.sql:30`) e o provider sai de
 * `source ?? 'generic'` (`./handler.ts`, `providerDaInbox`). No v1 `source` e
 * opcional, entao o provedor de hoje grava como `'generic'`; no V2 `source` e
 * obrigatorio e o MESMO `event_id` reentregue passa a gravar sob outro provider.
 * Resultado: a linha antiga nao casa, uma segunda linha e criada e a acao de CRM
 * e enfileirada DUAS VEZES para o mesmo evento.
 *
 * Por isso o V2 NAO esta ligado para nenhum provedor — so existe quando o
 * chamador pede explicitamente (`?v=v2` ou `x-contract-version: v2`), e nenhuma
 * URL cadastrada pede. Antes de habilita-lo para um provedor que ja entrega em
 * v1 e preciso DECIDIR a chave, e a decisao e do dono porque envolve banco em
 * producao:
 *   a) manter o provider `'generic'` tambem no v2 (nao altera a inbox, mas
 *      amarra todos os provedores a uma chave so), ou
 *   b) migrar a inbox (backfill de `provider` e/ou nova chave de idempotencia).
 * Nao ha migration escrita para nenhuma das duas; qualquer DDL aqui e decisao do
 * dono. O comportamento atual do calculo de provider esta coberto em
 * `./__tests__/handler.test.ts`.
 */

import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";
import { WebhookEventSchema } from "../_shared/external-payload-schemas.ts";

/** Contrato atual, retrocompativel. Identico ao envelope generico de hoje. */
export const WebhookHandlerV1Schema = WebhookEventSchema;

/** Contrato apertado: `source`, `timestamp` ISO-8601 e `data` passam a ser obrigatorios. */
export const WebhookHandlerV2Schema = WebhookHandlerV1Schema.extend({
  source: z.string().min(1, "O campo 'source' e obrigatorio no V2").max(128),
  timestamp: z.string().datetime({
    message: "O campo 'timestamp' deve ser ISO-8601 no V2",
  }),
  data: z.record(z.unknown()),
});

export type WebhookHandlerV1 = z.infer<typeof WebhookHandlerV1Schema>;
export type WebhookHandlerV2 = z.infer<typeof WebhookHandlerV2Schema>;
