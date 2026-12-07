-- Gate da etapa 238: as duas agregacoes que substituiram as listagens de
-- 5.000 linhas (agent_quality_ranking e security_alert_sources).
--   1) SECURITY DEFINER com search_path fixo e EXECUTE negado a PUBLIC/anon
--   2) admin enxerga a agregacao certa (contagem, MOS, % de SLA, alertas)
--   3) a janela p_since e respeitada
--   4) origens distintas: deduplica, ignora nulo e categoria diferente
--   5) agente comum recebe 42501 nas duas
-- psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f <este arquivo>

\set ON_ERROR_STOP on
begin;

do $$
declare
  v_secdef boolean;
  v_cfg text[];
begin
  select p.prosecdef, p.proconfig into v_secdef, v_cfg
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'agent_quality_ranking';
  if v_secdef is null then
    raise exception 'public.agent_quality_ranking(timestamptz) nao existe';
  end if;
  if not v_secdef then
    raise exception 'agent_quality_ranking nao e SECURITY DEFINER';
  end if;
  if v_cfg is null or not exists (select 1 from unnest(v_cfg) c where c like 'search_path=%') then
    raise exception 'agent_quality_ranking sem SET search_path fixo';
  end if;

  select p.prosecdef, p.proconfig into v_secdef, v_cfg
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'security_alert_sources';
  if v_secdef is null then
    raise exception 'public.security_alert_sources(timestamptz) nao existe';
  end if;
  if not v_secdef then
    raise exception 'security_alert_sources nao e SECURITY DEFINER';
  end if;
  if v_cfg is null or not exists (select 1 from unnest(v_cfg) c where c like 'search_path=%') then
    raise exception 'security_alert_sources sem SET search_path fixo';
  end if;

  if has_function_privilege('anon', 'public.agent_quality_ranking(timestamptz)', 'EXECUTE') then
    raise exception 'anon ainda executa agent_quality_ranking';
  end if;
  if has_function_privilege('anon', 'public.security_alert_sources(timestamptz)', 'EXECUTE') then
    raise exception 'anon ainda executa security_alert_sources';
  end if;
  if not has_function_privilege('authenticated', 'public.agent_quality_ranking(timestamptz)', 'EXECUTE') then
    raise exception 'authenticated sem EXECUTE em agent_quality_ranking';
  end if;
  if not has_function_privilege('authenticated', 'public.security_alert_sources(timestamptz)', 'EXECUTE') then
    raise exception 'authenticated sem EXECUTE em security_alert_sources';
  end if;
  raise notice '1/5 ok: SECURITY DEFINER, search_path fixo, anon barrado';
end $$;

-- \gset aborta o psql ("no rows returned") quando a consulta devolve zero
-- linhas, mesmo que o \if seguinte trate o caso. Num banco criado do zero a
-- fixture pode nao ter admin (user_profiles/user_roles nascem no meio da fila),
-- entao a variavel e preenchida vazia antes: o \if :{?admin_id} continua
-- pulando o teste sem derrubar o job.
select coalesce((select ur.user_id::text
                   from public.user_roles ur
                  where ur.role = 'admin'
                    and coalesce(ur.is_active, true)
                    and (ur.expires_at is null or ur.expires_at > now())
                  limit 1), '') as admin_id \gset

select coalesce((select up.id::text
                   from public.user_profiles up
                  where not exists (
                    select 1 from public.user_roles ur
                     where ur.user_id = up.id
                       and ur.role in ('admin', 'supervisor')
                       and coalesce(ur.is_active, true)
                       and (ur.expires_at is null or ur.expires_at > now()))
                  order by up.id
                  limit 1), '') as agente_id \gset

\if :{?admin_id}
\else
  \echo 'PULADO: nao ha admin ativo em user_roles'
  rollback;
  \quit
\endif

\if :{?agente_id}
\else
  \echo 'PULADO: nao ha usuario sem papel admin/supervisor em user_profiles'
  rollback;
  \quit
\endif

select set_config('request.jwt.claims', json_build_object('sub', :'admin_id')::text, true);
select set_config('teste.admin', :'admin_id', true);
set local role authenticated;

