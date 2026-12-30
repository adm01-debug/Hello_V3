-- Gate de 20261227010000 e 20261227011000: quem ouve qual gravacao.
-- Regra do dono (26/12/2026): atendente as proprias, gestor as da equipe, admin todas; ninguem
-- baixa, nada se apaga e cada escuta fica registrada.
--
-- Pessoas ficticias, criadas e revertidas aqui:
--   ana (atendente, equipe da gil) · beto (atendente, outra equipe) · caio (atendente, abaixo da ana)
--   gil (gestora de ana) · duda (admin) · vera (viewer) · nilo (logado, sem vinculo nenhum)
--   edu (atendente desligado no DP) · ivo (ex-administrador, papel desativado)
-- Pula sozinho enquanto as migrations nao estiverem no banco. Tudo revertido no fim.

\set ON_ERROR_STOP on
begin;
-- Este arquivo tambem roda no banco real. Tudo aqui mexe so nas linhas que ele mesmo cria, e desiste
-- cedo se encontrar tabela ocupada, em vez de fazer o sistema esperar.
set local lock_timeout = '3s';
set local statement_timeout = '30s';

create temp table t_ids (chave text primary key, id uuid not null default gen_random_uuid()) on commit drop;
grant select on t_ids to authenticated;

create function pg_temp.id(p text) returns uuid language sql stable as
  $$ select id from pg_temp.t_ids where chave = p $$;

-- Entra como a pessoa (papel authenticated + sub do JWT), igual ao PostgREST.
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

-- Roda o comando e devolve o SQLSTATE do erro, ou 'linhas=N' quando passou.
create function pg_temp.tentar(p_sql text) returns text language plpgsql as $$
declare v_n bigint;
begin
  execute p_sql;
  get diagnostics v_n = row_count;
  return 'linhas=' || v_n;
exception when others then
  return sqlstate;
end $$;

do $teste$
declare
  v_pessoa text;
  v_alvo   text;
  v_motivo text;
  v_espera text;
  v_json   jsonb;
  v_n      bigint;
