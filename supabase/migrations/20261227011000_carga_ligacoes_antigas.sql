-- Carga unica das ligacoes do sistema anterior (Bitrix), com e sem audio.
--
-- Prepara o banco para receber; nao carrega nada. Quem carrega e scripts/carga-ligacoes-bitrix/.
--
--   * a ligacao antiga entra em `call_sessions` com origem_sistema = 'bitrix' e origem_ref = numero
--     da ligacao na origem. Repetir a carga nao duplica: a dupla e unica;
--   * a carga e em duas partes. A primeira traz o registro de todas as ligacoes; a que tem audio
--     guarda em origem_detalhe->'audio' onde esta a copia local, o tamanho e o sha256. A segunda,
--     quando houver espaco, envia os audios: a gravacao so ganha linha em `call_recordings` quando
--     o arquivo ja esta no bucket com o tamanho da origem;
--   * repetir a primeira parte atualiza o que melhorou na origem (vinculo com o Singu, audio que
--     chegou depois) e nunca troca um valor por vazio;
--   * `created_at` recebe a data da ligacao: a exportacao diaria (data-lake-flush) leva o que foi
--     criado desde a vespera e copiaria o historico inteiro se a data fosse a da carga;
--   * ligacao antiga nao sai no barramento: Singu ja tem esse historico, e reenviar criaria
--     dezenas de milhares de eventos repetidos nos outros sistemas;
--   * desempenho e ranking financeiro contam so as ligacoes do Hello: as antigas ficam de fora;
--   * o usuario antigo e ligado a pessoa do DP sozinho, por e-mail E primeiro nome. Quem nao casar
--     fica sem dono e so `admin` ouve.
--
-- Idempotente. Depende de 20261227010000.

alter table public.call_sessions
  add column if not exists cliente_singu_contato_id uuid,
  add column if not exists cliente_singu_empresa_id uuid;
alter table public.call_recordings
  add column if not exists sha256 text;

comment on column public.call_sessions.cliente_singu_contato_id is
  'Contato no Singu (dono do cadastro de clientes), quando a origem ja trazia o vinculo.';
comment on column public.call_sessions.cliente_singu_empresa_id is
  'Empresa no Singu (dono do cadastro de clientes), quando a origem ja trazia o vinculo.';
comment on column public.call_sessions.origem_detalhe is
  'Ligacao antiga: codigo de encerramento, ramal, atividade e cliente como estavam na origem; em "audio", a copia local do som.';
comment on column public.call_recordings.sha256 is
  'Impressao digital do arquivo na origem, para conferir a carga.';

create unique index if not exists call_sessions_bitrix_ref_uk
  on public.call_sessions (origem_ref) where origem_sistema = 'bitrix';

-- O gatilho do barramento e o mesmo de 20261221201000, menos as ligacoes antigas.
drop trigger if exists z_ligacao_registrada_publica on public.call_sessions;
create trigger z_ligacao_registrada_publica
  after insert or update of status on public.call_sessions
  for each row
  when (new.status in ('completed', 'missed', 'abandoned')
        and new.origem_sistema is distinct from 'bitrix')
  execute function public.publica_ligacao_registrada();