select gen_random_uuid() as sufixo \gset
select set_config('teste.chave', :'sufixo', true);
select now() - interval '2 days' as corte \gset
select set_config('teste.corte', :'corte', true);

-- 2/3: dados de duas janelas. agente A: 2 chamadas boas + 1 ruim, 1 alerta;
-- agente B: 1 chamada boa. Fora da janela: 1 chamada + 3 alertas do agente C.
do $$
declare
  v_chave text := current_setting('teste.chave');
  v_a text := 'Agente A-' || v_chave;
  v_b text := 'Agente B-' || v_chave;
  v_c text := 'Agente C-' || v_chave;
begin
  insert into public.call_quality_metrics (agent_name, mos_avg, quality_label, created_at) values
    (v_a, 4.0, 'good',      now() - interval '1 day'),
    (v_a, 4.2, 'excellent', now() - interval '1 day'),
    (v_a, 2.0, 'poor',      now() - interval '1 day'),
    (v_b, 4.5, 'excellent', now() - interval '1 day'),
    (v_c, 4.1, 'good',      now() - interval '10 days');

  -- 'voip_quality_alerts' entra no CHECK de notifications.source_type na
  -- 20261205171000; ali a regra vive em helpers.notification_source_type_valido.
  insert into public.notifications (user_id, title, message, source_type)
  select current_setting('teste.admin', true)::uuid, 'Alerta de qualidade VoIP',
         'mos baixo', 'voip_quality_alerts'
   where exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname = 'helpers' and p.proname = 'notification_source_type_valido');

  -- A policy de INSERT exige user_id = auth.uid() ("Users insert own voip
  -- alerts"); alerta sem dono e recusado por RLS e o teste morria antes de
  -- exercitar a agregacao.
  insert into public.voip_quality_alerts (user_id, alert_type, created_at)
  select current_setting('teste.admin', true)::uuid, 'poor', now() - interval '1 day';
  insert into public.voip_quality_alerts (user_id, alert_type, created_at)
  select current_setting('teste.admin', true)::uuid, 'poor', now() - interval '10 days'
  from generate_series(1, 3);
end $$;

do $$
declare
  v_chave text := current_setting('teste.chave');
  v_corte timestamptz := current_setting('teste.corte')::timestamptz;
  r record;
  v_a record;
  v_b record;
begin
  select * into v_a from public.agent_quality_ranking(v_corte)
   where agent_name = 'Agente A-' || v_chave;
  if v_a.agent_name is null then
    raise exception 'ranking nao trouxe o agente A dentro da janela';
  end if;
  if v_a.total_calls <> 3 then
    raise exception 'total_calls do agente A = %, esperado 3', v_a.total_calls;
  end if;
  if v_a.mos_avg <> 3.4 then
    raise exception 'mos_avg do agente A = %, esperado 3.4', v_a.mos_avg;
  end if;
  if v_a.sla_pct <> 66.7 then
    raise exception 'sla_pct do agente A = %, esperado 66.7', v_a.sla_pct;
  end if;
  if v_a.alerts_count <> 1 then
    raise exception 'alerts_count = %, esperado 1 (janela de 2 dias)', v_a.alerts_count;
  end if;
  -- alerts_per_agent e o numero de agentes da janela: o seed de RLS pode criar
  -- outros agentes com chamada dentro dela, entao o valor se compara com a
  -- contagem da propria agregacao, nao com um 2 fixo (evita falso vermelho no
  -- job `aplicar`, contra o banco de producao).
  if v_a.alerts_per_agent <> (select count(*) from public.agent_quality_ranking(v_corte)) then
    raise exception 'alerts_per_agent = %, esperado % (agentes na janela)',
      v_a.alerts_per_agent, (select count(*) from public.agent_quality_ranking(v_corte));
  end if;

  select * into v_b from public.agent_quality_ranking(v_corte)
   where agent_name = 'Agente B-' || v_chave;
  if v_b.total_calls <> 1 or v_b.sla_pct <> 100.0 then
    raise exception 'agente B errado: calls=%, sla=%', v_b.total_calls, v_b.sla_pct;
  end if;

  if exists (select 1 from public.agent_quality_ranking(v_corte) where agent_name = 'Agente C-' || v_chave) then
    raise exception 'agente C (10 dias) apareceu na janela de 2 dias';
  end if;
  raise notice '2/5 ok: contagem, MOS, SLA e alertas corretos';
  raise notice '3/5 ok: janela p_since respeitada (agente C fora)';
end $$;

-- 4: origens distintas das notificacoes de seguranca
-- notifications.user_id e NOT NULL e a policy de INSERT so aceita
-- user_id = auth.uid(): aqui o alerta e gravado no nome do proprio admin da
-- sessao. Antes o bloco tentava user_id null e morria antes de exercitar a
-- agregacao.
reset role;
do $$
declare
  v_chave text := current_setting('teste.chave');
  v_corte timestamptz := current_setting('teste.corte')::timestamptz;
  v_total bigint;
begin
  -- Etapa 238: os origens abaixo usavam 'geral', 'antiga' e 'promo', que nunca
  -- existiram no CHECK real (produção, medido em 2026-12-06) — o job `aplicar`
  -- parava aqui. A regra vigente vive em helpers.notification_source_type_valido
  -- (etapa 232 + 'voip_quality_alerts'): 22 valores. O teste usa valores dessa
  -- lista, então roda igual em banco virgem e em produção.
  insert into public.notifications (user_id, title, message, category, source_type, created_at)
  select current_setting('teste.admin', true)::uuid, 'Alerta ' || g, 'teste', 'security', 'authentication',
         now() - interval '1 day'
    from generate_series(1, 3) g;
  insert into public.notifications (user_id, title, message, category, source_type, created_at)
  values (current_setting('teste.admin', true)::uuid, 'Alerta x', 'teste', 'security',
          'webhook', now() - interval '1 day'),
         (current_setting('teste.admin', true)::uuid, 'Alerta n', 'teste', 'security',
          null, now() - interval '1 day'),
         (current_setting('teste.admin', true)::uuid, 'Alerta v', 'teste', 'security',
          'suspicious_index_drop_activity', now() - interval '10 days'),
         (current_setting('teste.admin', true)::uuid, 'Alerta o', 'teste', 'marketing',
          'integration', now() - interval '1 day');

  if not exists (
    select 1 from public.security_alert_sources(v_corte)
     where source_type = 'authentication' and total = 3
  ) then
    raise exception 'origem authentication deveria ter total 3';
  end if;
  if not exists (
    select 1 from public.security_alert_sources(v_corte)
     where source_type = 'webhook' and total = 1
  ) then
    raise exception 'origem webhook deveria ter total 1';
  end if;
  select count(*) into v_total from public.security_alert_sources(v_corte)
   where source_type is null or source_type in ('suspicious_index_drop_activity', 'integration');
  if v_total > 0 then
    raise exception 'origens nulo/fora da janela/categoria errada vazaram (%)', v_total;
  end if;
  if (select count(*) from public.security_alert_sources(v_corte) where source_type = 'authentication') <> 1 then
    raise exception 'origens duplicadas: deveria agrupar';
  end if;
  raise notice '4/5 ok: origens agrupadas, nulo e fora da janela ignorados';
end $$;

-- 5: agente comum nao roda nenhuma das duas
-- O \gset acima grava a string vazia (nao a variavel ausente) quando o seed
-- nao tem candidato; sem esta guarda o teste morria com
-- 'invalid input syntax for type uuid: ""'.
-- \if so aceita booleano (t/f/1/0), nao comparacao de string: derivar o valor.
select (:'agente_id' <> '') as tem_agente \gset
\if :tem_agente
select set_config('request.jwt.claims', json_build_object('sub', :'agente_id')::text, true);
do $$
declare
  v_corte timestamptz := current_setting('teste.corte')::timestamptz;
begin
  begin
    perform * from public.agent_quality_ranking(v_corte);
    raise exception 'agente comum executou agent_quality_ranking';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform * from public.security_alert_sources(v_corte);
    raise exception 'agente comum executou security_alert_sources';
  exception when insufficient_privilege then
    null;
  end;
  raise notice '5/5 ok: agente comum bloqueado (42501) nas duas';
end $$;
\else
  \echo 'PULADO 5/5: nenhum usuario sem papel admin/supervisor';
\endif

rollback;