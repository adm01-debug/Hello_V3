import { supabase } from '@/integrations/supabase/client';
import { parseEdgeErrorFromContext } from '@/lib/edgeError';
import { logger } from '@/lib/logger';

/**
 * Único caminho da tela para tocar uma gravação (contrato da tarefa 151).
 *
 * A função `ouvir-gravacao` confere o papel pelo identificador do usuário,
 * registra a escuta no banco e só então devolve o link curto. Por isso a tela
 * não registra nada: chamar esta função é o registro.
 */

const FUNCAO = 'ouvir-gravacao';

export type ErroEscutaCodigo = 'UNAUTHORIZED' | 'SEM_PERMISSAO' | 'NAO_ENCONTRADA' | 'SEM_AUDIO' | 'OUTRO';

export interface ErroEscuta {
  codigo: ErroEscutaCodigo;
  mensagem: string;
  status: number | null;
}

export type ResultadoEscuta =
  | { ok: true; url: string; escutaId: string | null }
  | { ok: false; erro: ErroEscuta };

const MENSAGEM_POR_CODIGO: Record<ErroEscutaCodigo, string> = {
  UNAUTHORIZED: 'Sua sessão expirou. Entre de novo para ouvir a gravação.',
  SEM_PERMISSAO: 'Sua função não dá acesso a esta gravação.',
  NAO_ENCONTRADA: 'Gravação não encontrada.',
  SEM_AUDIO: 'Esta ligação não tem áudio gravado.',
  OUTRO: 'Não foi possível abrir a gravação. Tente de novo em instantes.',
};

/** Texto que `parseEdgeError` usa quando o corpo do erro não traz nada. */
const MENSAGEM_GENERICA_DO_LEITOR: Record<number, string> = {
  401: 'Sua sessão expirou. Entre de novo para continuar.',
  403: 'Sua sessão expirou. Entre de novo para continuar.',
};

function codigoDoErro(code: string, status: number | null): ErroEscutaCodigo {
  // O código da própria função manda: só 401/403 sem corpo caem no status.
  if (code === 'SEM_AUDIO' || code === 'NAO_ENCONTRADA' || code === 'SEM_PERMISSAO') return code;
  if (status !== null && status !== 401 && status !== 403 && status !== 404 && code === 'UNAUTHORIZED') return code;
  // Quando o corpo não traz `code`, o status ainda diz o motivo — mas o leitor
  // de erros devolve 401/403 como 'UNAUTHORIZED' (mesmo `kind`: sem acesso), então
  // o status decide antes do código.
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'SEM_PERMISSAO';
  if (status === 404) return 'NAO_ENCONTRADA';
  return 'OUTRO';
}

export async function ouvirGravacao(gravacaoId: string): Promise<ResultadoEscuta> {
  try {
    const { data, error } = await supabase.functions.invoke(FUNCAO, { body: { gravacao_id: gravacaoId } });
    if (error) {
      const parsed = await parseEdgeErrorFromContext(error);
      const codigo = codigoDoErro(parsed.code, parsed.status);
      logger.warn('Escuta recusada', { gravacaoId, code: codigo, status: parsed.status });
      // A mensagem da própria função já vem em português e é mais específica; o
      // texto por código cobre o caso em que só o status chega — e é quando o
      // leitor de erros mandou o texto genérico ("sessão expirou") para um 403.
      const generica = !parsed.message || parsed.message === MENSAGEM_GENERICA_DO_LEITOR[parsed.status];
      const mensagem = generica ? MENSAGEM_POR_CODIGO[codigo] : parsed.message;
      return { ok: false, erro: { codigo, mensagem, status: parsed.status } };
    }
    const url = (data as { url?: unknown } | null)?.url;
    if (typeof url !== 'string' || !url) {
      return { ok: false, erro: { codigo: 'OUTRO', mensagem: MENSAGEM_POR_CODIGO.OUTRO, status: null } };
    }
    const escutaId = (data as { escuta_id?: unknown }).escuta_id;
    return { ok: true, url, escutaId: typeof escutaId === 'string' ? escutaId : null };
  } catch (erro) {
    logger.error('Falha ao pedir o link da gravação', { gravacaoId, erro });
    return { ok: false, erro: { codigo: 'OUTRO', mensagem: MENSAGEM_POR_CODIGO.OUTRO, status: null } };
  }
}

export type AudioCarregado =
  | { ok: true; url: string; liberar: () => void }
  | { ok: false; erro: ErroEscuta };

/**
 * Pede a escuta e traz o áudio para a memória. O link vale 60 s e uma gravação longa passaria disso
 * no meio; o endereço devolvido não expira. Quem chama libera ao trocar de gravação ou fechar.
 */
export async function carregarGravacao(gravacaoId: string): Promise<AudioCarregado> {
  const escuta = await ouvirGravacao(gravacaoId);
  if (!escuta.ok) return escuta;
  try {
    const resposta = await fetch(escuta.url);
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    const url = URL.createObjectURL(await resposta.blob());
    return { ok: true, url, liberar: () => URL.revokeObjectURL(url) };
  } catch (erro) {
    logger.error('Falha ao trazer o áudio da gravação', { gravacaoId, erro });
    return { ok: false, erro: { codigo: 'OUTRO', mensagem: MENSAGEM_POR_CODIGO.OUTRO, status: null } };
  }
}
