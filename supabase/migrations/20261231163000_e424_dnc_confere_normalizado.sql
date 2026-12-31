-- E424: lista de nao-perturbe confere em qualquer formato, nao so por texto exato.
--
-- Prova no banco descartavel (31/12/2026): com a dnc_list recebendo uma linha
-- gravada como '+55 (11) 99000-2222' (phone_normalized com a formatacao), o
-- claim_next_dialer_contact devolvia esse numero e o marcava como 'dialing' --
-- a pessoa que pediu para nao receber ligacao era chamada. O add_to_dnc so
-- tira os digitos; quem grava por REST/SQL ou por versao antiga pode deixar o
-- texto formatado na coluna.
--
-- Correcao em dois pontos:
--   1. check_dnc compara o lado da lista e o do pedido pela mesma funcao
--      public.telefone_normalizado(text): o formato gravado na tabela deixa de
--      importar, dentro e fora da janela legal de discagem.
--   2. add_to_dnc passa a gravar phone_normalized ja normalizado (mesma funcao),
--      para '11990001111' e '5511990001111' nao virarem duas linhas distintas.
--
-- Seguro em producao: so substitui o corpo das duas funcoes (mesmas assinaturas,
-- mesmos privilegios), nao altera dados. Nenhuma coluna/linha e tocada.

create or replace function public.check_dnc(p_phone text)
returns boolean
language plpgsql
security definer
set search_path = public
as $cd$
declare
  v_in_dnc boolean;
begin
  select exists (
    select 1 from public.dnc_list
     where public.telefone_normalizado(phone_normalized) = public.telefone_normalizado(p_phone)
       and is_active = true
       and (expires_at is null or expires_at > now())
  ) into v_in_dnc;

  return v_in_dnc;
end;
$cd$;

revoke all on function public.check_dnc(text) from public, anon;
grant execute on function public.check_dnc(text) to authenticated, service_role;

comment on function public.check_dnc(text) is
  'E424: confere a lista de nao-perturbe normalizando a gravacao e o pedido com telefone_normalizado(text); linha gravada com formatacao (DDD, +55, hifen) continua bloqueando.';

-- add_to_dnc: mesma assinatura da 20260103145030; so o valor de v_normalized muda.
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
  v_normalized := public.telefone_normalizado(p_phone);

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
  'E424: grava phone_normalized pelo telefone_normalizado(text), o mesmo usado por check_dnc, para o mesmo numero com e sem 55 cair na mesma linha.';