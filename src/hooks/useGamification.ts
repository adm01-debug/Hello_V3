import { logger } from '@/lib/logger';
const log = logger.create('Gamification');
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  points: number;
  requirement_type: string;
  requirement_value: number;
}

export interface AgentBadge {
  id: string;
  agent_id: string;
  badge_id: string;
  earned_at: string;
  badge?: Badge;
}

export interface AgentWeeklyStats {
  id: string;
  agent_id: string;
  week_start: string;
  total_calls: number;
  total_duration_seconds: number;
  avg_satisfaction: number | null;
  avg_performance: number | null;
  badges_earned: number;
  points_earned: number;
}

export interface RankingEntry {
  agent_id: string;
  agent_name: string;
  avatar_url: string | null;
  total_calls: number;
  total_duration_seconds: number;
  avg_satisfaction: number | null;
  points_earned: number;
  badges_earned: number;
  rank: number;
}

const SEM_PERMISSAO = 'Só o gestor direto da pessoa ou o administrador pode dar ou tirar medalha';

export function useGamification(agentId?: string) {
  const [badges, setBadges] = useState<Badge[]>([]);
  const [agentBadges, setAgentBadges] = useState<AgentBadge[]>([]);
  const [weeklyStats, setWeeklyStats] = useState<AgentWeeklyStats | null>(null);
  const [rankings, setRankings] = useState<RankingEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  // Fila de medalhas que nao puderam ser consultadas: o painel precisa dizer
  // "nao foi possivel conferir" em vez de mostrar zero medalha (E527-21).
  const [falhaAoConsultar, setFalhaAoConsultar] = useState(false);
  

  const getWeekStart = () => {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    const monday = new Date(now.getFullYear(), now.getMonth(), diff, 0, 0, 0, 0);
    return monday.toISOString().split('T')[0];
  };

  const fetchBadges = async (marcar = true): Promise<boolean> => {
    const { data, error } = await supabase
      .from('badges')
      .select('*')
      .order('tier', { ascending: true })
      .order('points', { ascending: true });

    if (error) {
      log.error('Error fetching badges:', error);
      if (marcar) setFalhaAoConsultar(true);
      return false;
    }

    setBadges(data as Badge[]);
    return true;
  };

  const fetchAgentBadges = async (marcar = true): Promise<boolean> => {
    if (!agentId) return true;

    const { data, error } = await supabase
      .from('agent_badges')
      .select(`
        *,
        badge:badges(*)
      `)
      .eq('agent_id', agentId)
      .order('earned_at', { ascending: false });

    if (error) {
      log.error('Error fetching agent badges:', error);
      if (marcar) setFalhaAoConsultar(true);
      return false;
    }

    setAgentBadges(data.map((ab) => ({
      ...ab,
      badge: (ab as unknown as { badge: Badge }).badge
    })) as AgentBadge[]);
    return true;
  };

  const fetchWeeklyStats = async (): Promise<boolean> => {
    if (!agentId) return true;

    const weekStart = getWeekStart();

    const { data, error } = await supabase
      .from('agent_weekly_stats')
      .select('*')
      .eq('agent_id', agentId)
      .eq('week_start', weekStart)
      .maybeSingle();

    if (error) {
      log.error('Error fetching weekly stats:', error);
      return false;
    }

    setWeeklyStats(data as AgentWeeklyStats | null);
    return true;
  };

  const fetchRankings = async (): Promise<boolean> => {
    const weekStart = getWeekStart();

    const { data: stats, error: statsError } = await supabase
      .from('agent_weekly_stats')
      .select('*')
      .eq('week_start', weekStart)
      .order('points_earned', { ascending: false });

    if (statsError) {
      log.error('Error fetching rankings:', statsError);
      return false;
    }

    const { data: agents, error: agentsError } = await supabase
      .from('agents')
      .select('id, name, avatar_url');

    if (agentsError) {
      log.error('Error fetching agents:', agentsError);
      return false;
    }

    const agentsMap = new Map(agents.map(a => [a.id, a]));

    const rankingData: RankingEntry[] = (stats || []).map((stat, index) => {
      const agent = agentsMap.get(stat.agent_id);
      return {
        agent_id: stat.agent_id,
        agent_name: agent?.name || 'Agente',
        avatar_url: agent?.avatar_url ?? null,
        total_calls: stat.total_calls,
        total_duration_seconds: stat.total_duration_seconds,
        avg_satisfaction: stat.avg_satisfaction,
        points_earned: stat.points_earned,
        badges_earned: stat.badges_earned,
        rank: index + 1
      };
    });

    setRankings(rankingData);
    return true;
  };

  // Quem pode dar ou tirar quem decide e o banco: gestor direto da pessoa ou administrador.
  const awardBadge = async (badgeId: string): Promise<boolean> => {
    if (!agentId) return false;

    const { data, error } = await supabase
      .from('agent_badges')
      .insert({
        agent_id: agentId,
        badge_id: badgeId
      })
      .select(`
        *,
        badge:badges(*)
      `)
      .single();

    if (error) {
      if (error.code === '23505') { toast.info('Esta pessoa já tem essa medalha'); return false; }
      log.error('Error awarding badge:', error);
      toast.error(error.code === '42501' ? SEM_PERMISSAO : 'Não foi possível dar a medalha');
      return false;
    }

    const badge = (data as Record<string, unknown>).badge as Badge;
    toast.success('Medalha concedida', { description: `${badge.name}: +${badge.points} pontos na semana` });

    // Os pontos da medalha quem soma e o banco, na mesma gravacao. Aqui so se le de novo.
    fetchAgentBadges();
    fetchWeeklyStats();
    fetchRankings();
    return true;
  };

  const revokeBadge = async (badgeId: string): Promise<boolean> => {
    if (!agentId) return false;

    const { data, error } = await supabase
      .from('agent_badges')
      .delete()
      .eq('agent_id', agentId)
      .eq('badge_id', badgeId)
      .select('id');

    if (error) {
      log.error('Error revoking badge:', error);
      toast.error('Não foi possível tirar a medalha');
      return false;
    }
    // Sem permissao o banco nao devolve erro: so nao apaga nenhuma linha.
    if (!data?.length) { toast.error(SEM_PERMISSAO); return false; }

    toast.success('Medalha retirada', { description: 'Os pontos que ela somou foram descontados.' });
    fetchAgentBadges();
    fetchWeeklyStats();
    fetchRankings();
    return true;
  };

  const checkAndAwardBadges = async (stats: {
    totalCalls: number;
    avgSatisfaction: number;
    weeklyDuration: number;
    dailyCalls: number;
    weeklyRank: number;
  }) => {
    for (const badge of badges) {
      const hasEarned = agentBadges.some(ab => ab.badge_id === badge.id);
      if (hasEarned) continue;

      let earned = false;
      switch (badge.requirement_type) {
        case 'total_calls':
          earned = stats.totalCalls >= badge.requirement_value;
          break;
        case 'avg_satisfaction':
          earned = stats.avgSatisfaction * 10 >= badge.requirement_value;
          break;
        case 'weekly_duration':
          earned = stats.weeklyDuration >= badge.requirement_value;
          break;
        case 'daily_calls':
          earned = stats.dailyCalls >= badge.requirement_value;
          break;
        case 'weekly_rank':
          earned = stats.weeklyRank > 0 && stats.weeklyRank <= badge.requirement_value;
          break;
      }

      if (earned) {
        await awardBadge(badge.id);
      }
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      setFalhaAoConsultar(false);
      await fetchBadges();
      await fetchAgentBadges();
      await fetchWeeklyStats();
      await fetchRankings();
      setIsLoading(false);
    };

    loadData();
    // Motivo: as tres funcoes de fetch sao recriadas a cada render; incluida uma delas o efeito buscaria em laco.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agentId]);

  return {
    badges,
    agentBadges,
    weeklyStats,
    rankings,
    isLoading,
    falhaAoConsultar,
    awardBadge,
    revokeBadge,
    checkAndAwardBadges,
    refetch: async () => {
      // Refazer a leitura apaga o aviso antigo antes de tentar; se falhar de novo,
      // os fetches marcam. Sem isso o aviso de "nao foi possivel conferir" nunca saia.
      setFalhaAoConsultar(false);
      const resultado = await Promise.all([
        fetchBadges(),
        fetchAgentBadges(),
        fetchWeeklyStats(),
        fetchRankings(),
      ]);
      setFalhaAoConsultar(resultado.some((ok) => !ok));
    }
  };
}
