/**
 * Hook para Busca Fulltext
 * 
 * Implementa busca em múltiplas colunas com debounce e otimização
 * Funciona com qualquer tabela Supabase
 * 
 * @example
 * ```tsx
 * const { data, isLoading } = useBuscaFulltext('produtos', searchTerm, ['nome', 'codigo', 'descricao']);
 * ```
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface BuscaOptions {
  /** Mínimo de caracteres para iniciar busca */
  minLength?: number;
  /** Colunas específicas para buscar (default: todas) */
  colunas?: string[];
  /** Limite de resultados */
  limit?: number;
  /** Ordenação */
  orderBy?: { column: string; ascending?: boolean };
}

export function useBuscaFulltext<T = any>(
  tabela: string,
  searchTerm: string,
  options: BuscaOptions = {}
) {
  const {
    minLength = 2,
    colunas = ['*'],
    limit = 100,
    orderBy,
  } = options;

  return useQuery({
    queryKey: ['fulltext', tabela, searchTerm, colunas],
    queryFn: async () => {
      // Busca fulltext usando ILIKE em múltiplas colunas
      let query = supabase
        .from(tabela)
        .select(colunas.join(','));

      // Se colunas específicas, fazer OR com ILIKE
      if (colunas.length > 0 && colunas[0] !== '*') {
        const searchConditions = colunas
          .map(col => `${col}.ilike.%${searchTerm}%`)
          .join(',');
        
        query = query.or(searchConditions);
      } else {
        // Fallback: busca textSearch se disponível
        query = query.textSearch('fts', searchTerm, {
          type: 'websearch',
          config: 'portuguese',
        });
      }

      // Aplicar ordenação
      if (orderBy) {
        query = query.order(orderBy.column, { 
          ascending: orderBy.ascending ?? true 
        });
      }

      // Limitar resultados
      query = query.limit(limit);

      const { data, error } = await query;
      
      if (error) throw error;
      return data as T[];
    },
    enabled: searchTerm.length >= minLength,
    staleTime: 30000, // 30 segundos
  });
}

/**
 * Hook com paginação
 */
export function useBuscaFulltextPaginated<T = any>(
  tabela: string,
  searchTerm: string,
  page: number = 1,
  pageSize: number = 20,
  options: Omit<BuscaOptions, 'limit'> = {}
) {
  const { minLength = 2, colunas = ['*'], orderBy } = options;

  return useQuery({
    queryKey: ['fulltext-paginated', tabela, searchTerm, page, pageSize, colunas],
    queryFn: async () => {
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      let query = supabase
        .from(tabela)
        .select(colunas.join(','), { count: 'exact' });

      if (colunas.length > 0 && colunas[0] !== '*') {
        const searchConditions = colunas
          .map(col => `${col}.ilike.%${searchTerm}%`)
          .join(',');
        
        query = query.or(searchConditions);
      }

      if (orderBy) {
        query = query.order(orderBy.column, { 
          ascending: orderBy.ascending ?? true 
        });
      }

      query = query.range(from, to);

      const { data, error, count } = await query;
      
      if (error) throw error;
      
      return {
        data: data as T[],
        total: count ?? 0,
        totalPages: Math.ceil((count ?? 0) / pageSize),
        currentPage: page,
      };
    },
    enabled: searchTerm.length >= minLength,
    staleTime: 30000,
  });
}

/**
 * Highlight helper para marcar termos encontrados
 */
export function highlightSearchTerm(
  text: string,
  searchTerm: string
): string {
  if (!searchTerm || searchTerm.length < 2) return text;
  
  const regex = new RegExp(`(${searchTerm})`, 'gi');
  return text.replace(regex, '<mark>$1</mark>');
}
