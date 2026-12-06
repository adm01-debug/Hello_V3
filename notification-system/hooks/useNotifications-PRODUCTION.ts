/**
 * 🔔 HOOK: useNotifications (PRODUCTION)
 * Versão 2.0 - Mock→Produção Completa
 * 
 * Hook principal para gerenciar notificações do usuário
 * Features:
 * - Buscar notificações (com paginação)
 * - Contar não lidas (realtime)
 * - Marcar como lida (individual/todas)
 * - Deletar notificações
 * - Realtime updates via Supabase Channels
 * - Toast para notificações urgentes
 * - Som de notificação (com fallback)
 * 
 * CORREÇÕES APLICADAS:
 * ✅ Som de notificação com verificação de arquivo
 * ✅ Fallback silencioso se som não disponível
 * ✅ Melhor error handling
 * ✅ Volume configurável
 * 
 * @example
 * const { notifications, unreadCount, markAsRead } = useNotifications();
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useEffect, useState, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import type { RealtimeChannel } from '@supabase/supabase-js';

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'urgent';
  category: string;
  source_system: string;
  source_entity_type?: string;
  source_entity_id?: string;
  channels: string[];
  is_read: boolean;
  read_at: string | null;
  group_key?: string;
  is_grouped: boolean;
  group_count: number;
  action_url?: string;
  action_label?: string;
  action_data?: any;
  priority: number;
  scheduled_for?: string;
  expires_at?: string;
  delivered_at?: string;
  delivery_status?: Record<string, string>;
  metadata?: any;
  created_at: string;
  updated_at: string;
}

export interface UseNotificationsOptions {
  /** Habilitar realtime (default: true) */
  realtime?: boolean;
  /** Limite de notificações (default: 50) */
  limit?: number;
  /** Incluir notificações lidas (default: false) */
  includeRead?: boolean;
  /** Habilitar som (default: true) */
  soundEnabled?: boolean;
  /** Volume do som (0-1, default: 0.3) */
  soundVolume?: number;
  /** URL customizada do som */
  soundUrl?: string;
  /** Habilitar toast para urgentes (default: true) */
  toastEnabled?: boolean;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// CONFIGURAÇÕES DE PRODUÇÃO
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const DEFAULT_SOUND_URL = '/sounds/notification.mp3';
const FALLBACK_SOUND_URL = 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBjGG0fPTgjMGHm7A7+OZSA4PVqzn77BdGAg+mtv0xnMpBSl+zPLaizsIGGS57OihUQ0MUKXi8bllHgU2jdXyzn0vBSF1xe/glEILElyx6+ylVhgKQ53f87toHwU3kdD00H4yBiJ1xPDinkoODlOq5O+yZBsGOZPU8st3KgYleM3z2oo4CBdjuOzpoVQODFCj4fK8aB8FOI7T8tB9LgUfccfz35NFDBJYr+vus10bCDyX2fPKdioFJnbH8NyLOQgXY7js66lWEwpGnN7ztWkeBlWv5O6yYxoFOI/R8dB+LwYgcsTz4JNCDBJXru7us10aCzyX2vPLdioFJnbH8NyLOggXY7fs66hVEwlGnN7ztWkeBlWv5O6yYxoFOI/R8s9+LwYgcsTz4JNCDBFYr+7us10aCzyX2vPLdioFJnbH8NyLOggXY7fs66hVEwlGnN7ztWkeBlWv5O6yYxoFOI/R8s9+LwYgcsTz4JNCDBFYr+7us10aCzyX2vPLdioFJnbH8NyLOggXY7fs66hVEwlGnN7ztWkeBlWv5O6yYxoFOI/R8s9+LwYgcsTz4JNCDBFYr+7us10aCzyX2vPLdioFJnbH8NyLOggXY7fs66hVEwlGnN7ztWkeBlWv5O6yYxoFOI/R8s9+LwYgcsTz4JNCDBFYr+7us10aCzyX2vPLdioFJnbH8NyLOggXY7fs66hVEwlGnN7ztWkeBlWv5O6yYxoFOI/R8s9+LwYgcsTz4JNCDBFYr+7us10aCzyX2vPLdioFJnbH8NyLOggXY7fs66hVEwlGnN7ztWkeBlWv5O6yYxoFOI/R8s9+LwYgcsTz4JNCDBFYr+7us10aCzyX2vPLdioFJnbH8NyLOggXY7fs66hVEwlGnN7ztWkeBlWv5O6yYxoFOI/R8s9+LwYgcsTz4JNCDBFYr+7us10aCzyX2vPLdioFJnbH8NyLOggXY7fs66hVEwlGnN7ztWkeBlWv5O6yYxoFOI/R8s9+LwYgcsTz4JNCDBFYr+7us10aCzyX2vPLdioFJnbH8NyLOggXY7fs66hVEwlGnN7ztWkeBlWv5O6yYxoFOI/R8s9+LwYgcsTz4JNCDBFYr+7us10aCzyX2vPLdioFJnbH8NyLOggXY7fs66hVEwlGnN7ztWkeBlWv5O6yYxoFOI/R8s9+LwYgcsTz4JNCDBFYr+7us10aCzyX2vPLdioFJnbH8NyLOggXY7fs66hVEwlGnN7ztWkeBlWv5O6yYxoFOI/R8s9+LwYgcsTz4JNCDBFYr+7us10aCzyX2vPLdioFJnbH8NyLOggXY7fs66hVEwlGnN7ztWkeBlWv5O6yYxoFOI/R8s9+LwYgcsTz4JNCDBFYr+7us10aCzyX2vPLdioFJnbH8NyLOggXY7fs66hVEwlGnN7ztWkeBlWv5O6yYxoFOI/R8s9+LwYgcsTz4JNCDBFY';