-- ---------------------------------------------------------------------------
-- Relatorios: corpo igual ao que ja existia, menos as ligacoes antigas e as arquivadas
-- (as telas que leem call_sessions direto ja nao as recebem: 20261227010000, item 6)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_agent_performance()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    result json;
BEGIN
    WITH perf AS (
        SELECT 
            agent_name,
            COUNT(*) as total_calls,
            AVG(duration_seconds) as avg_duration,
            COUNT(*) FILTER (WHERE status = 'completed') as completed_calls
        FROM public.call_sessions
        WHERE agent_name IS NOT NULL
          AND origem_sistema IS DISTINCT FROM 'bitrix'
          AND arquivada_em IS NULL
        GROUP BY agent_name
    ),
    summaries AS (
        SELECT 
            s.agent_name,
            AVG(cs.customer_satisfaction) as avg_satisfaction,
            AVG(cs.agent_performance_score) as avg_performance
        FROM public.call_sessions s
        JOIN public.call_summaries cs ON s.id = cs.call_session_id
        WHERE s.agent_name IS NOT NULL
          AND s.origem_sistema IS DISTINCT FROM 'bitrix'
          AND s.arquivada_em IS NULL
        GROUP BY s.agent_name
    )
    SELECT json_agg(json_build_object(
        'name', p.agent_name,
        'totalCalls', p.total_calls,
        'avgDuration', COALESCE(ROUND(p.avg_duration), 0),
        'completedCalls', p.completed_calls,
        'avgSatisfaction', COALESCE(ROUND(s.avg_satisfaction, 1), 0),
        'avgPerformance', COALESCE(ROUND(s.avg_performance, 1), 0)
    )) INTO result
    FROM perf p
    LEFT JOIN summaries s ON p.agent_name = s.agent_name;
    
    RETURN COALESCE(result, '[]'::json);
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_agent_financial_leaderboard(p_days integer DEFAULT 30)
 RETURNS TABLE(agent_name text, total_calls bigint, total_seconds bigint, estimated_cost_cents bigint, revenue_cents numeric, deals_won bigint, profit_cents numeric, cac_cents numeric, roi_percent numeric)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'authentication_required';
  END IF;
  IF NOT public.is_admin_or_supervisor() THEN
    RAISE EXCEPTION 'admin_or_supervisor_only';
  END IF;

  RETURN QUERY
  WITH calls AS (
    SELECT
      COALESCE(cs.agent_name, 'sem-agente') AS agent_name,
      COUNT(*) AS total_calls,
      COALESCE(SUM(cs.duration_seconds), 0)::bigint AS total_seconds,
      COALESCE(SUM(cs.duration_seconds * 15 / 60), 0)::bigint AS estimated_cost_cents
    FROM public.call_sessions cs
    WHERE cs.started_at > now() - (p_days || ' days')::interval
      AND cs.origem_sistema IS DISTINCT FROM 'bitrix'
      AND cs.arquivada_em IS NULL
    GROUP BY 1
  ),
  revenue AS (
    SELECT
      COALESCE(d.owner_agent_name, 'sem-agente') AS agent_name,
      COALESCE(SUM(d.value_cents), 0)::numeric AS revenue_cents,
      COUNT(*)::bigint AS deals_won
    FROM public.deals d
    WHERE d.status = 'won' AND d.updated_at > now() - (p_days || ' days')::interval
    GROUP BY 1
  )
  SELECT
    COALESCE(c.agent_name, r.agent_name),
    COALESCE(c.total_calls, 0),
    COALESCE(c.total_seconds, 0),
    COALESCE(c.estimated_cost_cents, 0),
    COALESCE(r.revenue_cents, 0),
    COALESCE(r.deals_won, 0),
    COALESCE(r.revenue_cents, 0) - COALESCE(c.estimated_cost_cents, 0)::numeric,
    CASE WHEN COALESCE(r.deals_won,0) > 0
      THEN ROUND(COALESCE(c.estimated_cost_cents,0)::numeric / r.deals_won, 0)
      ELSE 0 END,
    CASE WHEN COALESCE(c.estimated_cost_cents,0) > 0
      THEN ROUND(((COALESCE(r.revenue_cents,0) - c.estimated_cost_cents::numeric) / c.estimated_cost_cents::numeric) * 100, 1)
      ELSE 0 END
  FROM calls c
  FULL JOIN revenue r ON r.agent_name = c.agent_name
  ORDER BY 5 DESC NULLS LAST;
END;
$function$;

-- ---------------------------------------------------------------------------
-- Usuario antigo -> pessoa do DP
-- ---------------------------------------------------------------------------
-- `unaccent` nao esta instalada em producao, entao a troca de acento e por translate.
create or replace function public.primeiro_nome_normalizado(p_nome text)
returns text
language sql
immutable
set search_path = ''
as $fn$
  select translate(lower(split_part(btrim(p_nome), ' ', 1)),
                   'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn')
$fn$;
revoke all on function public.primeiro_nome_normalizado(text) from public, anon, authenticated;
grant execute on function public.primeiro_nome_normalizado(text) to service_role;

