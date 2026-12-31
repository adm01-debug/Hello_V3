import { buildCorsHeaders } from "../_shared/cors.ts";
import {
  campo,
  invalidJsonResponse,
  parseContract,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "../_shared/contract.ts";
import { SendNotificationBodySchema } from "./schema.ts";
import { requireRole } from "../_shared/auth.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { chavePublica, chaveServico } from "../_shared/chaves.ts";

/**
 * Rejeita texto com tag HTML. Um titulo/mensagem de notificacao e conteudo
 * de sistema e nao deve carregar markup (E011).
 */
export function contemHtml(texto: string): boolean {
  return /<\s*[a-zA-Z/][^>]*>/.test(texto);
}

export async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: buildCorsHeaders(req) });
  }

  const headers = { ...buildCorsHeaders(req), "Content-Type": "application/json" };

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: "Não autorizado" }), { status: 401, headers });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = chaveServico()!;
    const supabaseAnon = chavePublica()!;

    const supabaseAuth = createClient(supabaseUrl, supabaseAnon, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: "Não autorizado" }), { status: 401, headers });
    }

    // Corpo que nem chega a ser JSON: 400 INVALID_JSON do formato unico. Antes o
    // `await req.json()` cru estourava no catch generico e o cliente recebia
    // 500 INTERNAL_ERROR por um corpo malformado que ele mesmo mandou.
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return invalidJsonResponse(headers);
    }

    // 422 { code: "VALIDATION_ERROR", message: "Validation failed", fields } de
    // `_shared/contract.ts`, no lugar do 400 { code: "BAD_REQUEST", details }
    // que so esta edge falava.
    const parsed = parseContract(SendNotificationBodySchema, body, headers);
    if (!parsed.ok) return parsed.response;

    const payload = parsed.data;

    // Regra de conteudo tambem e validacao de corpo: 422 do formato unico
    // apontando o campo com markup. O 400 { code: "BAD_REQUEST", error } de antes
    // vinha sem `message` e sem `fields`, entao o front nao tinha campo nenhum para
    // destacar (`src/lib/edgeError.ts:126`, `asFields`).
    const comHtml = [
      ...(contemHtml(payload.title) ? [campo("title", "Texto da notificação não pode conter HTML")] : []),
      ...(contemHtml(payload.message) ? [campo("message", "Texto da notificação não pode conter HTML")] : []),
    ];
    if (comHtml.length > 0) {
      return new Response(
        JSON.stringify({
          code: VALIDATION_ERROR_CODE,
          message: VALIDATION_ERROR_MESSAGE,
          fields: comHtml,
        }),
        { status: 422, headers },
      );
    }

    // Um agente comum só notifica a si mesmo; avisar outra pessoa exige papel de staff (E011).
    if (payload.user_id !== user.id) {
      const staff = await requireRole(req, ["supervisor", "admin"]);
      if (staff instanceof Response) return staff;
    }
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Check user preferences
    const { data: prefs } = await supabaseAdmin
      .from("notification_preferences")
      .select("*")
      .eq("user_id", payload.user_id)
      .maybeSingle();

    if (prefs) {
      const categories = prefs.categories as Record<string, boolean>;
      const category = payload.category || "system";
      if (categories && categories[category] === false) {
        return new Response(
          JSON.stringify({ skipped: true, reason: "Categoria desativada pelo usuário" }),
          { headers }
        );
      }

      if (prefs.quiet_hours_enabled && prefs.quiet_hours_start && prefs.quiet_hours_end) {
        const now = new Date();
        const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
        const start = prefs.quiet_hours_start;
        const end = prefs.quiet_hours_end;

        const inQuietHours = start <= end
          ? currentTime >= start && currentTime <= end
          : currentTime >= start || currentTime <= end;

        if (inQuietHours && payload.severity !== "critical") {
          return new Response(
            JSON.stringify({ skipped: true, reason: "Horário silencioso ativo" }),
            { headers }
          );
        }
      }
    }

    // Insert notification with retry
    let retries = 3;
    let lastError: unknown = null;

    while (retries > 0) {
      const { data, error } = await supabaseAdmin
        .from("notifications")
        .insert({
          user_id: payload.user_id,
          title: payload.title,
          message: payload.message,
          type: payload.type || "info",
          category: payload.category || "system",
          severity: payload.severity || "info",
          action_url: payload.action_url,
          action_label: payload.action_label,
          metadata: {},
          source_type: payload.source_type,
          source_id: payload.source_id,
          expires_at: payload.expires_at,
        })
        .select()
        .single();

      if (!error) {
        return new Response(JSON.stringify({ success: true, notification: data }), { headers });
      }

      lastError = error;
      retries--;
      if (retries > 0) await new Promise((r) => setTimeout(r, 500));
    }

    console.error("Failed to send notification after retries:", lastError);
    return new Response(JSON.stringify({ code: "INTERNAL_ERROR", error: "Falha ao enviar notificação" }), { status: 500, headers });
  } catch (err) {
    console.error("send-notification error:", err);
    return new Response(JSON.stringify({ code: "INTERNAL_ERROR", error: "Erro interno do servidor" }), { status: 500, headers: { ...buildCorsHeaders(req), "Content-Type": "application/json" } });
  }
}

Deno.serve(handler);
