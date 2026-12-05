-- Etapa 138 (A-110): dois pares de indices com definicao identica.
-- Medido em 2026-12-04 via pg_indexes + pg_stat_user_indexes:
--   audit_logs(user_id, created_at DESC): idx_audit_user_timestamp (987 scans)
--     e idx_audit_logs_user_date (0 scans) - mesma indexdef.
--   meeting_summaries(call_session_id): idx_meeting_summaries_session UNIQUE
--     (72 scans) e idx_meeting_summaries_call_session_id btree comum (0 scans).
-- Mantemos o mais usado de cada par.
-- NAO remover idx_audit_failures: e parcial (WHERE success = FALSE).
DROP INDEX IF EXISTS public.idx_audit_logs_user_date;
DROP INDEX IF EXISTS public.idx_meeting_summaries_call_session_id;

-- idx_audit_user_timestamp pode nao existir em banco cujo bootstrap abortou
-- antes da etapa 241; COMMENT em objeto ausente abortaria o arquivo inteiro.
DO $$
BEGIN
  IF to_regclass('public.idx_audit_user_timestamp') IS NOT NULL THEN
    COMMENT ON INDEX public.idx_audit_user_timestamp IS
      'Etapa 138: par de (user_id, created_at DESC) em audit_logs; substitui idx_audit_logs_user_date, removido por ser identico e sem uso.';
  END IF;
END $$;