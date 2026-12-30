-- Volta da normalizacao unica de telefone (mesma migration da etapa 424).
--
-- A 20261229200000 ja recria check_dnc e pode_discar; a volta completa dela esta
-- em 20261229_discagem_decidida_no_banco.sql. Este arquivo desfaz SO o que a
-- normalizacao mudou: check_dnc volta a comparar por texto exato, a funcao
-- telefone_normalizado sai do banco e pode_discar fica como sempre esteve: sem
-- grant para usuario logado e disponivel so para as funcoes de servico.
--
-- Ordem: primeiro a volta de 20261229_discagem_decidida_no_banco.sql, depois esta
-- (as funcoes antigas nao dependem da normalizacao).
--
-- NAO e migration e nenhum workflow roda este arquivo. So com ordem do dono.

-- check_dnc como estava antes da normalizacao (regravado para a volta nao depender
-- de outra volta ter rodado antes).
create or replace function public.check_dnc(p_phone TEXT)
returns boolean
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_normalized text;
  v_in_dnc boolean;
begin
  v_normalized := regexp_replace(p_phone, '[^0-9]', '', 'g');

  select exists (
    select 1 from public.dnc_list
     where phone_normalized = v_normalized
       and is_active = true
       and (expires_at is null or expires_at > now())
  ) into v_in_dnc;

  return v_in_dnc;
end;
$$;

-- Regra de acesso de antes da etapa 424: check_dnc sem execute para logado.
revoke all on function public.check_dnc(text) from authenticated;
--
-- NAO e migration e nenhum workflow roda este arquivo. So com ordem do dono.
create or replace function public.check_dnc(p_phone TEXT)
returns boolean
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_normalized text;
  v_in_dnc boolean;
begin
  v_normalized := regexp_replace(p_phone, '[^0-9]', '', 'g');

  select exists (
    select 1 from public.dnc_list
     where phone_normalized = v_normalized
       and is_active = true
       and (expires_at is null or expires_at > now())
  ) into v_in_dnc;

  return v_in_dnc;
end;
$$;

drop function if exists public.telefone_normalizado(text);
