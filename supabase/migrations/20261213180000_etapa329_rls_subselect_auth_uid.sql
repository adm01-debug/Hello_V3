-- Etapa 329 (achado A-377) — E2 do docs/audits/pendencias-2026-07.md.
--
-- O advisor `performance` do Supabase lista 11 policies que reavaliam `auth.uid()`
-- linha por linha (`auth_rls_initplan`): ai_call_triage (3), user_preferences (3),
-- crm_sync_queue (2), entity_versions (1), queue_skill_requirements (1) e
-- retencao_execucoes (1). Medido em producao em 2026-12-13.
--
-- A troca e mecanica e nao muda regra de negocio: `auth.uid()` vira
-- `(select auth.uid())`, que o planejador avalia uma vez por consulta (InitPlan)
-- em vez de uma vez por linha. Por isso `alter policy` e nao `drop` + `create`:
-- nome, comando e papeis (`authenticated`) ficam exatamente como estao -- um
-- `create policy` sem `to authenticated` abriria a policy para PUBLIC.
--
-- Fora do escopo de proposito: as policies duplicadas que o mesmo advisor lista
-- em `multiple_permissive_policies` (167 no total, duas delas em entity_versions)
-- continuam como estao; remover duplicata e decisao de produto, nao de performance.

begin;

-- ai_call_triage
alter policy "Analista grava a propria triagem" on public.ai_call_triage
  with check (created_by = (select auth.uid()));

alter policy "Analista le a propria triagem e gestao le todas" on public.ai_call_triage
  using (created_by = (select auth.uid()) or is_admin_or_supervisor());

alter policy "Analista atualiza a propria triagem" on public.ai_call_triage
  using (created_by = (select auth.uid()))
  with check (created_by = (select auth.uid()));

-- user_preferences
alter policy "Users can view own preferences" on public.user_preferences
  using ((select auth.uid()) = user_id);

alter policy "Users can insert own preferences" on public.user_preferences
  with check ((select auth.uid()) = user_id);

alter policy "Users can update own preferences" on public.user_preferences
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- crm_sync_queue
alter policy "Agente enfileira a propria acao" on public.crm_sync_queue
  with check (requested_by = (select auth.uid()));

alter policy "Agente le a propria acao" on public.crm_sync_queue
  using (requested_by = (select auth.uid()));

-- entity_versions
--
-- Medido em producao (2026-12-13): esta tabela esta com QUATRO policies porque
-- as de 20261122183000 nao foram aplicadas em producao - so no repositorio. O
-- par antigo ("Users can * versions") continua permissivo (`using (true)` para
-- leitura e `changed_by IS NULL` aceito na escrita) em cima do par correto
-- ("Authenticated can * versions", `changed_by = auth.uid()`). Como policies do
-- mesmo comando se somam, quem le/grava hoje usa o criterio antigo. O par antigo
-- some aqui, e a tabela fica so com as duas restritivas - que ja usam subselect.
--
-- A tabela tem 0 linhas e nenhum consumidor em src/ ou supabase/functions/ (so o
-- tipo gerado), entao tirar a policy nao derruba tela. `drop policy if exists`
-- porque em banco que nasce da fila do repositorio essas policies ja nao existem.
drop policy if exists "Users can view versions" on public.entity_versions;
drop policy if exists "Users can insert versions" on public.entity_versions;

-- queue_skill_requirements
--
-- A policy correta e a de 20261213130000 (`auth.uid() is not null`). A de
-- 20260417124027 (`using (true)` para authenticated) ainda existe em producao
-- porque aquela migration recriou a tabela sem passar por ela; com as duas, a
-- leitura vale `true` e o subselect nao economiza nada. A permissiva sai.
drop policy if exists "Users can view queue requirements" on public.queue_skill_requirements;

alter policy "Authenticated view queue requirements" on public.queue_skill_requirements
  using ((select auth.uid()) is not null);

-- retencao_execucoes
alter policy "Admin le execucoes de retencao" on public.retencao_execucoes
  using (exists (
    select 1 from public.user_roles ur
     where ur.user_id = (select auth.uid()) and ur.role = 'admin'::public.app_role
  ));

commit;
