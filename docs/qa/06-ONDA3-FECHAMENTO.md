# Fechamento da onda 3 — os indicadores concordam?

Etapa 150. O objetivo era conferir, para o mesmo período, se o painel do supervisor, o
`/queue-dashboard` e o alerta automático passaram a mostrar o mesmo número depois das
etapas 101–149.

## Como cada rota calcula

| Indicador | Onde é calculado | Fórmula |
| --- | --- | --- |
| Nível de serviço (alerta) | `supabase/functions/check-queue-metrics/index.ts:120-121` | completadas com `hold_time_seconds <= 30` ÷ completadas, última hora |
| Nível de serviço (`/queue-dashboard`) | `src/hooks/useQueueMetrics.ts:180` | completadas com `hold_time_seconds < 20` ÷ completadas, última hora |
| Nível de serviço (painel do supervisor) | `src/hooks/useSupervisorPanel.ts:152` | completadas com `hold_time_seconds <= 30` ÷ completadas, do dia |
| Taxa de abandono (alerta) | `check-queue-metrics/index.ts:113` | abandonadas+perdidas ÷ (completadas + abandonadas), última hora |
| Taxa de abandono (`/queue-dashboard`) | `useQueueMetrics.ts:178` | idem, última hora |
| Taxa de abandono (supervisor) | `useSupervisorPanel.ts:150` | idem, do dia |
| Scorecard | `score-call/index.ts:134` e `auto-scorecard/index.ts:140-150` | `Σ min(nota, max) × peso`; `max_total = Σ max × peso` — **mesma fórmula** |
| MOS | `src/lib/metrics/mos.ts` (3,5 / 4,0 / 4,3) | `QualityHeatmap`, `AgentQualityRanking` e `VoiceQuality.tsx:60,126-132` usam os mesmos cortes |

## Achados desta conferência

**A-150-1 — o limiar de nível de serviço diverge entre as telas.** O alerta e o painel do
supervisor contam até **30 s**; o `/queue-dashboard` conta até **20 s** (`useQueueMetrics.ts:179`).
Em qualquer hora com chamadas atendidas entre 20 e 30 s, o painel do supervisor acusa nível
de serviço menor que o alarme — e o alarme pode estar silencioso enquanto o painel mostra
número abaixo da meta. Não foi corrigido aqui: mudar o limiar do alarme altera quando ele
dispara em produção, então fica registrado para decisão.

**A-150-2 — o alerta automático de fila nunca rodou.** `check-queue-metrics` só era chamada
pelo botão "Verificar Métricas de Fila" (`SystemMaintenancePanel.tsx:14`), que exige admin
logado. O `cron.job` tinha 9 jobs e nenhum era este. Medição de produção (run `46193580058`):
`CRON_ALERTA job=AUSENTE token_vault=f` e `ALERTAS_FILA ultimos_7d=0`.
Corrigido nesta etapa: a edge aceita o token do Vault (`QUEUE_METRICS_CRON_TOKEN`, comparado
com `mesmaString`) e a migration `20261129150000_queue_metrics_cron.sql` cria o secret e
agenda o job `queue-metrics-check` a cada 5 minutos. **A migration ainda não foi aplicada**
— depende do `APLICAR` no workflow de migrations.

**A-150-3 — a conferência de nível de serviço não pode ser feita hoje.** `hold_time_seconds`
está **zerado em 101 de 101** chamadas concluídas (medido no mesmo run). Zerado, o numerador
vira 101 e o denominador 101: as três telas mostram **100 %** — concordam em 100 %, e esse
100 % não significa nada. É a armadilha que o próprio plano avisa (depende da 069). O
`hold_time_from_events` foi entregue na #437, mas `hold_events` está vazio, então nada
preenche a coluna. **Até uma chamada real passar pelo fluxo, a conferência de nível de
serviço fica em aberto.**

## Pares que fecham

| Par | Veredito | Evidência |
| --- | --- | --- |
| Scorecard pelas duas rotas | **concordam** | mesma função de soma ponderada nos dois arquivos |
| MOS nas três telas | **concordam** | mesmos cortes 3,5 / 4,0 / 4,3 |
| Taxa de abandono (painel × supervisor × alerta) | **concordam na fórmula**; recorte de tempo difere de propósito (1 h × dia) | `useQueueMetrics.ts:178`, `useSupervisorPanel.ts:150`, `check-queue-metrics:113` |
| Nível de serviço (painel × supervisor × alerta) | **diverge** — A-150-1 | `useQueueMetrics.ts:179` usa 20 s |

## Como reproduzir

```
gh workflow run migrations.yml -f modo=verificar --ref main
```

A sonda `supabase/tests/etapa_150_conferencia_rls_test.sql` imprime `CRON_ALERTA`,
`HOLD_TIME`, `MOS por faixa`, `ALERTAS_FILA` e a lista de jobs.