/**
 * Hook para gerenciar Filtros Salvos
 * 
 * Permite salvar, listar, aplicar, deletar e definir filtros padrão
 * Suporta filtros públicos (compartilhados)
 * 
 * @example
 * ```tsx
 * const { 
 *   filters, 
 *   isLoading, 
 *   saveFilter, 
 *   deleteFilter, 
 *   setDefault,
 *   publicFilters 
 * } = useSavedFilters('produtos');
 * 
 * // Salvar novo filtro
 * saveFilter({
 *   name: 'Produtos em Estoque',
 *   filters: { status: 'ativo', estoque_gt: 0 },
 *   description: 'Produtos ativos com estoque',
 * });
 * ```
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface SavedFilter {
  id: string;
  user_id: string;
  entity_type: string;
  name: string;
  description?: string;
  filters: Record<string, any>;
  is_default: boolean;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface FilterInput {
  name: string;
  filters: Record<string, any>;
  description?: string;
  is_default?: boolean;
  is_public?: boolean;
}

export function useSavedFilters(entityType: string) {
  const queryClient = useQueryClient();

  // Buscar filtros do usuário
  const { data: filters, isLoading } = useQuery({
    queryKey: ['saved-filters', entityType],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('saved_filters')
        .select('*')
        .eq('entity_type', entityType)
        .eq('is_public', false)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as SavedFilter[];
    },
  });

  // Buscar filtros públicos (compartilhados)
  const { data: publicFilters, isLoading: isLoadingPublic } = useQuery({
    queryKey: ['saved-filters-public', entityType],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { data, error } = await supabase
        .from('saved_filters')
        .select('*, user:user_id(email, full_name)')
        .eq('entity_type', entityType)
        .eq('is_public', true)
        .neq('user_id', user?.id ?? '') // Excluir próprios filtros públicos
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as (SavedFilter & { user: { email: string; full_name?: string } })[];
    },
  });

  // Buscar filtro padrão
  const { data: defaultFilter } = useQuery({
    queryKey: ['saved-filters-default', entityType],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('saved_filters')
        .select('*')
        .eq('entity_type', entityType)
        .eq('is_default', true)
        .single();
      
      if (error && error.code !== 'PGRST116') throw error; // Ignora "not found"
      return data as SavedFilter | null;
    },
  });

  // Salvar novo filtro
  const saveMutation = useMutation({
    mutationFn: async (filter: FilterInput) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) throw new Error('Usuário não autenticado');
      
      const { data, error } = await supabase
        .from('saved_filters')
        .insert({
          user_id: user.id,
          entity_type: entityType,
          ...filter,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-filters', entityType] });
      queryClient.invalidateQueries({ queryKey: ['saved-filters-default', entityType] });
      toast.success('Filtro salvo com sucesso!');
    },
    onError: (error: any) => {
      if (error.code === '23505') {
        toast.error('Já existe um filtro com esse nome');
      } else {
        toast.error('Erro ao salvar filtro');
      }
    },
  });

  // Atualizar filtro existente
  const updateMutation = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<SavedFilter> & { id: string }) => {
      const { data, error } = await supabase
        .from('saved_filters')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-filters', entityType] });
      queryClient.invalidateQueries({ queryKey: ['saved-filters-default', entityType] });
      toast.success('Filtro atualizado!');
    },
    onError: () => {
      toast.error('Erro ao atualizar filtro');
    },
  });

  // Deletar filtro
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('saved_filters')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-filters', entityType] });
      queryClient.invalidateQueries({ queryKey: ['saved-filters-default', entityType] });
      toast.success('Filtro removido');
    },
    onError: () => {
      toast.error('Erro ao remover filtro');
    },
  });

  // Definir filtro padrão
  const setDefaultMutation = useMutation({
    mutationFn: async (id: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      // Remove default de todos (trigger do banco faz isso, mas garantindo)
      await supabase
        .from('saved_filters')
        .update({ is_default: false })
        .eq('entity_type', entityType)
        .eq('user_id', user?.id ?? '');
      
      // Define novo default
      const { error } = await supabase
        .from('saved_filters')
        .update({ is_default: true })
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-filters', entityType] });
      queryClient.invalidateQueries({ queryKey: ['saved-filters-default', entityType] });
      toast.success('Filtro padrão definido');
    },
    onError: () => {
      toast.error('Erro ao definir filtro padrão');
    },
  });

  // Registrar uso do filtro (para analytics)
  const trackUsageMutation = useMutation({
    mutationFn: async (filterId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      await supabase
        .from('saved_filters_usage')
        .insert({
          filter_id: filterId,
          user_id: user?.id,
        });
    },
  });

  // Duplicar filtro
  const duplicateMutation = useMutation({
    mutationFn: async (id: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      // Buscar filtro original
      const { data: original, error: fetchError } = await supabase
        .from('saved_filters')
        .select('*')
        .eq('id', id)
        .single();
      
      if (fetchError) throw fetchError;
      
      // Criar cópia
      const { data, error } = await supabase
        .from('saved_filters')
        .insert({
          user_id: user?.id,
          entity_type: original.entity_type,
          name: `${original.name} (Cópia)`,
          description: original.description,
          filters: original.filters,
          is_default: false,
          is_public: false,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-filters', entityType] });
      toast.success('Filtro duplicado!');
    },
  });

  return {
    // Data
    filters: filters ?? [],
    publicFilters: publicFilters ?? [],
    defaultFilter,
    isLoading: isLoading || isLoadingPublic,

    // Actions
    saveFilter: saveMutation.mutate,
    updateFilter: updateMutation.mutate,
    deleteFilter: deleteMutation.mutate,
    setDefault: setDefaultMutation.mutate,
    trackUsage: trackUsageMutation.mutate,
    duplicateFilter: duplicateMutation.mutate,

    // Loading states
    isSaving: saveMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isUpdating: updateMutation.isPending,
  };
}

/**
 * Hook para aplicar filtro automaticamente ao carregar página
 */
export function useAutoApplyDefaultFilter(
  entityType: string,
  applyFilter: (filters: Record<string, any>) => void
) {
  const { defaultFilter } = useSavedFilters(entityType);

  // Aplica filtro padrão na montagem do componente
  useEffect(() => {
    if (defaultFilter) {
      applyFilter(defaultFilter.filters);
    }
  }, [defaultFilter?.id]); // Só aplica quando o ID mudar
}
