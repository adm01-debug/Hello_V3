-- Etapas 143/144 (A-089) — as policies que o gate `policies_to_authenticated_restante_rls_test.sql`
-- ainda encontrava avaliadas por `anon`/`public`.
--
-- Medido no run 47467799541 (2026-12-05) contra producao:
--   entity_versions."Users can insert versions"
--   saved_filters."Users can delete own filters" / "... insert own filters" /
--                 "... update own filters" / "... view own filters"
--
-- Todas usam `auth.uid() = user_id` (ou o equivalente), predicado que so pode ser verdadeiro para
-- usuario autenticado: deixa-las em `public` obriga o planejador a avalia-las em toda requisicao
-- anonima. Passam a ser declaradas explicitamente para `authenticated`.
-- A logica de acesso nao muda: o predicado e preservado palavra por palavra e `anon` continuaria
-- sem passar por ele.

DO $$
DECLARE
  r record;
  v_novo text;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname, cmd, permissive, qual, with_check
      FROM pg_policies
     WHERE schemaname = 'public'
       AND (tablename, policyname) IN (
             ('entity_versions','Users can insert versions'),
             ('saved_filters','Users can delete own filters'),
             ('saved_filters','Users can insert own filters'),
             ('saved_filters','Users can update own filters'),
             ('saved_filters','Users can view own filters'))
       AND ('public' = ANY (roles) OR 'anon' = ANY (roles))
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.policyname, r.tablename);

    v_novo := format('CREATE POLICY %I ON public.%I AS %s FOR %s TO authenticated',
                     r.policyname, r.tablename,
                     CASE WHEN r.permissive = 'PERMISSIVE' THEN 'PERMISSIVE' ELSE 'RESTRICTIVE' END,
                     r.cmd);

    IF r.qual IS NOT NULL THEN
      v_novo := v_novo || format(' USING (%s)', r.qual);
    END IF;
    IF r.with_check IS NOT NULL THEN
      v_novo := v_novo || format(' WITH CHECK (%s)', r.with_check);
    END IF;

    EXECUTE v_novo;
    RAISE NOTICE 'recriada para authenticated: %.%', r.tablename, r.policyname;
  END LOOP;
END $$;
