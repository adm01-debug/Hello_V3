-- Etapa 104 (A-027) + etapa 114 (A-031): o freio do discador usa a MESMA taxa
-- de abandono do painel e a sugestao de ritmo respeita min_pace..max_pace.
--
-- O freio (calculate_predictive_pace, 20260722213602) contava abandonadas sobre
-- TODAS as chamadas do periodo -- inclusive as que ainda estavam em curso, que
-- nao tem desfecho -- e ignorava `missed`. O resultado era sempre menor que o
-- do painel: o discador acelerava enquanto a tela de compliance mostrava
-- abandono acima da meta.
--
-- Formula unica, a mesma de src/lib/metrics/queue.ts:abandonmentRate e de
-- supabase/functions/_shared/queue-metrics.ts (que check-goals e
-- check-queue-metrics usam):
--   numerador   = abandonadas
--   denominador = atendidas + abandonadas
-- `missed` (nao atendida pelo agente e nao abandonada pelo cliente) fica fora
-- dos DOIS lados. A versao que existia na branch claude/fix-abandono-unico
-- pusera `missed` no numerador e um denominador de seis status, o que tornava a
-- taxa diferente tanto do front quanto das edges -- e era exatamente essa
-- divergencia que a etapa 104 manda eliminar.
--
-- A janela de 15 minutos e legitima e continua diferente da do painel: o que
-- precisa ser igual e a formula, nao o periodo. A taxa de conexao mantem a
-- regra antiga de proposito -- ela mede atendimento, nao abandono.
--
-- Efeito no negocio: o freio fica mais sensivel, o discador freia mais cedo.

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

  -- Taxa de abandono dos ultimos 15 min (0..1): abandonadas / (atendidas + abandonadas)
  SELECT COALESCE(
    COUNT(*) FILTER (WHERE status = 'abandoned')::NUMERIC
      / NULLIF(
          COUNT(*) FILTER (WHERE status IN ('completed', 'abandoned')), 0
        ),
    0
  ) INTO v_abandon_rate
  FROM public.call_sessions
  WHERE started_at > now() - interval '15 minutes';

  IF v_free_agents = 0 THEN
    v_suggested := v_campaign.min_pace;
    v_reason := 'no_free_agents';
  ELSIF v_abandon_rate * 100 > v_campaign.target_abandon_rate THEN
    v_suggested := v_campaign.max_concurrent_calls - 1;
    v_reason := 'abandon_over_target';
  ELSIF v_abandon_rate * 100 < (v_campaign.target_abandon_rate / 2) AND v_connect_rate > 0.2 THEN
    v_suggested := CEIL(v_free_agents::NUMERIC / GREATEST(v_connect_rate, 0.1))::INTEGER;
    v_reason := 'headroom_available';
  ELSE
    v_suggested := v_campaign.max_concurrent_calls;
    v_reason := 'stable';
  END IF;

  -- Etapa 114 (A-031): a funcao que de fato roda nao aplicava o limite. O porte
  -- em src/lib/dialer/predictive-pace.ts faz Math.max(minPace, Math.min(maxPace,
  -- suggested)) e o teste que ja existe em supabase/tests/conformidade_
  -- preditiva_rls_test.sql cobra isso. Sem o clamp, `headroom_available` podia
  -- sugerir acima do max_pace e `stable` devolvia max_concurrent_calls cru.
  v_suggested := GREATEST(v_campaign.min_pace, LEAST(v_campaign.max_pace, v_suggested));
  IF v_reason = 'stable' AND v_suggested <> v_campaign.max_concurrent_calls THEN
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
  'Etapas 104/114: abandono = abandonadas / (atendidas + abandonadas) nos ultimos 15 min, a mesma formula de abandonmentRate() no front e nas edges; sugestao de ritmo sempre dentro de min_pace..max_pace.';
