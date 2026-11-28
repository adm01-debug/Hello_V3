-- Etapa 171: documenta com medicao real em producao o estado das duas estruturas paralelas
-- de recuperacao de senha / verificacao de e-mail. Somente leitura.
DO $$
DECLARE
  v_prt bigint; v_evt bigint; v_prr bigint; v_nao_conf bigint; v_conf bigint; v_idade numeric;
BEGIN
  EXECUTE 'SELECT count(*) FROM public.password_reset_tokens' INTO v_prt;
  EXECUTE 'SELECT count(*) FROM public.email_verification_tokens' INTO v_evt;
  EXECUTE 'SELECT count(*) FROM public.password_reset_requests' INTO v_prr;

  SELECT count(*) FILTER (WHERE email_confirmed_at IS NULL),
         count(*) FILTER (WHERE email_confirmed_at IS NOT NULL),
         round(max(EXTRACT(EPOCH FROM (now() - created_at)) / 86400) FILTER (WHERE email_confirmed_at IS NULL))
    INTO v_nao_conf, v_conf, v_idade
    FROM auth.users;

  RAISE NOTICE '171: password_reset_tokens=% | email_verification_tokens=% | password_reset_requests=%',
    v_prt, v_evt, v_prr;
  RAISE NOTICE '171: auth.users total confirmados=% nao confirmados=% | conta nao confirmada mais antiga em dias=%',
    v_conf, v_nao_conf, v_idade;
END $$;
