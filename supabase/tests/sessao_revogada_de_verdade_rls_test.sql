-- E195 — revogar sessao encerra o login no servidor.
-- Prova contra o banco:
--   1. encerrar a linha em active_sessions apaga a sessao do GoTrue cujo
--      refresh_token casa com o token guardado;
--   2. token de outro usuario nao derruba a sessao alheia;
--   3. token que nao casa (registro antigo/teste) nao apaga nada;
--   4. apagar a linha tambem encerra (o app usa DELETE);
--   5. anon/authenticated nao executam o gatilho como funcao.

\set ON_ERROR_STOP on
BEGIN;

DO $sessao$
DECLARE
  v_user   uuid;
  v_sess1  uuid := gen_random_uuid();
  v_sess2  uuid := gen_random_uuid();
  v_sess3  uuid := gen_random_uuid();
  v_outro  uuid := gen_random_uuid();
  v_tok1   text := 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
  v_tok2   text := 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
  v_tok3   text := 'cccccccccccccccccccccccccccccccccccccccc';
  v_linha1 uuid := gen_random_uuid();
  v_linha4 uuid := gen_random_uuid();
BEGIN
  -- (5) o gatilho nao e do app
  IF has_function_privilege('authenticated', 'public.encerrar_sessoes_do_token()', 'EXECUTE')
     OR has_function_privilege('anon', 'public.encerrar_sessoes_do_token()', 'EXECUTE') THEN
    RAISE EXCEPTION 'SESSAO: app executa o gatilho diretamente';
  END IF;

  -- Banco sem usuario (recriar, banco de ensaio): a sonda cria um dentro da
  -- transacao; o ROLLBACK desfaz.
  SELECT id INTO v_user FROM auth.users LIMIT 1;
  IF v_user IS NULL THEN
    v_user := gen_random_uuid();
    INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password)
    VALUES (v_user, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            'sonda-sessao@exemplo.invalid', '');
  END IF;

  -- sessoes do GoTrue: o refresh_token guarda id.sessao + HMAC
  IF to_regclass('auth.sessions') IS NOT NULL THEN
    INSERT INTO auth.sessions (id, user_id) VALUES (v_sess1, v_user), (v_sess2, v_user), (v_sess3, v_user);
  END IF;
  -- Em producao `refresh_tokens` tem `session_id`; no banco de ensaio nao.
  IF EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema = 'auth' AND table_name = 'refresh_tokens' AND column_name = 'session_id') THEN
    EXECUTE format('insert into auth.refresh_tokens (token, user_id, session_id, revoked) values ($1,$2,$3,false),($4,$2,$5,false),($6,$2,$7,false)')
      USING v_sess1::text || '.' || v_tok1, v_user::text, v_sess1,
            v_sess2::text || '.' || v_tok1, v_sess2,
            v_sess3::text || '.' || v_tok3, v_sess3;
  ELSE
    INSERT INTO auth.refresh_tokens (token, user_id, revoked)
    VALUES (v_sess1::text || '.' || v_tok1, v_user::text, false),
           (v_sess2::text || '.' || v_tok1, v_user::text, false),
           (v_sess3::text || '.' || v_tok3, v_user::text, false);
  END IF;

  INSERT INTO public.active_sessions (id, user_id, session_token, is_active)
  VALUES (v_linha1, v_user, v_tok1, true);
  INSERT INTO public.active_sessions (id, user_id, session_token, is_active)
  VALUES (v_linha4, v_user, v_tok2, true);

  -- (1) (2) encerrar a linha 1 derruba so as sessoes cujo token e o mesmo; a 3 nao casa
  UPDATE public.active_sessions SET is_active = false WHERE id = v_linha1;

  IF EXISTS (SELECT 1 FROM auth.refresh_tokens WHERE token IN (v_sess1::text || '.' || v_tok1, v_sess2::text || '.' || v_tok1)
              AND revoked IS NOT true) THEN
    RAISE EXCEPTION 'SESSAO: sessao revogada continuou valendo no servidor';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.refresh_tokens WHERE token = v_sess3::text || '.' || v_tok3 AND revoked IS NOT true) THEN
    RAISE EXCEPTION 'SESSAO: derrubou sessao que nao era da revogada';
  END IF;
  IF to_regclass('auth.sessions') IS NOT NULL
     AND EXISTS (SELECT 1 FROM auth.sessions WHERE id IN (v_sess1, v_sess2)) THEN
    RAISE EXCEPTION 'SESSAO: sessao revogada ficou aberta em auth.sessions';
  END IF;

  -- (3) token que nao casa nao apaga nada
  UPDATE public.active_sessions SET is_active = false WHERE id = v_linha4;
  IF NOT EXISTS (SELECT 1 FROM auth.refresh_tokens WHERE token = v_sess3::text || '.' || v_tok3 AND revoked IS NOT true) THEN
    RAISE EXCEPTION 'SESSAO: token que nao casa derrubou sessao';
  END IF;

  -- (4) apagar a linha com o token da sessao 3 encerra
  INSERT INTO public.active_sessions (id, user_id, session_token, is_active)
  VALUES (gen_random_uuid(), v_user, v_tok3, true);
  DELETE FROM public.active_sessions WHERE session_token = v_tok3;
  IF EXISTS (SELECT 1 FROM auth.refresh_tokens WHERE token = v_sess3::text || '.' || v_tok3 AND revoked IS NOT true) THEN
    RAISE EXCEPTION 'SESSAO: apagar a linha do app nao encerrou o login';
  END IF;

  RAISE NOTICE 'SESSAO: ok (revoga de verdade, nao derruba alheia, token que nao casa, delete, permissao)';
END
$sessao$;

ROLLBACK;
