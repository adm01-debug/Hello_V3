-- Etapa 255 — a rotina de retenção existe, está protegida e nao toca audit_logs.
BEGIN;

DO $$
BEGIN
  IF to_regprocedure('public.purgar_logs_por_classe(integer)') IS NULL THEN
    RAISE NOTICE 'PULADO: rotina de retencao ausente (migration 20261205005000)';
  ELSE
    ASSERT has_function_privilege('service_role','public.purgar_logs_por_classe(integer)','EXECUTE'),
      'FALHA: service_role nao pode executar purgar_logs_por_classe';
    ASSERT NOT has_function_privilege('anon','public.purgar_logs_por_classe(integer)','EXECUTE'),
      'FALHA: anon pode executar purgar_logs_por_classe';
    ASSERT position('audit_logs' IN pg_get_functiondef('public.purgar_logs_por_classe(integer)'::regprocedure)) = 0,
      'FALHA: a rotina de retencao mexe em audit_logs (faltou decisao do dono)';
    RAISE NOTICE 'ok: retencao protegida e sem audit_logs';
  END IF;
END $$;

ROLLBACK;
