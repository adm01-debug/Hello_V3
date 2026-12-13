import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';
import { computeHealth } from '@/lib/health-score';
import { usePageVisibility } from '@/hooks/usePageVisibility';

export type AgentStatus = 'available' | 'busy' | 'away' | 'offline' | 'inactive';

export interface ExtensionOverview {
  agent_id: string;
  name: string;
  extension: string;
  status: AgentStatus;
  department: string | null;
  email: string | null;
  avatar_url: string | null;
  user_id: string | null;
  user_full_name: string | null;
  user_role: string | null;
  /** Colaborador do DP V3 vinculado (espelho rh_colaboradores_espelho). */
  colaborador_origem_id: string | null;
  colaborador_nome: string | null;
  colaborador_cargo: string | null;
  device_count: number;
  primary_trunk_id: string | null;
  primary_trunk_name: string | null;
  primary_trunk_provider: string | null;
  primary_trunk_health: 'healthy' | 'degraded' | 'offline' | null;
  health_score: number;
  health_issues: string[];
  call_count_7d: number;
  last_call_at: string | null;
  avg_duration_seconds: number;
}

interface AgentRow {
  id: string;
  name: string;
  extension: string;
  status: AgentStatus;
  department: string | null;
  email: string | null;
  avatar_url: string | null;
  colaborador_origem_id: string | null;
}

interface ColaboradorEspelhoRow {
  origem_id: string;
  nome: string;
  cargo: string;
}

interface ProfileRow {
  id: string;
  agent_id: string | null;
  full_name: string | null;
  role: string | null;
}

interface AssignmentRow {
  agent_id: string;
  is_primary: boolean;
  trunk_id: string;
  voip_trunks: {
    id: string;
    name: string;
    provider: string;
    last_health_status: string | null;
  } | null;
}

interface DeviceRow {
  agent_name: string;
}

interface CallRow {
  agent_name: string | null;
  started_at: string;
  duration_seconds: number | null;
}

interface CallStats {
  count: number;
  lastAt: string | null;
  totalDuration: number;
}

// computeHealth movido para src/lib/health-score.ts (testável property-based)

