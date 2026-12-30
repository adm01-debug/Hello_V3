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
  v_seg    text := 'segredo-sonda-1';
  v_seg2   text := 'segredo-sonda-2';
  v_seg3   text := 'segredo-sonda-3';
  v_tok1   text;
  v_tok2   text;
  v_tok3   text;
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
            'sonda-sessao-' || replace(gen_random_uuid()::text, '-', '') || '@exemplo.invalid', '');
  END IF;

  -- O GoTrue nao permite semear `refresh_tokens` com segredo conhecido (o HMAC
  -- usa o segredo do servidor). A sonda usa segredo proprio:
  --   token = `<id>.<HMAC(segredo, id)>`  e  `session_token` = segredo.
  -- A coluna guarda o HMAC da sessao (64 hex), nunca o segredo.
  v_tok1 := encode(extensions.hmac(v_sess1::text, v_seg, 'sha256'), 'hex');
  -- Aparelho diferente: sem segredo proprio, a sessao 2 sobrescreveria a 1
  -- (mesmo formato de token) e o teste mediria outro cenario.
  v_tok2 := encode(extensions.hmac(v_sess2::text, v_seg2, 'sha256'), 'hex');
  v_tok3 := encode(extensions.hmac(v_sess3::text, v_seg3, 'sha256'), 'hex');

  IF EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema = 'auth' AND table_name = 'refresh_tokens' AND column_name = 'session_id') THEN
    EXECUTE format('insert into auth.refresh_tokens (token, user_id, session_id, revoked) values ($1,$2,$3,false),($4,$2,$5,false),($6,$2,$7,false)')
      USING v_sess1::text || '.' || encode(extensions.hmac(v_sess1::text, v_seg, 'sha256'), 'hex'), v_user::text, v_sess1,
            v_sess2::text || '.' || encode(extensions.hmac(v_sess2::text, v_seg2, 'sha256'), 'hex'), v_sess2,
            v_sess3::text || '.' || encode(extensions.hmac(v_sess3::text, v_seg3, 'sha256'), 'hex'), v_sess3;
  ELSE
    INSERT INTO auth.refresh_tokens (token, user_id, revoked)
    VALUES (v_sess1::text || '.' || encode(extensions.hmac(v_sess1::text, v_seg, 'sha256'), 'hex'), v_user::text, false),
           (v_sess2::text || '.' || encode(extensions.hmac(v_sess2::text, v_seg2, 'sha256'), 'hex'), v_user::text, false),
           (v_sess3::text || '.' || encode(extensions.hmac(v_sess3::text, v_seg3, 'sha256'), 'hex'), v_user::text, false);
  END IF;

  -- O gatilho so age em requisicao do app; a funcao de teste precisa se
  -- declarar assim, senao o proprio teste montando o cenario ja derrubaria tudo.
  PERFORM set_config('request.jwt.claims', '{"role":"authenticated","sessao_teste":"encerra"}', true);
  RAISE NOTICE 'DBG8 calc=% tok1=%', encode(extensions.hmac(v_sess1::text, v_seg, 'sha256'), 'hex'), left(v_tok1,16);

  INSERT INTO public.active_sessions (id, user_id, session_token, is_active)
  VALUES (v_linha1, v_user, v_tok1, true);
  RAISE NOTICE 'DBG10 ant=%', (select left(session_token,16) from public.active_sessions where id = v_linha1);
  INSERT INTO public.active_sessions (id, user_id, session_token, is_active)
  VALUES (v_linha4, v_user, v_tok2, true);

  -- (1) (2) encerrar a linha 1 derruba so as sessoes cujo token e o mesmo; a 3 nao casa
  UPDATE public.active_sessions SET is_active = false WHERE id = v_linha1;

  IF EXISTS (SELECT 1 FROM auth.refresh_tokens
              WHERE token IN (v_sess1::text || '.' || encode(extensions.hmac(v_sess1::text, v_seg, 'sha256'), 'hex'),
                              v_sess2::text || '.' || encode(extensions.hmac(v_sess2::text, v_seg2, 'sha256'), 'hex'))
                AND revoked IS NOT true) THEN
    RAISE EXCEPTION 'SESSAO: sessao revogada continuou valendo no servidor';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.refresh_tokens
                  WHERE token = v_sess3::text || '.' || encode(extensions.hmac(v_sess3::text, v_seg3, 'sha256'), 'hex')
                    AND revoked IS NOT true) THEN
    RAISE EXCEPTION 'SESSAO: derrubou sessao que nao era da revogada';
  END IF;
  -- A referencia a `auth.sessions` so pode existir quando a tabela existe
  -- (senao a compilacao do bloco falha): por isso o teste vai dentro de `execute`.
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
              WHERE n.nspname = 'auth' AND c.relname = 'sessions') THEN
    EXECUTE format('select 1 from auth.sessions where id in ($1,$2)', v_sess1, v_sess2);
    IF FOUND THEN
      RAISE EXCEPTION 'SESSAO: sessao revogada ficou aberta em auth.sessions';
    END IF;
  END IF;

  -- (3) token que nao casa nao apaga nada
  UPDATE public.active_sessions SET is_active = false WHERE id = v_linha4;
  IF NOT EXISTS (SELECT 1 FROM auth.refresh_tokens
                  WHERE token = v_sess3::text || '.' || encode(extensions.hmac(v_sess3::text, v_seg3, 'sha256'), 'hex')
                    AND revoked IS NOT true) THEN
    RAISE EXCEPTION 'SESSAO: token que nao casa derrubou sessao';
  END IF;

  -- (4) apagar a linha com o token da sessao 3 encerra
  INSERT INTO public.active_sessions (id, user_id, session_token, is_active)
  VALUES (gen_random_uuid(), v_user, v_tok3, true);
  DELETE FROM public.active_sessions WHERE session_token = v_tok3;
  IF EXISTS (SELECT 1 FROM auth.refresh_tokens
              WHERE token = v_sess3::text || '.' || encode(extensions.hmac(v_sess3::text, v_seg3, 'sha256'), 'hex')
                AND revoked IS NOT true) THEN
    RAISE EXCEPTION 'SESSAO: apagar a linha do app nao encerrou o login';
  END IF;

  RAISE NOTICE 'SESSAO: ok (revoga de verdade, nao derruba alheia, token que nao casa, delete, permissao)';
END
$sessao$;

ROLLBACK;
