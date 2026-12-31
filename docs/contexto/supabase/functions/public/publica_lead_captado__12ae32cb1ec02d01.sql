CREATE OR REPLACE FUNCTION public.publica_lead_captado()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_telefone text := regexp_replace(coalesce(new.caller_phone, ''), '\D', '', 'g');
  v_ids      jsonb;
  v_falhou   boolean := false;
  v_erro     text;
  v_sqlstate text;
begin
  if new.direction is distinct from 'inbound'
     or new.contact_id is not null
     or length(v_telefone) < 10 then
    return new;
  end if;

  -- Idempotencia por ligacao: o mesmo telefone ligando de novo vira outra
  -- captacao (outra sessao), e o Singu decide se e o mesmo interessado.
  v_ids := jsonb_build_object(
    'lead_captado_id',     new.id::text,
    'hello_call_session_id', new.id::text
  );

  -- A ligacao e o que nao pode se perder: se a publicacao falhar (outbox
  -- indisponivel, destino quebrado, dado recusado), registra e segue. O
  -- INSERT em call_sessions nunca e derrubado por causa do aviso ao Singu.
  begin
    perform public.eventos_publicar(
      'lead.captado',
      'hello',
      jsonb_build_object(
        'captado_em',     to_char(new.started_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
        'origem_sistema', 'hello',
        'canal',          'telefone',
        'telefone',       v_telefone,
        'campanha',       'ligacao-recebida',
        -- Nome que o discador mostrou, quando houver: ajuda o Singu a nao criar
        -- lead duplicado de quem ja e contato cadastrado.
        'nome',           nullif(btrim(coalesce(new.caller_name, '')), '')
      ),
      v_ids,
      'lead:' || new.id::text || ':captado',
      1
    );
  exception when others then
    v_falhou := true;
    v_erro := sqlerrm;
    v_sqlstate := sqlstate;
    raise warning 'lead.captado nao publicado para call_session %: % (%)',
      new.id, sqlerrm, sqlstate;
  end;

  -- Registro da falha fora do bloco acima: se ate o registro quebrar, a ligacao
  -- continua gravando (o warning vai para o log) -- nunca um erro em cascata.
  if v_falhou then
    begin
      insert into public.evento_publicacao_falha (tipo, origem, chave_negocio, motivo, dados, ids)
      values ('lead.captado', 'hello',
              'lead:' || new.id::text || ':captado',
              'gatilho_falhou',
              jsonb_build_object('erro', v_erro, 'sqlstate', v_sqlstate),
              v_ids);
    exception when others then
      raise warning 'nao foi possivel registrar falha do lead.captado %: %', new.id, sqlerrm;
    end;
  end if;
  return new;
end;
$function$
