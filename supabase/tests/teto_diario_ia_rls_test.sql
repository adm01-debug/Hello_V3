-- Gate de 20261227050000: teto de IA por funcao e dia, com aviso ao administrador.
--
-- Pessoas ficticias, criadas e revertidas aqui: duda (admin), nina (admin com papel desativado), gil (gestora).
-- Escreve: roda so no banco descartavel (scripts/ci/testes-em-producao.txt).
\set ON_ERROR_STOP on
begin;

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
create function pg_temp.avisos(p_funcao text) returns bigint language sql volatile as $$
  select count(distinct created_at) from public.notifications where source_id like 'ia\_teto:' || p_funcao || ':%'
$$;
create function pg_temp.vagas(p_funcao text, p_vezes int) returns text language plpgsql as $$
declare v text := '';
begin
  for i in 1..p_vezes loop
    v := v || case when (public.ia_reservar(p_funcao) ->> 'permitido')::boolean then 'S' else 'n' end;
  end loop;
  return v;
end $$;

do $teste$
declare
  v_duda constant uuid := gen_random_uuid();
  v_nina constant uuid := gen_random_uuid();
  v_gil  constant uuid := gen_random_uuid();
  v_hoje constant date := (now() at time zone 'America/Sao_Paulo')::date;
  v_p record;
