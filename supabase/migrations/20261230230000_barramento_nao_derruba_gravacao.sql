-- Aviso de que o Hello registrou algo nao pode desfazer o registro.
--
-- publica_ligacao_registrada e publica_contato_registrado publicam no
-- barramento dentro do proprio gatilho, sem begin/exception. Medido em
-- producao em 30/12/2026: 44 e 30 linhas, zero tratamento de falha. Se o
-- destino estiver fora do ar ou recusar o dado, a excecao sobe e derruba o
-- INSERT: a ligacao ou o contato se perde na entrada, e nao no aviso.
--
-- Mesmo padrao ja usado em publica_lead_captado (#1014, #1018): a publicacao
-- fica isolada, a falha vai para evento_publicacao_falha com motivo
-- gatilho_falhou, o log recebe um warning e a gravacao segue.
--
-- O corpo das duas e o texto medido em producao (pg_proc.prosrc), nao uma
-- reescrita de memoria. Nada muda no que elas publicam.

create or replace function public.publica_ligacao_registrada()
returns trigger
language plpgsql
security definer
set search_path to ''
as $fn$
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
$fn$;

revoke all on function public.publica_ligacao_registrada() from public, anon, authenticated;
grant execute on function public.publica_ligacao_registrada() to service_role;

create or replace function public.publica_contato_registrado()
returns trigger
language plpgsql
security definer
set search_path to ''
as $fn$
declare
  v_telefone text := regexp_replace(coalesce(nullif(btrim(new.phone), ''), ''), '\D', '', 'g');
  v_falhou   boolean := false;
  v_erro     text;
  v_sqlstate text;
begin
  -- Sem telefone nao ha como o outro sistema reconhecer a pessoa: fica so aqui.
  if length(v_telefone) < 8 then
    return new;
  end if;

  begin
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
  exception when others then
    v_falhou := true;
    v_erro := sqlerrm;
    v_sqlstate := sqlstate;
    raise warning 'contato.criado nao publicado para contact %: % (%)', new.id, sqlerrm, sqlstate;
  end;
  if v_falhou then
    begin
      insert into public.evento_publicacao_falha (tipo, origem, chave_negocio, motivo, dados, ids)
      values ('contato.criado', 'hello', 'contato:' || new.id::text, 'gatilho_falhou',
              jsonb_build_object('erro', v_erro, 'sqlstate', v_sqlstate), jsonb_build_object('hello_contact_id', new.id::text));
    exception when others then
      raise warning 'nao foi possivel registrar falha do contato.criado %: %', new.id, sqlerrm;
    end;
  end if;
  return new;
end;
$fn$;

revoke all on function public.publica_contato_registrado() from public, anon, authenticated;
grant execute on function public.publica_contato_registrado() to service_role;