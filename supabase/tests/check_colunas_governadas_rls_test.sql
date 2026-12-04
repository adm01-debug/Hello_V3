-- Etapa 139 — CHECK nas colunas governadas por regra.
-- Roda contra o banco de producao (exec_sql): nao muda dados, so tenta valores
-- invalidos e espera 23514. Cada bloco e independente.
-- Uso: psql -f ... (os blocos de recusa usam savepoint para nao abortar a sessao).

BEGIN;

-- 1) compliance_rules.rule_type recusa valor fora do vocabulario
DO $$
BEGIN
  BEGIN
    INSERT INTO public.compliance_rules (rule_name, rule_type, pattern, message, severity)
    VALUES ('teste139', 'inventado', 'x', 'x', 'warning');
    RAISE EXCEPTION 'FALHOU: compliance_rules aceitou rule_type inventado';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- 2) compliance_rules aceita os 5 tipos reais
DO $$
DECLARE v text;
BEGIN
  FOREACH v IN ARRAY ARRAY['forbidden_term','forbidden_topic','required_disclaimer','required_phrase','required_topic'] LOOP
    INSERT INTO public.compliance_rules (rule_name, rule_type, pattern, message, severity)
    VALUES ('teste139', v, 'x', 'x', 'warning');
  END LOOP;
EXCEPTION WHEN check_violation THEN
  RAISE EXCEPTION 'FALHOU: um dos 5 rule_type reais foi recusado';
END $$;

-- 3) dialer_campaigns.mode recusa valor desconhecido
DO $$
BEGIN
  BEGIN
    INSERT INTO public.dialer_campaigns (name, mode) VALUES ('teste139', 'turbo');
    RAISE EXCEPTION 'FALHOU: dialer_campaigns aceitou mode turbo';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- 4) audit_logs.resource_type recusa o legado 'SYSTEM' (unificado em 'system')
DO $$
BEGIN
  BEGIN
    INSERT INTO public.audit_logs (resource_type, action) VALUES ('SYSTEM', 'teste139');
    RAISE EXCEPTION 'FALHOU: audit_logs aceitou SYSTEM';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- 5) audit_logs mantem o historico legado (contatos no plural) aceito
DO $$
BEGIN
  INSERT INTO public.audit_logs (resource_type, action) VALUES ('contacts', 'teste139');
EXCEPTION WHEN check_violation THEN
  RAISE EXCEPTION 'FALHOU: audit_logs recusou contacts (historico legado)';
END $$;

-- 6) notifications.source_type recusa valor fora do vocabulario
DO $$
BEGIN
  BEGIN
    INSERT INTO public.notifications (user_id, title, message, type, source_type)
    VALUES (gen_random_uuid(), 'teste139', 'x', 'info', 'inventado');
    RAISE EXCEPTION 'FALHOU: notifications aceitou source_type inventado';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- 7) cadence_steps.step_type recusa valor desconhecido
DO $$
BEGIN
  BEGIN
    INSERT INTO public.cadence_steps (cadence_id, step_order, step_type, delay_days, delay_hours)
    VALUES (gen_random_uuid(), 1, 'sms', 0, 0);
    RAISE EXCEPTION 'FALHOU: cadence_steps aceitou step_type sms';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- 8) goal_violations.threshold_type recusa valor desconhecido
DO $$
BEGIN
  BEGIN
    INSERT INTO public.goal_violations
      (goal_id, goal_name, metric_type, target_value, actual_value, threshold_type)
    VALUES (gen_random_uuid(), 'teste139', 'service_level', 80, 60, 'grave');
    RAISE EXCEPTION 'FALHOU: goal_violations aceitou threshold_type grave';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- 9) voip_recommendation_actions.action_type recusa valor desconhecido
-- (user_id e obrigatorio: usa um perfil existente so para chegar ao CHECK)
DO $$
DECLARE v_uid uuid;
BEGIN
  SELECT id INTO v_uid FROM public.user_profiles LIMIT 1;
  IF v_uid IS NULL THEN RAISE EXCEPTION 'FALHOU: sem user_profiles para o teste 9'; END IF;
  BEGIN
    INSERT INTO public.voip_recommendation_actions
      (user_id, recommendation_id, action_type, category, severity, outcome)
    VALUES (v_uid, gen_random_uuid()::text, 'reboot', 'teste139', 'info', 'applied');
    RAISE EXCEPTION 'FALHOU: voip_recommendation_actions aceitou reboot';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- As recusas usam EXCEPTION WHEN check_violation internamente: se o insert tivesse
-- passado, o DO teria levantado P0001 (abortando tudo). Chegar aqui = 9/9.
SELECT 'etapa139: todos os 9 cenarios passaram' AS resultado;

ROLLBACK;
