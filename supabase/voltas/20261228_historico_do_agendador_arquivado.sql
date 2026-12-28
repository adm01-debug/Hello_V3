-- Volta de 20261228100000_historico_do_agendador_arquivado.sql: o vigia para de mover o historico.
--
-- NAO e migration e nenhum workflow roda este arquivo. A volta nao religa o que apagava: o historico so passa a ficar todo
-- em cron.job_run_details. O que ja foi arquivado continua em public.agendador_historico.
create or replace function public.agendador_arquivar() returns bigint language sql security definer set search_path = ''
as $fn$ select 0::bigint $fn$;
