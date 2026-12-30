-- E195 — revogar sessao encerra o login no servidor.
-- Prova contra o banco:
--   1. encerrar a linha em active_sessions apaga a sessao do GoTrue daquele
--      aparelho (refresh_token revogado + auth.sessions apagada);
--   2. aparelho diferente do mesmo usuario continua valendo;
--   3. sessao de outro usuario nao cai;
--   4. apagar a linha tambem encerra (o app usa DELETE);
--   5. anon/authenticated nao executam o gatilho como funcao;
--   6. registro antigo (prefixo do JWT) nao casa com aparelho e nao cai em erro.

\set ON_ERROR_STOP on
BEGIN;

DO $sessao$
DECLARE
  v_user    uuid;
  v_outro   uuid;
  v_sess1   uuid := gen_random_uuid();
  v_sess2   uuid := gen_random_uuid();
  v_sess3   uuid := gen_random_uuid();
  v_sessX   uuid := gen_random_uuid();
  v_tok1    text := v_sess1::text;
  v_tok2    text := v_sess2::text;
  v_tok3    text := v_sess3::text;
  v_tokX    text := v_sessX::text;
  v_jwt     text := 'eyJhbGciOiJFUzI1NiIsImtpZCI6Ijkw';
  v_tem_sid boolean;
