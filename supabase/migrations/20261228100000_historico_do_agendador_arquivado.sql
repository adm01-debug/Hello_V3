-- O vigia do agendador para de apagar o historico: passa a mover para um arquivo compacto.
--
-- `check_cron_health()`, que roda de hora em hora, apagava de `cron.job_run_details` tudo com mais de 30 dias. Regra do
-- dono (27/12/2026): guardar tudo; se uma tabela pesar, mover para arquivo. Esta pesa: cerca de 4.100 linhas e 3 MB por
-- dia, 1 GB por ano. No arquivo, as execucoes iguais de um dia viram uma linha so, com a lista de horarios.
--
-- O que muda: dias inteiros com mais de 30 dias saem da tabela do pg_cron e entram em `public.agendador_historico`, no
-- mesmo comando: ou os dois acontecem, ou nenhum. A view `agendador_historico_linhas` devolve cada execucao como era.
-- O primeiro movimento so acontece em 20/01/2027, porque o historico comeca em 20/12/2026.
--
-- Nada e apagado. Idempotente. Volta: supabase/voltas/20261228_historico_do_agendador_arquivado.sql.

create table if not exists public.agendador_historico (
  id             bigint generated always as identity primary key,
  dia            date not null,
  jobid          bigint,
  database       text,
  username       text,
  command        text,
  status         text,
  return_message text,
  quantidade     integer not null,
  runids         bigint[] not null,
  pids           integer[] not null,
  inicios        timestamptz[] not null,
  fins           timestamptz[] not null,
  arquivado_em   timestamptz not null default now(),
  constraint agendador_historico_listas_iguais check (
    quantidade > 0 and cardinality(runids) = quantidade and cardinality(pids) = quantidade
    and cardinality(inicios) = quantidade and cardinality(fins) = quantidade)
);
create index if not exists idx_agendador_historico_dia on public.agendador_historico (dia, jobid);
comment on table public.agendador_historico is
  'Execucoes antigas do pg_cron. Uma linha por dia, rotina e resultado; as listas guardam cada execucao, na mesma ordem.';

-- Interna, como schema_migrations: RLS sem policy e leitura so do servidor.
alter table public.agendador_historico enable row level security;
revoke all on public.agendador_historico from public, anon, authenticated, service_role;
grant select on public.agendador_historico to service_role;

drop trigger if exists registro_nao_apaga on public.agendador_historico;
create trigger registro_nao_apaga before delete or update on public.agendador_historico
  for each row execute function public.registro_recusa_apagar();
drop trigger if exists registro_nao_trunca on public.agendador_historico;
create trigger registro_nao_trunca before truncate on public.agendador_historico
  for each statement execute function public.registro_recusa_apagar();
alter table public.agendador_historico enable always trigger registro_nao_apaga;
alter table public.agendador_historico enable always trigger registro_nao_trunca;

create or replace view public.agendador_historico_linhas with (security_invoker = true) as
  select h.jobid, e.runid, e.job_pid, h.database, h.username, h.command, h.status, h.return_message, e.start_time, e.end_time
    from public.agendador_historico h
   cross join lateral unnest(h.runids, h.pids, h.inicios, h.fins) as e(runid, job_pid, start_time, end_time);
comment on view public.agendador_historico_linhas is 'O arquivo do agendador no formato de cron.job_run_details.';
revoke all on public.agendador_historico_linhas from public, anon, authenticated, service_role;
grant select on public.agendador_historico_linhas to service_role;

-- Move os dias inteiros com mais de 30 dias e devolve quantas execucoes moveu.
create or replace function public.agendador_arquivar()
returns bigint
language sql
security definer
set search_path = ''
as $fn$
  with sairam as (
    delete from cron.job_run_details
     where start_time < date_trunc('day', now() - interval '30 days', 'UTC')
    returning jobid, runid, job_pid, database, username, command, status, return_message, start_time, end_time
  ), entraram as (
    insert into public.agendador_historico (dia, jobid, database, username, command, status, return_message,
                                            quantidade, runids, pids, inicios, fins)
    select (s.start_time at time zone 'UTC')::date, s.jobid, s.database, s.username, s.command, s.status, s.return_message,
           count(*), array_agg(s.runid order by s.runid), array_agg(s.job_pid order by s.runid),
           array_agg(s.start_time order by s.runid), array_agg(s.end_time order by s.runid)
      from sairam s
     group by 1, 2, 3, 4, 5, 6, 7
    returning quantidade
  )
  select coalesce(sum(quantidade), 0)::bigint from entraram;
