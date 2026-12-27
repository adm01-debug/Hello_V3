// Handler de voip-trunks-manage, separado de `index.ts` so para ser testavel:
// `index.ts` chama `serve(...)` no topo do modulo, entao importa-lo em teste
// subiria uma porta de verdade. O corpo veio inteiro de `index.ts`, sem uma linha
// de logica alterada — so a mudanca de transporte (o handler anonimo do `serve`
// virou a funcao exportada `handler`).

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { VoipTrunksManageBodySchema } from "../_shared/numeric-body-schemas.ts";
import { validateBody } from "../_shared/validator.ts";

// Etapa 020: a senha do tronco vai para o Vault (ver _shared/sip-secret.ts). Etapa 022:
// o XOR saiu de vez — sem Vault nao ha gravacao, porque uma cifra com chave conhecida
// (o prefixo do JWT e texto fixo) nao protege nada e quebra na rotacao da chave.
import { gravarNoVault } from "../_shared/sip-secret.ts";

export async function handler(req: Request): Promise<Response> {
  const cors = buildCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: "Missing authorization" }), {
        status: 401, headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: "Unauthorized" }), {
        status: 401, headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const { data: isAdmin, error: rpcError } = await supabase.rpc("is_admin_user", { _user_id: user.id });
    // Use fallback check if RPC is not found or fails
    const adminCheck = !rpcError && isAdmin;
    if (!adminCheck) {
      const { data: userRole } = await supabase.from('user_roles').select('role').eq('user_id', user.id).eq('role', 'admin').eq('is_active', true).maybeSingle();
      if (!userRole) {
        return new Response(JSON.stringify({ code: "FORBIDDEN", error: "Forbidden", rpcError: rpcError?.message }), {
          status: 403, headers: { ...cors, "Content-Type": "application/json" },
        });
      }
    }

    const validation = await validateBody(req, VoipTrunksManageBodySchema, buildCorsHeaders(req), { endpoint: 'voip-trunks-manage' });
    if (validation.errorResponse) return validation.errorResponse;
    const body = validation.data!;
    const action = body.action as string;

    if (action === "list") {
      const { data, error } = await supabase
        .from("voip_trunks")
        .select("id, name, provider, sip_server, sip_username, sip_realm, transport, max_channels, priority, is_active, notes, version, created_at, updated_at")
        // O comentario da coluna (20260509182826_*:7) diz "higher is preferred":
        // a tela precisa listar o tronco preferido primeiro, igual ao failover.
        .order("priority", { ascending: false });
      if (error) throw error;
      return json({ trunks: data }, cors);
    }

    const admin = createClient(supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const guardarSenha = async (trunkId: string, senha: string): Promise<Record<string, unknown>> => {
      try {
        await gravarNoVault(admin, trunkId, senha);
        return {};
      } catch (err) {
        // Etapa 022: sem fallback para XOR. Gravar numa cifra quebrada e pior que
        // recusar — o admin tenta de novo e a senha nunca fica em texto fraco.
        console.error('voip-trunks-manage: falha ao gravar a senha no Vault', err);
        throw new Error('Nao foi possivel gravar a senha do tronco no cofre (Vault). Tente novamente.');
      }
    };

    if (action === "create") {
      const { name, provider, sip_server, sip_username, sip_password, sip_realm, transport, max_channels, priority, is_active, notes } = body;
      if (!name || !sip_server || !sip_username || !sip_password) {
        return json({ error: "Campos obrigatórios faltando" }, cors, 400);
      }
      const { data, error } = await supabase.from("voip_trunks").insert({
        name, provider: provider ?? "generic", sip_server, sip_username,
        sip_realm: sip_realm ?? null,
        transport: transport ?? "wss",
        max_channels: max_channels ?? 10,
        priority: priority ?? 100,
        is_active: is_active ?? true,
        notes: notes ?? null,
        created_by: user.id,
      }).select("id, name").single();
      if (error) throw error;

      const senhaNoCofre = await guardarSenha(data.id, sip_password);
      if (Object.keys(senhaNoCofre).length > 0) {
        await supabase.from("voip_trunks").update(senhaNoCofre).eq("id", data.id);
      }
      const { error: auditCreateErr } = await supabase.from('call_control_audit_logs').insert({
        call_session_id: 'system-trunk-mgmt',
        event_type: 'create',
        source: 'trunk-manage-function',
        details: { resource_type: "voip_trunk", resource_id: data.id, name, provider },
      });
      if (auditCreateErr) console.error('voip-trunks-manage: falha ao auditar criacao de tronco', auditCreateErr);
      return json({ trunk: data }, cors);
    }

    if (action === "update") {
      const { id, version, sip_password, ...rest } = body;
      if (!id || version === undefined) return json({ error: "id e version obrigatórios" }, cors, 400);
      const updates: Record<string, unknown> = { ...rest, version };
      delete updates.action;
      const senhaNova = typeof sip_password === "string" && sip_password.length > 0
        ? await guardarSenha(String(id), sip_password)
        : {};
      Object.assign(updates, senhaNova);
      const { data, error } = await supabase.from("voip_trunks")
        .update(updates).eq("id", id).select().single();
      if (error) throw error;
      const { error: auditUpdateErr } = await supabase.from('call_control_audit_logs').insert({
        call_session_id: 'system-trunk-mgmt',
        event_type: 'update',
        source: 'trunk-manage-function',
        details: { resource_type: "voip_trunk", resource_id: id, fields: Object.keys(rest) },
      });
      if (auditUpdateErr) console.error('voip-trunks-manage: falha ao auditar atualizacao de tronco', auditUpdateErr);
      return json({ trunk: data }, cors);
    }

    if (action === "delete") {
      const { id } = body;
      if (!id) return json({ error: "id obrigatório" }, cors, 400);
      const { error } = await supabase.from("voip_trunks").delete().eq("id", id);
      if (error) throw error;
      const { error: auditDeleteErr } = await supabase.from('call_control_audit_logs').insert({
        call_session_id: 'system-trunk-mgmt',
        event_type: 'delete',
        source: 'trunk-manage-function',
        details: { resource_type: "voip_trunk", resource_id: id },
      });
      if (auditDeleteErr) console.error('voip-trunks-manage: falha ao auditar remocao de tronco', auditDeleteErr);
      return json({ ok: true }, cors);
    }

    if (action === "test-registration") {
      const { id } = body;
      if (!id) return json({ error: "id obrigatório" }, cors, 400);
      const { data: trunk, error } = await supabase.from("voip_trunks")
        .select("sip_server, transport").eq("id", id).single();
      if (error) throw error;
      // Simulação: tenta abrir socket TCP/WSS para validar reachability
      let reachable = false;
      let latency_ms = 0;
      const start = Date.now();
      try {
        if (trunk.transport === "wss") {
          const ws = new WebSocket(`wss://${trunk.sip_server}`);
          await new Promise<void>((resolve) => {
            const t = setTimeout(() => { ws.close(); resolve(); }, 3000);
            ws.onopen = () => { reachable = true; clearTimeout(t); ws.close(); resolve(); };
            ws.onerror = () => { clearTimeout(t); resolve(); };
          });
        } else {
          const conn = await Deno.connect({ hostname: trunk.sip_server.split(":")[0], port: 5060 });
          reachable = true;
          conn.close();
        }
      } catch (_) { reachable = false; }
      latency_ms = Date.now() - start;
      return json({ reachable, latency_ms, server: trunk.sip_server, transport: trunk.transport }, cors);
    }

    if (action === "list-assignments") {
      const { data, error } = await supabase
        .from("agent_trunk_assignments")
        .select("id, agent_id, trunk_id, is_primary, version, agents(name, extension), voip_trunks(name, provider)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return json({ assignments: data }, cors);
    }

    if (action === "create-assignment") {
      const { agent_id, trunk_id, is_primary } = body;
      if (!agent_id || !trunk_id) return json({ error: "agent_id e trunk_id obrigatórios" }, cors, 400);
      if (is_primary) {
        const { error: primaryResetErr } = await supabase.from("agent_trunk_assignments")
          .update({ is_primary: false }).eq("agent_id", agent_id);
        if (primaryResetErr) console.error('voip-trunks-manage: falha ao limpar tronco primario anterior', primaryResetErr);
      }
      const { data, error } = await supabase.from("agent_trunk_assignments")
        .insert({ agent_id, trunk_id, is_primary: !!is_primary, created_by: user.id })
        .select().single();
      if (error) throw error;
      return json({ assignment: data }, cors);
    }

    if (action === "delete-assignment") {
      const { id } = body;
      if (!id) return json({ error: "id obrigatório" }, cors, 400);
      const { error } = await supabase.from("agent_trunk_assignments").delete().eq("id", id);
      if (error) throw error;
      return json({ ok: true }, cors);
    }

    return json({ error: "Ação inválida" }, cors, 400);
  } catch (err) {
    return internalErrorResponse(err, getCorrelationId(req), buildCorsHeaders(req), { fn: 'voip-trunks-manage' });
  }
}

function json(payload: unknown, cors: HeadersInit, status = 200) {
  return new Response(JSON.stringify(payload), {
    status, headers: { ...cors, "Content-Type": "application/json" },
  });
}
