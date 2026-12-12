-- Remove de producao os registros criados pela ferramenta de teste de carga.
--
-- Origem: edge `global-load-test` (50 linhas por tabela, 4 tabelas) e o botao
-- "Criar Testes" da Central de Alertas. Medido em 2026-12-12:
--   call_sessions = 100 (agent_name 'Load Test Bot')
--   contacts      = 100 (name 'Load Test Contact')
--   deals         = 100 (name 'Load Test Deal')
--   audit_logs    = 100 (details->>'msg' = 'Global load test automated run')
--   call_sessions = 1   (caller_name 'Cliente Teste' e agent_name 'Agente Teste')
-- Todo o resto da base e dado de negocio e nao e tocado.
--
-- Assinaturas literais e exclusivas da ferramenta: nenhum registro real usa
-- esses nomes. As FKs de `deals`, `contacts` e `call_sessions` sao CASCADE ou
-- SET NULL, entao o delete nao deixa filho orfao.
-- Idempotente: sem os registros, cada DELETE afeta 0 linhas.

delete from public.deals
where name = 'Load Test Deal';

delete from public.contacts
where source = 'load_test' or name = 'Load Test Contact';

delete from public.call_sessions
where agent_name = 'Load Test Bot'
   or (caller_name = 'Cliente Teste' and agent_name = 'Agente Teste');

delete from public.audit_logs
where details->>'msg' = 'Global load test automated run';
