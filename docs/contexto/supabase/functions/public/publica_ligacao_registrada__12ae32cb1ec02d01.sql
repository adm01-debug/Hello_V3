CREATE OR REPLACE FUNCTION public.publica_ligacao_registrada()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_telefone text := regexp_replace(coalesce(new.caller_phone, ''), '\D', '', 'g');
  v_origem text := case
    when new.origem_sistema in ('singu','champions','supply','finance','dp',
                                'loggi','lalamove','estoki','zapp','gifts')
    then new.origem_sistema else 'hello' end;
  v_ids jsonb;
  v_falhou   boolean := false;
  v_erro     text;
  v_sqlstate text;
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

  begin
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
  exception when others then
    v_falhou := true;
    v_erro := sqlerrm;
    v_sqlstate := sqlstate;
    raise warning 'ligacao.registrada nao publicado para call_session %: % (%)', new.id, sqlerrm, sqlstate;
  end;
  if v_falhou then
    begin
      insert into public.evento_publicacao_falha (tipo, origem, chave_negocio, motivo, dados, ids)
      values ('ligacao.registrada', 'hello', 'ligacao:' || new.id::text, 'gatilho_falhou',
              jsonb_build_object('erro', v_erro, 'sqlstate', v_sqlstate), v_ids);
    exception when others then
      raise warning 'nao foi possivel registrar falha do ligacao.registrada %: %', new.id, sqlerrm;
    end;
  end if;
  return new;
end;
$function$
