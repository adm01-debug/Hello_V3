-- Regra do dono (14 e 15/12/2026): nenhuma informacao e apagada do sistema.
--
-- 1) daily-cleanup-old-logs (15 3 * * *) chama public.cleanup_old_logs(), que apaga
--    audit_logs com mais de 90 dias toda noite. A funcao e recriada sem essa linha;
--    performance_metrics, rate_limit_logs e call_quality_metrics seguem iguais e a
--    rotina continua na agenda. Assinatura, SECURITY DEFINER, search_path e
--    permissoes (so postgres e service_role) sao as de producao.
--
-- 2) cleanup-recordings-daily (45 3 * * *) chama a edge cleanup-recordings, que apaga
--    a gravacao de ligacao com cliente (arquivo e registro) apos 180 dias. Sai da
--    agenda; a edge e o segredo do agendamento ficam como estao. Producao tem 0
--    gravacoes hoje: nada foi perdido por ela.
--
-- Nenhuma funcao e removida e nenhuma linha e tocada.
--
-- Rollback:
--   1) CREATE OR REPLACE da funcao com a primeira linha de volta:
--      DELETE FROM public.audit_logs WHERE created_at < now() - interval '90 days';
--   2) reexecutar o bloco cron.schedule('cleanup-recordings-daily', ...) da migration
--      20261205160000_jobs_sem_host_literal_restantes.sql.

CREATE OR REPLACE FUNCTION public.cleanup_old_logs()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- audit_logs NAO entra: auditoria e guardada para sempre (regra do dono).
  DELETE FROM public.performance_metrics WHERE created_at < now() - interval '30 days';
  DELETE FROM public.rate_limit_logs WHERE created_at < now() - interval '7 days';
  DELETE FROM public.call_quality_metrics WHERE created_at < now() - interval '90 days';
END;
$function$;

REVOKE ALL ON FUNCTION public.cleanup_old_logs() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_old_logs() TO service_role;

DO $agenda$
BEGIN
  -- Replay em banco sem pg_cron: nao ha agenda para limpar.
  IF to_regclass('cron.job') IS NULL THEN
    RAISE NOTICE 'pg_cron ausente, nada a desagendar';
    RETURN;
  END IF;

  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'cleanup-recordings-daily') THEN
    PERFORM cron.unschedule('cleanup-recordings-daily');
    RAISE NOTICE 'cron: desagendado cleanup-recordings-daily';
  ELSE
    RAISE NOTICE 'cron: cleanup-recordings-daily ja ausente';
  END IF;
END
$agenda$;
