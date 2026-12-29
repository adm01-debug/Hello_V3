-- Gate de 20261227040000: historico de chamadas e o que sai dele por atendente, equipe e administrador.
--
-- Pessoas ficticias, criadas e revertidas aqui: ana (atendente, equipe da gil), beto (atendente, outra equipe),
-- gil (gestora com equipe), sol (gestora ligada, sem equipe no DP), lia (gestora com login sem vinculo),
-- duda (admin), vera (leitora).
-- Escreve: roda so no banco descartavel (scripts/ci/testes-em-producao.txt).
\set ON_ERROR_STOP on
begin;

create temp table t_ids (chave text primary key, id uuid not null default gen_random_uuid()) on commit drop;
grant select on t_ids to authenticated;
create function pg_temp.id(p text) returns uuid language sql stable as $$ select id from pg_temp.t_ids where chave = p $$;
create function pg_temp.cobrar(p_nome text, p_obtido anyelement, p_esperado anyelement) returns void language plpgsql as $$
begin
  if p_obtido is distinct from p_esperado then
    raise exception 'FALHA %: esperado %, obtido %', p_nome, p_esperado, p_obtido;
  end if;
  raise notice 'OK %: %', p_nome, p_obtido;
end $$;
create function pg_temp.tentar(p_sql text) returns text language plpgsql as $$
declare v_n bigint;
begin
  execute p_sql; get diagnostics v_n = row_count; return 'linhas=' || v_n;
exception when others then return sqlstate;
end $$;
create function pg_temp.como(p text, p_sql text) returns text language plpgsql as $$
declare v text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(p), 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', pg_temp.id(p)::text, true);
  perform set_config('role', 'authenticated', true);
  execute p_sql into v;
  perform set_config('role', 'none', true);
  return v;
end $$;
-- Da ana / do beto / da lia: cada pessoa ve a linha de quem?
create function pg_temp.quem_ve(p_tabela text, p_coluna text, p_ana text, p_beto text, p_lia text) returns jsonb language plpgsql as $$
declare v jsonb := '{}'; p text;
begin
  foreach p in array array['ana','beto','gil','sol','lia','duda','vera'] loop
    v := v || jsonb_build_object(p, pg_temp.como(p, format(
      'select count(*) filter (where %1$I::text = %2$L) || ''/'' || count(*) filter (where %1$I::text = %3$L) || ''/'' || count(*) filter (where %1$I::text = %4$L) from public.%5$I',
      p_coluna, p_ana, p_beto, p_lia, p_tabela)));
  end loop;
  return v;
end $$;

-- O banco de teste nao cria todos os privilegios que o Supabase da por padrao; sem eles a recusa viria daqui, e nao da regra.
grant select, insert, update on public.call_sessions, public.hold_events, public.call_scorecards, public.call_alerts,
  public.call_quality_metrics, public.call_control_audit_logs, public.contact_interactions, public.crm_field_suggestions,
  public.manager_alerts, public.voicemail_messages, public.whisper_messages, public.deals to authenticated;

do $teste$
declare
  v_t text; v_p text;
  v_regra constant jsonb := '{"ana":"1/0/0","beto":"0/1/0","gil":"1/0/0","sol":"0/0/0","lia":"0/0/1","duda":"1/1/1","vera":"0/0/0"}';
