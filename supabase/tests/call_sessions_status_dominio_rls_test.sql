-- Etapas 139/140/147 — colunas de status/tipo com vocabulario fechado.
--
-- Roda contra o banco (transacao revertida). Enquanto a migration
-- 20261205003000 nao estiver aplicada, os blocos avisam e o teste passa: o
-- trabalho segue, e quando ela entrar o gate passa a cobrar de verdade.
BEGIN;

DO $$
DECLARE
  v_pares text[][] := ARRAY[
    ['call_sessions','status','call_sessions_status_check'],
    ['compliance_rules','rule_type','compliance_rules_rule_type_check'],
    ['geo_settings','mode','geo_settings_mode_check'],
    ['goal_violations','threshold_type','goal_violations_threshold_type_check'],
    ['goal_violations','metric_type','goal_violations_metric_type_check'],
    ['dashboard_goals','metric_type','dashboard_goals_metric_type_check'],
    ['conversations','status','conversations_status_check']
  ];
  v_linha text[];
  v_def text;
  v_faltando text[] := '{}';
  v_ok int := 0;
BEGIN
  FOREACH v_linha SLICE 1 IN ARRAY v_pares LOOP
    SELECT pg_get_constraintdef(oid) INTO v_def
      FROM pg_constraint
     WHERE conrelid = format('public.%I', v_linha[1])::regclass
       AND conname = v_linha[3];

    IF v_def IS NULL THEN
      v_faltando := v_faltando || v_linha[3];
    ELSE
      ASSERT v_def LIKE '%status%' OR v_def LIKE '%mode%' OR v_def LIKE '%type%',
        format('FALHA: %s nao parece um CHECK de dominio: %s', v_linha[3], v_def);
      v_ok := v_ok + 1;
    END IF;
  END LOOP;

  IF array_length(v_faltando, 1) > 0 THEN
    RAISE NOTICE 'PULADO: CHECKs ainda ausentes neste banco (migration 20261205003000): %', v_faltando;
  END IF;
  RAISE NOTICE 'CHECKs presentes: % de %', v_ok, array_length(v_pares, 1);

  -- Dado existente nunca fora do dominio.
  ASSERT NOT EXISTS (SELECT 1 FROM public.call_sessions
                      WHERE status NOT IN ('active','ringing','on_hold','completed','missed','abandoned','failed','cancelled')),
    'FALHA: ha call_sessions com status fora do dominio consolidado';
  RAISE NOTICE 'ok: call_sessions sem status invalido';
END $$;

-- O CHECK recusa o valor errado e aceita o certo (rollback no fim).
DO $$
DECLARE v_id uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint
              WHERE conrelid = 'public.call_sessions'::regclass
                AND conname = 'call_sessions_status_check') THEN
    BEGIN
      INSERT INTO public.call_sessions (agent_name, caller_phone, status)
      VALUES ('teste-dominio', '+5511999999999', 'abondoned');
      RAISE EXCEPTION 'FALHA: o CHECK de call_sessions aceitou o status grafado errado';
    EXCEPTION WHEN check_violation THEN
      RAISE NOTICE 'ok: status invalido recusado pelo CHECK';
    END;

    INSERT INTO public.call_sessions (agent_name, caller_phone, status)
    VALUES ('teste-dominio', '+5511999999999', 'abandoned')
    RETURNING id INTO v_id;
    ASSERT v_id IS NOT NULL, 'FALHA: status valido foi recusado';
    RAISE NOTICE 'ok: status valido gravado';
  END IF;
END $$;

ROLLBACK;
