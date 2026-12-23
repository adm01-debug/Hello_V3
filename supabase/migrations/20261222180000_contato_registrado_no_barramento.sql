-- Toda pessoa que entra na agenda do Hello sai do Hello (substitui a sincronizacao
-- bidirecional com o Bitrix24).
--
-- Antes: o contato nascia em dois lugares. Quem era criado aqui so existia aqui; quem
-- vinha do Bitrix24 era copiado por `crm.contact.list` na tela (useBitrixSync), com
-- `source = 'bitrix24'`, e o numero virava uma segunda linha para a mesma pessoa.
--
-- Agora: a agenda do Hello e a fonte da verdade do que o Hello conhece, e publica na
-- outbox `contato.criado` v1 na mesma transacao, com o telefone como identificador
-- universal. O contrato ja existe (dono Singu_V2, tabela `contacts`), entao nao se cria
-- evento novo: o Singu recebe pelo `eventos-inbox` e o funil de entrada que la existe
-- (cadastro_pendente / cadastro_triagem) decide papel e empresa.
--
-- Destino 'singu' ja cadastrado DESLIGADO de proposito em 20261221201000: liga-lo exige
-- o segredo do HMAC no Vault daqui. Ate la o evento fica em evento_publicacao_falha com
-- motivo 'sem_destino' e volta com eventos_republicar_sem_destino('contato.criado') --
-- nada se perde.
--
-- Reverter: drop trigger z_contato_registrado_publica on public.contacts;
--           drop function public.publica_contato_registrado();

create or replace function public.publica_contato_registrado()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_telefone text := regexp_replace(coalesce(nullif(btrim(new.phone), ''), ''), '\D', '', 'g');
begin
  -- Sem telefone nao ha como o outro sistema reconhecer a pessoa: fica so aqui.
  if length(v_telefone) < 8 then
    return new;
  end if;

  perform public.eventos_publicar(
    'contato.criado',
    'hello',
    jsonb_strip_nulls(jsonb_build_object(
      'telefone',  v_telefone,
      'nome',      nullif(btrim(coalesce(new.name, '')), ''),
      'email',     nullif(btrim(coalesce(new.email, '')), ''),
      'empresa',   nullif(btrim(coalesce(new.company, '')), ''),
      'cargo',     nullif(btrim(coalesce(new.position, '')), ''),
      'origem',    'hello',
      'criado_em', to_char(new.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
    )),
    jsonb_build_object('hello_contact_id', new.id::text),
    -- Chave por contato: se o telefone for editado depois, o mesmo contato nao vira
    -- dois cadastros no destino.
    'contato:' || new.id::text,
    1
  );
  return new;
end;
$$;

revoke all on function public.publica_contato_registrado() from public, anon, authenticated;
grant execute on function public.publica_contato_registrado() to service_role;

drop trigger if exists z_contato_registrado_publica on public.contacts;
create trigger z_contato_registrado_publica
  after insert on public.contacts
  for each row
  execute function public.publica_contato_registrado();