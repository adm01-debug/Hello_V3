-- Fecha o ultimo SECURITY DEFINER que `anon` ainda podia executar em public.
--
-- Medido em producao em 2026-12-09, por has_function_privilege('anon', ...):
--   public.registrar_mudanca_status_agente() -> EXECUTE = true
-- ACL lido em pg_proc.proacl:
--   {=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}
-- O `=X` (PUBLIC) e o que concede a `anon`. A 20261207233000 revogou os DEFINER
-- "restantes" que a sonda dela enumerava; esta funcao nasceu na 20261207190000
-- e nao entrou naquela lista, e a 20261209180000 tratou apenas da tabela.
--
-- A funcao e de gatilho (RETURNS TRIGGER, usada por trg_agents_status_history):
-- o gatilho roda como dono da tabela, entao quem dispara o UPDATE nao precisa de
-- grant na funcao, e o PostgREST nao expoe funcao de gatilho como RPC. O grant
-- aberto so somava superficie sem uso — e e o unico caso que restou em public.
--
-- Idempotente: REVOKE de privilegio inexistente e no-op.
-- Reverter: GRANT EXECUTE ON FUNCTION public.registrar_mudanca_status_agente() TO PUBLIC, anon, authenticated;
revoke all on function public.registrar_mudanca_status_agente() from public, anon, authenticated;
grant execute on function public.registrar_mudanca_status_agente() to service_role;