begin
  if to_regprocedure('public.ia_reservar(text)') is null then
    raise notice 'PULADO: 20261227050000 ainda nao aplicada neste banco';
    return;
  end if;

  insert into auth.users (id, email, aud, role)
  values (v_duda, 'ia-duda@teste.local', 'authenticated', 'authenticated'), (v_nina, 'ia-nina@teste.local', 'authenticated', 'authenticated'),
         (v_gil, 'ia-gil@teste.local', 'authenticated', 'authenticated');
  delete from public.user_roles where user_id in (v_duda, v_nina, v_gil);
  insert into public.user_roles (user_id, role, is_active) values (v_duda, 'admin', true), (v_nina, 'admin', false), (v_gil, 'supervisor', true);

  -- ---- 1. a configuracao que vai ao ar ------------------------------------------
  perform pg_temp.cobrar('padrao 20', (public.ia_reservar('ia-teste-padrao') ->> 'teto')::int, 20);
  perform pg_temp.cobrar('ao vivo, chatbot e WhatsApp 100', (select string_agg(public.ia_reservar(f) ->> 'teto', ',')
    from unnest(array['analyze-live-utterance','realtime-analysis','translate-utterance','chatbot-respond','whatsapp-rewrite']) f), '100,100,100,100,100');

  -- ---- 2. conta, barra no teto e avisa uma vez ------------------------------------
  update public.system_settings set value = '{"padrao": 3, "funcoes": {"ia-teste-zero": 0}}' where key = 'ia_teto_diario';
  perform pg_temp.cobrar('duas de tres', pg_temp.vagas('ia-teste', 2), 'SS');
  perform pg_temp.cobrar('ainda sem aviso', (select count(*) from public.notifications where source_id like 'ia\_teto:ia-teste:%'), 0::bigint);
  perform pg_temp.cobrar('a terceira passa, o resto nao', pg_temp.vagas('ia-teste', 4), 'Snnn');
  perform pg_temp.cobrar('contagem', (select format('%s/%s/%s', chamadas, recusadas, teto) from public.ia_uso_diario where funcao = 'ia-teste' and dia = v_hoje), '3/3/3');
  perform pg_temp.cobrar('aviso: um para a admin ativa, nenhum para os demais', (select string_agg(case user_id when v_duda then 'duda' when v_nina then 'nina' when v_gil then 'gil' end, ',')
    from public.notifications where source_id = 'ia_teto:ia-teste:' || v_hoje and user_id in (v_duda, v_nina, v_gil)), 'duda');
  perform pg_temp.cobrar('uma funcao nao gasta a vaga da outra', pg_temp.vagas('ia-teste-outra', 1), 'S');
  perform pg_temp.cobrar('zero desliga, sem aviso', pg_temp.vagas('ia-teste-zero', 2) || pg_temp.avisos('ia-teste-zero'), 'nn0');

  -- ---- 3. muda a configuracao, vira o dia, configuracao ruim --------------------------
  update public.system_settings set value = '{"padrao": 4}' where key = 'ia_teto_diario';
  perform pg_temp.cobrar('teto maior vale na hora', pg_temp.vagas('ia-teste', 2), 'Sn');
  perform pg_temp.cobrar('atingiu de novo no mesmo dia: continua um aviso', (select count(*) from public.notifications
    where source_id = 'ia_teto:ia-teste:' || v_hoje and user_id = v_duda), 1::bigint);
  perform pg_temp.vagas('ia-teste-baixou', 3);
  update public.system_settings set value = '{"padrao": 2}' where key = 'ia_teto_diario';
  perform pg_temp.cobrar('sem aviso antes de baixar', pg_temp.avisos('ia-teste-baixou'), 0::bigint);
  perform pg_temp.cobrar('teto baixou para menos do que ja usou: recusa e avisa uma vez', pg_temp.vagas('ia-teste-baixou', 2) || pg_temp.avisos('ia-teste-baixou'), 'nn1');
  update public.system_settings set value = '{"padrao": 4}' where key = 'ia_teto_diario';
  update public.ia_uso_diario set dia = v_hoje - 1 where funcao = 'ia-teste';
  perform pg_temp.cobrar('no dia seguinte volta', pg_temp.vagas('ia-teste', 1), 'S');
  for v_p in select * from (values ('{}'), ('{"padrao": -5}'), ('{"padrao": "muito"}'), ('{"padrao": 2.5}'), ('{"padrao": 99999999999}'), ('[]'), ('null'),
      ('{"padrao": 9, "funcoes": {"ia-teste-ruim": null}}'), ('{"padrao": 9, "funcoes": {"ia-teste-ruim": "x"}}'), ('{"padrao": 9, "funcoes": "x"}')) x(j) loop
    update public.system_settings set value = v_p.j::jsonb where key = 'ia_teto_diario';
    perform pg_temp.cobrar('configuracao ' || v_p.j || ' nao gasta', pg_temp.vagas('ia-teste-ruim', 1), 'n');
  end loop;
  delete from public.system_settings where key = 'ia_teto_diario';
  perform pg_temp.cobrar('sem configuracao nao gasta', pg_temp.vagas('ia-teste-ruim', 1), 'n');
  perform pg_temp.cobrar('configuracao invalida avisa, uma vez', (select count(*) || ' ' || min(title) from public.notifications
    where source_id = 'ia_teto:ia-teste-ruim:' || v_hoje and user_id = v_duda), '1 Limite diário de IA mal configurado');
  -- O sino fora do ar nao derruba a reserva, e o aviso sai na chamada seguinte.
  insert into public.system_settings (key, value) values ('ia_teto_diario', '{"padrao": 1}');
  alter table public.notifications add constraint ia_teste_sino_quebrado check (source_id not like 'ia\_teto:ia-teste-sino:%') not valid;
  perform pg_temp.cobrar('sino quebrado: a vaga sai', pg_temp.vagas('ia-teste-sino', 2) || pg_temp.avisos('ia-teste-sino'), 'Sn0');
  alter table public.notifications drop constraint ia_teste_sino_quebrado;
  perform pg_temp.cobrar('sino voltou: avisa', pg_temp.vagas('ia-teste-sino', 1) || pg_temp.avisos('ia-teste-sino'), 'n1');
  perform pg_temp.cobrar('nome fora do padrao', pg_temp.tentar('select public.ia_reservar(''x; drop'')'), '23514');

  -- ---- 4. quem le e quem chama --------------------------------------------------------
  perform pg_temp.cobrar('quem reserva', (select string_agg(r || '=' || has_function_privilege(r, 'public.ia_reservar(text)', 'execute'), ' ' order by r)
    from unnest(array['anon','authenticated','service_role']) r), 'anon=false authenticated=false service_role=true');
  for v_p in select * from (values (v_duda, true), (v_nina, false), (v_gil, false)) x(id, ve) loop
    perform set_config('request.jwt.claims', json_build_object('sub', v_p.id, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', v_p.id::text, true);
    perform set_config('role', 'authenticated', true);
    perform pg_temp.cobrar('le a contagem', exists (select 1 from public.ia_uso_diario), v_p.ve);
    perform pg_temp.cobrar('nao zera a contagem', pg_temp.tentar('update public.ia_uso_diario set chamadas = 0') in ('42501', 'linhas=0'), true);
    perform set_config('role', 'none', true);
  end loop;
  perform pg_temp.cobrar('a contagem continua', (select chamadas from public.ia_uso_diario where funcao = 'ia-teste' and dia = v_hoje - 1), 4);

  raise notice 'OK teto_diario_ia: todos os casos';
end
$teste$;

rollback;
