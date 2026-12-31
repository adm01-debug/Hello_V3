import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';
import { lerTodasAsPaginas } from '@/lib/exportacao-paginada';
import { inicioDaSemana } from '@/lib/semana';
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

        // Metas da semana: sem o corte, o realizado somava o historico inteiro e toda meta parecia batida.
        const desde = inicioDaSemana().toISOString();
        // O realizado do periodo vem das proprias chamadas: antes o progresso era
        // `current_calls: 0` fixo, entao toda meta aparecia sempre em 0%.
        // Lido em paginas: o banco devolve no maximo 1000 linhas por consulta, e a semana passa disso.
        let sessions: { id: string; agent_name: string | null }[];
        let summaries: {
          call_session_id: string | null;
          customer_satisfaction: number | null;
          agent_performance_score: number | null;
        }[];
        try {
          [sessions, summaries] = await Promise.all([
            // Metas medem a producao de agora: as ligacoes antigas do sistema anterior nao contam.
            lerTodasAsPaginas<(typeof sessions)[number]>(() =>
              supabase.from('call_sessions').select('id, agent_name')
                .or('origem_sistema.is.null,origem_sistema.neq.bitrix')
                .not('agent_name', 'is', null)
                .gte('started_at', desde)
                .order('id')),
            lerTodasAsPaginas<(typeof summaries)[number]>(() =>
              supabase
                .from('call_summaries')
                .select('call_session_id, customer_satisfaction, agent_performance_score')
                .gte('created_at', desde)
                .order('id')),
          ]);
        } catch (falha) {
          logger.error('Falha ao carregar realizados das metas:', falha);
          setError('Nao foi possivel carregar o realizado das metas.');
          return;
        }

        const sessionRows = sessions;
        const scoresBySession = new Map(
          summaries.map((summary) => [
            summary.call_session_id,
            {
              satisfaction: summary.customer_satisfaction,
              performance: summary.agent_performance_score,
            },
          ])
        );

        setGoals(
          data.map((goal) => {
            const own = sessionRows.filter((session) => session.agent_name === goal.agent_name);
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
              {callProgress >= 100 && <CheckCircle className="h-4 w-4 text-success-text" />}
            </div>

            <div className="space-y-2">
              <div>
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>Chamadas</span>
                  <span>
                    {goal.current_calls}/{goal.calls_target}
                  </span>
                </div>
                <Progress value={callProgress} aria-label={`Chamadas de ${goal.agent_name}`} className="h-2" />
              </div>

              {[
                { rotulo: 'Satisfacao', valor: goal.current_satisfaction, meta: goal.satisfaction_target },
                { rotulo: 'Performance', valor: goal.current_performance, meta: goal.performance_target },
              ].map(({ rotulo, valor, meta }) => (
                <div key={rotulo}>
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>{rotulo} (meta {meta}/10)</span>
                    <span>{valor === null ? 'sem avaliacao' : `${valor.toFixed(1)}/10`}</span>
                  </div>
                  <Progress
                    value={valor === null || meta <= 0 ? 0 : Math.min(100, (valor / meta) * 100)}
                    aria-label={`${rotulo} de ${goal.agent_name}`}
                    className="h-2"
                  />
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
