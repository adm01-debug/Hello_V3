// Send a survey trigger record (in-app notification) — channel delivery handled elsewhere
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { validateBody } from "../_shared/validator.ts";
import { SendSurveyBodySchema } from "../_shared/ai-body-schemas.ts";
import { requireRole } from "../_shared/auth.ts";
import { chaveServico } from "../_shared/chaves.ts";

export async function handler(req: Request): Promise<Response> {
  const cors = buildCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    // E196: o disparo grava com chave de servico. Qualquer pessoa logada nao basta:
    // quem dispara pesquisa para o cliente e a operacao/gestao.
    const acesso = await requireRole(req, ["admin", "supervisor", "agent"]);
    if (acesso instanceof Response) return acesso;
    const bodyParsed = await validateBody(req, SendSurveyBodySchema, cors, { endpoint: 'send-survey' });
    if (bodyParsed.errorResponse) return bodyParsed.errorResponse;
    const {
      survey_id,
      account_id,
      contact_id,
      call_session_id,
      channel = "in_app",
    } = bodyParsed.data!;
    if (!survey_id) {
      return new Response(JSON.stringify({ code: "BAD_REQUEST", error: "survey_id required" }), {
        status: 400,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      chaveServico()!,
    );

    // Validate survey exists & active
    const { data: survey, error } = await supabase
      .from("surveys").select("id, name, is_active").eq("id", survey_id)
      .maybeSingle();
    if (error || !survey || !survey.is_active) {
      return new Response(
        JSON.stringify({ code: "NOT_FOUND", error: "survey not found or inactive" }),
        {
          status: 404,
          headers: { ...cors, "Content-Type": "application/json" },
        },
      );
    }

    // Create a placeholder pending response so dashboards can track open rate
    const { data: response, error: insErr } = await supabase
      .from("survey_responses")
      .insert({
        survey_id,
        account_id: account_id ?? null,
        contact_id: contact_id ?? null,
        call_session_id: call_session_id ?? null,
        channel,
        answers: { _status: "pending" },
      })
      .select()
      .single();
    if (insErr) throw insErr;

    return new Response(
      JSON.stringify({
        ok: true,
        response_id: response.id,
        survey_name: survey.name,
      }),
      { headers: { ...cors, "Content-Type": "application/json" } },
    );
  } catch (e) {
    return internalErrorResponse(e, getCorrelationId(req), cors, { edge: 'send-survey' });
  }
}
