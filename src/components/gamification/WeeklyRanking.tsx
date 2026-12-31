import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { inicioDaSemana } from "@/lib/semana";
import { cn, formatDurationFriendly } from "@/lib/utils";
import { format } from "date-fns";
import { Trophy, Medal, Award } from "lucide-react";

interface RankedAgent {
  agent_id: string;
  agent_name: string;
  total_calls: number;
  points_earned: number;
  badges_earned: number;
  avg_performance: number | null;
  avg_satisfaction: number | null;
  total_duration_seconds: number;
}

export function WeeklyRanking({ currentAgentId }: { currentAgentId?: string }) {
  const [ranking, setRanking] = useState<RankedAgent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchRanking() {
      try {
        const { data: stats, error: statsError } = await supabase
          .from("agent_weekly_stats")
          .select("*, agents(name)")
          .gte("week_start", format(inicioDaSemana(), "yyyy-MM-dd"))
          .order("points_earned", { ascending: false });

        if (statsError) {
          // Ranking vazio por falha de consulta parece desempenho ("ninguém
          // produziu nada"), não cegueira (A-009, etapa 201).
          setError(statsError.message);
          return;
        }

        if (stats) {
          setRanking(
            stats.map((s) => ({
              agent_id: s.agent_id,
              agent_name: s.agents?.name || "Agente",
              total_calls: s.total_calls,
              points_earned: s.points_earned,
              badges_earned: s.badges_earned,
              avg_performance: s.avg_performance,
              avg_satisfaction: s.avg_satisfaction,
              total_duration_seconds: s.total_duration_seconds,
            }))
          );
        }
      } finally {
        setLoading(false);
      }
    }
    fetchRanking();
  }, []);

  const getRankIcon = (index: number) => {
    if (index === 0) return <Trophy className="h-5 w-5 text-warning-text" />;
    if (index === 1) return <Medal className="h-5 w-5 text-gray-400" />;
    if (index === 2) return <Award className="h-5 w-5 text-amber-600 dark:text-amber-400" />;
    return <span className="text-sm font-bold text-muted-foreground">{index + 1}º</span>;
  };

  if (error) {
    return (
      <p className="text-sm text-destructive text-center py-8">
        Não foi possível carregar o ranking: {error}
      </p>
    );
  }

  if (loading) {
    return <p className="text-muted-foreground text-center py-8">Carregando ranking...</p>;
  }

  if (ranking.length === 0) {
    return <p className="text-muted-foreground text-center py-8">Nenhum dado disponível para esta semana.</p>;
  }

  const maiorPontuacao = Math.max(...ranking.map((a) => a.points_earned), 1);

  return (
    <div className="space-y-3">
      {ranking.map((agent, index) => (
        <div
          key={agent.agent_id}
          className={cn(
            "flex items-center gap-4 p-3 rounded-lg border",
            index === 0 ? "bg-warning/5 dark:bg-warning/10 border-warning/20 dark:border-warning/30" : "bg-card",
            agent.agent_id === currentAgentId && "ring-2 ring-primary",
          )}
          aria-current={agent.agent_id === currentAgentId || undefined}
        >
          <div className="w-8 flex justify-center">{getRankIcon(index)}</div>
          <Avatar className="h-9 w-9">
            <AvatarFallback className="text-xs">{agent.agent_name.slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm truncate">{agent.agent_name}</p>
            <Progress
              value={(agent.points_earned / maiorPontuacao) * 100}
              aria-label={`Pontos de ${agent.agent_name}`}
              className="my-1 h-1.5"
            />
            <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
              <span>{agent.total_calls} chamadas</span>
              <span>{formatDurationFriendly(agent.total_duration_seconds)} em ligação</span>
              <span>Satisfação {agent.avg_satisfaction === null ? "sem avaliação" : agent.avg_satisfaction.toFixed(1)}</span>
            </p>
          </div>
          <Badge variant="secondary">{agent.points_earned} pts</Badge>
        </div>
      ))}
    </div>
  );
}