export function useNotifications(options: UseNotificationsOptions = {}) {
  const {
    realtime = true,
    limit = 50,
    includeRead = false,
    soundEnabled = true,
    soundVolume = 0.3,
    soundUrl = DEFAULT_SOUND_URL,
    toastEnabled = true,
  } = options;

  const queryClient = useQueryClient();
  const [channel, setChannel] = useState<RealtimeChannel | null>(null);
  const [soundAvailable, setSoundAvailable] = useState<boolean | null>(null);
  const soundCheckedRef = useRef(false);

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // VERIFICAR SE ARQUIVO DE SOM EXISTE (UMA VEZ)
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  useEffect(() => {
    if (!soundEnabled || soundCheckedRef.current) return;
    soundCheckedRef.current = true;

    const checkSoundFile = async () => {
      try {
        const response = await fetch(soundUrl, { method: 'HEAD' });
        setSoundAvailable(response.ok);
        
        if (!response.ok) {
          console.warn(`[Notifications] Som não encontrado em ${soundUrl}, usando fallback silencioso`);
        }
      } catch (error) {
        console.warn('[Notifications] Erro ao verificar arquivo de som, usando fallback:', error);
        setSoundAvailable(false);
      }
    };

    checkSoundFile();
  }, [soundEnabled, soundUrl]);

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // QUERIES
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  // Query: Buscar notificações
  const { data: notifications, isLoading, error, refetch } = useQuery({
    queryKey: ['notifications', limit, includeRead],
    queryFn: async () => {
      let query = supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (!includeRead) {
        query = query.eq('is_read', false);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as Notification[];
    },
    staleTime: 1000 * 30, // Cache por 30 segundos
  });

  // Query: Contar não lidas
  const { data: unreadCount } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: async () => {
      const { count, error } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('is_read', false);

      if (error) throw error;
      return count || 0;
    },
    refetchInterval: 1000 * 60, // Atualizar a cada minuto como fallback
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // MUTATIONS
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  // Mutation: Marcar como lida
  const markAsReadMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('mark_notification_read', {
        p_notification_id: id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (error) => {
      console.error('[Notifications] Erro ao marcar como lida:', error);
      toast.error('Erro ao marcar notificação como lida');
    },
  });

  // Mutation: Marcar todas como lidas
  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('mark_all_notifications_read');
      if (error) throw error;
      return data as number;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      if (count > 0) {
        toast.success(`${count} notificaç${count === 1 ? 'ão marcada' : 'ões marcadas'} como lida${count === 1 ? '' : 's'}`);
      }
    },
    onError: (error) => {
      console.error('[Notifications] Erro ao marcar todas como lidas:', error);
      toast.error('Erro ao marcar notificações como lidas');
    },
  });

  // Mutation: Deletar notificação
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (error) => {
      console.error('[Notifications] Erro ao deletar notificação:', error);
      toast.error('Erro ao deletar notificação');
    },
  });

  // Mutation: Deletar todas lidas
  const deleteAllReadMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('is_read', true);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('Notificações lidas removidas');
    },
    onError: (error) => {
      console.error('[Notifications] Erro ao deletar lidas:', error);
      toast.error('Erro ao deletar notificações');
    },
  });

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // SOUND & TOAST (PRODUCTION)
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  // Função para tocar som de notificação (COM FALLBACK)
  const playNotificationSound = useCallback(() => {
    if (!soundEnabled) return;

    // Se ainda não verificamos, esperar
    if (soundAvailable === null) return;

    try {
      // Se som não disponível, usar fallback silencioso
      const audioUrl = soundAvailable ? soundUrl : FALLBACK_SOUND_URL;
      
      const audio = new Audio(audioUrl);
      audio.volume = Math.max(0, Math.min(1, soundVolume)); // Clamp 0-1
      
      audio.play().catch((e) => {
        // Autoplay bloqueado é esperado, não logar como erro
        if (e.name !== 'NotAllowedError') {
          console.warn('[Notifications] Erro ao tocar som:', e.message);
        }
      });
    } catch (error) {
      // Erro silencioso - não quebrar a aplicação por causa de som
      console.debug('[Notifications] Som não disponível:', error);
    }
  }, [soundEnabled, soundAvailable, soundUrl, soundVolume]);

  // Função para mostrar toast de notificação urgente
  const showNotificationToast = useCallback((notification: Notification) => {
    if (!toastEnabled) return;

    const toastConfig: any = {
      description: notification.message,
      duration: notification.priority >= 3 ? 10000 : 5000,
    };

    // Adicionar ação se houver
    if (notification.action_url) {
      toastConfig.action = {
        label: notification.action_label || 'Ver',
        onClick: () => {
          // Usar window.location para navegação (funciona em todos frameworks)
          window.location.href = notification.action_url!;
        },
      };
    }

    // Tipo de toast baseado no tipo da notificação
    switch (notification.type) {
      case 'success':
        toast.success(notification.title, toastConfig);
        break;
      case 'warning':
        toast.warning(notification.title, toastConfig);
        break;
      case 'error':
      case 'urgent':
        toast.error(notification.title, toastConfig);
        break;
      default:
        toast.info(notification.title, toastConfig);
    }
  }, [toastEnabled]);

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // REALTIME SUBSCRIPTION
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  useEffect(() => {
    if (!realtime) return;

    let mounted = true;

    const setupRealtime = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user || !mounted) return;

        const realtimeChannel = supabase
          .channel('notifications-realtime')
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'notifications',
              filter: `user_id=eq.${user.id}`,
            },
            (payload) => {
              console.log('[Notifications] Nova notificação:', payload.new);

              const notification = payload.new as Notification;

              // Invalidar queries
              queryClient.invalidateQueries({ queryKey: ['notifications'] });

              // Toast para notificações prioritárias
              if (notification.priority >= 2) {
                showNotificationToast(notification);
              }

              // Som
              playNotificationSound();
            }
          )
          .on(
            'postgres_changes',
            {
              event: 'UPDATE',
              schema: 'public',
              table: 'notifications',
              filter: `user_id=eq.${user.id}`,
            },
            () => {
              queryClient.invalidateQueries({ queryKey: ['notifications'] });
            }
          )
          .on(
            'postgres_changes',
            {
              event: 'DELETE',
              schema: 'public',
              table: 'notifications',
              filter: `user_id=eq.${user.id}`,
            },
            () => {
              queryClient.invalidateQueries({ queryKey: ['notifications'] });
            }
          )
          .subscribe((status) => {
            if (status === 'SUBSCRIBED') {
              console.log('[Notifications] ✅ Realtime conectado');
            } else if (status === 'CHANNEL_ERROR') {
              console.error('[Notifications] ❌ Erro no canal realtime');
            }
          });

        setChannel(realtimeChannel);
      } catch (error) {
        console.error('[Notifications] Erro ao configurar realtime:', error);
      }
    };

    setupRealtime();

    return () => {
      mounted = false;
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [realtime, queryClient, playNotificationSound, showNotificationToast]);

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RETURN
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  return {
    // Dados
    notifications: notifications ?? [],
    unreadCount: unreadCount ?? 0,
    isLoading,
    error,

    // Ações
    markAsRead: markAsReadMutation.mutate,
    markAllAsRead: markAllAsReadMutation.mutate,
    deleteNotification: deleteMutation.mutate,
    deleteAllRead: deleteAllReadMutation.mutate,
    refetch,

    // Estados
    isMarkingAsRead: markAsReadMutation.isPending,
    isDeleting: deleteMutation.isPending,

    // Configurações (útil para debug)
    soundAvailable,
  };
}
