-- Gate de 20261227080000: o texto das ligacoes antigas tem o acesso da gravacao, e uma porta so.
--
-- Pessoas ficticias, criadas e revertidas aqui: ana (atendente, equipe da gil), beto (atendente, outra equipe),
-- gil (gestora com equipe), sol (gestora sem equipe no DP), duda (admin), vera (leitora).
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
declare v text;
begin
  execute p_sql into v; return coalesce(v, '-');
exception when others then return sqlstate;
end $$;
create function pg_temp.como(p text, p_sql text) returns text language plpgsql as $$
declare v text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(p), 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', pg_temp.id(p)::text, true);
  perform set_config('role', 'authenticated', true);
  v := pg_temp.tentar(p_sql);
  perform set_config('role', 'none', true);
  return v;
end $$;
create function pg_temp.lote(p_refs text[]) returns jsonb language sql as $$
  select jsonb_agg(jsonb_build_object('ref', r, 'segundos', 60, 'modelo', 'scribe_v3', 'audio_sha256', repeat('a', 64), 'transcrita_em', now(),
    'trechos', jsonb_build_array(jsonb_build_array('speaker_0', 'bom dia ' || r, 0, 1.5), jsonb_build_array('speaker_1', 'fala ficticia', 1.6, 3)))) from unnest(p_refs) r
$$;

do $teste$
declare
  v_ler constant text := 'select string_agg(speaker || '':'' || text || ''@'' || start_time, '' | '') from public.transcricao_antiga(%L)';
  v_p record;
