-- Gate de 20261231233000 (E039): historico de chamadas por dono e papel.
-- Regra do dono (26/12/2026): atendente ve so o que e dele, gestor ve a equipe, administrador ve tudo.
-- Mesma equipe que as gravacoes usam: quem tem o gestor como superior no DP, em qualquer nivel.
--
-- Pessoas ficticias, criadas e revertidas aqui:
--   ana (atendente, equipe da gil) -> caio (abaixo da ana) ? beto (outra equipe)
--   gil (gestora da ana) ? duda (administrador) ? vera (so leitura) ? nilo (sem vinculo)
--   edu (desligado no DP) ? ivo (ex-administrador, papel desativado)
-- Pula sozinho enquanto as migrations nao estiverem no banco. Tudo revertido no fim.

\set ON_ERROR_STOP on
begin;
set local lock_timeout = '3s';
set local statement_timeout = '30s';

create temp table t_ids (chave text primary key, id uuid not null default gen_random_uuid()) on commit drop;
grant select on t_ids to authenticated;

create function pg_temp.id(p text) returns uuid language sql stable as
  $$ select id from pg_temp.t_ids where chave = p $$;

create function pg_temp.entrar(p text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', pg_temp.id(p), 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', pg_temp.id(p)::text, true);
  perform set_config('role', 'authenticated', true);
end $$;

create function pg_temp.cobrar(p_nome text, p_obtido anyelement, p_esperado anyelement) returns void
language plpgsql as $$
begin
  if p_obtido is distinct from p_esperado then
    raise exception 'FALHA %: esperado %, obtido %', p_nome, p_esperado, p_obtido;
  end if;
  raise notice 'OK %: %', p_nome, p_obtido;
end $$;

-- Linhas que a pessoa enxerga: pela tabela e pela funcao que a tela chama.
create function pg_temp.ve(p_nome text, p_onde text) returns bigint language plpgsql as $$
declare v_n bigint;
begin
  perform pg_temp.entrar(p_nome);
  if p_onde = 'historico' then
    select count(*) into v_n from json_array_elements(public.get_call_history_with_summaries(1000, 0, '5511900000002')) h
     where (h->>'id')::uuid in (select id from pg_temp.t_ids);
  else
    select count(*) into v_n from public.call_sessions where id in (select id from pg_temp.t_ids);
  end if;
  perform set_config('role', 'none', true);
  return v_n;
end $$;

do $teste$
declare
  v_pessoa text;
  v_n      bigint;
  v_hist   bigint;
  v_espera bigint;
