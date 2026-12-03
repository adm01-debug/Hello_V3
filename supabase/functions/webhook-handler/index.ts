import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { verifyWebhookSignature } from "../_shared/hmac.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { WebhookEventSchema } from "../_shared/external-payload-schemas.ts";
import { parseNumericSafely } from "../_shared/numeric-schemas.ts";

serve(async (req) => {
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

  let rawPayload: unknown;
  try {
    rawPayload = await req.json();
  } catch {
    return new Response(JSON.stringify({ code: "BAD_REQUEST", error: 'Invalid JSON', request_id: requestId }), {
      status: 400,
      headers: { ...cors, 'Content-Type': 'application/json', 'x-request-id': requestId }
    });
  }

  const parsed = await parseNumericSafely(WebhookEventSchema, rawPayload, {
    requestId,
    functionName: 'webhook-handler',
    field: 'event',
  });

  if (!parsed.ok) {
    return new Response(
      JSON.stringify({
        error: 'Payload de webhook inválido',
        issues: parsed.error.flatten(),
        request_id: requestId,
      }),
      {
        status: 422,
        headers: { ...cors, 'Content-Type': 'application/json', 'x-request-id': requestId }
      }
    );
  }

  // Etapa 226 (A-073): antes daqui o evento era so logado e descartado — o provedor
  // recebia 200 e o dado sumia. Agora ele e gravado na entrada idempotente
  // (webhook_inbox, chave provider+event_id) e enfileirado para o CRM.
  // Reenvio do mesmo evento devolve 200 sem criar linha nova.
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const provider = parsed.data.source ?? 'generic';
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
        duplicate: !created,
        inbox_id: linha?.inbox_id ?? null,
        request_id: requestId,
      }),
      { headers: { ...cors, 'Content-Type': 'application/json', 'x-request-id': requestId } },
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
});

/** Tipo do evento externo -> acao da fila do CRM. Sem mapeamento, o evento e guardado e marcado 'ignored'. */
function crmActionFor(eventType: string): string | null {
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
