-- Toda ligacao que termina sai do Hello, nao so a que veio por deep link (HE-02 / DD-45).
--
-- Antes: o produtor (20261219234500) so publicava com `origem_sistema` preenchido. Cliente que
-- liga para nos nunca tem origem: a chamada recebida, atendida ou perdida, ficava so aqui dentro.
--
-- Agora: sem origem (ou com origem fora da lista) o evento sai com origem_sistema = 'hello'.
-- 'hello' entra no contrato ligacao.registrada v1 no kit 0.19.29.
--
-- Destino 'singu' cadastrado DESLIGADO de proposito. Ligar so depois de:
--   1. o Singu saber gravar a ligacao (Singu, migration 20261221171500) -- antes disso ele
--      aceita o evento e o descarta;
--   2. a edge eventos-despachante publicada aqui e a migration 20261220150000 aplicada;
--   3. o segredo promo_eventos_hmac_singu no Vault daqui e a mesma chave no eventos-inbox do Singu.
-- Enquanto nenhum destino estiver ativo nada se perde: o evento fica em evento_publicacao_falha
-- e volta com eventos_republicar_sem_destino('ligacao.registrada').
-- Atencao: com 'champions' ativo e 'singu' desligado o evento vai so para o Champions e NAO entra
-- nessa fila de volta; ligar os dois juntos.
--
-- Reverter: reaplicar a funcao e o gatilho de 20261219234500 e
--           delete from public.evento_destinos where nome = 'singu';

create or replace function public.publica_ligacao_registrada()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_telefone text := regexp_replace(coalesce(new.caller_phone, ''), '\D', '', 'g');
  v_origem text := case
    when new.origem_sistema in ('singu','champions','supply','finance','dp',
                                'loggi','lalamove','estoki','zapp','gifts')
    then new.origem_sistema else 'hello' end;
  v_ids jsonb;
begin
  if new.status not in ('completed','missed','abandoned')
     or length(v_telefone) < 8
     -- numero do botao "criar alertas de teste" (src/hooks/useAlerts.ts:256): nao e cliente
     or v_telefone = '5511999999999' then
    return new;
  end if;

  v_ids := jsonb_build_object('hello_call_session_id', new.id::text);
  if v_origem <> 'hello' and new.origem_ref is not null and btrim(new.origem_ref) <> '' then
    v_ids := v_ids || jsonb_build_object('origem_registro_id', new.origem_ref);
  end if;
  if new.contact_id is not null then
    v_ids := v_ids || jsonb_build_object('hello_contact_id', new.contact_id::text);
  end if;

  perform public.eventos_publicar(
    'ligacao.registrada',
    'hello',
    jsonb_strip_nulls(jsonb_build_object(
      'telefone',          v_telefone,
      'origem_sistema',    v_origem,
      'status',            new.status,
      'direcao',           case when new.direction in ('inbound','outbound') then new.direction end,
      'duracao_segundos',  greatest(coalesce(new.duration_seconds, 0), 0),
      'agente',            nullif(btrim(coalesce(new.agent_name, '')), ''),
      'iniciada_em',       to_char(new.started_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      'encerrada_em',      to_char(coalesce(new.ended_at, now()) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
    )),
    v_ids,
    'ligacao:' || new.id::text,
    1
  );
  return new;
end;
$$;

revoke all on function public.publica_ligacao_registrada() from public, anon, authenticated;

drop trigger if exists z_ligacao_registrada_publica on public.call_sessions;
create trigger z_ligacao_registrada_publica
  after insert or update of status on public.call_sessions
  for each row
  when (new.status in ('completed','missed','abandoned'))
  execute function public.publica_ligacao_registrada();

insert into public.evento_destinos (nome, url, tipos, segredo_env, nome_chave, ativo)
values ('singu',
        'https://pgxfvjmuubtbowutlide.supabase.co/functions/v1/eventos-inbox',
        array['ligacao.registrada'],
        'PROMO_EVENTOS_HMAC_SINGU',
        'ativa',
        false)
on conflict (nome) do nothing;
