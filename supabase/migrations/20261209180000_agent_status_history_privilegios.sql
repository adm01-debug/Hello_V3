-- Hardening da tabela criada na etapa 296 (20261207190000_agent_status_history).
--
-- Medido em producao em 2026-12-09: `anon` e `authenticated` tinham TODOS os
-- privilegios de tabela (DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE,
-- UPDATE). O privilegio veio do default de quem criou a tabela, nao da
-- migration -- a 20261207190000 concede so SELECT para authenticated.
--
-- A unica policy e de SELECT ("Agentes veem o proprio historico, supervisores
-- todos"), entao RLS ja barrava leitura para anon e escrita para todo mundo. O
-- que sobra e superficie desnecessaria: grant aberto em tabela de auditoria e
-- TRUNCATE, que nao passa por RLS.
--
-- A tabela e escrita pelo gatilho registrar_mudanca_status_agente (SECURITY
-- DEFINER), que roda como o dono e nao depende de grant do usuario. Por isso o
-- acesso direto fica igual ao que a tabela declara:
--   authenticated: SELECT (a policy decide quais linhas)
--   service_role e o dono: tudo
revoke all on public.agent_status_history from anon;
revoke all on public.agent_status_history from authenticated;
grant select on public.agent_status_history to authenticated;

-- Ledger de producao: 6 registros `2099...` entraram em public.schema_migrations
-- por testes em banco descartavel (neg224, restore224, queue_health_watchdog x2,
-- webhook_inbox x2). Nao existe arquivo correspondente em supabase/migrations,
-- entao a fila do workflow os ignora; ficam so como ruido, sugerindo migrations
-- aplicadas que nunca existiram.
--
-- A tabela do ledger e criada pelo proprio workflow, nao por migration: num
-- banco vazio (`recriar`) ela nao existe, entao o DELETE e guardado.
do $$
begin
  if to_regclass('public.schema_migrations') is not null then
    delete from public.schema_migrations where version like '2099%';
  end if;
end $$;