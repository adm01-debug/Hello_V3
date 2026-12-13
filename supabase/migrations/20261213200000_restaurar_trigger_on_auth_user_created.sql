-- A-386 (2026-12-13): o trigger que cria o perfil no cadastro nao existe em producao.
--
-- Medido na producao (projeto cfmlmcdyjuotqobjapng):
--   * pg_trigger: ZERO triggers no schema auth        -> on_auth_user_created ausente
--   * auth.users = 11, public.user_profiles = 5        -> 6 usuarios sem perfil
--   * ultimo cadastro em auth.users = 2026-12-04, ultimo perfil criado = 2026-11-22
--   * policies de user_profiles: INSERT so para admin (is_admin_user)
--   * useAuthProfile.getProfile apenas LE (devolve null quando falta)
--   * ADR 038: "user_profiles INSERT do usuario removido -- handle_new_user
--     (SECURITY DEFINER) e unico caminho"
--
-- Sem o trigger, um usuario novo nao tem perfil e nao pode criar o seu: o app
-- carrega sem perfil e nenhuma acao administrativa o reconhece. A funcao
-- handle_new_user continua existindo em producao (corpo igual ao da migration
-- 20260403173933), o que falta e o vinculo com auth.users.
--
-- Nao ha como recuperar o motivo exato da ausencia pelo ledger: a migration que
-- cria o trigger (20251224124237) consta em supabase_migrations.schema_migrations
-- e o corpo da funcao em producao e o da versao posterior, ou seja, as duas
-- rodaram -- o trigger foi removido depois, sem DROP em nenhuma migration do
-- repositorio.
--
-- Idempotente: recria funcao, recria trigger e preenche apenas os perfis que
-- faltam (on conflict do nothing). Reverter = DROP TRIGGER on_auth_user_created
-- e nao apagar as linhas de user_profiles criadas pelo backfill.

begin;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    'agent'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Backfill dos usuarios que ja existem sem perfil.
insert into public.user_profiles (id, email, full_name, role)
select u.id,
       u.email,
       coalesce(u.raw_user_meta_data->>'full_name', u.email),
       'agent'
from auth.users u
where not exists (select 1 from public.user_profiles p where p.id = u.id)
on conflict (id) do nothing;

commit;