create or replace function public.bitrix_usuarios_vincular()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  with pessoas as (
    select lower(btrim(e.email)) as email, min(e.origem_id::text)::uuid as origem_id,
           min(public.primeiro_nome_normalizado(e.nome)) as nome
      from public.rh_colaboradores_espelho e
     where nullif(btrim(e.email), '') is not null
     group by 1 having count(*) = 1 -- e-mail repetido nao identifica ninguem
  )
  update public.bitrix_users b
     set colaborador_origem_id = p.origem_id
    from pessoas p
   where b.colaborador_origem_id is null
     and lower(btrim(b.email)) = p.email
     and public.primeiro_nome_normalizado(b.name) = p.nome;
  return null;
end;
$fn$;

revoke all on function public.bitrix_usuarios_vincular() from public, anon, authenticated;

drop trigger if exists bitrix_usuarios_vincular on public.bitrix_users;
create trigger bitrix_usuarios_vincular
  after insert or update of email, name on public.bitrix_users
  for each statement execute function public.bitrix_usuarios_vincular();

drop trigger if exists bitrix_usuarios_vincular on public.rh_colaboradores_espelho;
create trigger bitrix_usuarios_vincular
  after insert or update of email, nome on public.rh_colaboradores_espelho
  for each statement execute function public.bitrix_usuarios_vincular();

