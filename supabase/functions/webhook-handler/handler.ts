// Transporte do webhook generico, separado de `index.ts` so para ser testavel:
// `index.ts` chama `serve(...)` no topo do modulo, entao importa-lo em teste
// subiria uma porta e a fiacao versao->schema, o 422 de versao e o 400 de JSON
// invalido ficavam com cobertura zero (a suite so exercitava os schemas).
// O corpo veio inteiro de `index.ts`; alem da mudanca de transporte, so entraram
// as desta etapa: resolucao da versao do contrato, respostas no formato unico,
// a chave `version` (aditiva) no corpo 200 e a extracao de `providerDaInbox`.

import { buildCorsHeaders } from "../_shared/cors.ts";
import { verifyWebhookSignature } from "../_shared/hmac.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { parseNumericSafely } from "../_shared/numeric-schemas.ts";
import {
  type ContractVersion,
  DEFAULT_CONTRACT_VERSION,
  descontinuacaoHeaders,
  invalidJsonResponse,
  resolveContractVersionDetalhada,
  unknownVersionResponse,
  validationErrorResponse,
} from "../_shared/contract.ts";
import { WebhookHandlerV1Schema, WebhookHandlerV2Schema } from "./schema.ts";

export async function handler(req: Request): Promise<Response> {
  const cors = buildCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

  const requestId = req.headers.get('x-request-id') ?? crypto.randomUUID();

  // 1. Verify Signature
  const isValid = await verifyWebhookSignature(req, 'generic-provider', 'x-webhook-signature');

  if (!isValid) {
    // Audit failed attempt
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { error: auditError } = await supabase.from('audit_logs').insert({
      action: 'WEBHOOK_SIGNATURE_FAILURE',
      resource_type: 'webhook',
      resource_id: 'generic-handler',
      details: {
        ip: req.headers.get('x-forwarded-for'),
        userAgent: req.headers.get('user-agent'),
        url: req.url,
        request_id: requestId,
      }
    });
    // A rejeicao vale mesmo sem a trilha; a falha fica registrada no log da funcao.
    if (auditError) console.error('webhook-handler: falha ao auditar assinatura invalida', auditError);

    return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Invalid signature', request_id: requestId }), {
      status: 401,
      headers: { ...cors, 'Content-Type': 'application/json', 'x-request-id': requestId }
    });
  }

  const contratoHeaders = { ...cors, 'x-request-id': requestId };

  // Versao do contrato (?v= ou x-contract-version). Desconhecida na QUERY cai no v1
  // (a URL ja esta cadastrada no provedor; 4xx aqui descartaria o evento, porque
  // provedor nao reentrega 4xx) e so avisa no log — mesma escolha de
  // whatsapp-inbound/index.ts:25, que compara a versao literal (`version === 'v2'`,
  // index.ts:44) e por isso tambem nao trata `?v=2` como v2; la o header nem chega a
  // ser lido, e o porque esta em index.ts:26-29. Desconhecida no HEADER
  // `x-contract-version`, que nasceu nesta etapa e ninguem manda, segue 422.
  const pedidoDeVersao = resolveContractVersionDetalhada(req);
  let version: ContractVersion;
  if (pedidoDeVersao.version !== null) {
    version = pedidoDeVersao.version;
  } else if (pedidoDeVersao.fonte === 'header') {
    return unknownVersionResponse(pedidoDeVersao.pedida, contratoHeaders, requestId);
  } else {
    console.warn(
      '[webhook]', requestId, 'versao desconhecida na query:', pedidoDeVersao.pedida.slice(0, 16),
      '- seguindo no', DEFAULT_CONTRACT_VERSION,
    );
    version = DEFAULT_CONTRACT_VERSION;
  }

  // Aviso de descontinuacao da versao JA resolvida: so informa (`Deprecation`,
  // `Sunset`, `Link` para a sucessora) e nao muda status, corpo nem a ordem das
  // checagens. `{}` enquanto a versao nao estiver no registro de `contract.ts`.
  const avisoVersao = descontinuacaoHeaders(version);
  const headersDaVersao = { ...contratoHeaders, ...avisoVersao };

  let rawPayload: unknown;
  try {
    rawPayload = await req.json();
  } catch {
    return invalidJsonResponse(headersDaVersao, requestId);
  }

  const schemaDaVersao = version === 'v2' ? WebhookHandlerV2Schema : WebhookHandlerV1Schema;
  const parsed = await parseNumericSafely(schemaDaVersao, rawPayload, {
    requestId,
    functionName: 'webhook-handler',
    field: 'event',
  });

  if (!parsed.ok) {
    return validationErrorResponse(parsed.error, headersDaVersao, requestId);
  }

  // Etapa 226 (A-073): antes daqui o evento era so logado e descartado — o provedor
  // recebia 200 e o dado sumia. Agora ele e gravado na entrada idempotente
  // (webhook_inbox, chave provider+event_id) e enfileirado para o CRM.
  // Reenvio do mesmo evento devolve 200 sem criar linha nova.
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const provider = providerDaInbox(parsed.data);
    const crmAction = crmActionFor(parsed.data.type);

    const { data, error } = await supabase.rpc('webhook_inbox_receive', {
      p_provider: provider,
      p_event_id: parsed.data.id,
      p_event_type: parsed.data.type,
      p_payload: parsed.data as unknown as Record<string, unknown>,
      p_crm_action: crmAction,
    });

    if (error) throw error;

    const linha = Array.isArray(data) ? data[0] : data;
    const created = linha?.created === true;

    console.log(
      '[webhook]', requestId, 'event:', parsed.data.type, 'id:', parsed.data.id,
      created ? 'gravado' : 'reenvio (idempotente)',
    );

    return new Response(
      JSON.stringify({
        success: true,
        version,
        duplicate: !created,
        inbox_id: linha?.inbox_id ?? null,
        request_id: requestId,
      }),
      { headers: { ...cors, ...avisoVersao, 'Content-Type': 'application/json', 'x-request-id': requestId } },
    );
  } catch (err) {
    // 500 aqui e proposital: o evento NAO foi guardado, entao o provedor precisa
    // reentregar. Devolver 200 esconderia a perda (e o erro que a etapa 015 corrigiu).
    console.error('webhook-handler: falha ao gravar o evento', requestId, err);
    return new Response(
      JSON.stringify({ error: 'Falha ao registrar o evento', request_id: requestId }),
      { status: 500, headers: { ...cors, 'Content-Type': 'application/json', 'x-request-id': requestId } },
    );
  }
}

/**
 * Provider gravado na inbox. Metade da chave de idempotencia
 * (provider, event_id) de `supabase/migrations/20261129240000_webhook_inbox.sql:30`
 * — ver o bloco de risco em `./schema.ts` antes de ligar o V2 para um provedor
 * que ja entrega em v1.
 */
export function providerDaInbox(data: { source?: string }): string {
  return data.source ?? 'generic';
}

/** Tipo do evento externo -> acao da fila do CRM. Sem mapeamento, o evento e guardado e marcado 'ignored'. */
export function crmActionFor(eventType: string): string | null {
  const mapa: Record<string, string> = {
    'contact.created': 'crm_sync_contact',
    'contact.updated': 'crm_sync_contact',
    'deal.created': 'crm_sync_deal',
    'deal.updated': 'crm_sync_deal',
    'deal.stage_changed': 'crm_sync_deal',
    'call.completed': 'crm_sync_call',
  };
  return mapa[eventType] ?? null;
}
