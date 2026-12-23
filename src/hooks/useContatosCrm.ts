import { useCallback, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/integrations/supabase/client';
import type { Contact } from '@/hooks/useContacts';

/** Linha da agenda do CRM Proprio (public.contacts do Hello). */
export interface ContatoCrm {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  company: string | null;
  position: string | null;
  source: string;
  created_at: string;
  updated_at: string;
}

const TAMANHO_PAGINA = 1000;
// Teto de seguranca: acima disso a tela de integracao nao e o lugar de carregar.
const TETO = 20000;

/**
 * Substitui o `useBitrix` (que lia `crm.contact.list` do Bitrix24). A agenda
 * agora e a propria tabela `contacts` do Hello: nada e copiado de fora.
 *
 * Paginado porque o PostgREST corta em 1000 linhas sem avisar -- sem o laco, a
 * tela mostraria "sincronizado" tendo lido so o primeiro milhar.
 */
export function useContatosCrm() {
  const [isLoading, setIsLoading] = useState(false);

  const { data: contatos = [], refetch } = useQuery({
    queryKey: ['crm-proprio-contatos'],
    queryFn: async (): Promise<ContatoCrm[]> => {
      const acumulado: ContatoCrm[] = [];
      for (let pagina = 0; acumulado.length < TETO; pagina++) {
        const de = pagina * TAMANHO_PAGINA;
        const { data, error } = await supabase
          .from('contacts')
          .select('id, name, phone, email, company, position, source, created_at, updated_at')
          .order('created_at', { ascending: true })
          .order('id', { ascending: true })
          .range(de, de + TAMANHO_PAGINA - 1);
        if (error) throw error;
        const lote = (data ?? []) as ContatoCrm[];
        acumulado.push(...lote);
        if (lote.length < TAMANHO_PAGINA) break;
      }
      return acumulado;
    },
    staleTime: 60_000,
  });

  /** Mesmo shape que a tela consumia do `useBitrix`: quem chama nao muda. */
  const getContacts = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data } = await refetch();
      return data ?? [];
    } finally {
      setIsLoading(false);
    }
  }, [refetch]);

  const porTelefone = useMemo(() => {
    const mapa = new Map<string, ContatoCrm>();
    for (const c of contatos) {
      const digitos = (c.phone ?? '').replace(/\D/g, '');
      if (digitos.length >= 8 && !mapa.has(digitos)) mapa.set(digitos, c);
    }
    return mapa;
  }, [contatos]);

  return { contatos, getContacts, porTelefone, isLoading };
}

export type { Contact };