-- ---------------------------------------------------------------------------
-- Entrada da carga (so service_role)
-- ---------------------------------------------------------------------------
create or replace function public.carga_bitrix_usuarios(p_lote jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_n integer;
begin
  insert into public.bitrix_users (id, name, last_name, email, active)
  select u.id, u.nome, u.sobrenome, u.email, u.ativo
    from jsonb_to_recordset(p_lote) as u(id text, nome text, sobrenome text, email text, ativo boolean)
  on conflict (id) do update
    set name = excluded.name, last_name = excluded.last_name,
        email = excluded.email, active = excluded.active, last_sync_at = now();
  get diagnostics v_n = row_count;
  return v_n;
end;
$fn$;

create or replace function public.carga_bitrix_ligacoes(p_lote jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_recebidas   integer := jsonb_array_length(p_lote);
  v_inseridas   integer;
  v_atualizadas integer;
begin
  with gravadas as (
  insert into public.call_sessions as s (
    caller_name, caller_phone, agent_name, atendente_ref, started_at, ended_at, duration_seconds,
    status, direction, created_at, bitrix_call_id, origem_sistema, origem_ref,
    cliente_singu_contato_id, cliente_singu_empresa_id, origem_detalhe)
  select l.cliente_nome, l.telefone, l.atendente_nome, 'bitrix:' || l.atendente_id,
         l.iniciada_em, l.iniciada_em + make_interval(secs => coalesce(l.duracao_segundos, 0)),
         l.duracao_segundos, l.status, l.direcao, l.iniciada_em, l.call_id, 'bitrix', l.ref,
         l.singu_contato_id, l.singu_empresa_id, l.detalhe
    from jsonb_to_recordset(p_lote) as l(
      ref text, call_id text, telefone text, cliente_nome text, atendente_id text, atendente_nome text,
      iniciada_em timestamptz, duracao_segundos integer, status text, direcao text,
      singu_contato_id uuid, singu_empresa_id uuid, detalhe jsonb)
  on conflict (origem_ref) where origem_sistema = 'bitrix' do update
    set caller_name              = coalesce(excluded.caller_name, s.caller_name),
        cliente_singu_contato_id = coalesce(excluded.cliente_singu_contato_id, s.cliente_singu_contato_id),
        cliente_singu_empresa_id = coalesce(excluded.cliente_singu_empresa_id, s.cliente_singu_empresa_id),
        origem_detalhe           = coalesce(s.origem_detalhe, '{}') || coalesce(excluded.origem_detalhe, '{}')
    where (coalesce(excluded.caller_name, s.caller_name),
           coalesce(excluded.cliente_singu_contato_id, s.cliente_singu_contato_id),
           coalesce(excluded.cliente_singu_empresa_id, s.cliente_singu_empresa_id),
           coalesce(s.origem_detalhe, '{}') || coalesce(excluded.origem_detalhe, '{}'))
      is distinct from
          (s.caller_name, s.cliente_singu_contato_id, s.cliente_singu_empresa_id, s.origem_detalhe)
  returning (xmax = 0) as nova -- xmax zerado = linha criada agora
  )
  select count(*) filter (where nova), count(*) filter (where not nova)
    into v_inseridas, v_atualizadas from gravadas;
  return jsonb_build_object('recebidas', v_recebidas, 'inseridas', v_inseridas,
                            'atualizadas', v_atualizadas,
                            'ja_existiam', v_recebidas - v_inseridas - v_atualizadas);
end;
$fn$;

create or replace function public.carga_bitrix_gravacoes(p_lote jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_saida jsonb;
begin
  with entrada as (
    select g.ref, g.caminho, g.bytes, g.sha256, g.duracao_segundos,
           s.id as ligacao_id, s.started_at, s.atendente_ref,
           exists (select 1 from storage.objects o
                    where o.bucket_id = 'call-recordings' and o.name = g.caminho
                      and (o.metadata->>'size')::bigint = g.bytes) as no_bucket
      from jsonb_to_recordset(p_lote) as g(
        ref text, caminho text, bytes bigint, sha256 text, duracao_segundos integer)
      left join public.call_sessions s on s.origem_sistema = 'bitrix' and s.origem_ref = g.ref
  ), nova as (
    insert into public.call_recordings (
      call_session_id, file_path, file_size_bytes, sha256, duration_seconds, recorded_at,
      created_at, participant_count, source, atendente_ref)
    select ligacao_id, caminho, bytes, sha256, duracao_segundos, started_at, started_at, 2,
           'bitrix', atendente_ref
      from entrada where ligacao_id is not null and no_bucket
    on conflict (file_path) do nothing
    returning 1
  )
  select jsonb_build_object(
    'recebidas',   (select count(*) from entrada),
    'inseridas',   (select count(*) from nova),
    -- Recusadas voltam pelo numero da origem: a carga mostra quais faltam.
    'sem_ligacao', coalesce((select jsonb_agg(ref) from entrada where ligacao_id is null), '[]'),
    'sem_arquivo', coalesce((select jsonb_agg(ref) from entrada where not no_bucket), '[]'))
    into v_saida;
  return v_saida;
end;
$fn$;

create or replace function public.carga_bitrix_conferir()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $fn$
  select jsonb_build_object(
    'ligacoes',            count(s.id),
    'segundos_ligacao',    coalesce(sum(s.duration_seconds), 0),
    'recebidas',           count(s.id) filter (where s.direction = 'inbound'),
    'audio_na_copia',      count(s.id) filter (where s.origem_detalhe ? 'audio'),
    'bytes_na_copia',      coalesce(sum((s.origem_detalhe->'audio'->>'bytes')::bigint), 0),
    'com_audio',           count(r.id),
    'bytes_audio',         coalesce(sum(r.file_size_bytes), 0),
    'segundos_audio',      coalesce(sum(r.duration_seconds), 0),
    'sem_atendente',       count(s.id) filter (where s.atendente_ref is null),
    'primeira',            min(s.started_at),
    'ultima',              max(s.started_at),
    'usuarios',            (select count(*) from public.bitrix_users),
    'usuarios_vinculados', (select count(*) from public.bitrix_users where colaborador_origem_id is not null),
    'arquivos_no_bucket',  (select count(*) from storage.objects
                             where bucket_id = 'call-recordings' and name like 'bitrix/%'))
    from public.call_sessions s
    left join public.call_recordings r on r.call_session_id = s.id
   where s.origem_sistema = 'bitrix'
$fn$;

revoke all on function public.carga_bitrix_usuarios(jsonb)  from public, anon, authenticated;
revoke all on function public.carga_bitrix_ligacoes(jsonb)  from public, anon, authenticated;
revoke all on function public.carga_bitrix_gravacoes(jsonb) from public, anon, authenticated;
revoke all on function public.carga_bitrix_conferir()       from public, anon, authenticated;
grant execute on function public.carga_bitrix_usuarios(jsonb)  to service_role;
grant execute on function public.carga_bitrix_ligacoes(jsonb)  to service_role;
grant execute on function public.carga_bitrix_gravacoes(jsonb) to service_role;
grant execute on function public.carga_bitrix_conferir()       to service_role;
