-- Guarda da 20261227113000: nenhuma rotina de limpeza ligada, e ninguem chama a limpeza manual.
--
-- So le o catalogo: roda no banco descartavel e tambem na producao (scripts/ci/testes-em-producao.txt).
\set ON_ERROR_STOP on

do $teste$
declare
  v_ligadas text;
begin
  -- Aplicada: consta no registro, ou a permissao que ela tira ja saiu.
  if not exists (select 1 from public.schema_migrations where version = '20261227113000')
     and has_function_privilege('service_role', 'public.cleanup_old_logs()', 'execute') then
    raise notice 'PULADO: 20261227113000 ainda nao aplicada neste banco';
    return;
  end if;
  if has_function_privilege('anon', 'public.cleanup_old_logs()', 'execute')
     or has_function_privilege('authenticated', 'public.cleanup_old_logs()', 'execute')
     or has_function_privilege('service_role', 'public.cleanup_old_logs()', 'execute') then
    raise exception 'FALHA 1: a limpeza manual ainda pode ser chamada';
  end if;
  if to_regclass('cron.job') is not null then
    execute $q$ select string_agg(jobname, ', ') from cron.job where active
        and (jobname in ('retencao_logs_diaria', 'retencao-logs-diaria', 'daily-cleanup-old-logs', 'purge-webhook-inbox', 'cleanup-lock-conflicts-weekly')
             or command ~* 'purgar_logs_por_classe|purgar_cron_job_run_details|cleanup_old_') $q$ into v_ligadas;
    if v_ligadas is not null then
      raise exception 'FALHA 2: rotina de limpeza ligada: %', v_ligadas;
    end if;
  end if;
  raise notice 'OK retencao_parada: nenhuma limpeza ligada nem chamada pela tela';
end
$teste$;
