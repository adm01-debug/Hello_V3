-- Volta da 20261231163000_e424_dnc_confere_normalizado.sql: devolve check_dnc e add_to_dnc
-- ao corpo que estava no banco antes da entrega (comparacao por texto exato e gravacao so com os digitos).
-- Roda com: psql -v ON_ERROR_STOP=1 --single-transaction -f supabase/voltas/20261231_dnc_confere_normalizado.sql
BEGIN;

create or replace function public.check_dnc(p_phone text)
returns boolean
language plpgsql
security definer
set search_path = 'public'
as $cd$
declare
  v_in_dnc boolean;
begin
  select exists (
    select 1 from public.dnc_list
     where phone_normalized = p_phone
       and is_active = true
       and (expires_at is null or expires_at > now())
  ) into v_in_dnc;

  return v_in_dnc;
end;
$cd$;

revoke all on function public.check_dnc(text) from public, anon;
grant execute on function public.check_dnc(text) to authenticated, service_role;

comment on function public.check_dnc(text) is
  'Lista de nao-perturbe: compara o telefone informado com phone_normalized exatamente como esta gravado.';

create or replace function public.add_to_dnc(
  p_phone text,
  p_reason text default 'manual',
  p_source text default 'manual',
  p_notes text default null,
  p_expires_at timestamp with time zone default null
)
returns uuid
language plpgsql
security definer
set search_path = 'public'
as $adn$
declare
  v_normalized text;
  v_id uuid;
  v_user_email text;
begin
  v_normalized := regexp_replace(p_phone, '[^0-9]', '', 'g');

  select email into v_user_email from public.user_profiles where id = auth.uid();

  insert into public.dnc_list (phone, phone_normalized, reason, source, notes, expires_at, added_by)
  values (p_phone, v_normalized, p_reason, p_source, p_notes, p_expires_at, v_user_email)
  on conflict (phone_normalized) do update
  set reason = excluded.reason,
      source = excluded.source,
      notes = coalesce(excluded.notes, dnc_list.notes),
      expires_at = excluded.expires_at,
      is_active = true,
      updated_at = now()
  returning id into v_id;

  return v_id;
end;
$adn$;

revoke all on function public.add_to_dnc(text, text, text, text, timestamp with time zone) from public, anon;
grant execute on function public.add_to_dnc(text, text, text, text, timestamp with time zone) to authenticated, service_role;

comment on function public.add_to_dnc(text, text, text, text, timestamp with time zone) is
  'Grava o telefone na lista de nao-perturbe com phone_normalized so com os digitos.';

COMMIT;
