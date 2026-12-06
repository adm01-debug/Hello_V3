-- Etapa 140 — CHECK nas colunas de tipo restantes.
BEGIN;

DO $$
DECLARE
  v_esperado text[][] := ARRAY[
    ['call_control_audit_logs','event_type','call_control_audit_logs_event_type_check'],
    ['badges','requirement_type','badges_requirement_type_check'],
    ['churn_risk_signals','signal_type','churn_risk_signals_signal_type_check'],
    ['surveys','survey_type','surveys_survey_type_check'],
    ['contact_interactions','interaction_type','contact_interactions_interaction_type_check'],
    ['kb_article_history','change_type','kb_article_history_change_type_check'],
    ['objection_library','objection_type','objection_library_objection_type_check'],
    ['renewals','renewal_type','renewals_renewal_type_check']
  ];
  v_linha text[];
  v_def text;
  v_faltando text[] := '{}';
BEGIN
  FOREACH v_linha SLICE 1 IN ARRAY v_esperado LOOP
    SELECT pg_get_constraintdef(oid) INTO v_def
      FROM pg_constraint
     WHERE conrelid = format('public.%I', v_linha[1])::regclass
       AND conname = v_linha[3];
    IF v_def IS NULL THEN
      v_faltando := v_faltando || v_linha[3];
    END IF;
  END LOOP;

  IF array_length(v_faltando, 1) > 0 THEN
    RAISE NOTICE 'PULADO: CHECKs da etapa 140 ainda ausentes (migration 20261205004000): %', v_faltando;
  ELSE
    RAISE NOTICE 'ok: as 8 constraints da etapa 140 existem';
  END IF;

  -- O dado existente respeita cada dominio (roda mesmo antes da migration).
  ASSERT NOT EXISTS (SELECT 1 FROM public.call_control_audit_logs
                      WHERE event_type NOT IN ('table_modification','call_start','call_end','listen_start','listen_stop','hold','unhold','mute','unmute','transfer','create','update','delete')),
    'FALHA: call_control_audit_logs tem event_type fora do vocabulario';
  ASSERT NOT EXISTS (SELECT 1 FROM public.badges
                      WHERE requirement_type NOT IN ('total_calls','avg_satisfaction','daily_calls','weekly_duration','weekly_rank')),
    'FALHA: badges tem requirement_type fora do vocabulario';
  ASSERT NOT EXISTS (SELECT 1 FROM public.churn_risk_signals
                      WHERE signal_type NOT IN ('contact_drop','contract_renewal','expansion_opportunity','low_usage','payment_failure','support_complaint','negative_sentiment','competitor_mention','objection_pattern','support_escalation')),
    'FALHA: churn_risk_signals tem signal_type fora do vocabulario';
  ASSERT NOT EXISTS (SELECT 1 FROM public.surveys
                      WHERE survey_type NOT IN ('nps','csat','ces','custom')),
    'FALHA: surveys tem survey_type fora do vocabulario';
  RAISE NOTICE 'ok: dado existente dentro dos dominios';
END $$;

ROLLBACK;
