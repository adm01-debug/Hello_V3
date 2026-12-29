// Corpo da edge sip-config, separado de `index.ts` so para ser testavel: `index.ts`
// chama `serve(...)` no topo do modulo, entao importa-lo em teste subiria uma
// porta e o 422/400 do contrato de corpo ficava com cobertura zero. O corpo veio
// inteiro de `index.ts`, sem uma linha de logica alterada: so o transporte saiu.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { SipConfigBodySchema } from "../_shared/numeric-body-schemas.ts";
import { validateBody } from "../_shared/validator.ts";
import { resolverSenhaDoTrunk } from "../_shared/sip-secret.ts";

interface TrunkRow {
  id: string;
  name: string;
  sip_server: string;
  sip_username: string;
  vault_secret_name?: string | null;
  sip_realm: string | null;
  transport: string;
  is_active: boolean;
  last_health_status: string | null;
}

function log(level: 'info' | 'warn' | 'error', msg: string, meta: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ level, msg, fn: 'sip-config', ts: new Date().toISOString(), ...meta }));
}

export async function handler(req: Request): Promise<Response> {
  const cors = buildCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Missing authorization header' }),
        { status: 401, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabase = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Unauthorized' }),
        { status: 401, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const validation = await validateBody(req, SipConfigBodySchema, buildCorsHeaders(req), { endpoint: 'sip-config' });
    if (validation.errorResponse) return validation.errorResponse;
    const { action = 'check' } = validation.data!;
    const adminClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    const { data: profile } = await adminClient
      .from('user_profiles').select('agent_id').eq('id', user.id).maybeSingle();

    let chosenTrunk: TrunkRow | null = null;
    let originalTrunk: TrunkRow | null = null;
    let failover = false;
    let failoverReason: string | null = null;

    if (profile?.agent_id) {
      // Buscar TODAS as atribuições do agente, primárias primeiro
      const { data: assignments } = await adminClient
        .from('agent_trunk_assignments')
        .select('trunk_id, is_primary, voip_trunks!inner(id, name, sip_server, sip_username, vault_secret_name, sip_realm, transport, is_active, last_health_status)')
        .eq('agent_id', profile.agent_id)
        .order('is_primary', { ascending: false });

      const trunks: TrunkRow[] = (assignments ?? [])
        .flatMap((a) => (Array.isArray(a.voip_trunks) ? a.voip_trunks : [a.voip_trunks]) as TrunkRow[])
        .filter((t): t is TrunkRow => Boolean(t) && t.is_active);

      if (trunks.length > 0) {
        const primary = trunks[0];
        if (primary.last_health_status === 'offline') {
          // Tenta failover para próximo trunk não-offline
          const fallback = trunks.slice(1).find(t => t.last_health_status !== 'offline');
          if (fallback) {
            originalTrunk = primary;
            chosenTrunk = fallback;
            failover = true;
            failoverReason = `Trunk primário "${primary.name}" offline`;
            log('warn', 'trunk_failover', {
              agent_id: profile.agent_id,
              from_trunk: primary.id,
              to_trunk: fallback.id,
              reason: failoverReason,
            });
          } else {
            // Nenhum fallback → usa primário mesmo offline (melhor tentar do que falhar)
            chosenTrunk = primary;
            log('warn', 'no_failover_available', { agent_id: profile.agent_id, trunk_id: primary.id });
          }
        } else {
          chosenTrunk = primary;
        }
      }
    }

    // Fallback: secrets legados
    if (!chosenTrunk) {
      const sipServer = Deno.env.get('SIP_SERVER');
      const sipUsername = Deno.env.get('SIP_USERNAME');
      const sipPassword = Deno.env.get('SIP_PASSWORD');

      if (!sipServer || !sipUsername || !sipPassword) {
        return new Response(JSON.stringify({ configured: false, error: 'Nenhum trunk atribuído e secrets legados ausentes' }),
          { status: 200, headers: { ...cors, 'Content-Type': 'application/json' } });
      }

      const payload: Record<string, unknown> = {
        configured: true, server: sipServer, username: sipUsername, source: 'legacy',
        has_password: Boolean(sipPassword),
        credential_source: 'secret',
      };
      if (action !== 'check') {
        // E381: a senha do SIP nao sai daqui. O navegador so recebe o lugar onde
        // ela mora e o nome de quem pede; o valor e usado no servidor, que abre o
        // WebSocket e assina o registro (sip-websocket).
        payload.connectable = Boolean(sipPassword);
        payload.transport = 'wss';
        payload.realm = sipServer;
      }
      return new Response(JSON.stringify(payload),
        { status: 200, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    // Trunk escolhido (primário ou failover)
    const baseResp: Record<string, unknown> = {
      configured: true,
      server: chosenTrunk.sip_server,
      username: chosenTrunk.sip_username,
      source: 'trunk',
      trunk_id: chosenTrunk.id,
      trunk_name: chosenTrunk.name,
      failover,
      original_trunk_id: originalTrunk?.id ?? null,
      failover_reason: failoverReason,
    };

    if (action === 'check') {
      return new Response(JSON.stringify(baseResp),
        { status: 200, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    // Etapa 020: a senha NAO vai no corpo. Aqui so se confirma que a credencial
    // existe, para a tela avisar quando falta (E381).
    const credencial = await resolverSenhaDoTrunk(adminClient, chosenTrunk);

    return new Response(JSON.stringify({
      ...baseResp,
      has_password: Boolean(credencial),
      credential_source: credencial?.origem ?? null,
      connectable: Boolean(credencial),
      // E381: a senha NAO vai no corpo. A edge confere que a credencial existe no
      // Vault e o navegador usa o mesmo Authorization para registrar pela
      // `sip-websocket`, que resolve a senha no servidor a cada sessao. Antes da
      // correcao o valor saia aqui e qualquer chave de desenvolvimento que abrisse
      // o painel lia a senha do tronco.
      transport: chosenTrunk.transport,
      realm: chosenTrunk.sip_realm ?? chosenTrunk.sip_server,
    }), { status: 200, headers: { ...cors, 'Content-Type': 'application/json' } });
  } catch (error) {
    log('error', 'sip-config exception', { error: (error as Error).message });
    return internalErrorResponse(error, getCorrelationId(req), cors, { edge: 'sip-config' });
  }
}
