-- Guarda da 20261229120000: a copia diaria em arquivo (`data-lake-flush-daily`) fica desligada.
--
-- So le o catalogo: roda no banco descartavel e tambem na producao (scripts/ci/testes-em-producao.txt).
\set ON_ERROR_STOP on

do $teste$
declare
  v_ligados text;
begin
  if to_regclass('cron.job') is null then
    raise notice 'PULADO: banco sem pg_cron';
    return;
  end if;

  -- Aplicada: consta no registro, ou nenhum job com esse nome esta ativo.
  if not exists (select 1 from public.schema_migrations where version = '20261229120000')
     and exists (select 1 from cron.job where jobname = 'data-lake-flush-daily' and active) then
    raise notice 'PULADO: 20261229120000 ainda nao aplicada neste banco';
    return;
  end if;

  select string_agg(jobname, ', ') into v_ligados
    from cron.job
   where active
     and (jobname = 'data-lake-flush-daily'
          or command ~* 'data-lake-flush|export-data-lake');
  if v_ligados is not null then
    raise exception 'FALHA 1: copia em arquivo ainda ligada: %', v_ligados;
  end if;

  raise notice 'OK exportacao_diaria_parada: nenhuma rotina copiando chamadas para arquivo';
end
$teste$;
