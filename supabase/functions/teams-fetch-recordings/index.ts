import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { GENERIC_INTERNAL_MESSAGE, getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { fetchComPrazo } from "../_shared/resilience.ts";
import { invalidJsonResponse, parseContract } from "../_shared/contract.ts";
import { TeamsFetchRecordingsBodySchema } from "./schema.ts";
import { chavePublica } from "../_shared/chaves.ts";

const GRAPH_URL = "https://graph.microsoft.com/v1.0";

// O gateway de conectores do Lovable deixou de existir. Esta edge passa a falar
// direto com o Microsoft Graph usando um app registration (client credentials).
async function obterTokenGraph(): Promise<string | null> {
  const tenant = Deno.env.get("MS_TENANT_ID");
  const clientId = Deno.env.get("MS_CLIENT_ID");
  const clientSecret = Deno.env.get("MS_CLIENT_SECRET");
  if (!tenant || !clientId || !clientSecret) return null;

  const resp = await fetchComPrazo(
    `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: clientId,
        client_secret: clientSecret,
        scope: "https://graph.microsoft.com/.default",
      }),
    },
    8_000,
  );
  if (!resp.ok) {
    throw new Error(`Falha ao autenticar no Graph [${resp.status}]`);
  }
  const data = await resp.json();
  return data.access_token ?? null;
}

interface TeamsRecording {
  id: string;
  meetingId?: string;
  contentUrl?: string;
  recordingContentUrl?: string;
  createdDateTime?: string;
  callId?: string;
}

Deno.serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  const negado = await exigirSessao(
    req,
    Deno.env.get("SUPABASE_URL")!,
    corsHeaders,
  );
  if (negado) return negado;

  // Corpo e opcional nesta edge (a tela chama com `{}` e nenhum campo e lido):
  // corpo ausente ou em branco vale como `{}` para o 200 de hoje nao mudar; corpo
  // presente precisa ser JSON de objeto, no formato unico de erro do contrato.
  // `req.text()` tambem falha sozinho (conexao cortada no meio do envio): sem este
  // try a excecao escaparia do handler em vez de virar o 500 padronizado.
  let cru: string;
  try {
    cru = await req.text();
  } catch {
    return invalidJsonResponse(corsHeaders);
  }
  let payload: unknown = {};
  if (cru.trim() !== "") {
    try {
      payload = JSON.parse(cru);
    } catch {
      return invalidJsonResponse(corsHeaders);
    }
  }
  const validado = parseContract(TeamsFetchRecordingsBodySchema, payload, corsHeaders);
  if (!validado.ok) return validado.response;

  try {
    let token: string | null;
    try {
      token = await obterTokenGraph();
    } catch (e) {
      return new Response(
        JSON.stringify({
          error: "Falha na autenticacao com o Microsoft Graph",
          code: 'internal_error',
          correlation_id: getCorrelationId(req),
        }),
        {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }
    if (!token) {
      return new Response(
        JSON.stringify({
          error: "Microsoft Teams nao configurado",
          detail:
            "Defina os secrets MS_TENANT_ID, MS_CLIENT_ID e MS_CLIENT_SECRET para habilitar a importacao de gravacoes do Teams.",
          configurado: false,
        }),
        {
          status: 503,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Token app-only nao resolve /me; usar /groups (Application permission Group.Read.All)
    const teamsResp = await fetchComPrazo(
      `${GRAPH_URL}/groups?$select=id,displayName&$top=20`,
      { headers: { "Authorization": `Bearer ${token}` } },
    );

    if (!teamsResp.ok) {
      const errText = await teamsResp.text();
      return new Response(
        JSON.stringify({
          error: `Teams API failed [${teamsResp.status}]`,
          detail: errText,
        }),
        {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const teamsData = await teamsResp.json();
    const teams = teamsData.value || [];

    // Nada e gravado em call_recordings aqui. A versao anterior criava uma linha por grupo com
    // file_path "<grupo>.placeholder" e file_size_bytes 0: nao era gravacao, era registro fantasma
    // que aparecia na biblioteca sem audio e sem sessao de chamada. O audio de uma reuniao do Teams
    // so sai do Graph pela permissao de aplicativo OnlineMeetingArtifact.Read.All (consentimento de
    // admin no Entra ID) aplicada ao id da reuniao online de cada usuario - sem isso, a resposta
    // correta e dizer que nada foi importado, nao inventar linha.
    return new Response(
      JSON.stringify({
        configurado: true,
        conectado: true,
        grupos_encontrados: teams.length,
        gravacoes_importadas: 0,
        motivo:
          "O Microsoft Graph nao entrega o audio da gravacao com as permissoes atuais. Importar gravacoes reais exige a permissao de aplicativo OnlineMeetingArtifact.Read.All (com consentimento de admin no Entra ID) e o id da reuniao online de cada usuario.",
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      },
    );
  } catch (err) {
    console.error("[teams-fetch-recordings] error:", err);
    return internalErrorResponse(err, getCorrelationId(req), corsHeaders, { fn: 'teams-fetch-recordings' });
  }
});

// Rejeita chamada sem JWT valido. As edges abaixo escrevem com service_role,
// entao a anon key publica nao pode ser suficiente para invoca-las.
async function exigirSessao(
  req: Request,
  supabaseUrl: string,
  headers: Record<string, string>,
): Promise<Response | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: "Nao autorizado" }), {
      status: 401,
      headers: { ...headers, "Content-Type": "application/json" },
    });
  }
  const comoUsuario = createClient(
    supabaseUrl,
    chavePublica() ?? "",
    { global: { headers: { Authorization: authHeader } } },
  );
  const { data: { user }, error } = await comoUsuario.auth.getUser();
  if (error || !user) {
    return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: "Nao autorizado" }), {
      status: 401,
      headers: { ...headers, "Content-Type": "application/json" },
    });
  }
  return null;
}
