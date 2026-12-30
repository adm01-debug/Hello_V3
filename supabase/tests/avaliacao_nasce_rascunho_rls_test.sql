-- Gate de 20261227060000: o servidor grava avaliacao em rascunho, e ninguem ganha acesso com isso.
--
-- Pessoas ficticias, criadas e revertidas aqui: ana (atendente), duda (administradora).
-- Escreve: roda so no banco descartavel (scripts/ci/testes-em-producao.txt).
\set ON_ERROR_STOP on
begin;

create function pg_temp.cobrar(p_nome text, p_obtido text, p_esperado text) returns void language plpgsql as $$
begin
  if p_obtido is distinct from p_esperado then
    raise exception 'FALHA %: esperado %, obtido %', p_nome, p_esperado, p_obtido;
  end if;
  raise notice 'OK %: %', p_nome, p_obtido;
end $$;
-- 'gatilho' e 'tabela' separam as duas recusas, que tem o mesmo codigo.
create function pg_temp.tentar(p_papel text, p_login uuid, p_sql text) returns text language plpgsql as $$
declare v_n bigint; v text;
begin
  perform set_config('request.jwt.claims', case when p_login is null then '' else json_build_object('sub', p_login, 'role', p_papel)::text end, true);
  perform set_config('request.jwt.claim.sub', coalesce(p_login::text, ''), true);
  perform set_config('role', p_papel, true);
  begin
    execute p_sql; get diagnostics v_n = row_count; v := 'linhas=' || v_n;
  exception when insufficient_privilege then
    v := case when sqlerrm like 'Somente supervisor%' then 'recusa do gatilho' else 'recusa da tabela' end;
  end;
  perform set_config('role', 'none', true);
  return v;
end $$;

-- O banco de teste nao da ao servidor e ao cliente tudo o que o Supabase da por padrao.
do $$
begin
  -- Atributo reservado: so superusuario concede. No banco do CI quem roda e
  -- `postgres`; em producao a role ja nasce com o atributo.
  if not exists (select 1 from pg_roles where rolname = 'service_role' and rolbypassrls) then
    alter role service_role bypassrls;
  end if;
end $$;
grant select, insert, update on public.call_scorecards, public.scorecard_responses to authenticated, service_role;

do $teste$
declare
  v_ana  constant uuid := gen_random_uuid();
  v_duda constant uuid := gen_random_uuid();
  v_lig  constant uuid := gen_random_uuid();
  v_tpl  constant uuid := gen_random_uuid();
  v_card constant uuid := gen_random_uuid();
  v_novo constant text := 'insert into public.call_scorecards (id, call_session_id, template_id, agent_name, status, ai_generated) values (%L, %L, %L, ''Ana Ava'', %L, true)';
begin
  insert into auth.users (id, email, aud, role) values (v_ana, 'ava-ana@teste.local', 'authenticated', 'authenticated'), (v_duda, 'ava-duda@teste.local', 'authenticated', 'authenticated');
  insert into public.user_profiles (id, email, full_name) values (v_ana, 'ava-ana@teste.local', 'Ana Ava'), (v_duda, 'ava-duda@teste.local', 'Duda Ava')
  on conflict (id) do update set full_name = excluded.full_name;
  delete from public.user_roles where user_id in (v_ana, v_duda);
  insert into public.user_roles (user_id, role) values (v_ana, 'agent'), (v_duda, 'admin');
  insert into public.call_sessions (id, caller_name, caller_phone, agent_name, status) values (v_lig, 'Cliente ficticio', '0', 'Ana Ava', 'completed');
  insert into public.scorecard_templates (id, name) values (v_tpl, 'ava');

  perform pg_temp.cobrar('servidor grava o rascunho', pg_temp.tentar('service_role', null, format(v_novo, v_card, v_lig, v_tpl, 'draft')), 'linhas=1');
  perform pg_temp.cobrar('servidor nao cria ja aprovada', pg_temp.tentar('service_role', null, format(v_novo, gen_random_uuid(), v_lig, v_tpl, 'approved')), 'recusa do gatilho');
  perform pg_temp.cobrar('atendente nao cria nem rascunho', pg_temp.tentar('authenticated', v_ana, format(v_novo, gen_random_uuid(), v_lig, v_tpl, 'draft')), 'recusa da tabela');
  perform pg_temp.cobrar('administradora cria rascunho', pg_temp.tentar('authenticated', v_duda, format(v_novo, gen_random_uuid(), v_lig, v_tpl, 'draft')), 'linhas=1');

  update public.call_scorecards set status = 'submitted' where id = v_card;
  perform pg_temp.cobrar('servidor nao aprova', pg_temp.tentar('service_role', null, format('update public.call_scorecards set status = ''approved'' where id = %L', v_card)), 'recusa do gatilho');
  perform pg_temp.cobrar('servidor nao volta a rascunho', pg_temp.tentar('service_role', null, format('update public.call_scorecards set status = ''draft'' where id = %L', v_card)), 'recusa do gatilho');
  perform pg_temp.cobrar('administradora aprova', pg_temp.tentar('authenticated', v_duda, format('update public.call_scorecards set status = ''approved'' where id = %L', v_card)), 'linhas=1');

  raise notice 'OK avaliacao_nasce_rascunho: todos os casos';
end
$teste$;

rollback;
