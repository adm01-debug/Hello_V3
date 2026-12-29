-- Gate de 20261227070000: teto mensal da transcricao, fila da automatica e quem ve o que.
--
-- Pessoas ficticias, criadas e revertidas aqui: ana e beto (atendentes), duda (admin).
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
create function pg_temp.reservar(p text) returns text language plpgsql as $$
declare v jsonb := public.transcricao_reservar(pg_temp.id(p), null);
begin
  if v ? 'reserva' then
    insert into pg_temp.t_ids values ('reserva_' || p, (v ->> 'reserva')::uuid) on conflict (chave) do update set id = excluded.id;
  end if;
  return v ->> 'situacao';
end $$;
create function pg_temp.estado(p text) returns text language sql volatile as $$ select situacao from public.gravacao_transcricoes where gravacao_id = pg_temp.id(p) $$;
create function pg_temp.gasto() returns text language sql volatile as $$
  select sum(custo_usd)::numeric(12,2)::text from public.transcricao_gastos where mes = date_trunc('month', now() at time zone 'America/Sao_Paulo')::date
$$;
create function pg_temp.avisos(p_tipo text) returns bigint language sql volatile as $$
  select count(*) from public.notifications where source_id like 'transcricao\_' || p_tipo || ':%' and user_id = pg_temp.id('duda')
$$;
create function pg_temp.fila() returns text language sql volatile as $$
  select coalesce(string_agg(i.chave, ',' order by n), '-') from public.transcricao_pendentes(50) with ordinality f(id, n) join pg_temp.t_ids i on i.id = f.id
$$;
-- O tempo passa so para os envios: `now()` nao anda dentro da transacao.
create function pg_temp.passou(p interval) returns void language sql volatile as $$ update public.transcricao_gastos set criado_em = criado_em - p $$;
create function pg_temp.texto() returns jsonb language sql immutable as $$ select '[{"speaker":"a","text":"fala ficticia","start_time":0,"end_time":1}]'::jsonb $$;

do $teste$
declare
  v_mes constant date := date_trunc('month', now() at time zone 'America/Sao_Paulo')::date;
  v_n record;