export function useExtensionsOverview() {
  const qc = useQueryClient();
  const isVisible = usePageVisibility();

  useEffect(() => {
    if (!isVisible) return; // Não abrir canal realtime enquanto aba oculta (economia de CPU/rede)
    const ch = supabase
      .channel('extensions-overview-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'agents' },
        () => qc.invalidateQueries({ queryKey: ['extensions-overview'] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [qc, isVisible]);

  return useQuery({
    queryKey: ['extensions-overview'],
    staleTime: 60 * 1000,
    // Motivo: `supabase_realtime` está sem tabelas (migrations 20260403173838..20260418123303 removem todas), então o
    // canal `agents` do efeito acima nunca dispara. O intervalo refaz a leitura enquanto a aba está visível.
    refetchInterval: isVisible ? 60 * 1000 : false,
    refetchIntervalInBackground: false,
    enabled: isVisible,
    queryFn: async (): Promise<ExtensionOverview[]> => {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const [agentsRes, profilesRes, assignmentsRes, devicesRes, callsRes] = await Promise.all([
        supabase
          .from('agents')
          .select('id, name, extension, status, department, email, avatar_url, colaborador_origem_id')
          .order('extension', { ascending: true }),
        supabase
          .from('user_profiles')
          .select('id, agent_id, full_name, role'),
        supabase
          .from('agent_trunk_assignments')
          .select('agent_id, is_primary, trunk_id, voip_trunks:trunk_id(id, name, provider, last_health_status)'),
        supabase
          .from('agent_devices')
          .select('agent_name')
          .eq('is_enabled', true),
        supabase
          .from('call_sessions')
          .select('agent_name, started_at, duration_seconds')
          .gte('started_at', sevenDaysAgo),
      ]);

      if (agentsRes.error) {
        logger.error('extensions-overview: agents', agentsRes.error);
        throw agentsRes.error;
      }
      if (profilesRes.error) throw profilesRes.error;
      if (assignmentsRes.error) throw assignmentsRes.error;
      if (devicesRes.error) throw devicesRes.error;
      if (callsRes.error) logger.error('extensions-overview: calls', callsRes.error);

      const agents = (agentsRes.data ?? []) as AgentRow[];
      const profiles = (profilesRes.data ?? []) as ProfileRow[];
      const assignments = (assignmentsRes.data ?? []) as unknown as AssignmentRow[];
      const devices = (devicesRes.data ?? []) as DeviceRow[];
      const calls = (callsRes.data ?? []) as CallRow[];

      const profileByAgent = new Map<string, ProfileRow>();
      profiles.forEach(p => {
        if (p.agent_id) profileByAgent.set(p.agent_id, p);
      });

      // Cargo e nome oficiais vem do espelho do DP: o agente so guarda o id.
      const idsColaborador = Array.from(
        new Set(agents.map(a => a.colaborador_origem_id).filter(Boolean) as string[]),
      );
      const colaboradorPorId = new Map<string, ColaboradorEspelhoRow>();
      if (idsColaborador.length > 0) {
        const { data: colaboradores, error: colaboradoresError } = await supabase
          .from('rh_colaboradores_espelho')
          .select('origem_id, nome, cargo')
          .in('origem_id', idsColaborador);
        if (colaboradoresError) {
          logger.error('extensions-overview: colaboradores', colaboradoresError);
        } else {
          ((colaboradores ?? []) as ColaboradorEspelhoRow[]).forEach(c => colaboradorPorId.set(c.origem_id, c));
        }
      }

      const deviceCountByAgent = new Map<string, number>();
      devices.forEach(d => {
        deviceCountByAgent.set(d.agent_name, (deviceCountByAgent.get(d.agent_name) ?? 0) + 1);
      });

      const callStatsByAgent = new Map<string, CallStats>();
      calls.forEach(c => {
        if (!c.agent_name) return;
        const existing = callStatsByAgent.get(c.agent_name) ?? { count: 0, lastAt: null, totalDuration: 0 };
        existing.count += 1;
        existing.totalDuration += c.duration_seconds ?? 0;
        if (!existing.lastAt || c.started_at > existing.lastAt) existing.lastAt = c.started_at;
        callStatsByAgent.set(c.agent_name, existing);
      });

      const primaryByAgent = new Map<string, AssignmentRow>();
      assignments.forEach(a => {
        const existing = primaryByAgent.get(a.agent_id);
        if (!existing || (a.is_primary && !existing.is_primary)) {
          primaryByAgent.set(a.agent_id, a);
        }
      });

      return agents.map<ExtensionOverview>(a => {
        const profile = profileByAgent.get(a.id) ?? null;
        const assignment = primaryByAgent.get(a.id) ?? null;
        const trunk = assignment?.voip_trunks ?? null;
        const health = trunk?.last_health_status as ExtensionOverview['primary_trunk_health'];
        const deviceCount = deviceCountByAgent.get(a.name) ?? 0;
        const callStats = callStatsByAgent.get(a.name) ?? { count: 0, lastAt: null, totalDuration: 0 };
        const profileComplete = !!(profile?.full_name && a.email);
        const { score, issues } = computeHealth({
          hasTrunk: !!trunk,
          trunkOnline: health === 'healthy',
          hasDevices: deviceCount > 0,
          online: a.status !== 'offline' && a.status !== 'inactive',
          profileComplete,
          hasRecentCalls: callStats.count > 0,
        });
        return {
          agent_id: a.id,
          name: a.name,
          extension: a.extension,
          status: a.status,
          department: a.department,
          email: a.email,
          avatar_url: a.avatar_url,
          user_id: profile?.id ?? null,
          user_full_name: profile?.full_name ?? null,
          user_role: profile?.role ?? null,
          colaborador_origem_id: a.colaborador_origem_id ?? null,
          colaborador_nome: a.colaborador_origem_id
            ? colaboradorPorId.get(a.colaborador_origem_id)?.nome ?? null
            : null,
          colaborador_cargo: a.colaborador_origem_id
            ? colaboradorPorId.get(a.colaborador_origem_id)?.cargo ?? null
            : null,
          device_count: deviceCount,
          primary_trunk_id: trunk?.id ?? null,
          primary_trunk_name: trunk?.name ?? null,
          primary_trunk_provider: trunk?.provider ?? null,
          primary_trunk_health: health ?? null,
          health_score: score,
          health_issues: issues,
          call_count_7d: callStats.count,
          last_call_at: callStats.lastAt,
          avg_duration_seconds: callStats.count > 0 ? Math.round(callStats.totalDuration / callStats.count) : 0,
        };
      });
    },
  });
}
