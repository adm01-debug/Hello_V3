-- Etapa 104: a funcao de pacing e a de painel usam a MESMA formula de abandono.
-- Roda em transacao revertida; nao deixa lixo.
BEGIN;

DO $$
DECLARE
  v_src TEXT;
BEGIN
  v_src := pg_get_functiondef('public.calculate_predictive_pace(uuid)'::regprocedure);
  IF v_src NOT LIKE '%''abandoned'', ''missed''%' THEN
    RAISE EXCEPTION 'pacing nao conta missed no numerador';
  END IF;
  IF v_src NOT LIKE '%''completed'', ''abandoned'', ''missed'', ''failed'', ''cancelled'', ''no_answer''%' THEN
    RAISE EXCEPTION 'pacing nao restringe o denominador a chamadas encerradas';
  END IF;
  IF v_src NOT LIKE '%15 minutes%' THEN
    RAISE EXCEPTION 'pacing perdeu a janela de 15 minutos';
  END IF;
  IF v_src NOT LIKE '%target_abandon_rate%' THEN
    RAISE EXCEPTION 'pacing nao le a meta configurada na campanha (etapa 105)';
  END IF;
END;
$$;


-- Etapa 114 (A-031): a sugestao de ritmo tem de respeitar min_pace..max_pace,
-- igual ao porte em src/lib/dialer/predictive-pace.ts.
DO $$
DECLARE
  v_src TEXT;
BEGIN
  v_src := pg_get_functiondef('public.calculate_predictive_pace(uuid)'::regprocedure);
  IF v_src NOT LIKE '%LEAST(v_campaign.max_pace, v_suggested)%' THEN
    RAISE EXCEPTION 'pacing nao limita a sugestao ao max_pace da campanha';
  END IF;
  IF v_src NOT LIKE '%GREATEST(%v_campaign.min_pace%' THEN
    RAISE EXCEPTION 'pacing nao respeita o min_pace da campanha';
  END IF;
END;
$$;

ROLLBACK;
