-- Etapa 104 (A-027) + etapa 114 (A-031): a funcao de pacing usa a MESMA formula
-- de abandono do front e das edges, e a sugestao de ritmo respeita
-- min_pace..max_pace. Tolerante enquanto a migration nao for aplicada.
DO $gate$
DECLARE
  v_src TEXT;
BEGIN
  IF to_regprocedure('public.calculate_predictive_pace(uuid)') IS NULL THEN
    RAISE NOTICE 'PULADO: public.calculate_predictive_pace(uuid) ausente';
    RETURN;
  END IF;

  v_src := pg_get_functiondef('public.calculate_predictive_pace(uuid)'::regprocedure);

  -- Formula unica (src/lib/metrics/queue.ts:abandonmentRate):
  -- numerador so `abandoned`; denominador `completed` + `abandoned`.
  ASSERT v_src LIKE '%COUNT(*) FILTER (WHERE status = ''abandoned'')%',
    'pacing: numerador do abandono nao e so `abandoned`';
  ASSERT v_src LIKE '%status IN (''completed'', ''abandoned'')%',
    'pacing: denominador do abandono nao e atendidas + abandonadas';
  ASSERT v_src NOT LIKE '%''abandoned'', ''missed''%',
    'pacing: `missed` no numerador diverge do front e das edges';
  ASSERT v_src LIKE '%15 minutes%',
    'pacing perdeu a janela de 15 minutos';
  ASSERT v_src LIKE '%target_abandon_rate%',
    'pacing nao le a meta configurada na campanha';

  -- Etapa 114: clamp em min_pace..max_pace, igual a predictive-pace.ts.
  ASSERT v_src LIKE '%LEAST(v_campaign.max_pace, v_suggested)%',
    'pacing nao limita a sugestao ao max_pace da campanha';
  ASSERT v_src LIKE '%GREATEST(v_campaign.min_pace%',
    'pacing nao respeita o min_pace da campanha';
END
$gate$;
