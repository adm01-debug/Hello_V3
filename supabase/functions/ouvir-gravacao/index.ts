// Ouvir gravacao: unico caminho ate o audio de uma ligacao.
//
// Decisao do dono (26/12/2026): atendente ouve as proprias, gestor as da equipe, diretoria e
// administrador todas; ninguem baixa e cada escuta fica registrada. O bucket `call-recordings`
// nao tem leitura pelo cliente, entao o link so existe aqui.
//
// Quem decide e o banco (`gravacao_registrar_escuta`, com o JWT da pessoa): ele confere o papel e
// grava a escuta na mesma chamada. A ordem importa: o link e gerado ANTES do registro e so sai
// DEPOIS dele. Assim "liberada" no registro quer dizer link entregue, e falha ao registrar nao
// deixa ninguem ouvir sem rastro.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";
import { requireUser } from "../_shared/auth.ts";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { getCorrelationId, internalErrorResponse } from "../_shared/errors.ts";
import { createErrorResponse, validateBody } from "../_shared/validator.ts";

export const VALIDADE_SEGUNDOS = 60;
const BUCKET = "call-recordings";
const Corpo = z.object({ gravacao_id: z.string().uuid() });

type Decisao = { permitido: boolean; motivo?: string; escuta_id?: string };

/** O que a funcao precisa do mundo de fora; o teste troca por versoes locais. */
export type Dependencias = {
  autenticar: typeof requireUser;
  caminho: (gravacaoId: string) => Promise<string | null>;
  /** `null` = o arquivo nao existe no armazenamento. */
  assinar: (caminho: string, segundos: number) => Promise<string | null>;
};

function dependenciasReais(): Dependencias {
  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  return {
    autenticar: requireUser,
    async caminho(gravacaoId) {
      const { data, error } = await admin
        .from("call_recordings").select("file_path").eq("id", gravacaoId).maybeSingle();
      if (error) throw error;
      return data?.file_path ?? null;
    },
    async assinar(caminho, segundos) {
      const { data, error } = await admin.storage.from(BUCKET).createSignedUrl(caminho, segundos);
      if (!error) return data.signedUrl;
      if (/not.?found/i.test(error.message)) return null;
      throw error;
    },
  };
}

export async function handler(
  req: Request,
  deps: Dependencias = dependenciasReais(),
): Promise<Response> {
  const cors = { ...buildCorsHeaders(req), "Cache-Control": "no-store" };
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") {
    return createErrorResponse("Use POST", "METODO_INVALIDO", undefined, 405, cors);
  }

  const acesso = await deps.autenticar(req);
  if (acesso instanceof Response) return acesso;

  const { data: corpo, errorResponse } = await validateBody(req, Corpo, cors, {
    endpoint: "ouvir-gravacao",
  });
  if (errorResponse) return errorResponse;

  try {
    const caminho = await deps.caminho(corpo!.gravacao_id);
    if (!caminho) {
      return createErrorResponse("Gravação não encontrada", "NAO_ENCONTRADA", undefined, 404, cors);
    }
    const url = await deps.assinar(caminho, VALIDADE_SEGUNDOS);
    if (!url) {
      return createErrorResponse("Esta ligação não tem áudio", "SEM_AUDIO", undefined, 404, cors);
    }

    const { data, error } = await acesso.supabase.rpc("gravacao_registrar_escuta", {
      p_gravacao: corpo!.gravacao_id,
    });
    if (error) throw error;
    const decisao = data as Decisao;
    if (decisao?.permitido !== true) {
      return createErrorResponse(
        "Seu acesso não inclui esta gravação", "SEM_PERMISSAO", undefined, 403, cors,
      );
    }

    return new Response(
      JSON.stringify({ url, expira_em_segundos: VALIDADE_SEGUNDOS, escuta_id: decisao.escuta_id }),
      { headers: { ...cors, "Content-Type": "application/json" } },
    );
  } catch (erro) {
    return internalErrorResponse(erro, getCorrelationId(req), cors, { fn: "ouvir-gravacao" });
  }
}

if (import.meta.main) Deno.serve((req) => handler(req));
