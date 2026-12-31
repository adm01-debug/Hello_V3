import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import {
  buildTrackCandidates,
  CallSession,
  COACHING_RULES,
  TrackResult,
  WINDOW_DAYS,
} from "./track-engine.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { tokenCronValido, tokenDoBearer } from '../_shared/cron-db-token.ts';
import { chavePublica, chaveServico } from "../_shared/chaves.ts";

interface TrackRow {
  id: string;
  agent_name: string;
  title: string;
  priority: string;
  status: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: buildCorsHeaders(req) });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return json({ error: "Não autorizado" }, 401, req);
    }

    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = chavePublica()!;
    const service = chaveServico()!;
    const admin = createClient(url, service);

    // Caminho do cron: o token mora no Vault e quem confere e o banco
    // (public.token_cron_valido). Env var da edge e o mesmo segredo em dois
    // lugares: um par fora de sincronia derruba o job em 401 silencioso.
    const veioDoCron = await tokenCronValido(
      admin,
      tokenDoBearer(authHeader),
      "coaching_cron_token",
    );

    let userId: string | null = null;
    if (!veioDoCron) {
      const supabase = createClient(url, anon, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: { user }, error: authError } = await supabase.auth
        .getUser();
      if (authError || !user) {
        return json({ error: "Nao autorizado" }, 401, req);
      }

      // Somente supervisor/admin podem disparar geracao em massa.
      const { data: isAdmin } = await admin.rpc("is_admin_user", { _user_id: user.id });
      if (!isAdmin) {
        return json({ error: "Acesso negado" }, 403, req);
      }
      userId = user.id;
    }

    const since = new Date(Date.now() - WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();

    // Lê chamadas completas da janela de análise com os resumos (fonte real dos scores).
    const { data: sessions, error: sessErr } = await admin
      .from("call_sessions")
      .select(
        "id, agent_name, started_at, call_summaries(agent_performance_score, customer_satisfaction, summary)",
      )
      .eq("status", "completed")
      .gte("started_at", since)
      .order("started_at", { ascending: false })
      .limit(2000);
    if (sessErr) throw sessErr;

    // Rate-limit: uma trilha aberta por agente (evita duplicar).
    const { data: openAssignments } = await admin
      .from("coaching_assignments")
      .select("agent_name")
      .eq("status", "open");
    const openByAgent = new Set(
      (openAssignments ?? []).map((a) => a.agent_name),
    );

    const { candidates, skipped } = buildTrackCandidates(
      (sessions ?? []) as CallSession[],
      openByAgent,
    );

    const tracks: TrackRow[] = [];
    for (const c of candidates) {
      const payload = {
        agent_name: c.agent_name,
        title: c.title,
        description: c.description,
        priority: c.priority,
        status: c.status,
        due_at: c.due_at,
        assigned_by: userId,
      };

      const { data: created, error: insErr } = await admin
        .from("coaching_assignments")
        .insert(payload)
        .select("id, agent_name, title, priority, status")
        .maybeSingle();
      if (insErr) continue;
      if (created) {
        tracks.push(created as TrackRow);
        openByAgent.add(c.agent_name);

        // Notifica o agente vinculado (via user_profiles.agent_id).
        const { data: agent } = await admin
          .from("agents")
          .select("id")
          .eq("name", c.agent_name)
          .maybeSingle();
        if (agent) {
          const { data: userProfile } = await admin
            .from("user_profiles")
            .select("id")
            .eq("agent_id", agent.id)
            .maybeSingle();
          if (userProfile) {
            await admin.from("notifications").insert({
              user_id: userProfile.id,
              title: "Nova trilha de coaching",
              message:
                `Sugestão automática: ${c.weakness.label} abaixo do alvo (${
                  c.weakness.avg.toFixed(1)
                }/5). Confira em /coaching.`,
              type: "info",
              category: "coaching",
              severity: "info",
              action_url: "/coaching",
              action_label: "Ver trilha",
              source_type: "auto_coaching",
              source_id: agent.id,
            });
          }
        }
      }
    }

    const result: TrackResult = {
      tracks_created: tracks.length,
      assignments: tracks,
      skipped,
      rules: COACHING_RULES,
    };
    return json(result, 200, req);
  } catch (err) {
    return internalErrorResponse(err, getCorrelationId(req), buildCorsHeaders(req), { fn: 'generate-coaching-track' });
  }
});

function json(payload: unknown, status: number, req: Request): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...buildCorsHeaders(req), "Content-Type": "application/json" },
  });
}
