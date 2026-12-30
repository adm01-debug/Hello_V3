-- E196: o espelho de colaboradores do DP e leitura da gestao, nao de todo mundo.
--
-- Antes da 20261231033000 a policy era `USING (true)` sobre nome, e-mail, matricula,
-- cargo, CBO e datas de admissao/desligamento de toda a empresa: qualquer pessoa
-- logada lia pela API, mesmo sem a tela (que ja pedia supervisor|admin).
-- Prova contra o banco:
--   1. atendente nao le nenhuma linha, nem o estado da sincronizacao;
--   2. gestor e administrador leem;
--   3. anonimo nao le e ninguem escreve pela API (so a edge, com service_role);
--   4. o papel vale pelo `get_user_role()`, entao papel inativo nao abre a porta.
--
-- Pessoas ficticias, criadas e revertidas aqui: ana (atendente), duda (gestora),
-- eva (administradora inativa). Escreve: roda so no banco descartavel
-- (scripts/ci/testes-em-producao.txt).
\set ON_ERROR_STOP on
begin;

create function pg_temp.contar(p_papel text, p_login uuid) returns bigint language plpgsql as $$
declare v_n bigint;
begin
  perform set_config('request.jwt.claims', case when p_login is null then '' else json_build_object('sub', p_login, 'role', p_papel)::text end, true);
  perform set_config('request.jwt.claim.sub', coalesce(p_login::text, ''), true);
  perform set_config('role', p_papel, true);
  begin
    select count(*) into v_n from public.rh_colaboradores_espelho;
  exception when insufficient_privilege then
    v_n := -1;
  end;
  perform set_config('role', 'none', true);
  return v_n;
end $$;

create function pg_temp.cobrar(p_nome text, p_obtido bigint, p_esperado text) returns void language plpgsql as $$
declare v text := case when p_obtido = -1 then 'recusado' when p_obtido = 0 then 'vazio' else 'le' end;
begin
  if v is distinct from p_esperado then
    raise exception 'FALHA %: esperado %, obtido %', p_nome, p_esperado, v;
  end if;
  raise notice 'OK %: %', p_nome, v;
end $$;

alter role service_role bypassrls;
grant select on public.rh_colaboradores_espelho, public.rh_colaboradores_espelho_estado to authenticated;

do $teste$
declare
  v_ana  constant uuid := gen_random_uuid();
  v_duda constant uuid := gen_random_uuid();
  v_eva  constant uuid := gen_random_uuid();
  v_qtd  bigint;
begin
  insert into auth.users (id, email) values
    (v_ana, 'ana.rh-teste@exemplo.test'),
    (v_duda, 'duda.rh-teste@exemplo.test'),
    (v_eva, 'eva.rh-teste@exemplo.test');

  insert into public.user_roles (user_id, role, is_active) values
    (v_ana, 'agent', true),
    (v_duda, 'supervisor', true),
    (v_eva, 'admin', false);

  insert into public.rh_colaboradores_espelho (origem_id, nome, email, cargo, status)
    values (gen_random_uuid(), 'Colaborador de Teste', 'colaborador@exemplo.test', 'Atendente', 'ativo');

  -- (1) atendente: nada, nem o espelho nem o estado da sincronizacao.
  perform pg_temp.cobrar('atendente no espelho', pg_temp.contar('authenticated', v_ana), 'vazio');

  perform set_config('request.jwt.claims', json_build_object('sub', v_ana, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  select count(*) into v_qtd from public.rh_colaboradores_espelho_estado;
  perform set_config('role', 'none', true);
  perform pg_temp.cobrar('atendente no estado', v_qtd, 'vazio');

  -- (2) gestao le.
  perform pg_temp.cobrar('gestor no espelho', pg_temp.contar('authenticated', v_duda), 'le');

  -- (4) administradora com papel inativo nao abre: quem decide e get_user_role().
  perform pg_temp.cobrar('admin inativa', pg_temp.contar('authenticated', v_eva), 'vazio');

  -- (3) anonimo nao le.
  perform pg_temp.cobrar('anonimo', pg_temp.contar('anon', null), 'recusado');

  -- E ninguem pela API escreve: o espelho e copia do DP, so a sincronizacao
  -- (service_role) grava. O banco do CI da mais privilegio que a producao -- la
  -- o GRANT e so de SELECT --, entao o que se cobra aqui e a policy de escrita:
  -- existe alguma permissiva para authenticated? Se houver, a leitura pela API
  -- deixa de ser so de gestao.
  if exists (
    select 1 from pg_policies
     where schemaname = 'public'
       and tablename in ('rh_colaboradores_espelho', 'rh_colaboradores_espelho_estado')
       and cmd <> 'SELECT'
       and ('authenticated' = any(roles) or 'public' = any(roles))
  ) then
    raise exception 'FALHA escrita: existe policy de escrita aberta a authenticated no espelho';
  end if;
  raise notice 'OK escrita pela API: nenhuma policy de escrita para authenticated';
end $teste$;

rollback;
