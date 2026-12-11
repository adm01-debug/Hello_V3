-- Etapa 171: documenta com medicao real em producao o estado do fluxo de recuperacao de senha
-- e verificacao de e-mail. Somente leitura.
-- Nota: password_reset_tokens e email_verification_tokens foram removidas na etapa 149 (2026-12-11)
-- pois eram estruturas paralelas mortas (0 linhas, sem consumidor em codigo/UI).
DO $$
DECLARE
  v_prr bigint; v_nao_conf bigint; v_conf bigint; v_idade numeric;
BEGIN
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

  RAISE NOTICE '171: password_reset_requests=%', v_prr;
  RAISE NOTICE '171: auth.users total confirmados=% nao confirmados=% | conta nao confirmada mais antiga em dias=%',
    v_conf, v_nao_conf, v_idade;
END $$;
