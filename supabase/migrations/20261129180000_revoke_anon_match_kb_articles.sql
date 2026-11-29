-- Etapa 146 (achado novo) — a sonda revoke_anon_role_helpers_rls_test acusou 191
-- funcoes de public executaveis por anon (esperado <= 190, eram 198 depois da
-- migration 20261127200000).
--
-- A funcao orfa e public.match_kb_articles(extensions.vector, double precision,
-- integer, uuid): nasceu na migration de 2026-05-07 sem REVOKE, e quando o
-- schema extensions entrou no search_path ela passou a ter assinatura propria
-- com o GRANT padrao de PUBLIC — anon a executa hoje.
--
-- Impacto de manter aberta: a funcao e SECURITY INVOKER e le public.kb_articles
-- direto, sem checar papel. Com anon executando, um visitante nao logado pode
-- varrer os artigos (inclusive nao publicados, se algum filtro futuro afrouxar)
-- enviando embeddings arbitrarios. Nenhum consumidor precisa disso: o unico
-- chamador e src/hooks/useKnowledgeBase.ts:74, sempre em tela autenticada, e
-- ha fallback para busca por palavra-chave quando a RPC e recusada.
--
-- Idempotente: REVOKE em funcao ja revogada nao faz nada.
-- Reverter: GRANT EXECUTE ON FUNCTION public.match_kb_articles(extensions.vector, double precision, integer, uuid) TO anon;

DO $$
DECLARE
  v_sig regprocedure;
  v_n int;
BEGIN
  SELECT p.oid::regprocedure INTO v_sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public' AND p.proname = 'match_kb_articles'
   ORDER BY p.oid
   LIMIT 1;

  IF v_sig IS NULL THEN
    RAISE NOTICE 'match_kb_articles ausente: nada a revogar';
    RETURN;
  END IF;

  EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', v_sig);
  EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', v_sig);

  SELECT count(*) INTO v_n
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public' AND has_function_privilege('anon', p.oid, 'EXECUTE');
  RAISE NOTICE 'anon executa % funcoes de public depois da revogacao', v_n;
END $$;
