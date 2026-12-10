SET client_min_messages TO warning;

-- Fecha os ultimos EXECUTE de `anon` em funcao da aplicacao no schema public.
--
-- Medido em producao (cfmlmcdyjuotqobjapng) em 2026-12-10, por pg_proc.proacl:
--   recalc_hold_time_from_events()  -> {=X/postgres,...}  (PUBLIC)
--   webhook_inbox_touch()           -> {=X/postgres,...}  (PUBLIC)
--   reorder_dialer_favorites(jsonb) -> {...,anon=X/postgres,...} (grant direto)
-- As tres sao funcoes de gatilho. O gatilho executa como dono da tabela, entao
-- quem dispara o INSERT/UPDATE/DELETE nao precisa de grant na funcao, e o
-- PostgREST nao expoe funcao de gatilho como RPC: o grant aberto so somava
-- superficie sem uso.
--
-- A 20261203230000 chegou a revogar de PUBLIC o reorder_dialer_favorites, mas
-- deixou o grant direto para `anon`; as duas de gatilho nunca foram revogadas.
-- O DEFAULT PRIVILEGES do banco continua {postgres=X, anon=X, authenticated=X,
-- service_role=X} em funcao no schema public, entao toda funcao nova nasce aberta
-- para `anon`: por isso o DEFAULT PRIVILEGES tambem e alterado aqui.
--
-- Idempotente: REVOKE de privilegio inexistente e no-op.
-- Reverter:
--   GRANT EXECUTE ON FUNCTION public.recalc_hold_time_from_events() TO PUBLIC, anon, authenticated;
--   GRANT EXECUTE ON FUNCTION public.webhook_inbox_touch() TO PUBLIC, anon, authenticated;
--   GRANT EXECUTE ON FUNCTION public.reorder_dialer_favorites(jsonb) TO anon;
--   ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon, authenticated, service_role;

revoke all on function public.recalc_hold_time_from_events() from public, anon, authenticated;
revoke all on function public.webhook_inbox_touch() from public, anon, authenticated;
revoke all on function public.reorder_dialer_favorites(jsonb) from public, anon, authenticated;

-- Chamada pela tela de favoritos do discador com sessao: authenticated precisa
-- continuar podendo executar. As de gatilho nao recebem grant para ninguem.
grant execute on function public.reorder_dialer_favorites(jsonb) to authenticated, service_role;

alter default privileges for role postgres in schema public revoke execute on functions from public, anon, authenticated, service_role;
alter default privileges for role postgres in schema public grant execute on functions to authenticated, service_role;