-- Gate de 20261227012000: ligar login, ramal e pessoa do DP.
-- Pessoas ficticias, criadas e revertidas aqui: duda (admin), gil (gestora), ana e beto (atendentes).
-- Pula sozinho enquanto a migration nao estiver no banco. Tudo revertido no fim.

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
-- Vincula como a pessoa indicada; devolve 'ok' ou o SQLSTATE do erro.
create function pg_temp.vincular(quem text, login text, ramal text, pessoa text, confirmar boolean default false)
returns text language plpgsql as $$
begin
  perform pg_temp.entrar(quem);
  begin
    perform public.vincular_login_ramal_pessoa(pg_temp.id(login), pg_temp.id(ramal), pg_temp.id(pessoa), confirmar);
  exception when others then
    perform set_config('role', 'none', true);
    return sqlstate;
  end;
  perform set_config('role', 'none', true);
  return 'ok';
end $$;
create function pg_temp.estado(login text) returns text language sql as $$
  select coalesce((select chave from pg_temp.t_ids where id = p.agent_id), '-') || ' '
      || coalesce((select chave from pg_temp.t_ids where id = p.colaborador_origem_id), '-')
    from public.user_profiles p where p.id = pg_temp.id(login)
$$;
create function pg_temp.dono(ramal text) returns text language sql as $$
  select coalesce((select chave from pg_temp.t_ids where id = a.colaborador_origem_id), '-')
    from public.agents a where a.id = pg_temp.id(ramal)
$$;
-- Quantas gravacoes do teste a pessoa enxerga.
create function pg_temp.ouve(quem text) returns bigint language plpgsql as $$
declare n bigint;
begin
  perform pg_temp.entrar(quem);
  select count(*) into n from public.call_recordings where file_path like 'recordings/vinctest-%';
  perform set_config('role', 'none', true);
  return n;
end $$;

