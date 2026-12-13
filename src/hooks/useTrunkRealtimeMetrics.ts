import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';

const log = logger.create('TrunkRealtimeMetrics');

export interface TrunkPerformance {
  trunkId: string;
  occupancy: number; // 0-100
  latency: number; // ms
  activeCallsCount: number;
}

interface OpenUsageRow {
  trunk_id: string | null;
}

interface TrunkRow {
  id: string;
  name: string | null;
  max_channels: number | null;
  last_health_latency_ms: number | null;
  last_health_status: string | null;
}

export function useTrunkRealtimeMetrics() {
  // Chamadas abertas por tronco: cada linha de voip_trunk_usage_metrics sem ended_at
  // e uma chamada em andamento naquele tronco. Fonte real (record_trunk_usage).
  const [openUsage, setOpenUsage] = useState<OpenUsageRow[]>([]);
  const [trunks, setTrunks] = useState<TrunkRow[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      const [usageRes, trunksRes] = await Promise.all([
        supabase.from('voip_trunk_usage_metrics').select('trunk_id').is('ended_at', null),
        supabase.from('voip_trunks').select('id, name, max_channels, last_health_latency_ms, last_health_status'),
      ]);
      if (usageRes.error || trunksRes.error) {
        log.error('erro ao carregar dados', usageRes.error ?? trunksRes.error);
        return;
      }
      if (usageRes.data) setOpenUsage(usageRes.data);
      if (trunksRes.data) setTrunks(trunksRes.data);
    };

    fetchData();

    // Canal inerte pela publicação vazia (A-393/A-394): relê ocupação e saúde a cada 30 s.
    const poll = setInterval(() => { void fetchData(); }, 30_000);

    const channel = supabase.channel('trunk-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'voip_trunk_usage_metrics' }, () => {
        fetchData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'voip_trunks' }, () => {
        fetchData();
      })
      .subscribe();

    return () => { clearInterval(poll); supabase.removeChannel(channel); };
  }, []);

  const metrics = useMemo(() => {
    const byTrunk = new Map<string, number>();
    for (const row of openUsage) {
      if (!row.trunk_id) continue;
      byTrunk.set(row.trunk_id, (byTrunk.get(row.trunk_id) ?? 0) + 1);
    }
    return trunks.map((t) => {
      const count = byTrunk.get(t.id) ?? 0;
      const maxChannels = t.max_channels ?? 0;
      const occupancy = maxChannels > 0 ? (count / maxChannels) * 100 : 0;
      return {
        trunkId: t.id,
        trunkName: t.name,
        occupancy: Math.min(100, occupancy),
        latency: t.last_health_latency_ms || 0,
        activeCallsCount: count,
        maxChannels: t.max_channels,
        status: t.last_health_status,
      };
    });
  }, [openUsage, trunks]);

  return { metrics, totalActive: openUsage.length };
}