begin
  if to_regclass('public.gravacao_escutas') is null
     or to_regprocedure('public.carga_bitrix_gravacoes(jsonb)') is null then
    raise notice 'PULADO: 20261227010000/20261227011000 ainda nao aplicadas neste banco';
    return;
  end if;

  insert into t_ids (chave)
  select unnest(array['ana','beto','caio','gil','duda','vera','nilo','edu','ivo',
                      'c_ana','c_beto','c_caio','c_gil','c_edu','c_ivo','a_ana','a_beto','a_caio','a_gil','a_edu','a_vago',
                      't_x','m_ana','m_beto','m_caio','s_ana','s_beto','s_caio','s_edu','r_ana','r_beto','r_caio','r_edu','r_orfa']);

  -- ---- cenario ------------------------------------------------------------
  insert into auth.users (id, email, aud, role)
  select pg_temp.id(p), 'gravtest-' || p || '@teste.local', 'authenticated', 'authenticated'
    from unnest(array['ana','beto','caio','gil','duda','vera','nilo','edu','ivo']) p;
  insert into public.user_profiles (id, email, full_name)
  select pg_temp.id(p), 'gravtest-' || p || '@teste.local', initcap(p) || ' Gravtest'
    from unnest(array['ana','beto','caio','gil','duda','vera','nilo','edu','ivo']) p
  on conflict (id) do update set full_name = excluded.full_name;

  insert into public.rh_colaboradores_espelho (origem_id, nome, cargo, email, status, supervisor_origem_id)
  values (pg_temp.id('c_gil'),  'Gil Gravtest',  'x', 'gravtest-rh-gil@teste.local',  'ativo', null),
         (pg_temp.id('c_ana'),  'Ána Gravtest',  'x', 'gravtest-rh-ana@teste.local',  'ativo', pg_temp.id('c_gil')),
         (pg_temp.id('c_caio'), 'Caio Gravtest', 'x', 'gravtest-rh-caio@teste.local', 'ativo', pg_temp.id('c_ana')),
         (pg_temp.id('c_beto'), 'Beto Gravtest', 'x', 'gravtest-rh-beto@teste.local', 'ativo', null),
         (pg_temp.id('c_edu'),  'Edu Gravtest',  'x', 'gravtest-rh-edu@teste.local',  'desligado', null),
         (pg_temp.id('c_ivo'),  'Ivo Gravtest',  'x', 'gravtest-rh-ivo@teste.local',  'ativo', null);

  insert into public.agents (id, name, extension, colaborador_origem_id)
  select pg_temp.id('a_' || p), initcap(p) || ' Gravtest', 'gravtest-' || p, pg_temp.id('c_' || p)
    from unnest(array['ana','beto','caio','gil','edu']) p;
  update public.user_profiles set agent_id = pg_temp.id('a_' || p)
    from unnest(array['ana','beto','caio','gil','edu']) p where id = pg_temp.id(p);

  delete from public.user_roles where user_id in (select id from t_ids);
  insert into public.user_roles (user_id, role, is_active)
  values (pg_temp.id('ana'), 'agent', true), (pg_temp.id('beto'), 'agent', true),
         (pg_temp.id('caio'), 'agent', true), (pg_temp.id('gil'), 'supervisor', true),
         (pg_temp.id('duda'), 'admin', true), (pg_temp.id('vera'), 'viewer', true),
         (pg_temp.id('edu'), 'agent', true), (pg_temp.id('ivo'), 'admin', false);
  update public.user_profiles set colaborador_origem_id = pg_temp.id('c_ivo') where id = pg_temp.id('ivo');

  -- Quatro ligacoes do Hello com audio, uma gravacao sem ligacao.
  insert into public.call_sessions (id, caller_name, caller_phone, agent_name, atendente_ref, started_at, status, duration_seconds)
  select pg_temp.id('s_' || p), 'Cliente ficticio', '5511900000001', initcap(p) || ' Gravtest', 'agente:' || pg_temp.id('a_' || p), now(), 'completed', 30
    from unnest(array['ana','beto','caio','edu']) p;
  insert into public.call_recordings (id, call_session_id, file_path)
  select pg_temp.id('r_' || p), pg_temp.id('s_' || p),
         'recordings/' || pg_temp.id('s_' || p) || '/a.webm'
    from unnest(array['ana','beto','caio','edu']) p;
  insert into public.call_recordings (id, file_path)
  values (pg_temp.id('r_orfa'), 'recordings/gravtest-orfa.webm');

  -- Historico antigo pela entrada da carga: 4 ligacoes, 2 com audio, 1 usuario sem pessoa no DP.
  perform public.carga_bitrix_usuarios(jsonb_build_array(
    jsonb_build_object('id','gravtest-1','nome','Ana','sobrenome','Antiga','email','GRAVTEST-rh-ana@teste.local','ativo',false),
    jsonb_build_object('id','gravtest-2','nome','Beto','sobrenome','Antigo','email','gravtest-rh-beto@teste.local','ativo',true),
    -- mesmo e-mail da Caio com outro nome: caixa reaproveitada, nao pode vincular
    jsonb_build_object('id','gravtest-3','nome','Outra','sobrenome','Pessoa','email','gravtest-rh-caio@teste.local','ativo',true)));
  perform pg_temp.cobrar('vinculo por e-mail e nome',
    (select string_agg(id || '=' || (colaborador_origem_id is not null), ' ' order by id)
       from public.bitrix_users where id like 'gravtest-%'),
    'gravtest-1=true gravtest-2=true gravtest-3=false');

  v_json := (select jsonb_agg(jsonb_build_object(
      'ref', 'gravtest-' || n, 'call_id', 'gravtest-call-' || n, 'telefone', '5511900000001',
      'cliente_nome', 'Cliente ficticio', 'atendente_id', 'gravtest-' || least(n, 3), 'atendente_nome', 'Antigo',
      'iniciada_em', '2025-08-20T12:00:00Z', 'duracao_segundos', 10, 'status', 'completed', 'direcao', 'outbound',
      -- 1, 2 e 3 tem som na copia local; a 4 nunca teve
      'detalhe', case when n < 4 then '{"audio":{"copia_local":"x.mp3","bytes":5}}'::jsonb else '{"codigo":"304"}'::jsonb end))
    from generate_series(1, 4) n);
  perform pg_temp.cobrar('carga: primeira vez', public.carga_bitrix_ligacoes(v_json),
    '{"recebidas":4,"inseridas":4,"atualizadas":0,"ja_existiam":0}'::jsonb);
  perform pg_temp.cobrar('carga: repetir nao duplica nem mexe', public.carga_bitrix_ligacoes(v_json),
    '{"recebidas":4,"inseridas":0,"atualizadas":0,"ja_existiam":4}'::jsonb);
  -- A origem ganhou o vinculo da 4 com o Singu e perdeu o nome do cliente: entra o novo, fica o antigo.
  perform pg_temp.cobrar('carga: melhora entra', public.carga_bitrix_ligacoes(
      jsonb_build_array((v_json->3) - 'cliente_nome' || jsonb_build_object('singu_contato_id', pg_temp.id('ana')))),
    '{"recebidas":1,"inseridas":0,"atualizadas":1,"ja_existiam":0}'::jsonb);
  perform pg_temp.cobrar('carga: nada vira vazio',
    (select caller_name || ' ' || (cliente_singu_contato_id = pg_temp.id('ana')) || ' ' || (origem_detalhe->>'codigo')
       from public.call_sessions where origem_ref = 'gravtest-4'), 'Cliente ficticio true 304');
  -- As quatro entram na lista do cenario: o teste tem de passar tambem com o historico real no banco.
  insert into t_ids (chave, id)
  select origem_ref, id from public.call_sessions where origem_sistema = 'bitrix' and origem_ref like 'gravtest-%';

  -- Evento sem destino ativo fica em evento_publicacao_falha; com destino, em outbox. As do Hello
  -- (4) provam que a contagem enxerga o que sai; as antigas nao podem aparecer.
  perform pg_temp.cobrar('barramento: hello sai, antiga nao', (
    select jsonb_build_object('hello', count(*) filter (where origem_sistema is null),
                              'antiga', count(*) filter (where origem_sistema = 'bitrix'))
      from public.call_sessions s
     where s.id in (select id from t_ids)
       and (exists (select 1 from public.outbox o where o::text like '%' || s.id || '%')
         or exists (select 1 from public.evento_publicacao_falha f where f::text like '%' || s.id || '%'))),
    '{"hello":4,"antiga":0}'::jsonb);

  insert into storage.objects (bucket_id, name, metadata)
  values ('call-recordings', 'bitrix/1999/01/9000001.mp3', '{"size": 111}'),
         ('call-recordings', 'bitrix/1999/01/9000002.mp3', '{"size": 222}'),
         ('call-recordings', 'recordings/' || pg_temp.id('s_ana') || '/a.webm', '{"size": 1}'),
         ('data-lake-exports', 'gravtest.ndjson', '{"size": 1}');
  insert into storage.objects (bucket_id, name, owner_id)
  values ('virtual-fax-docs', 'gravtest-fax.pdf', pg_temp.id('ana')::text);
  v_json := jsonb_build_array(
    jsonb_build_object('ref','gravtest-1','caminho','bitrix/1999/01/9000001.mp3','bytes',111,'sha256','a','duracao_segundos',9),
    jsonb_build_object('ref','gravtest-2','caminho','bitrix/1999/01/9000002.mp3','bytes',999,'sha256','b','duracao_segundos',9),
    jsonb_build_object('ref','gravtest-9','caminho','bitrix/1999/01/9000009.mp3','bytes',1,'sha256','c','duracao_segundos',9));
  perform pg_temp.cobrar('audio: tamanho diferente e ligacao ausente nao entram', public.carga_bitrix_gravacoes(v_json),
    '{"recebidas":3,"inseridas":1,"sem_arquivo":["gravtest-2","gravtest-9"],"sem_ligacao":["gravtest-9"]}'::jsonb);
  v_json := jsonb_build_array(
    jsonb_build_object('ref','gravtest-2','caminho','bitrix/1999/01/9000002.mp3','bytes',222,'sha256','b','duracao_segundos',9));
  perform public.carga_bitrix_gravacoes(v_json);
  perform pg_temp.cobrar('audio: repetir nao duplica', public.carga_bitrix_gravacoes(v_json)->>'inseridas', '0');

  -- Texto de tres gravacoes (como a edge transcribe-recording grava) e um feito ao vivo, da ana.
  insert into public.call_transcriptions (gravacao_id, call_session_id, speaker, text)
  values (pg_temp.id('r_ana'), pg_temp.id('s_ana'), 'x', 'gravtest'), (pg_temp.id('r_beto'), pg_temp.id('s_beto'), 'x', 'gravtest'),
         (pg_temp.id('r_orfa'), null, 'x', 'gravtest'),
         ((select id from public.call_recordings where file_path = 'bitrix/1999/01/9000001.mp3'), (select id from t_ids where chave = 'gravtest-1'), 'x', 'gravtest');
  insert into public.call_transcriptions (call_session_id, speaker, text) values (pg_temp.id('s_beto'), 'x', 'gravtest ao vivo');

  -- ---- o que cada um enxerga ---------------------------------------------
  -- com audio / sem audio na lista; gravacoes na tabela; arquivos no bucket
  for v_pessoa, v_json in
    select * from (values
      ('ana',  '{"com":2,"sem":0,"tabela":2}'::jsonb),  -- a dela no Hello + a dela antiga
      ('beto', '{"com":2,"sem":0,"tabela":2}'),
      ('caio', '{"com":1,"sem":0,"tabela":1}'),         -- a antiga de "Outra Pessoa" nao e dele
      ('gil',  '{"com":3,"sem":0,"tabela":3}'),         -- ana (2) + caio, que esta abaixo da ana
      ('duda', '{"com":7,"sem":2,"tabela":7}'),         -- todas, inclusive a sem dono e as sem audio
      ('vera', '{"com":0,"sem":0,"tabela":0}'),
      ('edu',  '{"com":0,"sem":0,"tabela":0}'),         -- desligado no DP: nem as proprias
      ('ivo',  '{"com":0,"sem":0,"tabela":0}'),         -- papel desativado
      ('nilo', '{"com":0,"sem":0,"tabela":0}')) x(p, j)
  loop
    perform pg_temp.entrar(v_pessoa);
    perform pg_temp.cobrar('visao de ' || v_pessoa, jsonb_build_object(
      'com', (select count(*) from public.gravacoes_lista l where l.tem_audio
                and (l.ligacao_id in (select id from pg_temp.t_ids) or l.id = pg_temp.id('r_orfa'))),
      'sem', (select count(*) from public.gravacoes_lista l where not l.tem_audio
                and l.ligacao_id in (select id from pg_temp.t_ids)),
      'tabela', (select count(*) from public.call_recordings r
                  where r.id in (select id from pg_temp.t_ids) or r.file_path like 'bitrix/1999/01/90000%')),
      v_json);
    perform pg_temp.cobrar('bucket fechado para ' || v_pessoa,
      (select count(*) from storage.objects where bucket_id = 'call-recordings'), 0::bigint);
    perform pg_temp.cobrar('exportacoes so para admin: ' || v_pessoa,
      (select count(*) from storage.objects where bucket_id = 'data-lake-exports' and name = 'gravtest.ndjson'),
      case when v_pessoa = 'duda' then 1 else 0 end::bigint);
    perform pg_temp.cobrar('fax da ana visto por ' || v_pessoa,
      (select count(*) from storage.objects where bucket_id = 'virtual-fax-docs' and name = 'gravtest-fax.pdf'),
      case when v_pessoa in ('ana', 'gil', 'duda') then 1 else 0 end::bigint);
    -- Ligacao antiga tem uma porta so, a lista: a tabela nao a devolve a ninguem, entao ranking,
    -- metas e relatorios que somam call_sessions contam so o Hello.
    perform pg_temp.cobrar('ligacoes antigas pela tabela: ' || v_pessoa,
      (select count(*) from public.call_sessions where origem_ref like 'gravtest-%'), 0::bigint);
    -- A tela de historico (funcao) nao pode mostrar mais do que a tabela mostra. A gestora ve a propria e a da
    -- equipe, e o desligado no DP nao ve nada (20261227040000); as antigas nao entram aqui.
    perform pg_temp.cobrar('historico de ' || v_pessoa,
      (select count(*) from json_array_elements(public.get_call_history_with_summaries(1000, 0, '5511900000001')) h
        where (h->>'id')::uuid in (select id from pg_temp.t_ids)),
      case v_pessoa when 'duda' then 4 when 'gil' then 2 when 'ana' then 1 when 'beto' then 1 when 'caio' then 1 else 0 end::bigint);
    -- Transcricao: a de gravacao e a feita ao vivo seguem o audio (20261227030000). O texto ao vivo e do beto.
    perform pg_temp.cobrar('transcricoes de ' || v_pessoa,
      (select count(*) filter (where gravacao_id is not null) || ' de gravacao, ' || count(*) filter (where gravacao_id is null) || ' ao vivo'
         from public.call_transcriptions where text like 'gravtest%'),
      case v_pessoa when 'duda' then '4 de gravacao, 1 ao vivo' when 'ana' then '2 de gravacao, 0 ao vivo'
        when 'gil' then '2 de gravacao, 0 ao vivo' when 'beto' then '1 de gravacao, 1 ao vivo' else '0 de gravacao, 0 ao vivo' end);
    perform pg_temp.cobrar('alterar transcricao de gravacao: ' || v_pessoa,
      pg_temp.tentar('update public.call_transcriptions set text = ''x'' where gravacao_id is not null and text = ''gravtest'''), 'linhas=0');
    perform pg_temp.cobrar('inventar transcricao de gravacao: ' || v_pessoa,
      pg_temp.tentar(format('insert into public.call_transcriptions (gravacao_id, call_session_id, speaker, text) values (%L, %L, ''x'', ''y'')',
        pg_temp.id('r_ana'), pg_temp.id('s_ana'))), '42501');
    -- Ninguem apaga nem altera, admin inclusive.
    perform pg_temp.cobrar('apagar gravacao: ' || v_pessoa,
      pg_temp.tentar(format('delete from public.call_recordings where id = %L', pg_temp.id('r_ana'))), '42501');
    perform pg_temp.cobrar('alterar gravacao: ' || v_pessoa,
      pg_temp.tentar(format('update public.call_recordings set atendente_ref = ''x'' where id = %L', pg_temp.id('r_ana'))), '42501');
    perform pg_temp.cobrar('forjar escuta: ' || v_pessoa,
      pg_temp.tentar(format('insert into public.gravacao_escutas (gravacao_id, usuario_id, resultado) values (%L, %L, ''liberada'')',
        pg_temp.id('r_ana'), pg_temp.id(v_pessoa))), '42501');
    perform pg_temp.cobrar('carga fechada para ' || v_pessoa,
      pg_temp.tentar('select public.carga_bitrix_ligacoes(''[]'')'), '42501');
    perform set_config('role', 'none', true);
  end loop;

  -- Sem som no Hello: a 3 tem na copia local, a 4 nao tem em lugar nenhum.
  perform pg_temp.entrar('duda');
  perform pg_temp.cobrar('audio arquivado aparece como arquivado',
    (select string_agg(t.chave || '=' || l.tem_audio || '/' || l.audio_arquivado, ' ' order by t.chave)
       from public.gravacoes_lista l join pg_temp.t_ids t on t.id = l.ligacao_id where t.chave like 'gravtest-%'),
    'gravtest-1=true/false gravtest-2=true/false gravtest-3=false/true gravtest-4=false/false');
  perform set_config('role', 'none', true);

  -- ---- pedir para ouvir: decisao e registro -------------------------------
  for v_pessoa, v_json in
    select * from (values
      ('ana',  '{"r_ana":"propria","r_beto":null,"r_caio":null,"r_orfa":null}'::jsonb),
      ('beto', '{"r_ana":null,"r_beto":"propria","r_caio":null,"r_orfa":null}'),
      ('gil',  '{"r_ana":"equipe","r_beto":null,"r_caio":"equipe","r_orfa":null}'),
      ('duda', '{"r_ana":"todas","r_beto":"todas","r_caio":"todas","r_orfa":"todas"}'),
      ('vera', '{"r_ana":null,"r_beto":null,"r_caio":null,"r_orfa":null}'),
      ('edu',  '{"r_ana":null,"r_beto":null,"r_edu":null,"r_orfa":null}'),
      ('ivo',  '{"r_ana":null,"r_beto":null,"r_caio":null,"r_orfa":null}'),
      ('nilo', '{"r_ana":null,"r_beto":null,"r_caio":null,"r_orfa":null}')) x(p, j)
  loop
    perform pg_temp.entrar(v_pessoa);
    perform pg_temp.cobrar('pedido de ' || v_pessoa,
      (select jsonb_object_agg(k, (public.gravacao_registrar_escuta(pg_temp.id(k))->>'permitido')::boolean) from jsonb_object_keys(v_json) k),
      (select jsonb_object_agg(k, v is not null) from jsonb_each_text(v_json) e(k, v)));
    perform set_config('role', 'none', true);
    perform pg_temp.cobrar('registro de ' || v_pessoa,
      (select jsonb_object_agg(t.chave, e.acesso) from public.gravacao_escutas e
         join pg_temp.t_ids t on t.id = e.gravacao_id where e.usuario_id = pg_temp.id(v_pessoa)
          and e.resultado = case when e.acesso is null then 'negada' else 'liberada' end
          and e.ouvida_em is not null and e.usuario_email = 'gravtest-' || v_pessoa || '@teste.local'),
      v_json);
  end loop;

  perform pg_temp.entrar('ana');
  perform pg_temp.cobrar('ana ve so as proprias escutas',
    (select count(distinct usuario_id) from public.gravacao_escutas), 1::bigint);
  perform pg_temp.cobrar('transcrever segue a regra de ouvir',
    (public.gravacao_registrar_escuta(pg_temp.id('r_ana'), 'transcrever')->>'permitido')
      || ' ' || (public.gravacao_registrar_escuta(pg_temp.id('r_beto'), 'transcrever')->>'permitido'), 'true false');
  perform pg_temp.cobrar('gravacao inexistente nao vira registro',
    public.gravacao_registrar_escuta(gen_random_uuid()), '{"permitido":false,"motivo":"NAO_ENCONTRADA"}'::jsonb);

  -- ---- cada um envia e registra so o proprio ------------------------------
  perform pg_temp.cobrar('enviar arquivo novo continua funcionando',
    pg_temp.tentar(format('insert into storage.objects (bucket_id, name, owner_id) values (''call-recordings'', %L, %L)',
      'recordings/' || pg_temp.id('s_ana') || '/b.webm', pg_temp.id('ana'))), 'linhas=1');
  perform pg_temp.cobrar('enviar arquivo para a ligacao de outro',
    pg_temp.tentar(format('insert into storage.objects (bucket_id, name, owner_id) values (''call-recordings'', %L, %L)',
      'recordings/' || pg_temp.id('s_beto') || '/intruso.webm', pg_temp.id('ana'))), '42501');
  for v_pessoa in select unnest(array[
      'recordings/' || pg_temp.id('s_ana') || '/../' || pg_temp.id('s_beto') || '/a.webm',
      'recordings/' || pg_temp.id('s_ana') || '/../../bitrix/1999/01/9000002.mp3',
      'recordings/' || pg_temp.id('s_ana') || '/%2e%2e/' || pg_temp.id('s_beto') || '/a.webm',
      'recordings//' || pg_temp.id('s_beto') || '/a.webm',
      'recordings/' || pg_temp.id('s_ana') || '//a.webm',
      'recordings/' || pg_temp.id('s_ana') || '/a.webm?x=1',
      'recordings/' || pg_temp.id('s_ana') || '/a.webm#x',
      'recordings/' || pg_temp.id('s_ana') || '/nunca-enviado.webm'])
  loop
    perform pg_temp.cobrar('registrar caminho ' || regexp_replace(v_pessoa, '[0-9a-f-]{36}', '<id>', 'g'),
      pg_temp.tentar(format('insert into public.call_recordings (call_session_id, file_path) values (%L, %L)', pg_temp.id('s_ana'), v_pessoa)), '42501');
  end loop;
  perform pg_temp.cobrar('apontar linha propria para arquivo alheio',
    pg_temp.tentar(format('insert into public.call_recordings (call_session_id, file_path) values (%L, ''bitrix/1999/01/9000002.mp3'')', pg_temp.id('s_ana'))), '42501');
  perform pg_temp.cobrar('repetir caminho ja registrado',
    pg_temp.tentar(format('insert into public.call_recordings (call_session_id, file_path) values (%L, %L)',
      pg_temp.id('s_ana'), 'recordings/' || pg_temp.id('s_ana') || '/a.webm')), '42501');
  perform pg_temp.cobrar('gravar a propria ligacao continua funcionando',
    pg_temp.tentar(format('insert into public.call_recordings (call_session_id, file_path) values (%L, %L)',
      pg_temp.id('s_ana'), 'recordings/' || pg_temp.id('s_ana') || '/b.webm')), 'linhas=1');
  perform pg_temp.cobrar('enviar arquivo para a pasta das antigas',
    pg_temp.tentar('insert into storage.objects (bucket_id, name) values (''call-recordings'', ''bitrix/1999/01/9000003.mp3'')'), '42501');
  perform pg_temp.cobrar('trocar o proprio vinculo de pessoa',
    pg_temp.tentar(format('update public.user_profiles set colaborador_origem_id = %L where id = %L', pg_temp.id('c_beto'), pg_temp.id('ana'))), '42501');
  perform pg_temp.tentar(format('update public.user_profiles set full_name = ''Beto Gravtest'' where id = %L', pg_temp.id('ana')));
  perform pg_temp.cobrar('trocar o proprio nome nao da acesso',
    public.gravacao_registrar_escuta(pg_temp.id('r_beto'))->>'motivo', 'SEM_PERMISSAO');
  perform pg_temp.cobrar('alterar texto ao vivo de outro',
    pg_temp.tentar(format('update public.call_transcriptions set text = ''x'' where call_session_id = %L', pg_temp.id('s_beto'))), 'linhas=0');
  perform pg_temp.cobrar('inventar ligacao antiga',
    pg_temp.tentar('insert into public.call_sessions (agent_name, origem_sistema, status) values (''Ana Gravtest'', ''bitrix'', ''completed'')'), '42501');
  perform set_config('role', 'none', true);

  -- Papel desativado nao mexe em vinculo.
  perform pg_temp.entrar('ivo');
  perform pg_temp.cobrar('ex-administrador trocar o dono do usuario antigo',
    pg_temp.tentar(format('update public.bitrix_users set colaborador_origem_id = %L where id = ''gravtest-1''', pg_temp.id('c_ivo'))), 'linhas=0');
  perform set_config('role', 'none', true);

  perform pg_temp.entrar('gil');
  perform pg_temp.cobrar('gestora criar ramal ja com o proprio vinculo',
    pg_temp.tentar(format('insert into public.agents (id, name, extension, colaborador_origem_id) values (%L, ''Vago Gravtest'', ''gravtest-vago'', %L)', pg_temp.id('a_vago'), pg_temp.id('c_gil'))), '42501');
  perform pg_temp.cobrar('gestora criar ramal sem vinculo continua funcionando',
    pg_temp.tentar(format('insert into public.agents (id, name, extension) values (%L, ''Vago Gravtest'', ''gravtest-vago'')', pg_temp.id('a_vago'))), 'linhas=1');
  perform pg_temp.cobrar('gestora trocar vinculo por sobreposicao',
    pg_temp.tentar(format('insert into public.agents (id, name, extension, colaborador_origem_id) values (%L, ''Beto Gravtest'', ''gravtest-beto'', %L) on conflict (id) do update set colaborador_origem_id = excluded.colaborador_origem_id', pg_temp.id('a_beto'), pg_temp.id('c_ana'))), '42501');
  perform pg_temp.cobrar('gestora alterar texto ao vivo de outro',
    pg_temp.tentar(format('update public.call_transcriptions set text = ''x'' where call_session_id = %L', pg_temp.id('s_beto'))), 'linhas=0');
  perform pg_temp.cobrar('gestora trocar a pessoa de um ramal',
    pg_temp.tentar(format('update public.agents set colaborador_origem_id = %L where id = %L', pg_temp.id('c_ana'), pg_temp.id('a_beto'))), '42501');
  perform pg_temp.tentar(format('update public.call_sessions set atendente_ref = %L where id = %L', 'agente:' || pg_temp.id('a_gil'), pg_temp.id('s_beto')));
  perform pg_temp.tentar('update public.call_sessions set caller_name = ''x'' where id in (select id from pg_temp.t_ids)');
  perform set_config('role', 'none', true);
  perform pg_temp.cobrar('atendente da ligacao nao muda pelo cliente',
    (select atendente_ref from public.call_sessions where id = pg_temp.id('s_beto')), 'agente:' || pg_temp.id('a_beto'));
  perform pg_temp.cobrar('ligacao antiga nao muda pelo cliente',
    (select count(*) from public.call_sessions where origem_ref like 'gravtest-%' and caller_name = 'x'), 0::bigint);

  -- ---- nem o dono do banco apaga ------------------------------------------
  -- Vale para service_role tambem: o gatilho nao olha quem pede.
  perform pg_temp.cobrar('dono apagar gravacao',       pg_temp.tentar(format('delete from public.call_recordings where id = %L', pg_temp.id('r_ana'))), '42501');
  perform pg_temp.cobrar('dono trocar o atendente da gravacao',
    pg_temp.tentar(format('update public.call_recordings set atendente_ref = ''agente:x'' where id = %L', pg_temp.id('r_beto'))), '42501');
  perform pg_temp.cobrar('dono trocar o arquivo da gravacao',
    pg_temp.tentar(format('update public.call_recordings set file_path = ''recordings/z.webm'' where id = %L', pg_temp.id('r_beto'))), '42501');
  perform pg_temp.cobrar('completar o que estava vazio continua funcionando',
    pg_temp.tentar(format('update public.call_recordings set duration_seconds = 5, atendente_ref = ''agente:x'' where id = %L', pg_temp.id('r_orfa'))), 'linhas=1');
  perform pg_temp.cobrar('dono alterar texto de gravacao',
    pg_temp.tentar(format('update public.call_transcriptions set text = ''x'' where gravacao_id = %L', pg_temp.id('r_ana'))), '42501');
  perform pg_temp.cobrar('dono apagar escuta',         pg_temp.tentar(format('delete from public.gravacao_escutas where usuario_id = %L', pg_temp.id('ana'))), '42501');
  perform pg_temp.cobrar('dono apagar transcricao',    pg_temp.tentar('delete from public.call_transcriptions where text like ''gravtest%'''), '42501');
  perform pg_temp.cobrar('dono alterar escuta',        pg_temp.tentar(format('update public.gravacao_escutas set usuario_nome = ''x'' where usuario_id = %L', pg_temp.id('ana'))), '42501');
  -- TRUNCATE pelo catalogo: este arquivo tambem roda no banco real e o comando travaria a tabela.
  perform pg_temp.cobrar('trava contra esvaziar as quatro tabelas',
    (select count(*) from pg_trigger where tgenabled = 'O' and tgfoid = 'public.gravacao_recusa_apagar()'::regprocedure
        and tgname in ('gravacao_nao_trunca', 'escuta_nao_trunca', 'transcricao_nao_trunca', 'ligacao_nao_trunca')), 4::bigint);
  perform pg_temp.cobrar('dono apagar ligacao antiga',
    pg_temp.tentar('delete from public.call_sessions where origem_ref like ''gravtest-%'''), '42501');
  perform pg_temp.cobrar('dono apagar ligacao com gravacao',
    pg_temp.tentar(format('delete from public.call_sessions where id = %L', pg_temp.id('s_caio'))), '42501');

  update public.user_profiles set agent_id = null where id = pg_temp.id('beto');
  perform pg_temp.cobrar('ramal com gravacao nao se apaga',
    pg_temp.tentar(format('delete from public.agents where id = %L', pg_temp.id('a_beto'))), '42501');
  perform pg_temp.entrar('gil');
  perform pg_temp.cobrar('gestora trocar o id de ramal com gravacao',
    pg_temp.tentar(format('update public.agents set id = gen_random_uuid() where id = %L', pg_temp.id('a_beto'))), '42501');
  perform set_config('role', 'none', true);
  update public.user_profiles set agent_id = pg_temp.id('a_beto') where id = pg_temp.id('beto');
  perform pg_temp.cobrar('banco recusa caminho fora do formato, ate do servidor',
    pg_temp.tentar('insert into public.call_recordings (file_path) values (''bitrix/1999/01/../02/1.mp3'')'), '23514');

  -- ---- resumo e alerta de palavra seguem a regra do audio --------------------
  insert into public.trackers (id, name, keywords) values (pg_temp.id('t_x'), 'gravtest', array['x']);
  insert into public.tracker_matches (tracker_id, call_session_id, matched_keyword, quote)
  select pg_temp.id('t_x'), pg_temp.id('s_' || p), 'x', 'gravtest' from unnest(array['ana','beto']) p;
  insert into public.meeting_summaries (call_session_id, summary, status)
  select pg_temp.id('s_' || p), 'gravtest', 'completed' from unnest(array['ana','beto']) p;
  v_json := '{}';
  foreach v_pessoa in array array['ana','beto','gil','duda','vera','nilo'] loop
    perform pg_temp.entrar(v_pessoa);
    v_json := v_json || jsonb_build_object(v_pessoa, (
      select string_agg(
        (select count(*) from public.meeting_summaries where call_session_id = pg_temp.id('s_' || d)) || '/' ||
        (select count(*) from public.tracker_matches where call_session_id = pg_temp.id('s_' || d)) || '/' ||
        public.ligacao_ouvivel(pg_temp.id('s_' || d))::int, ' ' order by d)
        from unnest(array['ana','beto']) d));
    perform set_config('role', 'none', true);
  end loop;
  perform pg_temp.cobrar('quem ve resumo e alerta da ana e do beto', v_json,
    '{"ana":"1/1/1 0/0/0","beto":"0/0/0 1/1/1","gil":"1/1/1 0/0/0","duda":"1/1/1 1/1/1","vera":"0/0/0 0/0/0","nilo":"0/0/0 0/0/0"}'::jsonb);
  perform pg_temp.entrar('gil');
  perform pg_temp.cobrar('gestora edita resumo da equipe',
    pg_temp.tentar(format('update public.meeting_summaries set edited = true where call_session_id = %L', pg_temp.id('s_ana'))), 'linhas=1');
  perform pg_temp.cobrar('gestora nao edita resumo de outra equipe',
    pg_temp.tentar(format('update public.meeting_summaries set edited = true where call_session_id = %L', pg_temp.id('s_beto'))), 'linhas=0');
  perform pg_temp.cobrar('gestora nao grava alerta em outra equipe',
    pg_temp.tentar(format('insert into public.tracker_matches (tracker_id, call_session_id, matched_keyword, quote) values (%L, %L, ''x'', ''x'')',
      pg_temp.id('t_x'), pg_temp.id('s_beto'))), '42501');
  perform set_config('role', 'none', true);

  -- ---- ligacao sem audio: arquiva com motivo e autor, nao apaga ----------------
  insert into public.call_sessions (id, caller_name, caller_phone, agent_name, atendente_ref, started_at, status, duration_seconds)
  select pg_temp.id('m_' || p), 'Cliente ficticio', '5511900000001', initcap(p) || ' Gravtest', 'agente:' || pg_temp.id('a_' || p), now(),
         case when p = 'caio' then 'active' else 'missed' end, 0
    from unnest(array['ana','beto','caio']) p;
  foreach v_pessoa in array array['ana','gil','duda'] loop
    perform pg_temp.entrar(v_pessoa);
    perform pg_temp.cobrar(v_pessoa || ' apagar ligacao sem audio',
      pg_temp.tentar(format('delete from public.call_sessions where id = %L', pg_temp.id('m_ana'))), '42501');
    perform set_config('role', 'none', true);
  end loop;
  perform pg_temp.cobrar('dono apagar ligacao sem audio',
    pg_temp.tentar(format('delete from public.call_sessions where id = %L', pg_temp.id('m_ana'))), '42501');
  v_n := 0;
  for v_pessoa, v_alvo, v_motivo, v_espera in values
      ('ana',  'm_ana',  'ligacao de teste', '42501'),   ('beto', 'm_ana',  'ligacao de teste', '42501'),
      ('vera', 'm_ana',  'ligacao de teste', '42501'),   ('gil',  'm_beto', 'ligacao de teste', '42501'),
      ('gil',  'm_ana',  '   x  ',           '22023'),   ('gil',  'm_caio', 'ligacao de teste', '55000'),
      ('gil',  'm_ana',  'ligacao de teste', 'linhas=1'), ('duda', 'm_ana',  'ligacao de teste', '55000') loop
    perform pg_temp.entrar(v_pessoa);
    perform pg_temp.cobrar(v_pessoa || ' arquivar ' || v_alvo,
      pg_temp.tentar(format('select public.ligacao_arquivar(%L, %L)', pg_temp.id(v_alvo), v_motivo)), v_espera);
    perform set_config('role', 'none', true);
  end loop;
  perform pg_temp.cobrar('fica o motivo e quem arquivou',
    (select arquivo_motivo || ' ' || (arquivada_por = pg_temp.id('gil')) from public.call_sessions where id = pg_temp.id('m_ana')),
    'ligacao de teste true');
  v_json := '{}';
  foreach v_pessoa in array array['ana','beto','gil','duda','vera'] loop
    perform pg_temp.entrar(v_pessoa);
    v_json := v_json || jsonb_build_object(v_pessoa,
      (select count(*) from public.call_sessions where id = pg_temp.id('m_ana')) || '/' ||
      (select count(*) from public.gravacoes_lista where ligacao_id = pg_temp.id('m_ana')) || '/' ||
      (select count(*) from public.ligacoes_arquivadas() where ligacao_id = pg_temp.id('m_ana')));
    perform set_config('role', 'none', true);
  end loop;
  perform pg_temp.cobrar('arquivada: tabela/lista/arquivadas', v_json,
    '{"ana":"0/0/0","beto":"0/0/0","gil":"0/0/1","duda":"0/0/1","vera":"0/0/0"}'::jsonb);
  perform pg_temp.entrar('ana');
  perform pg_temp.cobrar('atendente grava o arquivamento direto na tabela', pg_temp.tentar(format(
    'update public.call_sessions set arquivada_em = now(), arquivo_motivo = ''x'', caller_name = ''novo'' where id = %L', pg_temp.id('s_ana'))), 'linhas=1');
  perform pg_temp.cobrar('o campo comum muda, o arquivamento nao',
    (select caller_name || ' ' || (arquivada_em is null) || ' ' || (arquivo_motivo is null) from public.call_sessions where id = pg_temp.id('s_ana')),
    'novo true true');
  perform pg_temp.entrar('gil');
  perform pg_temp.cobrar('gestora reabre', pg_temp.tentar(format('select public.ligacao_reabrir(%L, ''arquivada por engano'')', pg_temp.id('m_ana'))), 'linhas=1');
  perform pg_temp.cobrar('volta para as telas', (select count(*) from public.call_sessions where id = pg_temp.id('m_ana')), 1::bigint);
  perform set_config('role', 'none', true);
  perform pg_temp.cobrar('auditoria dos dois passos',
    (select string_agg(action || ':' || (details->>'motivo'), ' | ' order by action) from public.audit_logs where resource_id = pg_temp.id('m_ana')::text
        and user_id = pg_temp.id('gil')), 'ligacao_arquivada:ligacao de teste | ligacao_reaberta:arquivada por engano');
  -- Arquivadas de novo pelo administrador: as contas mais abaixo provam que elas nao entram nos relatorios.
  perform pg_temp.entrar('duda');
  perform pg_temp.cobrar('admin arquiva de qualquer equipe', pg_temp.tentar(format(
    'select public.ligacao_arquivar(x, ''ligacao de teste'') from unnest(array[%L, %L]::uuid[]) x', pg_temp.id('m_ana'), pg_temp.id('m_beto'))), 'linhas=2');
  perform set_config('role', 'none', true);

  -- ---- arquivo e transcricao, como as funcoes usam -------------------------
  perform pg_temp.cobrar('arquivo com o nome exato no armazenamento',
    public.gravacao_arquivo(pg_temp.id('r_ana'))->>'caminho', 'recordings/' || pg_temp.id('s_ana') || '/a.webm');
  perform pg_temp.cobrar('arquivo que nao existe no armazenamento',
    public.gravacao_arquivo(pg_temp.id('r_caio'))->>'caminho', null::text);
  v_json := public.transcricao_reservar(pg_temp.id('r_caio'), pg_temp.id('caio'));
  perform pg_temp.cobrar('primeiro pedido reserva', v_json->>'situacao', 'reservada');
  perform pg_temp.cobrar('segundo pedido espera', public.transcricao_reservar(pg_temp.id('r_caio'), pg_temp.id('gil')), '{"situacao":"enviando"}'::jsonb);
  perform public.transcricao_falhar(pg_temp.id('r_caio'), (v_json->>'reserva')::uuid);
  v_json := public.transcricao_reservar(pg_temp.id('r_caio'), pg_temp.id('gil'));
  perform pg_temp.cobrar('depois da falha reserva de novo', v_json->>'situacao', 'reservada');
  perform pg_temp.cobrar('texto vazio nao conclui',
    pg_temp.tentar(format('select public.transcricao_concluir(%L, %L, ''[]'')', pg_temp.id('r_caio'), v_json->>'reserva')), '22023');
  update public.gravacao_transcricoes set pedida_em = now() - interval '6 minutes' where gravacao_id = pg_temp.id('r_caio');
  perform pg_temp.cobrar('reserva esquecida e retomada', public.transcricao_reservar(pg_temp.id('r_caio'), pg_temp.id('caio'))->>'situacao', 'reservada');
  perform pg_temp.cobrar('quem perdeu a reserva nao grava',
    public.transcricao_concluir(pg_temp.id('r_caio'), (v_json->>'reserva')::uuid, '[{"speaker":"x","text":"gravtest"}]'), false);
  perform pg_temp.cobrar('quem tem a reserva grava',
    public.transcricao_concluir(pg_temp.id('r_caio'), (select reserva from public.gravacao_transcricoes where gravacao_id = pg_temp.id('r_caio')), '[{"speaker":"x","text":"gravtest"}]'), true);
  perform pg_temp.cobrar('pronta nao reserva de novo', public.transcricao_reservar(pg_temp.id('r_caio'), pg_temp.id('gil')), '{"situacao":"pronta"}'::jsonb);
  perform pg_temp.cobrar('um texto so', (select count(*) from public.call_transcriptions where gravacao_id = pg_temp.id('r_caio')), 1::bigint);

  -- ---- relatorios contam so o Hello ----------------------------------------
  insert into public.call_sessions (agent_name, started_at, status, duration_seconds, origem_sistema, origem_ref)
  values ('Ana Gravtest', now(), 'completed', 999, 'bitrix', 'gravtest-5');
  perform pg_temp.cobrar('desempenho sem as antigas',
    (select (p->>'totalCalls') || ' ' || (p->>'avgDuration') from json_array_elements(public.get_agent_performance()) p where p->>'name' = 'Ana Gravtest'), '1 30');
  perform pg_temp.entrar('duda');
  perform pg_temp.cobrar('ranking financeiro sem as antigas',
    (select total_calls || ' ' || total_seconds from public.get_agent_financial_leaderboard(30) where agent_name = 'Ana Gravtest'), '1 30');
  perform set_config('role', 'none', true);

  -- ---- quem sai da equipe, sai da escuta ----------------------------------
  update public.rh_colaboradores_espelho set supervisor_origem_id = pg_temp.id('c_beto') where origem_id = pg_temp.id('c_ana');
  perform pg_temp.entrar('gil');
  perform pg_temp.cobrar('gestora perde a equipe quando o DP muda',
    (select count(*) from public.call_recordings r where r.id in (select id from pg_temp.t_ids) or r.file_path like 'bitrix/1999/01/90000%'), 0::bigint);
  perform set_config('role', 'none', true);

  -- ---- visitante ------------------------------------------------------------
  select count(*) into v_n from (values
    (has_table_privilege('anon', 'public.call_recordings', 'select')),
    (has_table_privilege('anon', 'public.gravacao_escutas', 'select')),
    (has_table_privilege('anon', 'public.gravacoes_lista', 'select')),
    (has_function_privilege('anon', 'public.gravacao_registrar_escuta(uuid,text)', 'execute')),
    (has_function_privilege('anon', 'public.gravacao_atendentes_visiveis()', 'execute')),
    (has_table_privilege('authenticated', 'public.gravacao_transcricoes', 'select')),
    (has_function_privilege('authenticated', 'public.gravacao_arquivo(uuid)', 'execute')),
    (has_function_privilege('authenticated', 'public.transcricao_reservar(uuid,uuid)', 'execute')),
    (has_function_privilege('authenticated', 'public.transcricao_concluir(uuid,uuid,jsonb,numeric)', 'execute')),
    (has_function_privilege('anon', 'public.gravacoes_lista_linhas()', 'execute')),
    (has_function_privilege('authenticated', 'public.gravacao_colaboradores_visiveis()', 'execute')),
    (has_function_privilege('authenticated', 'public.dp_ler_superiores()', 'execute'))) x(pode) where pode;
  perform pg_temp.cobrar('privilegios sobrando', v_n, 0::bigint);

  raise notice 'OK gravacoes_acesso_por_papel: todos os casos';
end
$teste$;

rollback;
