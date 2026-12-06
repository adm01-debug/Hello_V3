-- Etapas 143/144 -- as 6 policies que o criterio da 20261127180000 deixou passar.
--
-- Causa do que aconteceu: o criterio daquela migration exigia o predicado como
-- `auth.uid()`. O banco de producao foi higienizado por fora (o linter do
-- Supabase reescreve o predicado como `( SELECT auth.uid() AS uid)`), entao a
-- 20261127180000/20261127190000 rodaram sem achar essas policies e elas seguem
-- avaliadas por `anon`. Descoberto pelo run de PR 47421846797, que reprovou em
-- `supabase/tests/policies_to_authenticated_restante_rls_test.sql` FALHA 1.
--
-- Alvo exato (medido no catalogo antes de escrever isto):
--   entity_versions.Users can view versions   SELECT  qual = true
--   entity_versions.Users can insert versions INSERT  with check auth.uid() = changed_by OR changed_by IS NULL
--   saved_filters.Users can view own filters   SELECT  qual auth.uid() = user_id
--   saved_filters.Users can insert own filters INSERT  with check auth.uid() = user_id
--   saved_filters.Users can update own filters UPDATE  qual/with check auth.uid() = user_id
--   saved_filters.Users can delete own filters DELETE  qual auth.uid() = user_id
--
-- Neutro para `anon`: todo predicado aqui e de usuario (auth.uid()); para anon
-- ele sempre foi falso/nulo, entao "Users can view versions" (using true) e a
-- excecao -- ver a nota abaixo.
--
-- "Users can view versions" (USING true) e leitura publica de historico. A
-- tabela paralela `Authenticated can view versions` (USING auth.uid() IS NOT
-- NULL) ja existe no banco, criada por fora com o mesmo proposito -- ou seja, a
-- intencao registrada e historico so para usuario logado. Por isso ela tambem e
-- restringida; nao ha policy publica por desenho.
--
-- Reversao: `alter policy <nome> on public.<tabela> to public;` nas seis.

-- entity_versions: a 20261122183000 substituiu estas duas por "Authenticated can
-- view/insert versions" ja com TO authenticated, entao num banco criado do zero
-- elas nao existem e o ALTER abortava a fila. Guarda pelo catalogo: altera se
-- existir, e no-op se nao.
do $$
declare pol record;
begin
  for pol in
    select polname from pg_policy
     where polrelid = 'public.entity_versions'::regclass
       and polname in ('Users can view versions', 'Users can insert versions')
  loop
    execute format('alter policy %I on public.entity_versions to authenticated', pol.polname);
  end loop;
end $$;

alter policy "Users can view own filters" on public.saved_filters to authenticated;
alter policy "Users can insert own filters" on public.saved_filters to authenticated;
alter policy "Users can update own filters" on public.saved_filters to authenticated;
alter policy "Users can delete own filters" on public.saved_filters to authenticated;
