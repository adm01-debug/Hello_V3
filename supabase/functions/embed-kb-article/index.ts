import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { resilientFetch } from "../_shared/resilience.ts";
import { requireRole } from "../_shared/auth.ts";
import { createErrorResponse } from "../_shared/validator.ts";
import { checkRateLimitDB, getClientIp } from "../_shared/rate-limit.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { campo, invalidJsonResponse, parseContract } from '../_shared/contract.ts';
import { EmbedKbArticleBodySchema, MAX_TEXT } from "./schema.ts";
import { chaveServico } from "../_shared/chaves.ts";

export async function handler(req: Request): Promise<Response> {
  const cors = buildCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

  // Quem escreve na base de conhecimento e staff (E008).
  const auth = await requireRole(req, ["supervisor", "admin"]);
  if (auth instanceof Response) return auth;

  const rate = await checkRateLimitDB(getClientIp(req), "embed-kb-article", auth.user.id, { onError: 'deny' });
  if (!rate.allowed) {
    return createErrorResponse("Limite de requisicoes excedido", "RATE_LIMITED", undefined, 429, cors);
  }

  const OPENROUTER_API_KEY = Deno.env.get("OPENROUTER_API_KEY");
  if (!OPENROUTER_API_KEY) return json({ error: "OPENROUTER_API_KEY missing" }, 500);

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    chaveServico()!
  );

  try {
    // Corpo que nem chega a ser JSON tem resposta propria no contrato unico
    // (400 INVALID_JSON); antes ele virava `null` e saia como 422 de campo.
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return invalidJsonResponse(cors);
    }

    const parsed = parseContract(EmbedKbArticleBodySchema, body, cors);
    if (!parsed.ok) return parsed.response;

    const { record, text } = parsed.data;

    // Suporte a dois modos: trigger (record) ou busca direta (text). O schema ja
    // garante que um dos dois veio, entao o ramo "Missing input" — que respondia
    // 400 sem `code` — deixou de existir: agora e 422 em `_body`.
    const textToEmbed = text
      ? text
      : `${record?.title}\n\n${record?.excerpt || ""}\n\n${record?.content}`;

    if (textToEmbed.length > MAX_TEXT) {
      return createErrorResponse(
        "Validation failed",
        "VALIDATION_ERROR",
        [campo("text", `Max length ${MAX_TEXT}`)],
        422,
        cors,
      );
    }

    // 1. Gerar embedding via Open Router
    const embedResp = await resilientFetch(
      "openrouter:embeddings",
      "https://openrouter.ai/api/v1/embeddings",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "openai/text-embedding-3-small",
          input: textToEmbed,
        }),
      },
      { retry: { retries: 2, baseDelayMs: 400 }, breaker: { failureThreshold: 5, openDurationMs: 30_000 } },
    );

    if (!embedResp.ok) throw new Error(`Gateway error: ${await embedResp.text()}`);
    const { data } = await embedResp.json();
    const embedding = data[0].embedding;

    // 2. Se for trigger, atualizar o banco. Se for busca, apenas retornar.
    if (record?.id) {
      const { error: updateError } = await supabase
        .from("kb_articles")
        .update({ embedding })
        .eq("id", record.id);
      if (updateError) throw updateError;
    }

    return json({ success: true, embedding });
  } catch (error) {
    console.error("embed-kb-article error:", error);
    return internalErrorResponse(error, getCorrelationId(req), buildCorsHeaders(req), { fn: 'embed-kb-article' });
  }
}

Deno.serve(handler);