begin
  if to_regprocedure('public.ligacao_nomes_visiveis()') is null then
    raise notice 'PULADO: 20261231233000 ainda nao aplicada neste banco';
    return;
  end if;

  if to_regclass('public.gravacao_escutas') is null
     or not exists (select 1 from pg_proc where proname = 'gravacao_colaboradores_visiveis') then
    raise notice 'PULADO: a regra de equipe das gravacoes (20261227010000) nao esta neste banco';
    return;
  end if;

  insert into t_ids (chave)
  select unnest(array['ana','beto','caio','gil','duda','vera','nilo','edu','ivo',
                      'c_ana','c_beto','c_caio','c_gil','c_edu','c_ivo',
                      'a_ana','a_beto','a_caio','a_gil','a_edu',
                      's_ana','s_beto','s_caio','s_edu','s_sem','s_nome','s_edu_criada']);

  insert into auth.users (id, email, aud, role)
  select pg_temp.id(p), 'histtest-' || p || '@teste.local', 'authenticated', 'authenticated'
    from unnest(array['ana','beto','caio','gil','duda','vera','nilo','edu','ivo']) p;
  insert into public.user_profiles (id, email, full_name)
  select pg_temp.id(p), 'histtest-' || p || '@teste.local', initcap(p) || ' Histtest'
    from unnest(array['ana','beto','caio','gil','duda','vera','nilo','edu','ivo']) p
  on conflict (id) do update set full_name = excluded.full_name;
  update public.user_profiles set agent_id = null, colaborador_origem_id = null
   where id in (select id from t_ids);

  insert into public.rh_colaboradores_espelho (origem_id, nome, cargo, email, status, supervisor_origem_id)
  values (pg_temp.id('c_gil'),  'Gil Histtest',  'x', 'histtest-rh-gil@teste.local',  'ativo', null),
         (pg_temp.id('c_ana'),  'Ana Histtest',  'x', 'histtest-rh-ana@teste.local',  'ativo', pg_temp.id('c_gil')),
         (pg_temp.id('c_caio'), 'Caio Histtest', 'x', 'histtest-rh-caio@teste.local', 'ativo', pg_temp.id('c_ana')),
         (pg_temp.id('c_beto'), 'Beto Histtest', 'x', 'histtest-rh-beto@teste.local', 'ativo', null),
         (pg_temp.id('c_edu'),  'Edu Histtest',  'x', 'histtest-rh-edu@teste.local',  'desligado', null),
         (pg_temp.id('c_ivo'),  'Ivo Histtest',  'x', 'histtest-rh-ivo@teste.local',  'ativo', null);

  insert into public.agents (id, name, extension, colaborador_origem_id)
  select pg_temp.id('a_' || p), initcap(p) || ' Histtest', 'histtest-' || p, pg_temp.id('c_' || p)
    from unnest(array['ana','beto','caio','gil','edu']) p;
  insert into public.bitrix_users (id, name, colaborador_origem_id)
  values ('histtest-ana', 'Ana Histtest', pg_temp.id('c_ana')),
         (pg_temp.id('a_beto')::text, 'Ana Histtest', pg_temp.id('c_ana')),
         ('histtest-beto', 'Beto Histtest', pg_temp.id('c_beto'));
  update public.user_profiles set agent_id = pg_temp.id('a_' || p)
    from unnest(array['ana','beto','caio','gil','edu']) p where id = pg_temp.id(p);
  update public.user_profiles set colaborador_origem_id = pg_temp.id('c_ivo') where id = pg_temp.id('ivo');

  delete from public.user_roles where user_id in (select id from t_ids);
  insert into public.user_roles (user_id, role, is_active)
  values (pg_temp.id('ana'), 'agent', true), (pg_temp.id('beto'), 'agent', true),
         (pg_temp.id('caio'), 'agent', true), (pg_temp.id('gil'), 'supervisor', true),
         (pg_temp.id('duda'), 'admin', true), (pg_temp.id('vera'), 'viewer', true),
         (pg_temp.id('edu'), 'agent', true), (pg_temp.id('ivo'), 'admin', false);

  -- Quatro ligacoes com dono pelo id e uma sem dono. A ultima so tem o nome, como as ligacoes
  -- gravadas antes de o id existir.
  insert into public.call_sessions (id, caller_name, caller_phone, agent_name, atendente_ref, started_at, status, duration_seconds)
  select pg_temp.id('s_' || p), 'Cliente ficticio', '5511900000002', initcap(p) || ' Histtest',
         'agente:' || pg_temp.id('a_' || p), now(), 'completed', 30
    from unnest(array['ana','beto','caio','edu']) p;
  insert into public.call_sessions (id, caller_name, caller_phone, agent_name, atendente_ref, started_at, status, duration_seconds)
  values (pg_temp.id('s_sem'), 'Cliente ficticio', '5511900000002', null, null, now(), 'completed', 30);
  insert into public.call_sessions (id, caller_name, caller_phone, agent_name, atendente_ref, started_at, status, duration_seconds)
  values (pg_temp.id('s_nome'), 'Cliente ficticio', '5511900000002', 'Ana Histtest', null, now(), 'completed', 30);
  -- Ligacao registrada pelo edu (desligado no DP) so pelo criada_por: sem atendente_ref nem nome.
  -- So o ramo criada_por = auth.uid() o enxergaria; ele fica dentro do bloco com papel.
  insert into public.call_sessions (id, caller_name, caller_phone, agent_name, atendente_ref, criada_por, started_at, status, duration_seconds)
  values (pg_temp.id('s_edu_criada'), 'Cliente ficticio', '5511900000002', null, null, pg_temp.id('edu'), now(), 'completed', 30);

  perform pg_temp.entrar('ana');

  -- ---- tabela e tela contam a mesma coisa --------------------------------
  for v_pessoa, v_espera in
    select * from (values
      ('ana',  2::bigint),   -- a dela + a antiga que so tem o nome dela
      ('caio', 1::bigint),   -- a dele
      ('beto', 1::bigint),   -- a dele
      ('gil',  3::bigint),   -- ana + caio (abaixo da ana) + a antiga so com o nome da ana
      ('duda', 7::bigint),   -- todas: 4 com dono, a sem dono, a que so tem o nome e a criada pelo edu
      ('vera', 0::bigint),
      ('nilo', 0::bigint),
      ('ivo',  0::bigint)) x(p, n)
  loop
    perform pg_temp.cobrar('historico de ' || v_pessoa, pg_temp.ve(v_pessoa, 'historico'), v_espera);
    perform pg_temp.cobrar('tabela de ' || v_pessoa,    pg_temp.ve(v_pessoa, 'tabela'),    v_espera);
  end loop;

  -- Desligado no DP nao ve nem a propria; a ligacao continua na base (nada se apaga).
  perform pg_temp.cobrar('desligado no DP: historico', pg_temp.ve('edu', 'historico'), 0::bigint);
  perform pg_temp.cobrar('desligado no DP: a ligacao continua na base',
    (select count(*) from public.call_sessions where id = pg_temp.id('s_edu')), 1::bigint);
  perform pg_temp.entrar('edu');
  perform pg_temp.cobrar('desligado no DP nao ve a ligacao que ele registrou: historico',
    (select count(*) from json_array_elements(public.get_call_history_with_summaries(1000, 0, '5511900000002')) h
      where (h->>'id')::uuid = pg_temp.id('s_edu_criada')), 0::bigint);
  perform pg_temp.cobrar('desligado no DP nao ve a ligacao que ele registrou: tabela',
    (select count(*) from public.call_sessions where id = pg_temp.id('s_edu_criada')), 0::bigint);
  perform set_config('role', 'none', true);
  perform pg_temp.cobrar('desligado no DP: a ligacao que ele registrou continua na base',
    (select count(*) from public.call_sessions where id = pg_temp.id('s_edu_criada')), 1::bigint);

  -- ---- ligacao antiga sem id: so pelo nome, e o nome do proprio e o da equipe --------
  perform pg_temp.entrar('ana');
  perform pg_temp.cobrar('nome do proprio aparece', 
    (select count(*) from json_array_elements(public.get_call_history_with_summaries(1000, 0, '5511900000002')) h
      where (h->>'id')::uuid = pg_temp.id('s_nome')), 1::bigint);
  perform set_config('role', 'none', true);
  perform pg_temp.entrar('beto');
  perform pg_temp.cobrar('nome de outro nao aparece',
    (select count(*) from json_array_elements(public.get_call_history_with_summaries(1000, 0, '5511900000002')) h
      where (h->>'id')::uuid = pg_temp.id('s_nome')), 0::bigint);
  perform pg_temp.entrar('gil');
  perform pg_temp.cobrar('nome da equipe aparece para a gestora',
    (select count(*) from json_array_elements(public.get_call_history_with_summaries(1000, 0, '5511900000002')) h
      where (h->>'id')::uuid = pg_temp.id('s_nome')), 1::bigint);
  perform set_config('role', 'none', true);

  perform pg_temp.entrar('ana');
  perform pg_temp.cobrar('vinculo Bitrix textual proprio',
    'bitrix:histtest-ana' in (select public.ligacao_meus_vinculos()), true);
  perform pg_temp.cobrar('vinculo Bitrix de outra equipe',
    'bitrix:histtest-beto' in (select public.ligacao_meus_vinculos()), false);
  perform pg_temp.cobrar('id Bitrix nao vira id de outro agente',
    ('agente:' || pg_temp.id('a_beto')) in (select public.ligacao_meus_vinculos()), false);
  perform set_config('role', 'none', true);

  -- ---- muda a equipe no DP: a visao do gestor muda junto -----------------
  update public.rh_colaboradores_espelho set supervisor_origem_id = pg_temp.id('c_beto') where origem_id = pg_temp.id('c_ana');
  perform pg_temp.cobrar('gestora perde a equipe quando o DP muda', pg_temp.ve('gil', 'historico'), 0::bigint);
  update public.rh_colaboradores_espelho set supervisor_origem_id = pg_temp.id('c_gil') where origem_id = pg_temp.id('c_ana');

  -- ---- so administrador ve a ligacao sem dono ---------------------------
  for v_pessoa in select unnest(array['gil','beto','vera']) loop
    perform pg_temp.entrar(v_pessoa);
    perform pg_temp.cobrar('ligacao sem dono: ' || v_pessoa,
      (select count(*) from json_array_elements(public.get_call_history_with_summaries(1000, 0, '5511900000002')) h
        where (h->>'id')::uuid = pg_temp.id('s_sem')), 0::bigint);
    perform set_config('role', 'none', true);
  end loop;

  -- ---- visitante e privilegios ------------------------------------------
  select count(*) into v_n from (values
    (has_function_privilege('anon', 'public.get_call_history_with_summaries(integer,integer,text,text,text)', 'execute')),
    (has_function_privilege('anon', 'public.ligacao_nomes_visiveis()', 'execute')),
    (has_function_privilege('anon', 'public.ligacao_minha_ref()', 'execute')),
    (has_function_privilege('anon', 'public.ligacao_ve_tudo()', 'execute'))) x(pode) where pode;
  perform pg_temp.cobrar('privilegios sobrando para visitante', v_n, 0::bigint);

  perform pg_temp.cobrar('funcao do historico e do chamador, nao do dono',
    (select prosecdef from pg_proc where proname = 'get_call_history_with_summaries'
        and pg_get_function_identity_arguments(oid) = 'p_limit integer, p_offset integer, p_search text, p_status text, p_sentiment text'), false);

  raise notice 'OK historico_ligacoes: todos os casos';
end
$teste$;

rollback;
