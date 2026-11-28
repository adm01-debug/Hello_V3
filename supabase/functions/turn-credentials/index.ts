// TURN credentials — credencial efemera para o relay do softphone (etapa 024).
//
// Antes: `VITE_TURN_USER`/`VITE_TURN_CRED` eram lidas no build e iam para o
// JavaScript publico — quem copiasse o bundle usava o relay por conta da empresa.
// Agora a credencial e derivada do segredo compartilhado (RFC 8489, "TURN REST API"):
//   username   = "<expira_em_epoch>:<user_id>"
//   credential = base64(HMAC-SHA1(TURN_SHARED_SECRET, username))
// e vale por 1 hora. O segredo nunca sai do servidor.
import { buildCorsHeaders } from "../_shared/cors.ts";
import { createErrorResponse } from "../_shared/validator.ts";
import { requireUser } from "../_shared/auth.ts";
import { getCorrelationId, internalErrorResponse } from "../_shared/errors.ts";

const VALIDADE_SEGUNDOS = 3600;

export const handler = async (req: Request): Promise<Response> => {
  const cors = buildCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  const acesso = await requireUser(req);
  if (acesso instanceof Response) return acesso;

  try {
    const urls = (Deno.env.get("TURN_URL") ?? "")
      .split(",")
      .map((u) => u.trim())
      .filter(Boolean);
    const segredo = Deno.env.get("TURN_SHARED_SECRET");

    // Sem TURN configurado a resposta e "nao ha relay", nao um erro: o front
    // degrada para STUN e a chamada continua (recusar seria pior que nao ter).
    if (urls.length === 0 || !segredo) {
      return new Response(JSON.stringify({ urls: [], ttl: 0 }), {
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const expira = Math.floor(Date.now() / 1000) + VALIDADE_SEGUNDOS;
    const username = `${expira}:${acesso.user.id}`;
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(segredo),
      { name: "HMAC", hash: "SHA-1" },
      false,
      ["sign"],
    );
    const assinatura = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(username));
    const credential = btoa(String.fromCharCode(...new Uint8Array(assinatura)));

    return new Response(
      JSON.stringify({ urls, username, credential, ttl: VALIDADE_SEGUNDOS, expires_at: expira }),
      { headers: { ...cors, "Content-Type": "application/json" } },
    );
  } catch (error) {
    return internalErrorResponse(error, getCorrelationId(req), cors, { fn: "turn-credentials" });
  }
};

if (import.meta.main) {
  Deno.serve(handler);
}

export { createErrorResponse };