begin
  if to_regprocedure('public.transcricao_pendentes(integer)') is null then
    raise notice 'PULADO: 20261227070000 ainda nao aplicada neste banco';
    return;
  end if;

  insert into t_ids (chave) select unnest(array['ana','beto','duda','c_ana','c_beto','a_ana','a_beto','s_ana','s_beto','s_velha',
    'g1','g2','g3','g4','g5','g6','g_antes','g_bitrix','g_conferencia','s_arq','g_arquivada','g_neg','g_vazia']);
  insert into auth.users (id, email, aud, role) select pg_temp.id(p), 'tra-' || p || '@teste.local', 'authenticated', 'authenticated' from unnest(array['ana','beto','duda']) p;
  insert into public.user_profiles (id, email, full_name) select pg_temp.id(p), 'tra-' || p || '@teste.local', initcap(p) || ' Tra' from unnest(array['ana','beto','duda']) p
  on conflict (id) do update set full_name = excluded.full_name;
  insert into public.rh_colaboradores_espelho (origem_id, nome, cargo, status) select pg_temp.id('c_' || p), initcap(p) || ' Tra', 'x', 'ativo' from unnest(array['ana','beto']) p;
  insert into public.agents (id, name, extension, colaborador_origem_id) select pg_temp.id('a_' || p), initcap(p) || ' Tra', 'tra-' || p, pg_temp.id('c_' || p) from unnest(array['ana','beto']) p;
  update public.user_profiles set agent_id = pg_temp.id('a_' || p) from unnest(array['ana','beto']) p where id = pg_temp.id(p);
  delete from public.user_roles where user_id in (select id from t_ids);
  insert into public.user_roles (user_id, role) select pg_temp.id(p), (case p when 'duda' then 'admin' else 'agent' end)::public.app_role from unnest(array['ana','beto','duda']) p;

  insert into public.call_sessions (id, caller_name, caller_phone, agent_name, atendente_ref, status)
  select pg_temp.id('s_' || p), 'Cliente ficticio', '0', initcap(p) || ' Tra', 'agente:' || pg_temp.id('a_' || p), 'completed' from unnest(array['ana','beto']) p;
  insert into public.call_sessions (id, caller_name, caller_phone, agent_name, atendente_ref, status, origem_sistema, origem_ref)
  values (pg_temp.id('s_velha'), 'Cliente ficticio', '0', 'Ana Tra', 'agente:' || pg_temp.id('a_ana'), 'completed', 'bitrix', 'tra-1');
  insert into public.call_sessions (id, caller_name, caller_phone, agent_name, atendente_ref, status, arquivada_em, arquivada_por, arquivo_motivo)
  values (pg_temp.id('s_arq'), 'Cliente ficticio', '0', 'Ana Tra', 'agente:' || pg_temp.id('a_ana'), 'completed', now(), pg_temp.id('duda'), 'ligacao de teste');
  -- g1 a g6: novas, 400 s cada, da ana (impares) e do beto (pares), uma por minuto.
  insert into public.call_recordings (id, call_session_id, file_path, duration_seconds, created_at)
  select pg_temp.id('g' || n), pg_temp.id(case when n % 2 = 1 then 's_ana' else 's_beto' end), format('recordings/tra-g%s.webm', n), 400, now() - interval '30 minutes' + n * interval '1 minute'
    from generate_series(1, 6) n;
  insert into public.call_recordings (id, call_session_id, file_path, duration_seconds, file_size_bytes, created_at)
  values (pg_temp.id('g_antes'), pg_temp.id('s_ana'), 'recordings/tra-antes.webm', 400, null, now() - interval '2 hours'),
         (pg_temp.id('g_bitrix'), pg_temp.id('s_velha'), 'bitrix/2025/01/9000099.mp3', 400, null, now()),
         (pg_temp.id('g_arquivada'), pg_temp.id('s_arq'), 'recordings/tra-arq.webm', 400, null, now()),
         (pg_temp.id('g_conferencia'), null, 'recordings/tra-conf.webm', null, 200000, now());

  -- ---- 1. a configuracao que vai ao ar ------------------------------------------------
  perform pg_temp.cobrar('US$ 15, 0,20 por hora, aviso em 80%', (select format('%s/%s/%s/%s', usd, preco_hora, aviso_percentual, valida) from public.transcricao_config()), '15/0.20/80/t');
  perform pg_temp.cobrar('ligada so dali em diante', (select automatica_desde <= now() and automatica_desde > now() - interval '1 day' from public.transcricao_config()), true);

  -- US$ 0,36 por hora = US$ 0,01 a cada 100 segundos. Teto de US$ 0,16: cabem 1.600 segundos, quatro ligacoes.
  update public.system_settings set value = jsonb_build_object('usd', 0.16, 'preco_hora', 0.36, 'aviso_percentual', 70, 'automatica_desde', now() - interval '1 hour')
   where key = 'transcricao_teto_mensal';

  -- ---- 2. fila: so as novas, da mais antiga para a mais nova, sem as do sistema anterior nem as arquivadas ----
  perform pg_temp.cobrar('fila', pg_temp.fila(), 'g1,g2,g3,g4,g5,g6,g_conferencia');
  perform pg_temp.cobrar('limite da fila', (select count(*) from public.transcricao_pendentes(2)), 2::bigint);

  -- ---- 3. conta, desfechos e chamada da versao antiga da funcao (sem os parametros novos) ----
  perform pg_temp.cobrar('g1 reservada', pg_temp.reservar('g1'), 'reservada');
  perform pg_temp.cobrar('reservado ja conta', pg_temp.gasto(), '0.04');
  perform pg_temp.cobrar('g1 em curso', pg_temp.reservar('g1'), 'enviando');
  perform pg_temp.cobrar('versao antiga conclui', public.transcricao_concluir(p_gravacao => pg_temp.id('g1'), p_reserva => pg_temp.id('reserva_g1'), p_trechos => pg_temp.texto()), true);
  perform pg_temp.cobrar('g1 pronta, nao reserva de novo', pg_temp.reservar('g1') || ' ' || pg_temp.gasto(), 'pronta 0.04');
  perform pg_temp.cobrar('g2 reservada', pg_temp.reservar('g2'), 'reservada');
  perform public.transcricao_falhar(p_gravacao => pg_temp.id('g2'), p_reserva => pg_temp.id('reserva_g2'));
  perform pg_temp.cobrar('versao antiga falha: na duvida, conta', pg_temp.estado('g2') || ' ' || pg_temp.gasto(), 'falhou 0.08');
  perform pg_temp.cobrar('g3 reservada', pg_temp.reservar('g3'), 'reservada');
  perform public.transcricao_falhar(pg_temp.id('g3'), pg_temp.id('reserva_g3'), 'nao_cobrado');
  perform pg_temp.cobrar('nao chegou ao servico: nao conta', pg_temp.estado('g3') || ' ' || pg_temp.gasto(), 'falhou 0.08');
  perform pg_temp.cobrar('chegou a 75% ao reservar a g3: avisa uma vez', pg_temp.avisos('perto'), 1::bigint);
  perform pg_temp.cobrar('g4 reservada', pg_temp.reservar('g4'), 'reservada');
  perform pg_temp.cobrar('passou de 70% de novo no mes: um aviso so', pg_temp.avisos('perto'), 1::bigint);
  perform public.transcricao_falhar(pg_temp.id('g4'), pg_temp.id('reserva_g4'), 'sem_fala', 200);
  perform pg_temp.cobrar('sem fala: cobra a duracao real e nao repete', pg_temp.reservar('g4') || ' ' || pg_temp.gasto(), 'sem_fala 0.10');
  perform pg_temp.cobrar('g5 reservada', pg_temp.reservar('g5'), 'reservada');
  perform pg_temp.cobrar('conclui com a duracao real', public.transcricao_concluir(pg_temp.id('g5'), pg_temp.id('reserva_g5'), pg_temp.texto(), 300), true);
  perform pg_temp.cobrar('gasto acertado', pg_temp.gasto(), '0.13');
  perform pg_temp.cobrar('desfecho desconhecido', pg_temp.tentar(format('select public.transcricao_falhar(%L, %L, ''x'')', pg_temp.id('g5'), pg_temp.id('reserva_g5'))), '22023');

  -- ---- 4. teto: marca sem texto, avisa uma vez, e um clique resolve no mes seguinte -------------
  perform pg_temp.cobrar('nao cabe mais', pg_temp.reservar('g6') || ' ' || pg_temp.gasto(), 'sem_texto 0.13');
  perform pg_temp.cobrar('avisa que acabou', pg_temp.avisos('teto'), 1::bigint);
  perform pg_temp.cobrar('clicar no mesmo mes nao gasta nem avisa de novo', pg_temp.reservar('g6') || ' ' || pg_temp.avisos('teto') || ' ' || pg_temp.gasto(), 'sem_texto 1 0.13');
  perform pg_temp.cobrar('a que falhou agora espera, e a marcada nao volta', pg_temp.fila(), 'g_conferencia');
  perform pg_temp.passou('61 minutes');
  perform pg_temp.cobrar('uma hora depois, as que falharam voltam', pg_temp.fila(), 'g2,g3,g_conferencia');
  perform pg_temp.cobrar('duracao desconhecida: calcula pelo tamanho, para mais', pg_temp.reservar('g_conferencia'), 'reservada');
  perform pg_temp.cobrar('200 kB = 100 s', (select segundos from public.transcricao_gastos where gravacao_id = pg_temp.id('g_conferencia')), 100::numeric);
  update public.transcricao_gastos set mes = (v_mes - interval '1 month')::date;
  perform pg_temp.cobrar('no mes seguinte, um clique transcreve', pg_temp.reservar('g6') || ' ' || pg_temp.gasto(), 'reservada 0.04');

  -- ---- 5. desistencias e vaga esquecida ------------------------------------------------------------
  perform pg_temp.reservar('g3');
  perform public.transcricao_falhar(pg_temp.id('g3'), pg_temp.id('reserva_g3'), 'nao_cobrado');
  perform pg_temp.passou('5 hours');
  perform pg_temp.cobrar('segunda falha: 5 horas ainda nao bastam', pg_temp.fila(), 'g2');
  perform pg_temp.passou('61 minutes');
  perform pg_temp.cobrar('seis horas depois, a terceira', pg_temp.fila() || ' ' || pg_temp.avisos('desistiu'), 'g2,g3 0');
  perform pg_temp.reservar('g3');
  perform public.transcricao_falhar(pg_temp.id('g3'), pg_temp.id('reserva_g3'), 'nao_cobrado');
  perform pg_temp.passou('48 hours');
  perform pg_temp.cobrar('tres envios sem sucesso: a automatica desiste e avisa, o clique ainda pode', pg_temp.fila() || ' ' || pg_temp.avisos('desistiu') || ' ' || pg_temp.reservar('g3'), 'g2 1 reservada');
  update public.gravacao_transcricoes set pedida_em = now() - interval '20 minutes' where gravacao_id = pg_temp.id('g6');
  perform pg_temp.passou('61 minutes');
  perform pg_temp.cobrar('vaga esquecida volta para a fila', pg_temp.fila(), 'g2,g6');
  perform pg_temp.cobrar('retomada', pg_temp.reservar('g6'), 'reservada');
  perform pg_temp.cobrar('os dois envios contam', (select count(*) || ' ' || sum(custo_usd)::numeric(12,2) from public.transcricao_gastos where gravacao_id = pg_temp.id('g6')), '2 0.08');
  perform pg_temp.cobrar('gravacao que nao existe', public.transcricao_reservar(gen_random_uuid(), null) ->> 'situacao', null::text);

  -- Chave vencida ou credito no fim: ninguem perde a vez, e os administradores ficam sabendo uma vez por dia.
  update public.gravacao_transcricoes set situacao = 'falhou' where gravacao_id = pg_temp.id('g2');
  for v_n in select * from generate_series(1, 4) n loop
    perform pg_temp.reservar('g2');
    perform public.transcricao_falhar(pg_temp.id('g2'), pg_temp.id('reserva_g2'), 'servico_recusou');
  end loop;
  perform pg_temp.cobrar('servico recusando: a fila espera', pg_temp.fila(), '-');
  perform pg_temp.cobrar('um aviso so', pg_temp.avisos('servico'), 1::bigint);
  perform pg_temp.cobrar('nada foi cobrado', (select sum(custo_usd) from public.transcricao_gastos where situacao = 'servico_recusou'), 0::numeric);
  update public.transcricao_gastos set criado_em = now() - interval '31 minutes' where situacao = 'servico_recusou';
  perform pg_temp.cobrar('meia hora depois, tenta de novo: recusa do servico nao e tentativa', pg_temp.fila(), 'g2');
  update public.transcricao_meses set avisado_servico_em = now() - interval '25 hours';
  perform pg_temp.reservar('g2');
  perform public.transcricao_falhar(pg_temp.id('g2'), pg_temp.id('reserva_g2'), 'servico_recusou');
  perform pg_temp.cobrar('no dia seguinte avisa de novo', pg_temp.avisos('servico'), 2::bigint);
  update public.transcricao_gastos set criado_em = now() - interval '31 minutes' where situacao = 'servico_recusou';

  -- ---- 6. configuracao ruim nao gasta, e avisa; zero e desligar -------------------------------------
  delete from public.notifications where source_id like 'transcricao\_%';
  update public.transcricao_meses set avisado_teto_em = null, avisado_perto_em = null;
  for v_n in select * from (values ('{}'), ('[]'), ('null'), ('{"usd": "15", "preco_hora": 0.2}'), ('{"usd": -1, "preco_hora": 0.2}'), ('{"usd": 15, "preco_hora": 0}'), ('{"usd": 15}')) x(j) loop
    update public.system_settings set value = v_n.j::jsonb where key = 'transcricao_teto_mensal';
    perform pg_temp.cobrar('configuracao ' || v_n.j || ': recusa sem marcar', pg_temp.reservar('g2') || ' ' || pg_temp.estado('g2'), 'configuracao_invalida falhou');
  end loop;
  perform pg_temp.cobrar('a tarefa tambem confere', public.transcricao_conferir_config(), false);
  perform pg_temp.cobrar('ruim avisa uma vez, com aviso proprio', (select count(*) || ' ' || min(title) from public.notifications where source_id like 'transcricao\_config:%' and user_id = pg_temp.id('duda')), '1 Transcrição parada: teto mal configurado');
  perform pg_temp.cobrar('e nao gasta o aviso do teto', pg_temp.avisos('teto'), 0::bigint);
  update public.transcricao_meses set avisado_config_em = now() - interval '25 hours';
  perform public.transcricao_conferir_config();
  perform pg_temp.cobrar('no dia seguinte avisa de novo', pg_temp.avisos('config'), 2::bigint);
  update public.system_settings set value = jsonb_build_object('usd', 0.01, 'preco_hora', 0.36, 'automatica_desde', now() - interval '1 hour') where key = 'transcricao_teto_mensal';
  perform pg_temp.cobrar('consertada: a ligacao volta sozinha para a fila', pg_temp.fila(), 'g2');
  perform pg_temp.cobrar('e o aviso do teto sai quando ele chega', pg_temp.reservar('g2') || ' ' || pg_temp.avisos('teto'), 'sem_texto 1');
  delete from public.notifications where source_id like 'transcricao\_%';
  update public.transcricao_meses set avisado_teto_em = null, avisado_perto_em = null;

  -- Duracao ou tamanho sem sentido: meia hora, para mais, e nunca trava a fila.
  update public.system_settings set value = '{"usd": 15, "preco_hora": 0.2}' where key = 'transcricao_teto_mensal';
  insert into public.call_recordings (id, call_session_id, file_path, duration_seconds, file_size_bytes, created_at)
  values (pg_temp.id('g_neg'), null, 'recordings/tra-neg.webm', -5, null, now()), (pg_temp.id('g_vazia'), null, 'recordings/tra-vazia.webm', 0, 0, now());
  perform pg_temp.cobrar('negativa e vazia', pg_temp.reservar('g_neg') || ' ' || pg_temp.reservar('g_vazia'), 'reservada reservada');
  perform pg_temp.cobrar('contam meia hora cada', (select string_agg(segundos::int::text, ',') from public.transcricao_gastos where gravacao_id in (pg_temp.id('g_neg'), pg_temp.id('g_vazia'))), '1800,1800');
  update public.system_settings set value = '{"usd": 0, "preco_hora": 0.2}' where key = 'transcricao_teto_mensal';
  perform pg_temp.cobrar('zero desliga sem aviso', pg_temp.reservar('g2') || ' ' || pg_temp.avisos('teto'), 'sem_texto 0');
  update public.system_settings set value = '{"usd": 15, "preco_hora": 0.2, "automatica_desde": null}' where key = 'transcricao_teto_mensal';
  perform pg_temp.cobrar('sem data, a automatica para e o clique segue', pg_temp.fila() || ' ' || pg_temp.reservar('g2'), '- reservada');

  -- ---- 7. quem ve o que ---------------------------------------------------------------------------------
  for v_n in select * from (values ('ana', 'g1,g3,g5'), ('beto', 'g2,g4,g6'), ('duda', 'g1,g2,g3,g4,g5,g6,g_conferencia,g_neg,g_vazia')) x(p, ve) loop
    perform pg_temp.cobrar(v_n.p || ' ve a situacao das que pode ouvir', pg_temp.como(v_n.p,
      'select string_agg(i.chave, '','' order by i.chave collate "C") from public.gravacao_transcricoes t join pg_temp.t_ids i on i.id = t.gravacao_id where t.situacao is not null'), v_n.ve);
    perform pg_temp.cobrar(v_n.p || ' le o gasto', pg_temp.como(v_n.p, 'select (count(*) > 0)::text from public.transcricao_gastos'), (v_n.p = 'duda')::text);
    perform pg_temp.cobrar(v_n.p || ' nao muda a situacao', pg_temp.como(v_n.p, format('select pg_temp.tentar(%L)', 'update public.gravacao_transcricoes set situacao = ''falhou''')) in ('42501', 'linhas=0'), true);
  end loop;
  perform pg_temp.cobrar('cliente nao reserva nem ve a fila', (select string_agg(has_function_privilege(r, f, 'execute')::text, ',')
    from unnest(array['anon','authenticated']) r, unnest(array['public.transcricao_reservar(uuid,uuid)', 'public.transcricao_pendentes(integer)', 'public.transcricao_falhar(uuid,uuid,text,numeric)']) f), 'false,false,false,false,false,false');
  perform pg_temp.cobrar('gasto nao se apaga', pg_temp.tentar('delete from public.transcricao_gastos'), '42501');

  raise notice 'OK transcricao_automatica: todos os casos';
end
$teste$;

rollback;
