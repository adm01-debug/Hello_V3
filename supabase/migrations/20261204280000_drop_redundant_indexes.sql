-- Etapa 138 / achado A-110: dois indices exatamente redundantes.
--
-- Medido em producao em 2026-12-04 (`pg_indexes` + `pg_stat_user_indexes`):
--   audit_logs(user_id, created_at DESC) -> `idx_audit_user_timestamp`
--     (1033 usos) e `idx_audit_logs_user_date` (0 usos). Mesma definicao;
--     fica o mais antigo e mais usado.
--   meeting_summaries(call_session_id) -> UNIQUE `idx_meeting_summaries_session`
--     (75 usos) e btree simples `idx_meeting_summaries_call_session_id`
--     (0 usos). O UNIQUE ja atende toda leitura que o btree simples atenderia.
--
-- `idx_audit_failures` e parcial (`WHERE success = FALSE`) e NAO entra aqui.
DROP INDEX IF EXISTS public.idx_audit_logs_user_date;
DROP INDEX IF EXISTS public.idx_meeting_summaries_call_session_id;
