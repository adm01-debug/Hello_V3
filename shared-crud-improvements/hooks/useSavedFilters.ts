/**
 * 💾 HOOK: Saved Filters
 * 
 * Funcionalidade: Salvar, listar, aplicar e gerenciar filtros personalizados
 * Escopo: Por usuário e tipo de entidade
 * Uso: 14 dos 16 sistemas precisam desta feature
 * 
 * @example
 * const { filters, saveFilter, deleteFilter } = useSavedFilters('produtos');
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface SavedFilter {
  id: string;
  user_id: string;
  entity_type: string;
  name: string;
  filters: Record<string, any>;
  is_default: boolean;
  created_at: string;
  updated_at?: string;
}

export interface SaveFilterInput {
  name: string;
  filters: Record<string, any>;
  is_default?: boolean;
}

/**
 * Hook para gerenciar filtros salvos do usuário
 */
export function useSavedFilters(entityType: string) {
  const queryClient = useQueryClient();

  // Buscar filtros salvos
  const { data: filters, isLoading, error } = useQuery({
    queryKey: ['saved-filters', entityType],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('saved_filters')
        .select('*')
        .eq('entity_type', entityType)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as SavedFilter[];
    },
  });

  // Salvar novo filtro
  const saveMutation = useMutation({
    mutationFn: async (input: SaveFilterInput) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error('Usuário não autenticado');
      }

      // Se for marcar como default, remover default dos outros
      if (input.is_default) {
        await supabase
          .from('saved_filters')
          .update({ is_default: false })
          .eq('entity_type', entityType)
          .eq('user_id', user.id);
      }
      
      const { data, error } = await supabase
        .from('saved_filters')
        .insert({
          user_id: user.id,
          entity_type: entityType,
          name: input.name,
          filters: input.filters,
          is_default: input.is_default ?? false,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data as SavedFilter;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['saved-filters', entityType] });
      toast.success(`Filtro "${data.name}" salvo com sucesso!`);
    },
    onError: (error: any) => {
      if (error.code === '23505') {
        toast.error('Já existe um filtro com este nome');
      } else {
        toast.error('Erro ao salvar filtro');
      }
      console.error('Erro ao salvar filtro:', error);
    },
  });

  // Atualizar filtro existente
  const updateMutation = useMutation({
    mutationFn: async ({ id, ...input }: SaveFilterInput & { id: string }) => {
      // Se for marcar como default, remover default dos outros
      if (input.is_default) {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await supabase
            .from('saved_filters')
            .update({ is_default: false })
            .eq('entity_type', entityType)
            .eq('user_id', user.id)
            .neq('id', id);
        }
      }

      const { data, error } = await supabase
        .from('saved_filters')
        .update({
          name: input.name,
          filters: input.filters,
          is_default: input.is_default ?? false,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data as SavedFilter;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['saved-filters', entityType] });
      toast.success(`Filtro "${data.name}" atualizado!`);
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
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-filters', entityType] });
      toast.success('Filtro removido');
    },
    onError: () => {
      toast.error('Erro ao remover filtro');
    },
  });

  // Definir como padrão
  const setDefaultMutation = useMutation({
    mutationFn: async (id: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error('Usuário não autenticado');
      }

      // Remove default de todos
      await supabase
        .from('saved_filters')
        .update({ is_default: false })
        .eq('entity_type', entityType)
        .eq('user_id', user.id);
      
      // Define novo default
      const { data, error } = await supabase
        .from('saved_filters')
        .update({ is_default: true })
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data as SavedFilter;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-filters', entityType] });
      toast.success('Filtro padrão definido');
    },
    onError: () => {
      toast.error('Erro ao definir filtro padrão');
    },
  });

  // Buscar filtro padrão
  const defaultFilter = filters?.find(f => f.is_default);

  return {
    filters: filters ?? [],
    isLoading,
    error,
    defaultFilter,
    saveFilter: saveMutation.mutate,
    updateFilter: updateMutation.mutate,
    deleteFilter: deleteMutation.mutate,
    setDefault: setDefaultMutation.mutate,
    isSaving: saveMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isUpdating: updateMutation.isPending,
  };
}
