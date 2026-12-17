import { AlertTriangle, CheckCircle2, ShieldQuestion } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useHoldEventsOrfaos } from '@/hooks/useHoldEventsOrfaos';

/**
 * Integridade dos registros de espera. Lê `hold_events_orfaos`, que era a única
 * fonte do assunto no banco sem nenhuma tela — uma regressão que voltasse a
 * gravar hold sem `ended_at` não apareceria em lugar nenhum.
 */
export function HoldEventsIntegridadeCard() {
  const { data, isLoading, isError, error } = useHoldEventsOrfaos();

  const itens = [
    {
      rotulo: 'Sem chamada associada',
      valor: data?.semSessao ?? 0,
      ajuda: 'A espera foi gravada sem call_session_id: não dá para saber de qual chamada veio.',
    },
    {
      rotulo: 'Sem horário de fim',
      valor: data?.semFim ?? 0,
      ajuda: 'A espera começou e nunca foi fechada: a duração dessas linhas não entra nas médias.',
    },
    {
      rotulo: 'Sem chamada e sem fim',
      valor: data?.semSessaoESemFim ?? 0,
      ajuda: 'Linhas que caem nos dois casos acima.',
    },
  ];

  const totalProblemas = itens.reduce((soma, i) => soma + i.valor, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldQuestion className="h-4 w-4" aria-hidden="true" />
          Integridade dos registros de espera
        </CardTitle>
        <CardDescription>
          Contagem feita no banco pela função <code>hold_events_orfaos()</code>. As médias desta tela
          ignoram registros incompletos, então este bloco existe para que eles não fiquem invisíveis.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="grid gap-3 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex items-center gap-2 text-destructive text-sm">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            <span>Não foi possível verificar a integridade: {(error as Error)?.message}</span>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {itens.map((item) => (
                <div key={item.rotulo} className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">{item.rotulo}</p>
                  <p
                    className={`text-2xl font-bold ${item.valor > 0 ? 'text-destructive' : ''}`}
                  >
                    {item.valor}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1">{item.ajuda}</p>
                </div>
              ))}
            </div>

            {totalProblemas === 0 ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Nenhum registro de espera incompleto. Se a tabela estiver vazia, os três números também
                são zero — os dois casos se parecem aqui.
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                A correção desses registros reescreve <code>ended_at</code>,{' '}
                <code>duration_seconds</code> e <code>agent_name</code> das linhas afetadas. Por ser
                mudança de dado histórico, não há botão para isso nesta tela: a decisão é do dono
                (etapa 068).
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
