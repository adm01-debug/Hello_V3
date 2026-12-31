import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

import {
  computeShiftAdherence,
  mergeShiftAdherences,
  type AdherenceShift,
  type AdherenceStatusPoint,
  type ShiftAdherence,
} from "../_shared/adherence.ts";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { ComputeAdherenceBodySchema } from "../_shared/numeric-body-schemas.ts";
import { validateBody } from "../_shared/validator.ts";
import { chavePublica } from "../_shared/chaves.ts";

Deno.serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: "Unauthorized" }), { status: 401, headers: corsHeaders });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      chavePublica()!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: userData, error: authErr } = await supabase.auth.getUser();
    if (authErr || !userData?.user) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: "Unauthorized" }), { status: 401, headers: corsHeaders });
    }

    const validation = await validateBody(req, ComputeAdherenceBodySchema, buildCorsHeaders(req), { endpoint: 'compute-adherence' });
    if (validation.errorResponse) return validation.errorResponse;
    const body = validation.data!;
    const date = body.date || new Date().toISOString().split("T")[0];
    const now = new Date();

    // RLS de `agent_shifts` ja limita a escala do proprio agente a quem nao e
    // admin/supervisor: a conta sai certa para os dois papeis com a mesma query.
    const { data: shifts, error: shiftsError } = await supabase
      .from("agent_shifts")
      .select("agent_name, start_time, end_time, break_minutes")
      .eq("shift_date", date);

    if (shiftsError) {
      return new Response(JSON.stringify({ code: "INTERNAL_ERROR", error: String(shiftsError.message) }), { status: 500, headers: corsHeaders });
    }

    const rows = (shifts ?? []) as AdherenceShift[];
    const agents = [...new Set(rows.map((s) => s.agent_name))];

    // Historico do dia inteiro em uma query por conjunto de agentes (etapa 296:
    // a tabela existe desde a migration 20261209180000; antes a leitura falhava
    // e a funcao devolvia 100% para todos).
    const historyByAgent = new Map<string, AdherenceStatusPoint[]>();
    if (agents.length > 0) {
      const dayEnd = `${date}T23:59:59.999Z`;
      // Anteriores ao dia tambem vem: o ultimo deles e o status vigente quando a
      // escala abriu (quem ficou `available` desde ontem tem que contar).
      const lookbackStart = new Date(`${date}T00:00:00.000Z`);
      lookbackStart.setUTCDate(lookbackStart.getUTCDate() - 7);
      const { data: history, error: historyError } = await supabase
        .from("agent_status_history")
        .select("agent_name, status, changed_at")
        .in("agent_name", agents)
        .gte("changed_at", lookbackStart.toISOString())
        .lte("changed_at", dayEnd)
        .order("changed_at", { ascending: true });

      if (historyError) {
        // Sem historico a resposta sai com `has_history: false` e percentual
        // nulo; inventar 100% (o comportamento antigo) escondia a falta de dado.
        console.error("compute-adherence: falha ao ler agent_status_history", historyError.message);
      }
      for (const point of (history ?? []) as Array<AdherenceStatusPoint & { agent_name: string }>) {
        const list = historyByAgent.get(point.agent_name) ?? [];
        list.push(point);
        historyByAgent.set(point.agent_name, list);
      }
    }

    const adherenceByAgent: Record<string, ShiftAdherence> = {};
    for (const shift of rows) {
      const parts = [computeShiftAdherence(shift, historyByAgent.get(shift.agent_name) ?? [], now)];
      const existing = adherenceByAgent[shift.agent_name];
      adherenceByAgent[shift.agent_name] = existing
        ? mergeShiftAdherences([existing, ...parts])
        : mergeShiftAdherences(parts);
    }

    return new Response(JSON.stringify({ date, generated_at: now.toISOString(), adherence: adherenceByAgent }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ code: "INTERNAL_ERROR", error: String(err) }), { status: 500, headers: corsHeaders });
  }
});
