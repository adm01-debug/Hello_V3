-- Etapa 104 (A-027): uma formula so para a taxa de abandono.
--
-- O freio do discador (calculate_predictive_pace, 20260722213602) contava
-- abandonadas sobre TODAS as chamadas do periodo -- inclusive as que ainda
-- estavam em curso, que nao tem desfecho -- e ignorava `missed`. O resultado
-- era sempre menor que o do painel: o discador acelerava enquanto o painel de
-- compliance mostrava abandono acima da meta.
--
-- Definicao unica (igual a src/lib/metrics/queue.ts:abandonmentRate e a
-- _shared/queue-metrics.ts, entao igual a check-goals e check-queue-metrics):
--   numerador   = abandoned + missed
--   denominador = chamadas ENCERRADAS no periodo (completed, abandoned,
--                 missed, failed, cancelled, no_answer)
-- A janela de 15 minutos e legitima e continua diferente da do painel: o que
-- precisa ser igual e a formula, nao o periodo. A taxa de conexao mantem a
-- regra antiga de proposito -- ela mede taxa de atendimento, nao abandono.
--
-- Etapa 114 (A-031) esta incluida na mesma migration de proposito: as duas
-- etapas recriam esta funcao e o plano proibe faze-las em paralelo.
--
-- Efeito no negocio: o freio fica mais sensivel, o discador freia mais.

CREATE OR REPLACE FUNCTION public.calculate_predictive_pace(p_campaign_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_campaign RECORD;
  v_free_agents INTEGER;
  v_aht_seconds NUMERIC;
  v_connect_rate NUMERIC;
  v_abandon_rate NUMERIC;
  v_suggested INTEGER;
  v_reason TEXT;
BEGIN
  SELECT * INTO v_campaign FROM public.dialer_campaigns WHERE id = p_campaign_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'campaign_not_found');
  END IF;

  -- Agentes disponiveis
  SELECT COUNT(*) INTO v_free_agents
  FROM public.agents
  WHERE status = 'available';

  -- AHT dos ultimos 60 min (fallback 180s)
  SELECT COALESCE(AVG(duration_seconds), 180) INTO v_aht_seconds
  FROM public.call_sessions
  WHERE status = 'completed'
    AND started_at > now() - interval '1 hour';

  -- Taxa de conexao dos ultimos 15 min (0..1)
  SELECT COALESCE(
    COUNT(*) FILTER (WHERE status = 'completed')::NUMERIC
      / NULLIF(COUNT(*), 0),
    0.35
  ) INTO v_connect_rate
  FROM public.call_sessions
  WHERE started_at > now() - interval '15 minutes';

  -- Taxa de abandono corrente dos ultimos 15 min (0..1), formula unificada
  SELECT COALESCE(
    COUNT(*) FILTER (WHERE status IN ('abandoned', 'missed'))::NUMERIC
      / NULLIF(
          COUNT(*) FILTER (
            WHERE status IN ('completed', 'abandoned', 'missed', 'failed', 'cancelled', 'no_answer')
          ), 0
        ),
    0
  ) INTO v_abandon_rate
  FROM public.call_sessions
  WHERE started_at > now() - interval '15 minutes';

  -- Calculo base: pace = agentes livres / taxa de conexao
  -- Se abandono > alvo, reduz. Se abandono muito baixo, sobe.
  IF v_free_agents = 0 THEN
    v_suggested := v_campaign.min_pace;
    v_reason := 'no_free_agents';
  ELSIF v_abandon_rate * 100 > v_campaign.target_abandon_rate THEN
    v_suggested := GREATEST(v_campaign.min_pace, v_campaign.max_concurrent_calls - 1);
    v_reason := 'abandon_over_target';
  ELSIF v_abandon_rate * 100 < (v_campaign.target_abandon_rate / 2) AND v_connect_rate > 0.2 THEN
    v_suggested := LEAST(
      v_campaign.max_pace,
      CEIL(v_free_agents::NUMERIC / GREATEST(v_connect_rate, 0.1))::INTEGER
    );
    v_reason := 'headroom_available';
  ELSE
    v_suggested := v_campaign.max_concurrent_calls;
    v_reason := 'stable';
  END IF;

  -- Etapa 114 (A-031): a funcao que de fato roda nao aplicava o limite. O porte
  -- em src/lib/dialer/predictive-pace.ts faz Math.max(minPace, Math.min(maxPace,
  -- suggested)); aqui `headroom_available` podia sugerir acima do max_pace e o
  -- ramo `stable` devolvia max_concurrent_calls cru. O ritmo subia acima do
  -- maximo configurado e o teste de propriedade do TS, verde, dizia o contrario.
  v_suggested := GREATEST(
    v_campaign.min_pace,
    LEAST(v_campaign.max_pace, v_suggested)
  );
  IF v_suggested <> v_campaign.max_concurrent_calls AND v_reason = 'stable' THEN
    v_reason := 'clamped_to_max_pace';
  END IF;

  RETURN jsonb_build_object(
    'campaign_id', p_campaign_id,
    'current_pace', v_campaign.max_concurrent_calls,
    'suggested_pace', v_suggested,
    'free_agents', v_free_agents,
    'aht_seconds', ROUND(v_aht_seconds, 1),
    'connect_rate', ROUND(v_connect_rate, 3),
    'abandon_rate', ROUND(v_abandon_rate, 3),
    'target_abandon_rate', v_campaign.target_abandon_rate,
    'reason', v_reason,
    'computed_at', now()
  );
END;
$$;

REVOKE ALL ON FUNCTION public.calculate_predictive_pace(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.calculate_predictive_pace(UUID) TO authenticated, service_role;

COMMENT ON FUNCTION public.calculate_predictive_pace(UUID) IS
  'Etapa 104/114: taxa de abandono = (abandoned + missed) / chamadas encerradas nos ultimos 15 min (mesma formula de abandonmentRate() no front e nas edges) e sugestao de ritmo sempre dentro de min_pace..max_pace.';