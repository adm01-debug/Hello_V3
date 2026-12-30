-- Gate de 20261227030000: texto ao vivo e fax seguem a regra do audio; desligado deixa de ser gestor em tudo;
-- arquivar pede motivo e autor de todos; controle de transcricao nao se esvazia.
--
-- Pessoas ficticias, criadas e revertidas aqui: ana (atendente, equipe da gil), beto (outra equipe),
-- gil (gestora), duda (admin), vera (viewer), nilo (logado, sem vinculo).
-- Escreve: roda so no banco descartavel (scripts/ci/testes-em-producao.txt).
\set ON_ERROR_STOP on
begin;

create temp table t_ids (chave text primary key, id uuid not null default gen_random_uuid()) on commit drop;
grant select on t_ids to authenticated;
create function pg_temp.id(p text) returns uuid language sql stable as $$ select id from pg_temp.t_ids where chave = p $$;
create function pg_temp.entrar(p text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(p), 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', pg_temp.id(p)::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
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
-- Como a pessoa `p`, roda `p_sql` (que devolve texto).
create function pg_temp.como(p text, p_sql text) returns text language plpgsql as $$
declare v text;
begin
  perform pg_temp.entrar(p);
  execute p_sql into v;
  perform set_config('role', 'none', true);
  return v;
end $$;

do $teste$
declare
  v_t text; v_p text; v_json jsonb;
  v_tabelas constant text[] := array['call_transcriptions', 'call_transcripts_searchable', 'call_summaries', 'call_analyses',
                                     'call_key_moments', 'call_translations', 'live_assist_signals'];
begin
  if to_regprocedure('public.pessoa_visivel(text)') is null then
    raise notice 'PULADO: 20261227030000 ainda nao aplicada neste banco';
    return;
  end if;

  insert into t_ids (chave) select unnest(array['ana','beto','gil','duda','vera','nilo',
    'c_ana','c_beto','c_gil','a_ana','a_beto','a_gil','s_ana','s_beto','rec','orb','park']);
  insert into auth.users (id, email, aud, role)
  select pg_temp.id(p), 'txt-' || p || '@teste.local', 'authenticated', 'authenticated' from unnest(array['ana','beto','gil','duda','vera','nilo']) p;
  insert into public.user_profiles (id, email, full_name)
  select pg_temp.id(p), 'txt-' || p || '@teste.local', initcap(p) || ' Txt' from unnest(array['ana','beto','gil','duda','vera','nilo']) p
  on conflict (id) do update set full_name = excluded.full_name;
  insert into public.rh_colaboradores_espelho (origem_id, nome, cargo, status, supervisor_origem_id)
  values (pg_temp.id('c_gil'), 'Gil Txt', 'x', 'ativo', null), (pg_temp.id('c_ana'), 'Ana Txt', 'x', 'ativo', pg_temp.id('c_gil')),
         (pg_temp.id('c_beto'), 'Beto Txt', 'x', 'ativo', null);
  insert into public.agents (id, name, extension, colaborador_origem_id)
  select pg_temp.id('a_' || p), initcap(p) || ' Txt', 'txt-' || p, pg_temp.id('c_' || p) from unnest(array['ana','beto','gil']) p;
  update public.user_profiles set agent_id = pg_temp.id('a_' || p) from unnest(array['ana','beto','gil']) p where id = pg_temp.id(p);
  delete from public.user_roles where user_id in (select id from t_ids);
  insert into public.user_roles (user_id, role, is_active)
  values (pg_temp.id('ana'), 'agent', true), (pg_temp.id('beto'), 'agent', true), (pg_temp.id('gil'), 'supervisor', true),
         (pg_temp.id('duda'), 'admin', true), (pg_temp.id('vera'), 'viewer', true);

  -- ---- 1. texto ao vivo ------------------------------------------------------
  -- Cada atendente grava a propria ligacao e o texto dela, como a tela faz.
  foreach v_p in array array['ana','beto'] loop
    perform pg_temp.entrar(v_p);
    insert into public.call_sessions (id, caller_name, agent_name, started_at, status)
    values (pg_temp.id('s_' || v_p), 'Cliente ficticio', initcap(v_p) || ' Txt', now(), 'completed');
    insert into public.call_transcriptions (call_session_id, speaker, text) values (pg_temp.id('s_' || v_p), 'agent', 'txt');
    insert into public.call_analyses (call_session_id, message_analyzed) values (pg_temp.id('s_' || v_p), 'txt');
    insert into public.call_summaries (call_session_id, summary) values (pg_temp.id('s_' || v_p), 'txt');
    insert into public.call_transcripts_searchable (call_session_id, full_text, agent_name)
    values (pg_temp.id('s_' || v_p), 'txt', initcap(v_p) || ' Txt')
    on conflict (call_session_id) do update set full_text = excluded.full_text;
    perform set_config('role', 'none', true);
    insert into public.call_key_moments (call_session_id, moment_type, quote, timestamp_seconds) values (pg_temp.id('s_' || v_p), 'objection', 'txt', 1);
    insert into public.call_translations (call_session_id, speaker, source_lang, target_lang, original_text, translated_text)
    values (pg_temp.id('s_' || v_p), 'agent', 'pt', 'en', 'txt', 'txt');
    insert into public.live_assist_signals (call_session_id, agent_name, intent, suggestion, trigger_text)
    values (pg_temp.id('s_' || v_p), initcap(v_p) || ' Txt', 'x', 'x', 'txt');
  end loop;
  foreach v_t in array v_tabelas loop
    v_json := '{}';
    foreach v_p in array array['ana','beto','gil','duda','vera','nilo'] loop
      v_json := v_json || jsonb_build_object(v_p, pg_temp.como(v_p, format(
        'select count(*) filter (where call_session_id = %L) || ''/'' || count(*) filter (where call_session_id = %L) from public.%I',
        pg_temp.id('s_ana'), pg_temp.id('s_beto'), v_t)));
    end loop;
    perform pg_temp.cobrar(v_t || ' da ana/do beto', v_json,
      '{"ana":"1/0","beto":"0/1","gil":"1/0","duda":"1/1","vera":"0/0","nilo":"0/0"}'::jsonb);
    perform pg_temp.cobrar(v_t || ': gestora nao mexe em outra equipe', pg_temp.como('gil', format(
      'select pg_temp.tentar(%L)', format('delete from public.%I where call_session_id = %L', v_t, pg_temp.id('s_beto')))), 'linhas=0');
  end loop;

  -- ---- 2. fax ----------------------------------------------------------------
  foreach v_p in array array['ana','beto'] loop
    perform pg_temp.cobrar(v_p || ' envia fax', pg_temp.como(v_p, 'select pg_temp.tentar(''insert into public.virtual_fax (to_number, subject, direction, status)
      values (''''0'''', ''''txt'''', ''''outbound'''', ''''pending'''')'')'), 'linhas=1');
  end loop;
  insert into public.virtual_fax (to_number, subject, direction, status, created_by) values ('0', 'txt', 'inbound', 'received', null);
  perform pg_temp.cobrar('o banco preenche o autor',
    (select string_agg(coalesce((select chave from t_ids where id::text = created_by), '-'), ',' order by created_by nulls last) is not null
       and count(*) filter (where created_by in (pg_temp.id('ana')::text, pg_temp.id('beto')::text)) = 2 from public.virtual_fax where subject = 'txt'), true);
  v_json := '{}';
  foreach v_p in array array['ana','beto','gil','duda','vera','nilo'] loop
    v_json := v_json || jsonb_build_object(v_p, pg_temp.como(v_p, 'select count(*)::text from public.virtual_fax where subject = ''txt'''));
  end loop;
  perform pg_temp.cobrar('quantos fax cada um ve', v_json, '{"ana":"1","beto":"1","gil":"1","duda":"3","vera":"0","nilo":"0"}'::jsonb);
  insert into storage.objects (bucket_id, name, owner_id)
  select 'virtual-fax-docs', 'txt/' || p || '.pdf', pg_temp.id(p)::text from unnest(array['ana','beto']) p;
  v_json := '{}';
  foreach v_p in array array['ana','beto','gil','duda','vera','nilo'] loop
    v_json := v_json || jsonb_build_object(v_p, pg_temp.como(v_p, 'select coalesce(string_agg(name, '','' order by name), ''-'') from storage.objects where name like ''txt/%'''));
  end loop;
  perform pg_temp.cobrar('arquivo do fax', v_json, '{"ana":"txt/ana.pdf","beto":"txt/beto.pdf","gil":"txt/ana.pdf","duda":"txt/ana.pdf,txt/beto.pdf","vera":"-","nilo":"-"}'::jsonb);
  perform pg_temp.cobrar('ninguem apaga arquivo de fax', pg_temp.como('gil', 'select pg_temp.tentar(''delete from storage.objects where name like ''''txt/%'''''')'), 'linhas=0');

  -- Exportacao: le/envia/apaga. So administrador le e envia; ninguem apaga pelo cliente.
  insert into storage.objects (bucket_id, name) values ('data-lake-exports', 'txt/exportacao.ndjson');
  v_json := '{}';
  foreach v_p in array array['ana','gil','duda','vera','nilo'] loop
    v_json := v_json || jsonb_build_object(v_p, pg_temp.como(v_p, format('select (select count(*) from storage.objects where name = ''txt/exportacao.ndjson'')
      || ''/'' || pg_temp.tentar(%L) || ''/'' || pg_temp.tentar(%L)',
      format('insert into storage.objects (bucket_id, name) values (''data-lake-exports'', ''txt/%s.ndjson'')', v_p),
      'delete from storage.objects where bucket_id = ''data-lake-exports'' and name like ''txt/%''')));
  end loop;
  perform pg_temp.cobrar('exportacao: le/envia/apaga', v_json, '{"ana":"0/42501/linhas=0","gil":"0/42501/linhas=0","duda":"1/linhas=1/linhas=0","vera":"0/42501/linhas=0","nilo":"0/42501/linhas=0"}'::jsonb);
  perform pg_temp.cobrar('fax continua sendo enviado', pg_temp.como('ana', format('select pg_temp.tentar(%L)',
    'insert into storage.objects (bucket_id, name) values (''virtual-fax-docs'', ''txt/novo.pdf'')')), 'linhas=1');

  -- Estacionada: quem atende ve enquanto espera; depois de puxada, so os envolvidos, o gestor deles e admin.
  insert into public.call_park_orbits (id, name, slot_start, slot_end) values (pg_temp.id('orb'), 'txt', 901, 909);
  perform pg_temp.cobrar('ana estaciona', pg_temp.como('ana', format('select pg_temp.tentar(%L)', format(
    'insert into public.parked_calls (id, orbit_id, slot_number, contact_phone, parked_by, status, expires_at) values (%L, %L, 901, ''0'', %L, ''parked'', now() + interval ''5 min'')',
    pg_temp.id('park'), pg_temp.id('orb'), pg_temp.id('ana')))), 'linhas=1');
  foreach v_t in array array['esperando','puxada'] loop
    v_json := '{}';
    foreach v_p in array array['ana','beto','gil','duda','vera'] loop
      v_json := v_json || jsonb_build_object(v_p, pg_temp.como(v_p, format('select count(*)::text from public.parked_calls where id = %L', pg_temp.id('park'))));
    end loop;
    perform pg_temp.cobrar('estacionada, ' || v_t, v_json, case v_t when 'esperando' then '{"ana":"1","beto":"1","gil":"1","duda":"1","vera":"0"}'
      else '{"ana":"1","beto":"0","gil":"1","duda":"1","vera":"0"}' end::jsonb);
    if v_t = 'esperando' then
      perform pg_temp.cobrar('ana puxa de volta', pg_temp.como('ana', format('select pg_temp.tentar(%L)', format(
        'update public.parked_calls set status = ''retrieved'', retrieved_by = %L, retrieved_at = now() where id = %L and status = ''parked''',
        pg_temp.id('ana'), pg_temp.id('park')))), 'linhas=1');
    end if;
  end loop;
  perform pg_temp.como('duda', format('select pg_temp.tentar(%L)', 'delete from public.parked_calls'));
  perform pg_temp.cobrar('ninguem apaga estacionada', (select count(*) from public.parked_calls where id = pg_temp.id('park')), 1::bigint);

  -- ---- 3. desligado deixa de ser gestor em tudo --------------------------------
  perform pg_temp.cobrar('gil e gestora', pg_temp.como('gil', 'select public.is_admin_or_supervisor() || '' '' || public.get_user_role()'), 'true supervisor');
  update public.rh_colaboradores_espelho set status = 'ferias' where origem_id = pg_temp.id('c_gil');
  perform pg_temp.cobrar('ferias nao tira o papel', pg_temp.como('gil', 'select public.is_admin_or_supervisor()::text'), 'true');
  update public.rh_colaboradores_espelho set data_desligamento = current_date + 10 where origem_id = pg_temp.id('c_gil');
  perform pg_temp.cobrar('saida marcada para depois nao tira o papel', pg_temp.como('gil', 'select public.is_admin_or_supervisor()::text'), 'true');
  update public.rh_colaboradores_espelho set status = 'desligado' where origem_id = pg_temp.id('c_gil');
  perform pg_temp.cobrar('desligada perde o papel', pg_temp.como('gil',
    'select public.is_admin_or_supervisor() || '' '' || public.is_supervisor() || '' '' || public.has_role(auth.uid(), ''supervisor'') || '' '' || public.get_user_role()'),
    'false false false agent');
  perform pg_temp.cobrar('e nao ve mais ligacao nem auditoria de chamada', pg_temp.como('gil',
    'select (select count(*) from public.call_sessions) || ''/'' || (select count(*) from public.call_control_audit_logs)'), '0/0');
  perform pg_temp.cobrar('a mudanca ficou registrada',
    (select count(*) > 0 from public.audit_logs where created_at > now() - interval '1 minute' and details::text like '%' || pg_temp.id('gil') || '%'), true);
  update public.user_roles set is_active = true where user_id = pg_temp.id('gil');
  perform pg_temp.cobrar('devolver o papel a quem saiu nao pega', pg_temp.como('gil', 'select public.is_admin_or_supervisor()::text'), 'false');
  update public.rh_colaboradores_espelho set status = 'ativo', data_desligamento = null where origem_id = pg_temp.id('c_gil');
  update public.user_roles set is_active = true where user_id = pg_temp.id('gil');
  perform pg_temp.cobrar('quem voltou recebe o papel de novo', pg_temp.como('gil', 'select public.is_admin_or_supervisor()::text'), 'true');
  update public.rh_colaboradores_espelho set status = 'desligado' where origem_id = pg_temp.id('c_ana');
  perform pg_temp.cobrar('so quem saiu e afetado', (select string_agg(is_active::text, ',') from public.user_roles where user_id in (pg_temp.id('gil'), pg_temp.id('duda'))), 'true,true');

  -- ---- 4. arquivar pelo servidor -------------------------------------------------
  perform pg_temp.cobrar('servidor sem motivo', pg_temp.tentar(format('update public.call_sessions set arquivada_em = now() where id = %L', pg_temp.id('s_beto'))), '23514');
  perform pg_temp.cobrar('servidor com motivo e sem autor', pg_temp.tentar(format(
    'update public.call_sessions set arquivada_em = now(), arquivo_motivo = ''limpeza de teste'' where id = %L', pg_temp.id('s_beto'))), '23514');
  perform pg_temp.cobrar('motivo em branco', pg_temp.tentar(format(
    'update public.call_sessions set arquivada_em = now(), arquivo_motivo = ''      '', arquivada_por = %L where id = %L', pg_temp.id('duda'), pg_temp.id('s_beto'))), '23514');
  perform pg_temp.cobrar('com motivo e autor', pg_temp.tentar(format(
    'update public.call_sessions set arquivada_em = now(), arquivo_motivo = ''limpeza de teste'', arquivada_por = %L where id = %L', pg_temp.id('duda'), pg_temp.id('s_beto'))), 'linhas=1');
  perform pg_temp.cobrar('fica na auditoria', (select count(*) from public.audit_logs where resource_id = pg_temp.id('s_beto')::text
    and action = 'ligacao_arquivada' and details->>'direto_na_tabela' = 'true'), 1::bigint);
  perform pg_temp.cobrar('admin reabre pela funcao', pg_temp.como('duda', format('select pg_temp.tentar(%L)', format('select public.ligacao_reabrir(%L, ''engano do teste'')', pg_temp.id('s_beto')))), 'linhas=1');
  perform pg_temp.cobrar('pela funcao nao registra duas vezes', (select count(*) from public.audit_logs where resource_id = pg_temp.id('s_beto')::text
    and action = 'ligacao_reaberta'), 1::bigint);

  -- ---- 5. controle de transcricao -------------------------------------------------
  insert into public.call_recordings (id, call_session_id, file_path) values (pg_temp.id('rec'), pg_temp.id('s_beto'), 'recordings/' || pg_temp.id('s_beto') || '/a.webm');
  perform public.transcricao_reservar(pg_temp.id('rec'), pg_temp.id('beto'));
  perform pg_temp.cobrar('dono nao apaga o controle', pg_temp.tentar('delete from public.gravacao_transcricoes'), '42501');
  perform pg_temp.cobrar('trava contra esvaziar', (select count(*) from pg_trigger where tgenabled = 'O' and tgname = 'gravacao_transcricao_nao_trunca'), 1::bigint);
  -- Em producao o servidor pula a RLS; no banco de teste, nao. O teste imita a producao, senao nem veria a linha.
  -- O banco de teste tambem devolve o privilegio de apagar; a recusa vale com ou sem ele.
  -- Atributo reservado: so superusuario concede. No banco do CI quem roda e
  -- `postgres`; em producao a role ja nasce com o atributo.
  if not exists (select 1 from pg_roles where rolname = 'service_role' and rolbypassrls) then
    alter role service_role bypassrls;
  end if;
  perform set_config('role', 'service_role', true);
  perform pg_temp.cobrar('servidor nao apaga o controle', pg_temp.tentar('delete from public.gravacao_transcricoes'), '42501');
  perform set_config('role', 'none', true);
  perform pg_temp.cobrar('servidor nao esvazia o controle', has_table_privilege('service_role', 'public.gravacao_transcricoes', 'truncate'), false);

  raise notice 'OK texto_segue_o_audio: todos os casos';
end
$teste$;

rollback;
