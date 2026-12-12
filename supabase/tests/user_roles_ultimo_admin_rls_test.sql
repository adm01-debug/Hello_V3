-- Gate da etapa 235: public.user_roles nao pode ficar sem admin ativo.
--
-- Roda dentro de transacao revertida no fim (nada fica gravado):
--   1. com 2 admins ativos, remover um passa
--   2. com 1 admin ativo, DELETE e recusado
--   3. com 1 admin ativo, rebaixar para 'agent' e recusado
--   4. admin com is_active = false nao conta como cobertura
--
-- Rodar com: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f <este arquivo>

\set ON_ERROR_STOP on

-- O job "aplicar" roda estes testes contra producao, onde a migration desta PR
-- ainda pode nao estar aplicada (ela so entra pelo workflow manual, com o dono).
-- Sem o trigger nao ha o que validar: avisa e sai sem falhar, em vez de acusar
-- uma migration ausente como regressao de teste. No banco descartavel do CI o
-- trigger existe e o teste roda inteiro.
select exists (
  select 1 from pg_trigger
   where tgname = 'trg_user_roles_guard_ultimo_admin'
     and tgrelid = 'public.user_roles'::regclass
     and not tgisinternal
) as tem_guard \gset

\if :tem_guard
begin;

-- Estado limpo: o seed pode ja ter admins, e o proprio guard impede zerar a
-- tabela -- por isso o trigger sai de cena apenas nesta preparacao, dentro da
-- transacao que e revertida no fim.
alter table public.user_roles disable trigger trg_user_roles_guard_ultimo_admin;
delete from public.user_roles;
delete from public.user_profiles;
alter table public.user_roles enable trigger trg_user_roles_guard_ultimo_admin;

insert into auth.users (id, email) values
  ('11111111-1111-4111-8111-111111111111', 'admin1@teste.local'),
  ('22222222-2222-4222-8222-222222222222', 'admin2@teste.local')
on conflict (id) do nothing;

insert into public.user_roles (user_id, role, is_active) values
  ('11111111-1111-4111-8111-111111111111', 'admin', true),
  ('22222222-2222-4222-8222-222222222222', 'admin', true);

-- 1. Com cobertura, remover um admin e permitido.
delete from public.user_roles where user_id = '22222222-2222-4222-8222-222222222222';
do $$
begin
  if not exists (select 1 from public.user_roles
                  where user_id = '11111111-1111-4111-8111-111111111111') then
    raise exception 'FALHA 1: o guard derrubou o admin remanescente';
  end if;
  raise notice 'OK 1: remocao com cobertura passou';
end $$;

-- 2. Ultimo admin ativo nao pode ser apagado.
do $$
begin
  begin
    delete from public.user_roles where user_id = '11111111-1111-4111-8111-111111111111';
    raise exception 'FALHA 2: DELETE do ultimo admin foi aceito';
  exception
    when check_violation then
      raise notice 'OK 2: DELETE do ultimo admin recusado';
  end;
end $$;

-- 3. Ultimo admin ativo nao pode ser rebaixado.
do $$
begin
  begin
    update public.user_roles set role = 'agent'
     where user_id = '11111111-1111-4111-8111-111111111111';
    raise exception 'FALHA 3: rebaixamento do ultimo admin foi aceito';
  exception
    when check_violation then
      raise notice 'OK 3: rebaixamento do ultimo admin recusado';
  end;
end $$;

-- 4. Admin inativo nao cobre a ausencia de admin ativo.
do $$
begin
  begin
    update public.user_roles set is_active = false
     where user_id = '11111111-1111-4111-8111-111111111111';
    raise exception 'FALHA 4: desativacao do ultimo admin foi aceita';
  exception
    when check_violation then
      raise notice 'OK 4: desativacao do ultimo admin recusada';
  end;
end $$;

-- 5. Mesma operacao com um segundo admin ativo volta a ser permitida.
insert into public.user_roles (user_id, role, is_active) values
  ('22222222-2222-4222-8222-222222222222', 'admin', true);
update public.user_roles set role = 'supervisor'
 where user_id = '11111111-1111-4111-8111-111111111111';
do $$
begin
  if exists (select 1 from public.user_roles
              where role = 'admin' and is_active) then
    raise notice 'OK 5: rebaixamento liberado quando ha segundo admin';
  else
    raise exception 'FALHA 5: guard bloqueou operacao com cobertura presente';
  end if;
end $$;

rollback;
\else
\echo 'PULADO: trigger trg_user_roles_guard_ultimo_admin ausente (migration 20261212120000 ainda nao aplicada neste banco)'
\endif
