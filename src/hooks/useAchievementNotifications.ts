import { logger } from '@/lib/logger';
import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Badge } from '@/hooks/useGamification';

interface BadgeNotification {
  id: string;
  badge: Badge;
  agentName: string;
  earnedAt: string;
}

export function useAchievementNotifications(agentId?: string) {
  const [notifications, setNotifications] = useState<BadgeNotification[]>([]);
  const [latestAchievement, setLatestAchievement] = useState<BadgeNotification | null>(null);
  

  const showAchievementToast = useCallback((badge: Badge, agentName: string) => {
  // Achado 2/3/4: canal nomeado por instancia evita colidir quando o hook monta duas vezes.
  const idInstancia = useRef(Math.random().toString(36).slice(2));
    toast.success('🏆 Nova Conquista!', { description: `${agentName} ganhou a badge "${badge.name}"! (+${badge.points} pts)`, duration: 5000 });
  }, []);

  useEffect(() => {
    const achievementsLog = logger.create('Achievements');

    type AwardedBadge = { id: string; agent_id: string; badge_id: string; earned_at: string };

    const notifyNewBadge = async (newBadge: AwardedBadge) => {
      const { data: badge, error: badgeError } = await supabase
        .from('badges')
        .select('*')
        .eq('id', newBadge.badge_id)
        .maybeSingle();

      const { data: agent, error: agentError } = await supabase
        .from('agents')
        .select('name')
        .eq('id', newBadge.agent_id)
        .maybeSingle();

      if (badgeError || agentError) {
        // Enriquecimento opcional: sem ele a notificação não é exibida.
        // Registrar o motivo evita "badge concedida mas nada apareceu".
        achievementsLog.warn('Falha ao enriquecer a notificação de badge:', {
          badgeError,
          agentError,
          badgeId: newBadge.badge_id,
          agentId: newBadge.agent_id,
        });
      }

      if (!badge || !agent) return;

      const notification: BadgeNotification = {
        id: newBadge.id,
        badge: badge as Badge,
        agentName: agent.name,
        earnedAt: newBadge.earned_at,
      };

      setNotifications(prev => [notification, ...prev]);
      setLatestAchievement(notification);

      // Show toast for all users or just the specific agent
      if (!agentId || newBadge.agent_id === agentId) {
        showAchievementToast(badge as Badge, agent.name);
      }
    };

    // O canal de agent_badges não entrega nada com a publicação supabase_realtime
    // vazia (A-393/A-394); a releitura de 30 s avisa a badge sem recarregar a tela.
    // A primeira leitura só memoriza os ids, para não celebrar conquista antiga.
    const known = new Set<string>();
    let primed = false;
    const poll = setInterval(() => {
      void (async () => {
        const { data } = await supabase
          .from('agent_badges')
          .select('id, agent_id, badge_id, earned_at')
          .order('earned_at', { ascending: false })
          .limit(20);
        if (!data) return;
        const rows = data as AwardedBadge[];
        const fresh = rows.filter((row) => !known.has(row.id));
        rows.forEach((row) => known.add(row.id));
        if (!primed) {
          primed = true;
          return;
        }
        const relevant = agentId ? fresh.filter((row) => row.agent_id === agentId) : fresh;
        if (relevant.length === 0) return;
        await notifyNewBadge(relevant[0]);
      })();
    }, 30_000);

    const channel = supabase
      .channel(`badge-achievements-${idInstancia.current}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'agent_badges',
        },
        (payload) => {
          achievementsLog.debug('New badge awarded:', payload);
          void notifyNewBadge(payload.new as AwardedBadge);
        }
      )
      .subscribe();

    return () => {
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [agentId, showAchievementToast]);

  // Subscribe to goal achievements via call_alerts
  useEffect(() => {
    const channel = supabase
      .channel(`goal-achievements-${idInstancia.current}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'call_alerts',
          filter: 'alert_type=eq.goals_achieved',
        },
        (payload) => {
          logger.create('Achievements').debug('Goal achieved:', payload);
          const alert = payload.new as { title: string; message: string };
          
          toast.success('🎯 Meta Atingida!', { description: alert.title, duration: 6000 });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const clearLatestAchievement = useCallback(() => {
    setLatestAchievement(null);
  }, []);

  return {
    notifications,
    latestAchievement,
    clearLatestAchievement,
  };
}
