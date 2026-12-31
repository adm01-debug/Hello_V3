// Corpo da edge elevenlabs-conversation-token, separado de `index.ts` so para ser testavel: `index.ts`
// chama `serve(...)` no topo do modulo, entao importa-lo em teste subiria uma
// porta e o 422/400 do contrato de corpo ficava com cobertura zero. O corpo veio
// inteiro de `index.ts`, sem uma linha de logica alterada: so o transporte saiu.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { ElevenLabsTokenBodySchema } from "../_shared/numeric-body-schemas.ts";
import { validateBody } from "../_shared/validator.ts";
import { fetchComPrazo } from "../_shared/resilience.ts";
import { chavePublica } from "../_shared/chaves.ts";

export async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: buildCorsHeaders(req) });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Não autorizado' }), {
        status: 401,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = chavePublica()!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Não autorizado' }), {
        status: 401,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    const ELEVENLABS_API_KEY = Deno.env.get("ELEVENLABS_API_KEY");
    
    if (!ELEVENLABS_API_KEY) {
      console.error("ELEVENLABS_API_KEY not configured");
      return new Response(
        JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: "Serviço não configurado" }),
        { status: 503, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    const validation = await validateBody(req, ElevenLabsTokenBodySchema, buildCorsHeaders(req), { endpoint: 'elevenlabs-conversation-token' });
    if (validation.errorResponse) return validation.errorResponse;
    const body = validation.data!;
    const { agentId, useDefaultAgent } = body;

    // Allow either explicit agentId or useDefaultAgent flag
    const ELEVENLABS_AGENT_ID = Deno.env.get("ELEVENLABS_AGENT_ID");
    const resolvedAgentId = agentId || (useDefaultAgent ? ELEVENLABS_AGENT_ID : null);

    if (!resolvedAgentId || typeof resolvedAgentId !== 'string') {
      console.error("No agent ID provided and no default configured");
      return new Response(
        JSON.stringify({ code: "BAD_REQUEST", error: "Agent ID não configurado. Configure ELEVENLABS_AGENT_ID ou forneça um agentId." }),
        { status: 400, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }
    const response = await fetchComPrazo(
      `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${encodeURIComponent(resolvedAgentId)}`,
      {
        headers: { "xi-api-key": ELEVENLABS_API_KEY },
      },
      8_000,
    );

    if (!response.ok) {
      console.error("ElevenLabs API error:", response.status);
      return new Response(
        JSON.stringify({ code: "INTERNAL_ERROR", error: "Erro no serviço de voz" }),
        { status: response.status, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    const data = await response.json();

    return new Response(
      JSON.stringify({ signed_url: data.signed_url }),
      { headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error("Error in elevenlabs-conversation-token:", error);
    return new Response(
      JSON.stringify({ code: "INTERNAL_ERROR", error: "Erro interno" }),
      { status: 500, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
    );
  }
}
