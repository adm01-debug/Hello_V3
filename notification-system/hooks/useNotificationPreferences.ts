/**
 * ⚙️ HOOK: useNotificationPreferences
 * 
 * Gerencia preferências de notificação do usuário
 * Features:
 * - Buscar preferências
 * - Atualizar canais (email, push, sms, whatsapp)
 * - Configurar DND (Do Not Disturb)
 * - Configurar Digest
 * - Gerenciar contatos
 * 
 * @example
 * const { preferences, updatePreferences, toggleChannel } = useNotificationPreferences();
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface NotificationPreferences {
  id: string;
  user_id: string;
  email_enabled: boolean;
  push_enabled: boolean;
  sms_enabled: boolean;
  whatsapp_enabled: boolean;
  preferences: Record<string, any>;
  dnd_enabled: boolean;
  dnd_start_time: string | null;
  dnd_end_time: string | null;
  dnd_days: number[] | null;
  dnd_allow_urgent: boolean;
  digest_enabled: boolean;
  digest_frequency: 'daily' | 'weekly' | 'monthly';
  digest_time: string;
  digest_days: number[] | null;
  grouping_enabled: boolean;
  grouping_window_minutes: number;
  phone_number: string | null;
  phone_number_verified: boolean;
  whatsapp_number: string | null;
  whatsapp_number_verified: boolean;
  sound_enabled: boolean;
  sound_volume: number;
  created_at: string;
  updated_at: string;
}

export function useNotificationPreferences() {
  const queryClient = useQueryClient();

  // Query: Buscar preferências
  const { data: preferences, isLoading, error } = useQuery({
    queryKey: ['notification-preferences'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error('Usuário não autenticado');
      }

      const { data, error } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', user.id)
        .single();
      
      // Se não encontrou, criar padrão
      if (error && error.code === 'PGRST116') {
        const { data: newPrefs, error: createError } = await supabase
          .from('notification_preferences')
          .insert({ user_id: user.id })
          .select()
          .single();
        
        if (createError) throw createError;
        return newPrefs as NotificationPreferences;
      }

      if (error) throw error;
      return data as NotificationPreferences;
    },
  });

  // Mutation: Atualizar preferências
  const updateMutation = useMutation({
    mutationFn: async (updates: Partial<NotificationPreferences>) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error('Usuário não autenticado');
      }

      const { data, error } = await supabase
        .from('notification_preferences')
        .upsert({
          user_id: user.id,
          ...updates,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data as NotificationPreferences;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['notification-preferences'], data);
      toast.success('Preferências atualizadas!');
    },
    onError: (error) => {
      console.error('Erro ao atualizar preferências:', error);
      toast.error('Erro ao salvar preferências');
    },
  });

  // Helper: Toggle de canal
  const toggleChannel = (channel: 'email' | 'push' | 'sms' | 'whatsapp', enabled: boolean) => {
    const key = `${channel}_enabled` as keyof NotificationPreferences;
    updateMutation.mutate({ [key]: enabled });
  };

  // Helper: Atualizar DND
  const updateDND = (config: {
    enabled?: boolean;
    start_time?: string;
    end_time?: string;
    days?: number[];
    allow_urgent?: boolean;
  }) => {
    updateMutation.mutate({
      dnd_enabled: config.enabled,
      dnd_start_time: config.start_time,
      dnd_end_time: config.end_time,
      dnd_days: config.days,
      dnd_allow_urgent: config.allow_urgent,
    });
  };

  // Helper: Atualizar Digest
  const updateDigest = (config: {
    enabled?: boolean;
    frequency?: 'daily' | 'weekly' | 'monthly';
    time?: string;
    days?: number[];
  }) => {
    updateMutation.mutate({
      digest_enabled: config.enabled,
      digest_frequency: config.frequency,
      digest_time: config.time,
      digest_days: config.days,
    });
  };

  // Helper: Atualizar contatos
  const updateContacts = (contacts: {
    phone_number?: string;
    whatsapp_number?: string;
  }) => {
    updateMutation.mutate(contacts);
  };

  // Helper: Atualizar preferências de categoria
  const updateCategoryPreferences = (
    category: string,
    categoryPrefs: {
      channels?: string[];
      priority?: number;
      sound?: boolean;
    }
  ) => {
    if (!preferences) return;

    const newPreferences = {
      ...preferences.preferences,
      [category]: {
        ...(preferences.preferences[category] || {}),
        ...categoryPrefs,
      },
    };

    updateMutation.mutate({ preferences: newPreferences });
  };

  return {
    // Dados
    preferences,
    isLoading,
    error,

    // Ações
    updatePreferences: updateMutation.mutate,
    toggleChannel,
    updateDND,
    updateDigest,
    updateContacts,
    updateCategoryPreferences,

    // Estados
    isUpdating: updateMutation.isPending,
  };
}
