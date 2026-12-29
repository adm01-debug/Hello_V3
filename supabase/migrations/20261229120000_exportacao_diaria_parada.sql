-- Pausa a rotina diaria `data-lake-flush-daily`, que gerava copia de chamadas, resumos e negocios em arquivo.
--
-- Regra do dono: nenhuma informacao sai do sistema, e nao ha exportacao nova. Nenhum outro sistema le esses arquivos.
--
-- A rotina nao e removida, e nada e apagado: o registro das rodadas e os arquivos antigos ficam. Idempotente.
-- Volta: supabase/voltas/20261229_exportacao_diaria_parada.sql.
do $pausa$
declare
  r record;
begin
  if to_regclass('cron.job') is null
     or to_regprocedure('cron.alter_job(bigint,text,text,text,text,boolean)') is null then
    return; -- banco sem pg_cron: nao ha o que pausar
  end if;
  for r in execute $q$ select jobid from cron.job where jobname = 'data-lake-flush-daily' and active $q$ loop
    perform cron.alter_job(r.jobid, active := false);
  end loop;
end
$pausa$;
