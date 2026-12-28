-- PLANO B da 20261227090000: so entra se a trava do registro nao ficar pronta antes de 0h15 de 28/12/2026.
--
-- Pausa a limpeza da noite, que ainda tira do contador de pedidos o que nao tem copia em outro lugar. Enquanto estiver
-- pausada, as medidas de tela com mais de 30 dias tambem deixam de sair; elas ocupam pouco e nao fazem falta.
--
-- Nada e apagado, a rotina nao e removida e nenhuma tabela muda. Idempotente. A 20261227090000 religa sozinha.
-- Volta: supabase/voltas/20261227_limpeza_diaria_pausada.sql.
do $pausa$
declare
  r record;
begin
  if to_regclass('cron.job') is null
     or to_regprocedure('cron.alter_job(bigint,text,text,text,text,boolean)') is null then
    return; -- banco sem pg_cron: nao ha o que pausar
  end if;
  for r in execute $q$ select jobid from cron.job where jobname = 'daily-cleanup-old-logs' and active $q$ loop
    perform cron.alter_job(r.jobid, active := false);
  end loop;
end
$pausa$;
