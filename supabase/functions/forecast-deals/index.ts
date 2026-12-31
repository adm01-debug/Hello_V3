import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

import { buildCorsHeaders } from "../_shared/cors.ts";
import { ForecastDealsBodySchema } from "../_shared/numeric-body-schemas.ts";
import { validateBody } from "../_shared/validator.ts";
import { chaveServico } from "../_shared/chaves.ts";

interface Body { period?: "week" | "month" | "quarter" }

Deno.serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req);

function json(b: unknown, status = 200) {
  return new Response(JSON.stringify(b), {
    status, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Missing auth" }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = chaveServico()!;

    // Valida o JWT de fato. Checar so a presenca do header permitia que
    // qualquer string passasse e a funcao operasse com service_role,
    // expondo dados que a RLS esconderia.
    const { data: authData, error: authError } = await createClient(supabaseUrl, serviceKey)
      .auth.getUser(authHeader.replace("Bearer ", ""));
    if (authError || !authData?.user) return json({ error: "Unauthorized" }, 401);

    const supabase = createClient(supabaseUrl, serviceKey);

    const validation = await validateBody(req, ForecastDealsBodySchema, buildCorsHeaders(req), { endpoint: 'forecast-deals' });
    if (validation.errorResponse) return validation.errorResponse;
    const { period = "month" } = validation.data!;
    const days = period === "week" ? 7 : period === "quarter" ? 90 : 30;
    const horizon = new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

    const { data: deals } = await supabase
      .from("deals")
      .select("id, name, value_cents, probability, stage, expected_close_date, health_score, currency")
      .eq("status", "open")
      .lte("expected_close_date", horizon);

    const list = deals ?? [];
    const totalPipeline = list.reduce((s, d) => s + Number(d.value_cents), 0); // safe-numeric-ok: valor já validado por schema Zod ou vindo de linha do DB tipada
    const weightedForecast = list.reduce((s, d) => {
      const prob = Number(d.probability) / 100; // safe-numeric-ok: valor já validado por schema Zod ou vindo de linha do DB tipada
      const health = d.health_score != null ? Number(d.health_score) / 100 : 0.6; // safe-numeric-ok: valor já validado por schema Zod ou vindo de linha do DB tipada
      const composite = (prob * 0.7) + (health * 0.3);
      return s + Number(d.value_cents) * composite; // safe-numeric-ok: valor já validado por schema Zod ou vindo de linha do DB tipada
    }, 0);

    const bestCase = list.reduce((s, d) =>
      s + Number(d.value_cents) * (Number(d.probability) / 100), 0); // safe-numeric-ok: valor já validado por schema Zod ou vindo de linha do DB tipada
    const commit = list
      .filter((d) => Number(d.probability) >= 70 && (d.health_score ?? 0) >= 60) // safe-numeric-ok: valor já validado por schema Zod ou vindo de linha do DB tipada
      .reduce((s, d) => s + Number(d.value_cents), 0); // safe-numeric-ok: valor já validado por schema Zod ou vindo de linha do DB tipada

    const confidence = list.length
      ? Math.round(
          list.reduce((s, d) => s + (d.health_score != null ? Number(d.health_score) : 50), 0) / list.length // safe-numeric-ok: valor já validado por schema Zod ou vindo de linha do DB tipada
        ) : 0;

    const byStage: Record<string, { count: number; value: number }> = {};
    list.forEach((d) => {
      byStage[d.stage] = byStage[d.stage] ?? { count: 0, value: 0 };
      byStage[d.stage].count++;
      byStage[d.stage].value += Number(d.value_cents); // safe-numeric-ok: valor já validado por schema Zod ou vindo de linha do DB tipada
    });

    return json({
      period, horizon,
      total_deals: list.length,
      total_pipeline_cents: totalPipeline,
      weighted_forecast_cents: Math.round(weightedForecast),
      best_case_cents: Math.round(bestCase),
      commit_cents: Math.round(commit),
      confidence,
      by_stage: byStage,
    });
  } catch (e) {
    console.error("forecast-deals error", e);
    return json({ error: String(e) }, 500);
  }
});

