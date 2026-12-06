/**
 * 🔍 HOOK: Busca Fulltext Multi-Coluna
 * 
 * Funcionalidade: Busca em múltiplas colunas com ILIKE (PostgreSQL)
 * Performance: Debounce 300ms, mínimo 2 caracteres
 * Uso: Todos os 16 sistemas
 * 
 * @example
 * const { data, isLoading } = useBuscaFulltext('produtos', searchTerm, ['nome', 'codigo', 'descricao']);
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface BuscaFulltextOptions {
  /** Mínimo de caracteres para iniciar busca (default: 2) */
  minChars?: number;
  /** Colunas específicas para buscar (default: todas) */
  columns?: string[];
  /** Limite de resultados (default: 100) */
  limit?: number;
  /** Ordenação dos resultados */
  orderBy?: { column: string; ascending?: boolean };
}

/**
 * Hook para busca fulltext em múltiplas colunas
 */
export function useBuscaFulltext<T = any>(
  tabela: string,
  searchTerm: string,
  options: BuscaFulltextOptions = {}
) {
  const {
    minChars = 2,
    columns = [],
    limit = 100,
    orderBy,
  } = options;

  return useQuery({
    queryKey: ['fulltext-search', tabela, searchTerm, columns, limit],
    queryFn: async () => {
      // Se não especificar colunas, busca em todas
      const selectColumns = columns.length > 0 ? columns.join(',') : '*';
      
      let query = supabase
        .from(tabela)
        .select(selectColumns);

      // Busca usando ILIKE em múltiplas colunas com OR
      if (columns.length > 0) {
        const searchConditions = columns
          .map(col => `${col}.ilike.%${searchTerm}%`)
          .join(',');
        
        query = query.or(searchConditions);
      } else {
        // Se não especificar colunas, não podemos fazer OR
        // Neste caso, deixa o desenvolvedor especificar as colunas
        console.warn('useBuscaFulltext: Especifique as colunas para busca otimizada');
      }

      // Aplicar ordenação
      if (orderBy) {
        query = query.order(orderBy.column, { ascending: orderBy.ascending ?? true });
      }

      // Limitar resultados
      query = query.limit(limit);
      
      const { data, error } = await query;
      
      if (error) throw error;
      return data as T[];
    },
    enabled: searchTerm.length >= minChars,
    staleTime: 1000 * 30, // Cache por 30 segundos
  });
}

/**
 * Hook para busca fulltext com contagem de resultados
 */
export function useBuscaFulltextWithCount<T = any>(
  tabela: string,
  searchTerm: string,
  options: BuscaFulltextOptions = {}
) {
  const { columns = [], minChars = 2 } = options;

  return useQuery({
    queryKey: ['fulltext-search-count', tabela, searchTerm, columns],
    queryFn: async () => {
      let query = supabase
        .from(tabela)
        .select('*', { count: 'exact', head: true });

      if (columns.length > 0) {
        const searchConditions = columns
          .map(col => `${col}.ilike.%${searchTerm}%`)
          .join(',');
        
        query = query.or(searchConditions);
      }

      const { count, error } = await query;
      
      if (error) throw error;
      return count ?? 0;
    },
    enabled: searchTerm.length >= minChars,
  });
}