begin
  if to_regprocedure('public.minha_equipe()') is null then
    raise notice 'PULADO: 20261227040000 ainda nao aplicada neste banco';
    return;
  end if;

  insert into t_ids (chave) select unnest(array['ana','beto','gil','sol','lia','duda','vera','c_ana','c_beto','c_gil','c_sol',
    'a_ana','a_beto','a_gil','a_sol','s_ana','s_beto','s_lia','tpl','top','contato','negocio']);
  insert into auth.users (id, email, aud, role)
  select pg_temp.id(p), 'his-' || p || '@teste.local', 'authenticated', 'authenticated' from unnest(array['ana','beto','gil','sol','lia','duda','vera']) p;
  insert into public.user_profiles (id, email, full_name)
  select pg_temp.id(p), 'his-' || p || '@teste.local', initcap(p) || ' His' from unnest(array['ana','beto','gil','sol','lia','duda','vera']) p
  on conflict (id) do update set full_name = excluded.full_name;
  insert into public.rh_colaboradores_espelho (origem_id, nome, cargo, status, supervisor_origem_id)
  select pg_temp.id('c_' || p), initcap(p) || ' His', 'x', 'ativo', case when p = 'ana' then pg_temp.id('c_gil') end from unnest(array['ana','beto','gil','sol']) p;
  insert into public.agents (id, name, extension, colaborador_origem_id)
  select pg_temp.id('a_' || p), initcap(p) || ' His', 'his-' || p, pg_temp.id('c_' || p) from unnest(array['ana','beto','gil','sol']) p;
  update public.user_profiles set agent_id = pg_temp.id('a_' || p) from unnest(array['ana','beto','gil','sol']) p where id = pg_temp.id(p);
  delete from public.user_roles where user_id in (select id from t_ids);
  insert into public.user_roles (user_id, role)
  select pg_temp.id(p), (case when p in ('ana','beto') then 'agent' when p in ('gil','sol','lia') then 'supervisor' when p = 'duda' then 'admin' else 'viewer' end)::public.app_role
    from unnest(array['ana','beto','gil','sol','lia','duda','vera']) p;

  -- ---- 1. cada um registra a propria ligacao como a tela: grava e le de volta ----
  foreach v_p in array array['ana','beto','lia'] loop
    perform pg_temp.cobrar(v_p || ' registra a ligacao e a le de volta', pg_temp.como(v_p, format(
      'with n as (insert into public.call_sessions (id, caller_name, caller_phone, agent_name, status, criada_por) values (%L, ''Cliente ficticio'', ''0'', %L, ''completed'', %L) returning id, criada_por)
       select (id = %1$L and criada_por = auth.uid())::text from n', pg_temp.id('s_' || v_p), initcap(v_p) || ' His', pg_temp.id('duda'))), 'true');
  end loop;
  perform pg_temp.cobrar('ligacoes', pg_temp.quem_ve('call_sessions', 'id', pg_temp.id('s_ana')::text, pg_temp.id('s_beto')::text, pg_temp.id('s_lia')::text), v_regra);
  perform pg_temp.cobrar('gestora sem equipe nao mexe na dos outros', pg_temp.como('sol', format('select pg_temp.tentar(%L)',
    format('update public.call_sessions set caller_name = ''x'' where id = %L', pg_temp.id('s_beto')))), 'linhas=0');
  perform pg_temp.cobrar('ninguem troca quem criou', pg_temp.como('ana', format('select pg_temp.tentar(%L)',
    format('update public.call_sessions set criada_por = %L where id = %L', pg_temp.id('beto'), pg_temp.id('s_ana')))), 'linhas=1');
  perform pg_temp.cobrar('quem criou continua', (select criada_por = pg_temp.id('ana') from public.call_sessions where id = pg_temp.id('s_ana')), true);

  -- ---- 2. o que sai da ligacao --------------------------------------------------
  insert into public.contacts (id, name, phone) values (pg_temp.id('contato'), 'Cliente ficticio', '5511900000001');
  insert into public.scorecard_templates (id, name) values (pg_temp.id('tpl'), 'his');
  -- A avaliacao so nasce pela mao de gestor ou administrador (call_scorecards_valida_transicao).
  perform set_config('request.jwt.claims', json_build_object('sub', pg_temp.id('duda'), 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', pg_temp.id('duda')::text, true);
  foreach v_p in array array['ana','beto','lia'] loop
    insert into public.hold_events (call_session_id, agent_name) values (pg_temp.id('s_' || v_p), initcap(v_p) || ' His');
    insert into public.call_scorecards (call_session_id, agent_name, template_id) values (pg_temp.id('s_' || v_p), initcap(v_p) || ' His', pg_temp.id('tpl'));
    insert into public.call_alerts (call_session_id, alert_type, severity, title, message) values (pg_temp.id('s_' || v_p), 'negative_sentiment', 'low', 'x', 'x');
    insert into public.call_quality_metrics (call_session_id, agent_name) values (pg_temp.id('s_' || v_p), initcap(v_p) || ' His');
    insert into public.call_control_audit_logs (call_session_id, event_type, source) values (pg_temp.id('s_' || v_p)::text, 'listen_start', 'his');
    insert into public.contact_interactions (contact_id, call_session_id, interaction_type, agent_name) values (pg_temp.id('contato'), pg_temp.id('s_' || v_p), 'call', initcap(v_p) || ' His');
    insert into public.crm_field_suggestions (call_session_id, field_name, suggested_value) values (pg_temp.id('s_' || v_p), 'x', 'x');
    insert into public.manager_alerts (call_session_id, agent_name, alert_type, trigger_reason) values (pg_temp.id('s_' || v_p), initcap(v_p) || ' His', 'negative_sentiment', 'x');
  end loop;
  foreach v_t in array array['hold_events','call_scorecards','call_alerts','call_quality_metrics','contact_interactions'] loop
    perform pg_temp.cobrar(v_t, pg_temp.quem_ve(v_t, 'call_session_id', pg_temp.id('s_ana')::text, pg_temp.id('s_beto')::text, pg_temp.id('s_lia')::text), v_regra);
  end loop;
  -- Nestas, o que o atendente ve ja dependia de outra regra; aqui se confere o que muda para o gestor.
  foreach v_t in array array['call_control_audit_logs','crm_field_suggestions','manager_alerts'] loop
    perform pg_temp.cobrar(v_t || ' (gestor e admin)', pg_temp.quem_ve(v_t, 'call_session_id', pg_temp.id('s_ana')::text, pg_temp.id('s_beto')::text, pg_temp.id('s_lia')::text) - 'ana' - 'beto',
      v_regra - 'ana' - 'beto');
  end loop;
  -- A trilha guarda tambem o que nao e ligacao: o gestor continua vendo a mudanca de papel, e evento solto e so do administrador.
  insert into public.call_control_audit_logs (event_type, source, details) values
    ('table_modification', 'his-papel', '{"table":"user_roles"}'), ('listen_start', 'his-solto', '{}');
  perform pg_temp.cobrar('trilha do que nao e ligacao', pg_temp.quem_ve('call_control_audit_logs', 'source', 'his-papel', 'his-solto', '-'),
    '{"ana":"0/0/0","beto":"0/0/0","gil":"1/0/0","sol":"1/0/0","lia":"1/0/0","duda":"1/1/0","vera":"0/0/0"}'::jsonb);
  insert into public.voicemail_messages (caller_phone, agent_name, atendente_ref) select '0', initcap(p) || ' His', 'agente:' || pg_temp.id('a_' || p) from unnest(array['ana','beto']) p;
  perform pg_temp.cobrar('correio de voz', pg_temp.quem_ve('voicemail_messages', 'agent_name', 'Ana His', 'Beto His', '-'),
    '{"ana":"1/0/0","beto":"0/1/0","gil":"1/0/0","sol":"0/0/0","lia":"0/0/0","duda":"1/1/0","vera":"0/0/0"}'::jsonb);
  perform pg_temp.cobrar('gestora sem vinculo registra interacao e a le de volta', pg_temp.como('lia', format(
    'with n as (insert into public.contact_interactions (contact_id, interaction_type) values (%L, ''note'') returning criada_por) select (criada_por = auth.uid())::text from n', pg_temp.id('contato'))), 'true');

  -- ---- de quem e: o banco guarda o codigo na gravacao ----------------------------------------------------------
  perform pg_temp.cobrar('gestor registra o sussurro e o le de volta', pg_temp.como('gil', format(
    'with n as (insert into public.whisper_messages (call_session_id, supervisor_name, agent_name, message) values (%L, ''Gil His'', ''Ana His'', ''x'') returning criada_por) select (criada_por = auth.uid())::text from n', pg_temp.id('s_ana'))), 'true');
  -- Daqui em diante quem grava e o servidor, sem ninguem logado.
  perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  insert into public.deals (id, name, owner_agent_name) values (pg_temp.id('negocio'), 'his', 'Ana His');
  perform pg_temp.cobrar('o banco tira o codigo do nome', (select atendente_ref from public.deals where id = pg_temp.id('negocio')), 'agente:' || pg_temp.id('a_ana'));
  update public.deals set owner_agent_name = 'Beto His' where id = pg_temp.id('negocio');
  perform pg_temp.cobrar('trocou o dono pelo servidor: o codigo acompanha', pg_temp.quem_ve('deals', 'id', pg_temp.id('negocio')::text, '-', '-'),
    '{"ana":"0/0/0","beto":"1/0/0","gil":"0/0/0","sol":"0/0/0","lia":"0/0/0","duda":"1/0/0","vera":"0/0/0"}'::jsonb);

  -- Ligacao em curso: o painel mostra que a pessoa esta em ligacao; com quem, so a quem pode ver.
  update public.call_sessions set status = 'active' where id = pg_temp.id('s_ana');
  foreach v_p in array array['ana','beto','gil','sol','lia','duda','vera'] loop
    perform pg_temp.cobrar('ligacao em curso, ' || v_p, pg_temp.como(v_p,
      'select coalesce(x ->> ''active_call_caller'', case when x ->> ''active_call_started_at'' is not null then ''em ligacao'' end) from json_array_elements(public.get_agents_with_active_calls()) x where x ->> ''name'' = ''Ana His'''),
      case when v_p in ('ana', 'gil', 'duda') then 'Cliente ficticio' else 'em ligacao' end);
  end loop;

  -- ---- 3. o que a tela recebe para avisar, e a equipe que aparece sozinha ----------
  perform pg_temp.cobrar('gestora com equipe',  pg_temp.como('gil', 'select public.minha_equipe()::text')::jsonb, '{"papel":"supervisor","ligado":true,"pessoas":1}'::jsonb);
  perform pg_temp.cobrar('gestora sem equipe',  pg_temp.como('sol', 'select public.minha_equipe()::text')::jsonb, '{"papel":"supervisor","ligado":true,"pessoas":0}'::jsonb);
  perform pg_temp.cobrar('gestora sem vinculo', pg_temp.como('lia', 'select public.minha_equipe()::text')::jsonb, '{"papel":"supervisor","ligado":false,"pessoas":0}'::jsonb);
  perform pg_temp.cobrar('visitante nao consulta', has_function_privilege('anon', 'public.minha_equipe()', 'execute'), false);
  update public.rh_colaboradores_espelho set supervisor_origem_id = pg_temp.id('c_sol') where origem_id = pg_temp.id('c_beto');
  perform pg_temp.cobrar('o DP informou: a equipe da sol aparece', pg_temp.como('sol', format(
    'select (public.minha_equipe()->>''pessoas'') || '' '' || count(*) from public.call_sessions where id = %L', pg_temp.id('s_beto'))), '1 1');
  update public.rh_colaboradores_espelho set status = 'desligado' where origem_id = pg_temp.id('c_gil');
  perform pg_temp.cobrar('desligada nao ve mais nada', pg_temp.como('gil', 'select count(*)::text from public.call_sessions'), '0');

  raise notice 'OK historico_por_equipe: todos os casos';
end
$teste$;

rollback;
