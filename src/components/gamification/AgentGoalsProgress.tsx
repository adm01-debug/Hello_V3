import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';
import { Progress } from '@/components/ui/progress';
import { CheckCircle, Target } from 'lucide-react';

interface GoalProgress {
  agent_name: string;
  calls_target: number;
  satisfaction_target: number;
  performance_target: number;
  current_calls: number;
  current_satisfaction: number | null;
  current_performance: number | null;
}

interface SessionRow {
  id: string;
  agent_name: string | null;
  agent_alias: string | null;
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function averageOrNull(values: Array<number | null>): number | null {
  return average(values.filter((value): value is number => typeof value === 'number'));
}

export function AgentGoalsProgress() {
  const [goals, setGoals] = useState<GoalProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchGoals() {
      try {
        const { data, error: goalsError } = await supabase.from('agent_goals').select('*');
        if (goalsError || !data) {
          logger.error('Falha ao carregar metas dos agentes:', goalsError);
          setError('Nao foi possivel carregar as metas dos agentes.');
          return;
        }

        // O realizado do periodo vem das proprias chamadas: antes o progresso era
        // `current_calls: 0` fixo, entao toda meta aparecia sempre em 0%.
        const [
          { data: sessions, error: sessionsError },
          { data: summaries, error: summariesError },
        ] = await Promise.all([
          supabase.from('call_sessions').select('id, agent_name, agent_alias'),
          supabase
            .from('call_summaries')
            .select('call_session_id, customer_satisfaction, agent_performance_score'),
        ]);
        if (sessionsError || summariesError) {
          logger.error('Falha ao carregar realizados das metas:', sessionsError ?? summariesError);
          setError('Nao foi possivel carregar o realizado das metas.');
          return;
        }

        const sessionRows = (sessions ?? []) as unknown as SessionRow[];
        const scoresBySession = new Map(
          (summaries ?? []).map((summary) => [
            summary.call_session_id,
            {
              satisfaction: summary.customer_satisfaction,
              performance: summary.agent_performance_score,
            },
          ])
        );

        setGoals(
          data.map((goal) => {
            const own = sessionRows.filter(
              (session) =>
                session.agent_name === goal.agent_name || session.agent_alias === goal.agent_name
            );
            const satisfaction = own
              .map((session) => scoresBySession.get(session.id)?.satisfaction ?? null)
              .filter((value): value is number => value !== null);
            const performance = own
              .map((session) => scoresBySession.get(session.id)?.performance ?? null)
              .filter((value): value is number => value !== null);
            return {
              agent_name: goal.agent_name,
              calls_target: goal.calls_target,
              satisfaction_target: Number(goal.satisfaction_target),
              performance_target: Number(goal.performance_target),
              current_calls: own.length,
              current_satisfaction: averageOrNull(satisfaction),
              current_performance: averageOrNull(performance),
            };
          })
        );
        setError(null);
      } finally {
        setLoading(false);
      }
    }
    void fetchGoals();
  }, []);

  if (loading) {
    return <p className="text-muted-foreground text-center py-8">Carregando metas...</p>;
  }

  if (error) {
    return (
      <p role="alert" className="text-center py-8 text-destructive">
        {error}
      </p>
    );
  }

  if (goals.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Target className="h-10 w-10 mx-auto mb-2 opacity-50" />
        <p>Nenhuma meta configurada.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {goals.map((goal) => {
        const callProgress = Math.min(100, (goal.current_calls / goal.calls_target) * 100);
        return (
          <div key={goal.agent_name} className="space-y-3 p-4 border rounded-lg">
            <div className="flex items-center justify-between">
              <h4 className="font-medium">{goal.agent_name}</h4>
              {callProgress >= 100 && <CheckCircle className="h-4 w-4 text-success" />}
            </div>

            <div className="space-y-2">
              <div>
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>Chamadas</span>
                  <span>
                    {goal.current_calls}/{goal.calls_target}
                  </span>
                </div>
                <Progress value={callProgress} className="h-2" />
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">
                    Satisfacao (meta {goal.satisfaction_target}/10):
                  </span>{' '}
                  <span className="font-medium">
                    {goal.current_satisfaction === null
                      ? 'sem avaliacao'
                      : `${goal.current_satisfaction.toFixed(1)}/10`}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    Performance (meta {goal.performance_target}/10):
                  </span>{' '}
                  <span className="font-medium">
                    {goal.current_performance === null
                      ? 'sem avaliacao'
                      : `${goal.current_performance.toFixed(1)}/10`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
