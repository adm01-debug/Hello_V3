CREATE OR REPLACE FUNCTION public.publica_ligacao_registrada()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_telefone text := regexp_replace(coalesce(new.caller_phone, ''), '\D', '', 'g');
  v_ids jsonb;
begin
  if new.origem_sistema is null
     or new.origem_sistema not in ('singu','champions','supply','finance','dp',
                                   'loggi','lalamove','estoki','zapp','gifts')
     or new.status not in ('completed','missed','abandoned')
     or length(v_telefone) < 8 then
    return new;
  end if;

  v_ids := jsonb_build_object('hello_call_session_id', new.id::text);
  if new.origem_ref is not null and btrim(new.origem_ref) <> '' then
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
      'origem_sistema',    new.origem_sistema,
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
$function$
