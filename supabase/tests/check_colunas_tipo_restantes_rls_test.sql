-- Etapa 140 — CHECK nas 13 colunas de tipo restantes.
-- Roda contra producao: so tenta valores invalidos/validos e espera 23514.
-- Chegar ao SELECT final = 10/10 (qualquer falha levanta P0001 e aborta).

BEGIN;

-- 1) surveys.survey_type
DO $$ BEGIN
  BEGIN
    INSERT INTO public.surveys (name, survey_type) VALUES ('teste140', 'inventado');
    RAISE EXCEPTION 'FALHOU: surveys aceitou survey_type inventado';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- 2) badges.requirement_type
DO $$ BEGIN
  BEGIN
    INSERT INTO public.badges (name, description, icon, category, tier, points, requirement_type, requirement_value)
    VALUES ('teste140', 'x', 'x', 'x', 'bronze', 1, 'inventado', 1);
    RAISE EXCEPTION 'FALHOU: badges aceitou requirement_type inventado';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- 3) renewals.renewal_type (com as colunas obrigatorias preenchidas)
DO $$
DECLARE v_acc uuid;
BEGIN
  SELECT id INTO v_acc FROM public.accounts LIMIT 1;
  IF v_acc IS NULL THEN RAISE EXCEPTION 'FALHOU: sem accounts para o teste 3'; END IF;
  BEGIN
    INSERT INTO public.renewals (account_id, renewal_type, current_value, proposed_value, probability, status, due_date)
    VALUES (v_acc, 'inventado', 0, 0, 50, 'pending', current_date);
    RAISE EXCEPTION 'FALHOU: renewals aceitou renewal_type inventado';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- 4) renewals aceita 'expansion'
DO $$
DECLARE v_acc uuid;
BEGIN
  SELECT id INTO v_acc FROM public.accounts LIMIT 1;
  INSERT INTO public.renewals (account_id, renewal_type, current_value, proposed_value, probability, status, due_date)
  VALUES (v_acc, 'expansion', 0, 0, 50, 'pending', current_date);
EXCEPTION WHEN check_violation THEN
  RAISE EXCEPTION 'FALHOU: renewals recusou expansion';
END $$;

-- 5) call_control_audit_logs.event_type
DO $$ BEGIN
  BEGIN
    INSERT INTO public.call_control_audit_logs (event_type, source) VALUES ('inventado', 'teste140');
    RAISE EXCEPTION 'FALHOU: call_control_audit_logs aceitou event_type inventado';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- 6) churn_risk_signals.signal_type
DO $$ BEGIN
  BEGIN
    INSERT INTO public.churn_risk_signals (account_id, signal_type, description)
    SELECT id, 'inventado', 'x' FROM public.accounts LIMIT 1;
    RAISE EXCEPTION 'FALHOU: churn_risk_signals aceitou signal_type inventado';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- 7) contact_interactions.interaction_type
DO $$
DECLARE v_c uuid;
BEGIN
  SELECT id INTO v_c FROM public.contacts LIMIT 1;
  -- Banco virgem (CI) nao tem contato: cria um minimo para exercitar o CHECK.
  IF v_c IS NULL THEN
    INSERT INTO public.contacts (name, phone, email)
    VALUES ('CI gate', '+5500000000000', 'ci-gate-contacts@local.invalid')
    RETURNING id INTO v_c;
  END IF;
  BEGIN
    INSERT INTO public.contact_interactions (contact_id, interaction_type) VALUES (v_c, 'inventado');
    RAISE EXCEPTION 'FALHOU: contact_interactions aceitou interaction_type inventado';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- 8) dashboard_goals.metric_type
DO $$ BEGIN
  BEGIN
    INSERT INTO public.dashboard_goals (name, metric_type, target_value, warning_threshold, critical_threshold) VALUES ('teste140', 'inventado', 1, 1, 1);
    RAISE EXCEPTION 'FALHOU: dashboard_goals aceitou metric_type inventado';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- 9) fraud_signals.signal_type
DO $$
DECLARE v_cs uuid;
BEGIN
  BEGIN
    -- Banco virgem (CI) nao tem call_session: cria uma minima para o CHECK rodar.
    SELECT id INTO v_cs FROM public.call_sessions LIMIT 1;
    IF v_cs IS NULL THEN
      INSERT INTO public.call_sessions (caller_name) VALUES ('CI gate') RETURNING id INTO v_cs;
    END IF;
    INSERT INTO public.fraud_signals (call_session_id, signal_type) VALUES (v_cs, 'inventado');
    RAISE EXCEPTION 'FALHOU: fraud_signals aceitou signal_type inventado';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- 10) objection_library.objection_type
DO $$ BEGIN
  BEGIN
    INSERT INTO public.objection_library (objection_type, objection_example, recommended_response)
    VALUES ('inventado', 'x', 'y');
    RAISE EXCEPTION 'FALHOU: objection_library aceitou objection_type inventado';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- 11) time_off_requests.request_type
DO $$ BEGIN
  BEGIN
    INSERT INTO public.time_off_requests (agent_name, start_date, end_date, request_type)
    VALUES ('teste140', current_date, current_date, 'inventado');
    RAISE EXCEPTION 'FALHOU: time_off_requests aceitou request_type inventado';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

SELECT 'etapa140: todos os 11 cenarios passaram' AS resultado;

ROLLBACK;
