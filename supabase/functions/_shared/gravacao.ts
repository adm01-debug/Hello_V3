/**
 * Caminho ate o arquivo de uma gravacao, para `ouvir-gravacao` e `transcribe-recording`.
 *
 * O banco ja recusa caminho fora do formato e so devolve o que existe com o nome exato
 * (`gravacao_arquivo`). A mesma regra vale aqui porque o armazenamento normaliza endereco: um
 * caminho que suba de pasta apontaria para outro arquivo.
 */
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

export const BUCKET_GRAVACOES = "call-recordings";

const FORMATO =
  /^(?:recordings\/(?:[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\/)?[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*|bitrix\/[0-9]{4}\/[0-9]{2}\/[0-9]+\.mp3)$/;

export const caminhoValido = (caminho: unknown): caminho is string =>
  typeof caminho === "string" && FORMATO.test(caminho);

/** `null` = a gravacao nao existe. `caminho: null` = existe, mas sem arquivo utilizavel. */
export async function arquivoDaGravacao(
  // deno-lint-ignore no-explicit-any
  admin: SupabaseClient<any, "public", any>,
  gravacaoId: string,
): Promise<{ caminho: string | null; ligacaoId: string | null } | null> {
  const { data, error } = await admin.rpc("gravacao_arquivo", { p_gravacao: gravacaoId });
  if (error) throw error;
  if (!data) return null;
  return { caminho: caminhoValido(data.caminho) ? data.caminho : null, ligacaoId: data.call_session_id ?? null };
}