begin
  if to_regprocedure('public.transcricao_antiga(uuid)') is null then
    raise notice 'PULADO: 20261227080000 ainda nao aplicada neste banco';
    return;
  end if;

  insert into t_ids (chave) select unnest(array['ana','beto','gil','sol','duda','vera','c_ana','c_beto','c_gil','c_sol','a_ana','a_beto','a_gil','a_sol','s_ana','s_beto','s_sem','s_hello']);
  insert into auth.users (id, email, aud, role) select pg_temp.id(p), 'vel-' || p || '@teste.local', 'authenticated', 'authenticated' from unnest(array['ana','beto','gil','sol','duda','vera']) p;
  insert into public.user_profiles (id, email, full_name) select pg_temp.id(p), 'vel-' || p || '@teste.local', initcap(p) || ' Vel' from unnest(array['ana','beto','gil','sol','duda','vera']) p
  on conflict (id) do update set full_name = excluded.full_name;
  insert into public.rh_colaboradores_espelho (origem_id, nome, cargo, status, supervisor_origem_id)
  select pg_temp.id('c_' || p), initcap(p) || ' Vel', 'x', 'ativo', case when p = 'ana' then pg_temp.id('c_gil') end from unnest(array['ana','beto','gil','sol']) p;
  insert into public.agents (id, name, extension, colaborador_origem_id) select pg_temp.id('a_' || p), initcap(p) || ' Vel', 'vel-' || p, pg_temp.id('c_' || p) from unnest(array['ana','beto','gil','sol']) p;
  update public.user_profiles set agent_id = pg_temp.id('a_' || p) from unnest(array['ana','beto','gil','sol']) p where id = pg_temp.id(p);
  delete from public.user_roles where user_id in (select id from t_ids);
  insert into public.user_roles (user_id, role) select pg_temp.id(p), (case when p in ('ana','beto') then 'agent' when p in ('gil','sol') then 'supervisor' when p = 'duda' then 'admin' else 'viewer' end)::public.app_role
    from unnest(array['ana','beto','gil','sol','duda','vera']) p;
  insert into public.call_sessions (id, caller_name, caller_phone, agent_name, status, origem_sistema, origem_ref, atendente_ref)
  values (pg_temp.id('s_ana'),  'Cliente ficticio', '0', 'Ana Vel',  'completed', 'bitrix', 'vel-1', 'agente:' || pg_temp.id('a_ana')),
         (pg_temp.id('s_beto'), 'Cliente ficticio', '0', 'Beto Vel', 'completed', 'bitrix', 'vel-2', 'agente:' || pg_temp.id('a_beto')),
         (pg_temp.id('s_sem'),  'Cliente ficticio', '0', 'Ana Vel',  'completed', 'bitrix', 'vel-3', 'agente:' || pg_temp.id('a_ana'));
  insert into public.call_sessions (id, caller_name, caller_phone, agent_name, status) values (pg_temp.id('s_hello'), 'Cliente ficticio', '0', 'Ana Vel', 'completed');

  -- ---- 1. carga: entra uma vez, e a que nao acha a ligacao volta pelo numero -------------------
  perform pg_temp.cobrar('carga', public.carga_bitrix_textos(pg_temp.lote(array['vel-1','vel-2','vel-9'])), '{"recebidas":3,"inseridas":2,"sem_ligacao":["vel-9"],"recusadas":[]}'::jsonb);
  perform pg_temp.cobrar('repetir nao duplica nem troca', public.carga_bitrix_textos(pg_temp.lote(array['vel-1','vel-2'])), '{"recebidas":2,"inseridas":0,"sem_ligacao":[],"recusadas":[]}'::jsonb);
  -- O texto nao se altera depois: o que a leitura nao abriria nao pode entrar, e nao leva os outros junto.
  for v_p in select * from (values
      ('tempo em palavras', '{"trechos": [["a","x","tres",4]]}'), ('sem fim', '{"trechos": [["a","x",1,null]]}'), ('fala de 3 campos', '{"trechos": [["a","x",1]]}'),
      ('texto em branco', '{"trechos": [["a"," \n ",1,2]]}'), ('fim antes do inicio', '{"trechos": [["a","x",2,1]]}'), ('uma fala boa e uma ruim', '{"trechos": [["a","x",1,2],"b"]}'),
      ('sem falas', '{"trechos": []}'), ('falas ausentes', '{"trechos": null}'), ('duracao em palavras', '{"segundos": "um"}'), ('duracao zero', '{"segundos": 0}'),
      ('data invalida', '{"transcrita_em": "ontem cedo"}'), ('sem modelo', '{"modelo": null}'), ('arquivo sem impressao digital', '{"audio_sha256": "x"}')) x(caso, troca) loop
    perform pg_temp.cobrar('recusa ' || v_p.caso, public.carga_bitrix_textos(jsonb_build_array((pg_temp.lote(array['vel-3']) -> 0) || v_p.troca::jsonb) || pg_temp.lote(array['vel-1'])),
      '{"recebidas":2,"inseridas":0,"sem_ligacao":[],"recusadas":["vel-3"]}'::jsonb);
  end loop;
  perform pg_temp.cobrar('conferencia', (select count(*) || '/' || sum(segundos) from public.transcricoes_antigas where ligacao_id in (pg_temp.id('s_ana'), pg_temp.id('s_beto'))), '2/120');
  perform pg_temp.cobrar('soma da conferencia', (public.carga_bitrix_conferir_textos() ->> 'com_texto')::bigint, (select count(*) from public.transcricoes_antigas));

  -- ---- 2. quem le: dona da ligacao, gestora dela e administradora -------------------------------------
  for v_p in select * from (values ('ana', true, false), ('beto', false, true), ('gil', true, false), ('sol', false, false), ('duda', true, true), ('vera', false, false)) x(p, da_ana, do_beto) loop
    perform pg_temp.cobrar(v_p.p || ' le a da ana', pg_temp.como(v_p.p, format(v_ler, pg_temp.id('s_ana'))),
      case when v_p.da_ana then 'speaker_0:bom dia vel-1@0 | speaker_1:fala ficticia@1.6' else '42501' end);
    perform pg_temp.cobrar(v_p.p || ' le a do beto', pg_temp.como(v_p.p, format(v_ler, pg_temp.id('s_beto'))) <> '42501', v_p.do_beto);
    perform pg_temp.cobrar(v_p.p || ': quais tem texto', pg_temp.como(v_p.p, format('select count(*) from public.ligacoes_com_texto(%L)',
      array[pg_temp.id('s_ana'), pg_temp.id('s_beto'), pg_temp.id('s_sem'), pg_temp.id('s_hello')])), (v_p.da_ana::int + v_p.do_beto::int)::text);
    perform pg_temp.cobrar(v_p.p || ' nao le a tabela direto', pg_temp.como(v_p.p, 'select count(*) from public.transcricoes_antigas'), '42501');
  end loop;
  perform pg_temp.cobrar('cada leitura fica registrada', (select count(*) from public.audit_logs where action = 'transcricao_lida' and resource_id = pg_temp.id('s_ana')::text), 3::bigint);
  perform pg_temp.cobrar('sem texto e inexistente respondem igual', pg_temp.como('duda', format(v_ler, pg_temp.id('s_sem'))) || ' ' || pg_temp.como('duda', format(v_ler, gen_random_uuid())), '42501 42501');

  -- ---- 3. arquivada some; desligado perde; o que somava transcricoes nao muda ---------------------------
  perform pg_temp.cobrar('nao entra na tabela das transcricoes do Hello', (select count(*) from public.call_transcriptions where call_session_id = pg_temp.id('s_ana')), 0::bigint);
  update public.rh_colaboradores_espelho set status = 'desligado' where origem_id = pg_temp.id('c_ana');
  perform pg_temp.cobrar('desligada no DP nao le nem as proprias', pg_temp.como('ana', format(v_ler, pg_temp.id('s_ana'))), '42501');
  perform pg_temp.como('duda', format('select public.ligacao_arquivar(%L, ''motivo do teste'')', pg_temp.id('s_beto')));
  perform pg_temp.cobrar('arquivada sai para todos', pg_temp.como('duda', format(v_ler, pg_temp.id('s_beto'))), '42501');

  -- ---- 4. nao se apaga nem se altera ----------------------------------------------------------------------
  perform pg_temp.cobrar('nao apaga', pg_temp.tentar('delete from public.transcricoes_antigas'), '42501');
  perform set_config('session_replication_role', 'replica', true);
  perform pg_temp.cobrar('nem com os gatilhos comuns desligados', pg_temp.tentar('delete from public.transcricoes_antigas'), '42501');
  perform set_config('session_replication_role', 'origin', true);
  perform pg_temp.cobrar('nao troca o texto', pg_temp.tentar(format('update public.transcricoes_antigas set trechos = ''[["x","y",0,1]]'' where ligacao_id = %L', pg_temp.id('s_ana'))) in ('-', '0'), false);
  perform pg_temp.cobrar('quem executa', (select string_agg(r || ':' || has_function_privilege(r, 'public.transcricao_antiga(uuid)', 'execute') || '/' || has_function_privilege(r, 'public.carga_bitrix_textos(jsonb)', 'execute'), ' ' order by r)
    from unnest(array['anon','authenticated','service_role']) r), 'anon:false/false authenticated:true/false service_role:false/true');

  raise notice 'OK texto_das_ligacoes_antigas: todos os casos';
end
$teste$;

rollback;