do $teste$
begin
  if to_regprocedure('public.vincular_login_ramal_pessoa(uuid,uuid,uuid,boolean)') is null then
    raise notice 'PULADO: 20261227012000 ainda nao aplicada neste banco';
    return;
  end if;

  insert into t_ids (chave) select unnest(array['ana','beto','duda','gil',
    'c_ana','c_beto','c_gil','c_fora','r1','r2','inexistente']);
  insert into auth.users (id, email, aud, role)
  select pg_temp.id(p), 'vinctest-' || p || '@teste.local', 'authenticated', 'authenticated'
    from unnest(array['ana','beto','duda','gil']) p;
  insert into public.user_profiles (id, email, full_name)
  select pg_temp.id(p), 'vinctest-' || p || '@teste.local', initcap(p) || ' Vinctest'
    from unnest(array['ana','beto','duda','gil']) p
  on conflict (id) do update set full_name = excluded.full_name;
  delete from public.user_roles where user_id in (select id from t_ids);
  insert into public.user_roles (user_id, role, is_active)
  values (pg_temp.id('ana'), 'agent', true), (pg_temp.id('beto'), 'agent', true),
         (pg_temp.id('duda'), 'admin', true), (pg_temp.id('gil'), 'supervisor', true);
  insert into public.rh_colaboradores_espelho (origem_id, nome, cargo, status, supervisor_origem_id)
  values (pg_temp.id('c_gil'),  'Gil Vinctest',  'x', 'ativo', null),
         (pg_temp.id('c_ana'),  'Ana Vinctest',  'x', 'ativo', pg_temp.id('c_gil')),
         (pg_temp.id('c_beto'), 'Beto Vinctest', 'x', 'ferias', null),
         (pg_temp.id('c_fora'), 'Fora Vinctest', 'x', 'desligado', null);
  insert into public.agents (id, name, extension)
  values (pg_temp.id('r1'), 'Ana Vinctest', 'vinctest-1'), (pg_temp.id('r2'), 'Beto Vinctest', 'vinctest-2');

  -- ---- quem pode ----------------------------------------------------------
  perform pg_temp.cobrar('atendente nao vincula', pg_temp.vincular('ana', 'ana', 'r1', 'c_ana'), '42501');
  perform pg_temp.cobrar('gestora nao vincula',   pg_temp.vincular('gil', 'ana', 'r1', 'c_ana'), '42501');
  perform pg_temp.cobrar('visitante sem acesso',
    has_function_privilege('anon', 'public.vincular_login_ramal_pessoa(uuid,uuid,uuid,boolean)', 'execute'), false);
  perform pg_temp.cobrar('nada mudou', pg_temp.estado('ana'), '- -');

  -- ---- as tres pontas de uma vez -------------------------------------------
  perform pg_temp.cobrar('admin vincula', pg_temp.vincular('duda', 'ana', 'r1', 'c_ana'), 'ok');
  perform pg_temp.cobrar('login',  pg_temp.estado('ana'), 'r1 c_ana');
  perform pg_temp.cobrar('ramal aponta para a mesma pessoa', pg_temp.dono('r1'), 'c_ana');
  perform pg_temp.cobrar('gestora ligada so a pessoa', pg_temp.vincular('duda', 'gil', null, 'c_gil'), 'ok');
  perform pg_temp.cobrar('auditoria',
    (select count(*) from public.audit_logs where action = 'login_vinculado'
        and resource_id in (pg_temp.id('ana')::text, pg_temp.id('gil')::text)), 2::bigint);

  -- ---- recusas: nada fica pela metade ----------------------------------------
  perform pg_temp.cobrar('ramal de outro login',  pg_temp.vincular('duda', 'beto', 'r1', 'c_beto'), '23505');
  perform pg_temp.cobrar('pessoa de outro login', pg_temp.vincular('duda', 'beto', 'r2', 'c_ana'), '23505');
  perform pg_temp.cobrar('pessoa desligada',      pg_temp.vincular('duda', 'beto', 'r2', 'c_fora'), '22023');
  perform pg_temp.cobrar('pessoa que nao existe', pg_temp.vincular('duda', 'beto', 'r2', 'inexistente'), 'P0002');
  perform pg_temp.cobrar('ramal que nao existe',  pg_temp.vincular('duda', 'beto', 'inexistente', 'c_beto'), 'P0002');
  perform pg_temp.cobrar('login que nao existe',  pg_temp.vincular('duda', 'inexistente', 'r2', 'c_beto'), 'P0002');
  perform pg_temp.cobrar('beto continua sem vinculo', pg_temp.estado('beto') || ' ' || pg_temp.dono('r2'), '- - -');
  perform pg_temp.cobrar('quem esta de ferias pode', pg_temp.vincular('duda', 'beto', 'r2', 'c_beto'), 'ok');

  -- ---- o vinculo decide quem ouve ----------------------------------------------
  insert into public.call_recordings (id, file_path, atendente_ref)
  values (gen_random_uuid(), 'recordings/vinctest-1.webm', 'agente:' || pg_temp.id('r1'));
  update public.call_recordings set atendente_ref = 'agente:' || pg_temp.id('r1')
   where file_path = 'recordings/vinctest-1.webm' and atendente_ref is null;
  perform pg_temp.cobrar('ana ouve a propria',        pg_temp.ouve('ana'),  1::bigint);
  perform pg_temp.cobrar('gestora ouve a da equipe',  pg_temp.ouve('gil'),  1::bigint);
  perform pg_temp.cobrar('beto nao ouve',             pg_temp.ouve('beto'), 0::bigint);

  -- ---- ramal com gravacao so muda de dono com confirmacao ------------------------
  perform pg_temp.cobrar('repetir igual nao pergunta', pg_temp.vincular('duda', 'ana', 'r1', 'c_ana'), 'ok');
  perform pg_temp.cobrar('soltar o ramal nao pergunta', pg_temp.vincular('duda', 'ana', null, 'c_ana'), 'ok');
  perform pg_temp.cobrar('ramal solto guarda a pessoa', pg_temp.dono('r1'), 'c_ana');
  perform pg_temp.cobrar('ana segue ouvindo o que gravou', pg_temp.ouve('ana'), 1::bigint);
  perform pg_temp.cobrar('passar a outro pede confirmacao', pg_temp.vincular('duda', 'beto', 'r1', 'c_beto'), 'VG001');
  perform pg_temp.cobrar('sem confirmar, nada muda', pg_temp.estado('beto') || ' ' || pg_temp.dono('r1'), 'r2 c_beto c_ana');
  perform pg_temp.cobrar('confirmado, muda', pg_temp.vincular('duda', 'beto', 'r1', 'c_beto', true), 'ok');
  perform pg_temp.cobrar('beto passa a ouvir', pg_temp.ouve('beto'), 1::bigint);

  -- ---- quem ja estava ligado e foi desligado depois --------------------------------
  update public.rh_colaboradores_espelho set status = 'desligado' where origem_id = pg_temp.id('c_beto');
  perform pg_temp.cobrar('trocar so o ramal de quem saiu', pg_temp.vincular('duda', 'beto', null, 'c_beto'), 'ok');
  perform pg_temp.cobrar('quem saiu nao ouve', pg_temp.ouve('beto'), 0::bigint);
  perform pg_temp.cobrar('desligar tudo', pg_temp.vincular('duda', 'beto', null, null), 'ok');
  perform pg_temp.cobrar('login livre', pg_temp.estado('beto'), '- -');

  raise notice 'OK vinculo_login_ramal_pessoa: todos os casos';
end
$teste$;

rollback;