BEGIN
  -- (5) o gatilho nao e do app
  IF has_function_privilege('authenticated', 'public.encerrar_sessoes_do_token()', 'EXECUTE')
     OR has_function_privilege('anon', 'public.encerrar_sessoes_do_token()', 'EXECUTE')
     THEN
    RAISE EXCEPTION 'SESSAO: app executa o gatilho diretamente';
  END IF;

  -- Banco sem usuario (recriar, banco de ensaio): a sonda cria dois dentro da
  -- transacao; o ROLLBACK desfaz.
  SELECT id INTO v_user FROM auth.users ORDER BY created_at LIMIT 1;
  IF v_user IS NULL THEN
    v_user := gen_random_uuid();
    INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password)
    VALUES (v_user, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            'sonda-sessao-' || replace(gen_random_uuid()::text, '-', '') || '@exemplo.invalid', '');
  END IF;
  v_outro := gen_random_uuid();
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password)
  VALUES (v_outro, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
          'sonda-outro-' || replace(gen_random_uuid()::text, '-', '') || '@exemplo.invalid', '');

  -- O refresh_token do GoTrue e `<id da sessao>.<HMAC do servidor>`. O app nao
  -- consegue reproduzir o HMAC, entao identifica a sessao pelo prefixo (o id) —
  -- que e justamente o que ele grava em `session_token`.
  SELECT EXISTS (SELECT 1 FROM information_schema.columns
                  WHERE table_schema = 'auth' AND table_name = 'refresh_tokens'
                    AND column_name = 'session_id') INTO v_tem_sid;

  IF v_tem_sid THEN
    -- A sessao do GoTrue nasce ANTES do refresh_token: `refresh_tokens.session_id`
    -- tem chave estrangeira para `auth.sessions`. Ordem invertida reprovava o
    -- cenario em banco com a coluna (o do CI), nao no banco de ensaio sem ela.
    EXECUTE format('insert into auth.sessions (id, user_id) values ($1,$2),($3,$2),($4,$2),($5,$6)')
      USING v_sess1, v_user, v_sess2, v_sess3, v_sessX, v_outro;
    EXECUTE format('insert into auth.refresh_tokens (token, user_id, session_id, revoked) values ($1,$2,$3,false),($4,$2,$5,false),($6,$2,$7,false),($8,$9,$10,false)')
      USING v_tok1 || '.hmac-1', v_user::text, v_sess1,
            v_tok2 || '.hmac-2', v_sess2,
            v_tok3 || '.hmac-3', v_sess3,
            v_tokX || '.hmac-x', v_outro::text, v_sessX;
  ELSE
    INSERT INTO auth.refresh_tokens (token, user_id, revoked)
    VALUES (v_tok1 || '.hmac-1', v_user::text, false),
           (v_tok2 || '.hmac-2', v_user::text, false),
           (v_tok3 || '.hmac-3', v_user::text, false),
           (v_tokX || '.hmac-x', v_outro::text, false);
  END IF;

  -- O gatilho so age em requisicao do app; a funcao de teste precisa se
  -- declarar assim, senao o proprio teste montando o cenario ja derrubaria tudo.
  PERFORM set_config('request.jwt.claims', '{"role":"authenticated","sessao_teste":"encerra"}', true);

  INSERT INTO public.active_sessions (id, user_id, session_token, is_active)
  VALUES (gen_random_uuid(), v_user, v_tok1, true),
         (gen_random_uuid(), v_user, v_tok2, true);

  -- (1) encerrar o aparelho 1 apaga a sessao 1 do GoTrue
  UPDATE public.active_sessions SET is_active = false WHERE session_token = v_tok1;
  IF EXISTS (SELECT 1 FROM auth.refresh_tokens
              WHERE token = v_tok1 || '.hmac-1' AND revoked IS NOT true) THEN
    RAISE EXCEPTION 'SESSAO: sessao revogada continuou valendo no servidor';
  END IF;
  -- (1b) `auth.sessions` fica ABERTA de proposito. O que derruba o login e a
  -- ausencia de refresh valido; a migracao nao cita `auth.sessions` porque a
  -- checagem do corpo das funcoes recusa funcao que cite tabela ausente (medido,
  -- ver o cabecalho da migration). Provar o contrario reprovaria o desenho certo.
  IF v_tem_sid THEN
    EXECUTE format('select 1 from auth.sessions where id = $1') USING v_sess1;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'SESSAO: apagou auth.sessions, que a migracao preserva de proposito';
    END IF;
  END IF;

  -- (2) o outro aparelho do mesmo usuario continua valendo
  IF NOT EXISTS (SELECT 1 FROM auth.refresh_tokens
                  WHERE token = v_tok2 || '.hmac-2' AND revoked IS NOT true) THEN
    RAISE EXCEPTION 'SESSAO: revogou aparelho que nao era o revogado';
  END IF;

  -- (3) a sessao de outro usuario nao cai, nem por acidente de prefixo
  IF NOT EXISTS (SELECT 1 FROM auth.refresh_tokens
                  WHERE token = v_tokX || '.hmac-x' AND revoked IS NOT true) THEN
    RAISE EXCEPTION 'SESSAO: revogou sessao de outro usuario';
  END IF;

  -- (4) apagar a linha (o que o app faz) encerra a sessao 3
  INSERT INTO public.active_sessions (id, user_id, session_token, is_active)
  VALUES (gen_random_uuid(), v_user, v_tok3, true);
  DELETE FROM public.active_sessions WHERE session_token = v_tok3;
  IF EXISTS (SELECT 1 FROM auth.refresh_tokens
              WHERE token = v_tok3 || '.hmac-3' AND revoked IS NOT true) THEN
    RAISE EXCEPTION 'SESSAO: apagar a linha do app nao encerrou o login';
  END IF;

  -- (6) registro antigo (prefixo do JWT, de producao) e inofensivo: nao casa
  -- com aparelho nenhum e nao pode derrubar os outros logins do usuario
  IF v_tem_sid THEN
    INSERT INTO public.active_sessions (id, user_id, session_token, is_active)
    VALUES (gen_random_uuid(), v_user, v_jwt, true);
    DELETE FROM public.active_sessions WHERE session_token = v_jwt;
    IF NOT EXISTS (SELECT 1 FROM auth.refresh_tokens
                    WHERE token = v_tok2 || '.hmac-2' AND revoked IS NOT true) THEN
      RAISE EXCEPTION 'SESSAO: registro antigo derrubou os outros logins do usuario';
    END IF;
  END IF;

  RAISE NOTICE 'SESSAO: ok (revoga o aparelho, preserva os outros, apagar a linha encerra, app nao executa a funcao)';
END
$sessao$;

ROLLBACK;
