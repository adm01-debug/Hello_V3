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

function codigoDoErro(code: string, status: number | null): ErroEscutaCodigo {
  if (code === 'UNAUTHORIZED' || code === 'SEM_PERMISSAO' || code === 'NAO_ENCONTRADA' || code === 'SEM_AUDIO') {
    return code;
  }
  // A função pode recusar antes de ler o corpo: o status ainda diz o motivo.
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
      // texto por código cobre o caso em que só o status chega.
      const mensagem = codigo === 'OUTRO' ? MENSAGEM_POR_CODIGO.OUTRO : parsed.message || MENSAGEM_POR_CODIGO[codigo];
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
