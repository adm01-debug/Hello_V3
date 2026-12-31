import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';
import { buildCorsHeaders } from '../_shared/cors.ts';
import { invalidJsonResponse, parseContract } from '../_shared/contract.ts';
import { clientIpFromHeaders } from "../_shared/client-ip.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { RecordConsentBodySchema } from './schema.ts';
import { requireRole } from '../_shared/auth.ts';
import { chaveServico } from "../_shared/chaves.ts";

export async function handler(req: Request): Promise<Response> {
  const cors = buildCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

  try {
    // E196: a gravacao do consentimento usa chave de servico e e prova legal.
    // Antes o cliente era criado com a chave de servico E o Authorization do
    // chamador; agora so a sessao e conferida pelo helper (que usa a chave
    // publica, deixando a RLS valer) e o papel vem da RPC get_user_role.
    const acesso = await requireRole(req, ['admin', 'supervisor']);
    if (acesso instanceof Response) return acesso;
    const { user, supabase: clienteDoChamador } = acesso;

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      chaveServico()!,
    );

    // Corpo ausente ou que nao seja JSON e pedido malformado: precisa cair no 400
    // INVALID_JSON do contrato unico, nao no catch generico (500) do handler.
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return invalidJsonResponse(cors);
    }

    const result = parseContract(RecordConsentBodySchema, body, cors);
    if (!result.ok) return result.response;

    const data = result.data;
    const ipAddress = clientIpFromHeaders(req.headers);
    const userAgent = req.headers.get('user-agent') ?? null;

    // Leitura com a sessao do chamador: a RLS de `user_profiles` ja deixa cada
    // pessoa ver a propria linha, e o cliente de servico abaixo nao carrega o
    // cabecalho do chamador (antes a chave de servico ia junto com o Authorization).
    const { data: profile } = await clienteDoChamador
      .from('user_profiles')
      .select('email')
      .eq('id', user.id)
      .maybeSingle();

    // O papel ja veio conferido por requireRole (RPC get_user_role, que honra
    // is_active/expires_at). Aqui so falta a linha de user_profiles do chamador.
    if (!profile) {
      return new Response(JSON.stringify({ code: "FORBIDDEN", error: 'Forbidden' }), { status: 403, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const granted = data.granted ?? true;
    const insertPayload = {
      contact_id: data.contact_id ?? null,
      phone: data.phone ?? null,
      channel: data.channel,
      consent_type: data.consent_type,
      granted,
      revoked_at: granted ? null : new Date().toISOString(),
      source: data.source ?? 'manual',
      notes: data.notes ?? null,
      recorded_by: profile.email,
      ip_address: ipAddress,
      user_agent: userAgent,
      evidence: { recorded_via: 'edge_function', timestamp: new Date().toISOString() },
    };

    const { data: inserted, error } = await supabase
      .from('consent_records')
      .insert(insertPayload)
      .select()
      .single();

    if (error) {
      return internalErrorResponse(error, getCorrelationId(req), { ...cors, 'Content-Type': 'application/json' });
    }

    // Best-effort: o consentimento ja esta gravado; negar o direito do titular
    // porque a trilha falhou seria pior que a lacuna de auditoria (que fica no log).
    const { error: auditError } = await supabase.rpc('log_audit_event', {
      p_action: granted ? 'consent_granted' : 'consent_revoked',
      p_resource_type: 'consent_record',
      p_resource_id: inserted.id,
      p_details: { channel: data.channel, consent_type: data.consent_type, contact_id: data.contact_id },
    });
    if (auditError) console.error('record-consent: falha ao auditar consentimento', auditError);

    return new Response(JSON.stringify({ success: true, record: inserted }), {
      status: 200, headers: { ...cors, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return internalErrorResponse(err, getCorrelationId(req), cors, { fn: 'record-consent' });
  }
}
