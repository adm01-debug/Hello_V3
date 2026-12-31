import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { validateBody } from "../_shared/validator.ts";
import { VoiceCommandBodySchema } from "../_shared/ai-body-schemas.ts";
import { conversarComIa, IaIndisponivelError } from "../_shared/ai-chat.ts";
import { requireUser } from "../_shared/auth.ts";
import { checkRateLimitDB, getClientIp } from '../_shared/rate-limit.ts';
import { chaveServico } from "../_shared/chaves.ts";


export async function handler(req: Request) {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: buildCorsHeaders(req) });
  }

  try {
    // Usuario logado, conferido pelo helper comum (E196).
    const acesso = await requireUser(req);
    if (acesso instanceof Response) return acesso;
    // A chamada seguinte paga modelo de IA: sem teto, uma conta valida dispara
    // em serie e o gasto so aparece na fatura do fim do mes (G140).
    const limite = await checkRateLimitDB(getClientIp(req), 'voice-command', acesso.user.id, { onError: 'deny' });
    if (!limite.allowed) {
      return new Response(JSON.stringify({ code: "RATE_LIMITED", error: 'Limite de requisicoes excedido' }), {
        status: 429,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabase = createClient(supabaseUrl, chaveServico()!);

    const bodyParsed = await validateBody(req, VoiceCommandBodySchema, buildCorsHeaders(req), { endpoint: 'voice-command' });
    if (bodyParsed.errorResponse) return bodyParsed.errorResponse;
    const { audio } = bodyParsed.data!;
    if (!audio) {
      return new Response(JSON.stringify({ code: "BAD_REQUEST", error: "Audio data required" }), {
        status: 400,
        headers: { ...buildCorsHeaders(req), "Content-Type": "application/json" },
      });
    }

    let response: Response;
    try {
      ({ resposta: response } = await conversarComIa("voice-command", {
        messages: [
          {
            role: "system",
            content:
              "You are a voice command processor for a contact center. Extract the intended action from the transcribed text. Return JSON with fields: command (original text), action (one of: dial, hold, transfer, mute, unmute, hangup, search_contact, none), target (phone number or name if applicable), confidence (0-1).",
          },
          {
            role: "user",
            content: `Process this voice command transcription and return the action: "${audio}"`,
          },
        ],
      }));
    } catch (err) {
      if (!(err instanceof IaIndisponivelError)) throw err;
      return new Response(
        JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: err.message }),
        { status: 503, headers: { ...buildCorsHeaders(req), "Content-Type": "application/json" } },
      );
    }

    const aiResult = await response.json();
    const content = aiResult.choices?.[0]?.message?.content || "{}";

    let parsed;
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : { command: audio, action: "none", confidence: 0.5 };
    } catch {
      parsed = { command: audio, action: "none", confidence: 0.5 };
    }

    return new Response(JSON.stringify(parsed), {
      headers: { ...buildCorsHeaders(req), "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Voice command error:", err);
    return new Response(
      JSON.stringify({ code: "INTERNAL_ERROR", error: "Internal server error" }),
      { status: 500, headers: { ...buildCorsHeaders(req), "Content-Type": "application/json" } }
    );
  }
}
