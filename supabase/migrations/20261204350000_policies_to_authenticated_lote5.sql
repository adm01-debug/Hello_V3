-- Etapa 146 (fechamento): policies de `public` que sobravam em {public}.
--
-- Medido em producao (cfmlmcdyjuotqobjapng) via pg_policies depois de 052/143/144/145:
-- 6 policies ainda em {public}, todas com predicado de usuario (`auth.uid()`), ou
-- seja: para `anon` o predicado sempre foi falso/nulo e restringi-las a
-- `authenticated` e neutro para ele.
--
--   saved_filters.Users can view own filters     (2024-12-31 nao declarou TO)
--   saved_filters.Users can insert own filters   (idem)
--   saved_filters.Users can update own filters   (idem)
--   saved_filters.Users can delete own filters   (idem)
--   entity_versions.Users can insert versions    (20261122183000 recria sem TO)
--   entity_versions.Users can view versions      (20261122183000 recria sem TO;
--                                                 predicado original e `true`)
--
-- A clausula TO muda; o predicado de cada policy e preservado exatamente como
-- esta no banco (lido de pg_get_expr), sem reescrever nada a mao.
--
-- Verificacao: supabase/tests/policies_to_authenticated_restante_rls_test.sql
-- (FALHA 1 = nenhuma policy de public com predicado de usuario avaliada por anon).

DO $$
DECLARE
  p record;
  v_lista text;
  v_qual text;
  v_check text;
BEGIN
  FOR p IN
    SELECT c.relname AS tabela, pol.polname AS nome, pol.polcmd AS cmd,
           pg_get_expr(pol.polqual, pol.polrelid) AS qual,
           pg_get_expr(pol.polwithcheck, pol.polrelid) AS check
      FROM pg_policy pol
      JOIN pg_class c ON c.oid = pol.polrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public'
       AND c.relname IN ('saved_filters', 'entity_versions')
       AND pol.polroles = ARRAY[0]::oid[]
  LOOP
    v_qual  := CASE WHEN p.qual  IS NULL THEN '' ELSE format(' USING (%s)', p.qual) END;
    v_check := CASE WHEN p.check IS NULL THEN '' ELSE format(' WITH CHECK (%s)', p.check) END;

    EXECUTE format('ALTER POLICY %I ON public.%I TO authenticated', p.nome, p.tabela);
    RAISE NOTICE 'etapa 146: %.% restringida a authenticated', p.tabela, p.nome;
    v_lista := concat_ws(', ', v_lista, p.tabela || '.' || p.nome);
  END LOOP;

  IF v_lista IS NULL THEN
    RAISE NOTICE 'etapa 146: nada a restringir (0 policy de public em {public} nessas tabelas)';
  END IF;

  -- Guarda: depois do ALTER nao pode sobrar policy dessas tabelas avaliada por anon.
  IF EXISTS (SELECT 1
               FROM pg_policy pol
               JOIN pg_class c ON c.oid = pol.polrelid
               JOIN pg_namespace n ON n.oid = c.relnamespace
              WHERE n.nspname = 'public'
                AND c.relname IN ('saved_filters', 'entity_versions')
                AND pol.polroles = ARRAY[0]::oid[]) THEN
    RAISE EXCEPTION 'etapa 146: ainda ha policy de saved_filters/entity_versions avaliada por public';
  END IF;
END $$;
