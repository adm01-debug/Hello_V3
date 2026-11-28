-- Etapa 171: documenta com medicao real em producao o estado das duas estruturas paralelas
-- de recuperacao de senha / verificacao de e-mail. Somente leitura.
DO $$
DECLARE
  v_prt bigint; v_evt bigint; v_prr bigint;
  v_prt_exists boolean; v_evt_exists boolean;
BEGIN
  SELECT to_regclass('public.password_reset_tokens') IS NOT NULL,
         to_regclass('public.email_verification_tokens') IS NOT NULL
    INTO v_prt_exists, v_evt_exists;

  IF NOT v_prt_exists OR NOT v_evt_exists THEN
    RAISE NOTICE '171: uma das tabelas nao existe mais (password_reset_tokens=%, email_verification_tokens=%)',
      v_prt_exists, v_evt_exists;
    RETURN;
  END IF;

  EXECUTE 'SELECT count(*) FROM public.password_reset_tokens' INTO v_prt;
  EXECUTE 'SELECT count(*) FROM public.email_verification_tokens' INTO v_evt;
  EXECUTE 'SELECT count(*) FROM public.password_reset_requests' INTO v_prr;

  RAISE NOTICE '171: password_reset_tokens=% linhas | email_verification_tokens=% linhas | password_reset_requests=% linhas',
    v_prt, v_evt, v_prr;

  -- O fluxo real e o do Supabase Auth: nenhuma conta pendente deve depender destas tabelas.
  RAISE NOTICE '171: contas no auth.users com e-mail nao confirmado=%',
    (SELECT count(*) FROM auth.users WHERE email_confirmed_at IS NULL);
END $$;
