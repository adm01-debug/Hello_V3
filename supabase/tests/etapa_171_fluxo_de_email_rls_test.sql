-- Etapa 171: documenta com medicao real em producao o estado das duas estruturas paralelas
-- de recuperacao de senha / verificacao de e-mail. Somente leitura.
DO $$
DECLARE
  v_prt bigint; v_evt bigint; v_prr bigint; v_nao_conf bigint; v_conf bigint; v_idade numeric;
BEGIN
  EXECUTE 'SELECT count(*) FROM public.password_reset_tokens' INTO v_prt;
  EXECUTE 'SELECT count(*) FROM public.email_verification_tokens' INTO v_evt;
  EXECUTE 'SELECT count(*) FROM public.password_reset_requests' INTO v_prr;

  -- Etapa 053: a coluna de confirmacao muda de forma conforme a versao do
  -- GoTrue (email_confirmed_at na producao, confirmed_at na imagem oficial).
  -- A sonda ficava presa ao nome de producao e quebrava no banco descartavel
  -- por ambiente, nao por regressao. Agora detecta qual existe.
  IF EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema = 'auth' AND table_name = 'users'
                AND column_name = 'email_confirmed_at') THEN
    SELECT count(*) FILTER (WHERE email_confirmed_at IS NULL),
           count(*) FILTER (WHERE email_confirmed_at IS NOT NULL),
           round(max(EXTRACT(EPOCH FROM (now() - created_at)) / 86400) FILTER (WHERE email_confirmed_at IS NULL))
      INTO v_nao_conf, v_conf, v_idade
      FROM auth.users;
  ELSE
    SELECT count(*) FILTER (WHERE confirmed_at IS NULL),
           count(*) FILTER (WHERE confirmed_at IS NOT NULL),
           round(max(EXTRACT(EPOCH FROM (now() - created_at)) / 86400) FILTER (WHERE confirmed_at IS NULL))
      INTO v_nao_conf, v_conf, v_idade
      FROM auth.users;
  END IF;

  RAISE NOTICE '171: password_reset_tokens=% | email_verification_tokens=% | password_reset_requests=%',
    v_prt, v_evt, v_prr;
  RAISE NOTICE '171: auth.users total confirmados=% nao confirmados=% | conta nao confirmada mais antiga em dias=%',
    v_conf, v_nao_conf, v_idade;
END $$;