$fn$;
comment on function public.agendador_arquivar() is 'Move o historico antigo do pg_cron para public.agendador_historico.';
revoke all on function public.agendador_arquivar() from public, anon, authenticated, service_role;

-- Igual a 20261126170000, trocando so o trecho que apagava.
CREATE OR REPLACE FUNCTION public.check_cron_health()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, cron
AS $$
DECLARE
  v_row record;
  v_admin record;
  v_jobs integer := 0;
  v_notified integer := 0;
  v_arquivadas bigint; -- nulo = não arquivou por erro
  v_detalhe text;
BEGIN
  FOR v_row IN
    SELECT * FROM public.cron_health_rows() WHERE state IN ('falhando', 'parado', 'nunca_executou')
  LOOP
    v_jobs := v_jobs + 1;

    -- Um alerta a cada 6 horas por job: o vigia roda de hora em hora e não pode
    -- transformar uma falha persistente em 24 notificações por dia. "Nunca executou"
    -- é sinal mais fraco (job recém-criado cai aqui), então espera 24 horas.
    CONTINUE WHEN EXISTS (
      SELECT 1 FROM public.notifications
      WHERE source_type = 'cron_health'
        AND source_id = v_row.jobname
        AND created_at > now() - CASE
          WHEN v_row.state = 'nunca_executou' THEN interval '24 hours'
          ELSE interval '6 hours'
        END
    );

    v_detalhe := CASE v_row.state
      WHEN 'falhando' THEN
        'A última execução falhou (' || COALESCE(v_row.last_status, 'sem status') || ')' ||
        CASE WHEN v_row.failures_24h > 0
          THEN ' — ' || v_row.failures_24h || ' de ' || v_row.runs_24h || ' execuções falharam nas últimas 24h.'
          ELSE '.' END
      WHEN 'parado' THEN
        'Nenhuma execução há ' || COALESCE(v_row.hours_since_last::text, '?') ||
        ' horas, com cadência esperada de ' || COALESCE(v_row.expected_every_minutes::text, '?') || ' minutos.'
      ELSE
        'O job está agendado (' || v_row.schedule || ') mas nunca executou.'
    END;

    FOR v_admin IN
      SELECT DISTINCT u.id
      FROM (
        SELECT ur.user_id AS id
        FROM public.user_roles ur
        WHERE ur.role = 'admin' AND COALESCE(ur.is_active, true)
        UNION
        SELECT p.id FROM public.user_profiles p WHERE p.role = 'admin'
      ) u
    LOOP
      BEGIN
        INSERT INTO public.notifications (
          user_id, title, message, type, category, severity,
          action_url, action_label, source_type, source_id, metadata
        ) VALUES (
          v_admin.id,
          'Cron "' || v_row.jobname || '" ' || CASE v_row.state
            WHEN 'falhando' THEN 'está falhando'
            WHEN 'parado' THEN 'parou de rodar'
            ELSE 'nunca executou' END,
          v_detalhe,
          'warning',
          'system',
          'warning',
          '/admin/database-health',
          'Ver saúde do banco',
          'cron_health',
          v_row.jobname,
          jsonb_build_object(
            'jobname', v_row.jobname,
            'state', v_row.state,
            'schedule', v_row.schedule,
            'last_status', v_row.last_status,
            'last_start', v_row.last_start,
            'hours_since_last', v_row.hours_since_last,
            'expected_every_minutes', v_row.expected_every_minutes,
            'runs_24h', v_row.runs_24h,
            'failures_24h', v_row.failures_24h,
            'detected_at', now()
          )
        );
        v_notified := v_notified + 1;
      EXCEPTION WHEN OTHERS THEN NULL;
      END;
    END LOOP;
  END LOOP;

  -- Histórico com mais de 30 dias: vai para o arquivo, nunca some. Falha aqui não pode calar os avisos acima.
  BEGIN
    v_arquivadas := public.agendador_arquivar();
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'histórico do agendador não arquivado: %', SQLERRM;
  END;

  RETURN jsonb_build_object(
    'jobs_com_problema', v_jobs,
    'notificacoes', v_notified,
    'linhas_arquivadas', v_arquivadas,
    'ran_at', now()
  );
END;
$$;
REVOKE ALL ON FUNCTION public.check_cron_health() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_cron_health() TO service_role;
