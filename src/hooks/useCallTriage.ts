import { useCallback, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';

export type TriagemIA = 'resolved' | 'follow_up';

export interface TriagemRegistro {
  id: string;
  triage: TriagemIA;
  follow_up_callback_id: string | null;
  updated_at: string;
}

/** SHA-256 (hex) do texto analisado: a transcricao colada nao tem id no banco. */
export async function hashTranscricao(texto: string): Promise<string> {
  const dados = new TextEncoder().encode(texto.trim());
  const digest = await crypto.subtle.digest('SHA-256', dados);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Etapa 164: a triagem da analise de IA passa a ser gravada em `ai_call_triage`.
 * Antes so existia em `useState` e sumia ao trocar de tela.
 */
export function useCallTriage() {
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async (hash: string): Promise<TriagemRegistro | null> => {
    const { data, error } = await supabase
      .from('ai_call_triage')
      .select('id, triage, follow_up_callback_id, updated_at')
      .eq('transcript_hash', hash)
      .maybeSingle();
    if (error) {
      logger.error('Erro ao ler a triagem da analise de IA', { error });
      return null;
    }
    return (data as TriagemRegistro | null) ?? null;
  }, []);

  const salvar = useCallback(async (entrada: {
    hash: string;
    triage: TriagemIA;
    sentiment?: string | null;
    keyTopics?: string[];
    excerpt?: string | null;
    followUpCallbackId?: string | null;
  }): Promise<TriagemRegistro | null> => {
    setSalvando(true);
    try {
      const existente = await carregar(entrada.hash);
      const valores = {
        triage: entrada.triage,
        sentiment: entrada.sentiment ?? null,
        key_topics: entrada.keyTopics ?? [],
        transcript_excerpt: entrada.excerpt ?? null,
        follow_up_callback_id: entrada.followUpCallbackId ?? null,
        updated_at: new Date().toISOString(),
      };

      if (existente) {
        const { data, error } = await supabase
          .from('ai_call_triage')
          .update(valores)
          .eq('id', existente.id)
          .select('id, triage, follow_up_callback_id, updated_at')
          .single();
        if (error) throw error;
        return data as TriagemRegistro;
      }

      const { data, error } = await supabase
        .from('ai_call_triage')
        .insert({ transcript_hash: entrada.hash, ...valores })
        .select('id, triage, follow_up_callback_id, updated_at')
        .single();
      if (error) throw error;
      return data as TriagemRegistro;
    } catch (error) {
      logger.error('Erro ao gravar a triagem da analise de IA', { error });
      return null;
    } finally {
      setSalvando(false);
    }
  }, [carregar]);

  return { carregar, salvar, salvando };
}
