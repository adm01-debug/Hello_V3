import { useQuery } from '@tanstack/react-query';
import { startOfDay } from 'date-fns';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { supabase } from '@/integrations/supabase/client';
import { lerTodasAsPaginas } from '@/lib/exportacao-paginada';
import { DEFAULT_SERVICE_LEVEL_THRESHOLD } from '@/lib/metrics/queue';
import { filaPorHora, type ChamadaDoDia } from '@/lib/metrics/queue-por-hora';

const UM_MINUTO = 60_000;

// Segundos e porcentagem nao dividem o mesmo eixo: cada medida tem o proprio grafico.
const MEDIDAS = [
  { chave: 'espera', titulo: 'Espera média', unidade: 's', dominio: [0, 'auto'] },
  { chave: 'abandono', titulo: 'Abandono', unidade: '%', dominio: [0, 100] },
  { chave: 'servico', titulo: 'Nível de serviço', unidade: '%', dominio: [0, 100] },
] as const;

async function buscarTendencia() {
  const desde = startOfDay(new Date()).toISOString();
  const [chamadas, { data: config }] = await Promise.all([
    lerTodasAsPaginas<ChamadaDoDia>(() =>
      supabase
        .from('call_sessions')
        .select('id, status, hold_time_seconds, created_at')
        .gte('created_at', desde)
        .order('created_at', { ascending: true })
        .order('id', { ascending: true }),
    ),
    supabase.from('queue_metrics_settings').select('service_level_threshold_seconds').limit(1).maybeSingle(),
  ]);
  return filaPorHora(chamadas, config?.service_level_threshold_seconds ?? DEFAULT_SERVICE_LEVEL_THRESHOLD);
}

export function QueueTrendChart() {
  const { data: horas, isLoading, error } = useQuery({
    queryKey: ['tendencia-da-fila-hoje'],
    queryFn: buscarTendencia,
    refetchInterval: UM_MINUTO,
  });

  if (isLoading) {
    return <p className="py-8 text-center text-xs text-muted-foreground">Carregando a tendência do dia…</p>;
  }
  if (error) {
    return (
      <p role="alert" className="py-8 text-center text-xs text-destructive">
        Não foi possível carregar a tendência do dia.
      </p>
    );
  }
  if (!horas?.length) {
    return <p className="py-8 text-center text-xs text-muted-foreground">Nenhuma chamada hoje ainda.</p>;
  }

  return (
    <div className="space-y-3">
      {MEDIDAS.map(({ chave, titulo, unidade, dominio }) => {
        const atual = horas[horas.length - 1][chave];
        return (
          <figure key={chave} className="space-y-1">
            <figcaption className="flex justify-between text-xs">
              <span className="text-muted-foreground">{titulo} por hora</span>
              <span className="font-medium">{atual === null ? 'sem chamadas nesta hora' : `${atual}${unidade} nesta hora`}</span>
            </figcaption>
            <div className="h-20">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={horas} syncId="tendencia-da-fila" margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} className="stroke-muted" />
                  <XAxis dataKey="hora" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                  <YAxis width={36} domain={[...dominio]} tickCount={3} unit={unidade} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    itemStyle={{ color: 'hsl(var(--foreground))' }}
                    formatter={(valor) => [`${String(valor)}${unidade}`, titulo]}
                  />
                  <Line dataKey={chave} stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 2 }} activeDot={{ r: 4 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </figure>
        );
      })}
    </div>
  );
}
