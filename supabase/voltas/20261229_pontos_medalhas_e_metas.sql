-- Volta de 20261229110000_pontos_medalhas_e_metas.sql.
--
-- NAO e migration e nenhum workflow roda este arquivo: e para uma emergencia, com decisao do dono.
-- As colunas novas ficam: guardam o que ja foi somado e nao atrapalham ninguem.
begin;
drop policy if exists so_gestor_direto_insert on public.agent_badges;
drop policy if exists so_gestor_direto_update on public.agent_badges;
drop policy if exists so_gestor_direto_delete on public.agent_badges;
drop policy if exists so_gestor_direto_insert on public.agent_goals;
drop policy if exists so_gestor_direto_update on public.agent_goals;
drop policy if exists so_gestor_direto_delete on public.agent_goals;
drop trigger if exists medalha_calcula_pontos on public.agent_badges;
drop trigger if exists medalha_soma_pontos on public.agent_badges;
drop trigger if exists zz_preenche_atendente_ref on public.agent_goals;
-- As mesmas permissoes de tabela de 29/12/2026; quem decide continua sendo a regra de acesso.
grant update, truncate on public.agent_badges to anon, authenticated;
grant insert, update, delete, truncate on public.agent_weekly_stats to anon, authenticated;
grant execute on function public.increment_weekly_stats(uuid, date, integer, integer, integer, integer, numeric, numeric) to authenticated;
drop function if exists public.medalha_pontos();
drop function if exists public.gravacao_equipe_direta();
commit;
