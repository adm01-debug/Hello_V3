-- Volta de 20261230230000_barramento_nao_derruba_gravacao.sql.
--
-- NAO e migration e nenhum workflow roda este arquivo: e para uma emergencia, com decisao do dono.
-- ATENCAO: devolve o defeito. A versao protegida poe a publicacao do barramento dentro de
-- begin/exception; aqui o aviso volta a derrubar o INSERT, e a LIGACAO (call_sessions) ou o
-- CONTATO (contacts) se perde quando a publicacao falha.
--
-- Texto copiado do proprio banco de producao (pg_get_functiondef), nao reescrito de memoria:
-- 2 funcoes, 0 exception, set search_path to ''. Os grants voltam ao que sao hoje
-- (service_role apenas).
--
-- Reverter com:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 \
--     -f supabase/voltas/20261230_barramento_nao_derruba_gravacao.sql
--
-- Para reaplicar a versao protegida, rode a propria migration (idempotente, create or replace):
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 \
--     -f supabase/migrations/20261230230000_barramento_nao_derruba_gravacao.sql
--
-- Referencia cruzada: 20261230_lead_captado_numero_desconhecido_texto_anterior.sql faz o mesmo
-- para publica_lead_captado. As tres sao independentes: desfazer uma nao mexe nas outras.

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
$function$

;
CREATE OR REPLACE FUNCTION public.publica_contato_registrado()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$

;
revoke all on function public.publica_ligacao_registrada() from public, anon, authenticated;
revoke all on function public.publica_contato_registrado() from public, anon, authenticated;
grant execute on function public.publica_ligacao_registrada() to service_role;
grant execute on function public.publica_contato_registrado() to service_role;