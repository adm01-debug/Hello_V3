-- Texto das ligacoes do sistema anterior, transcritas da copia local (scripts/carga-ligacoes-bitrix/transcrever.py).
--
-- Decisao do dono (27/12/2026): o texto tem o mesmo acesso da gravacao: quem atendeu, o gestor dele e administrador.
-- O audio nao vem para o Supabase.
--
-- Uma linha por ligacao, e nao uma por fala como em `call_transcriptions`: medido com o mesmo conteudo, ocupa 14 vezes
-- menos (27 MB contra 373 MB para as 626 horas), e o que soma transcricoes continua contando so o Hello.
-- O cliente nao le a tabela: a porta e uma so, `transcricao_antiga()`, que confere o acesso e registra quem leu.
--
-- Depende da 20261227010000 e da 20261227011000. So recebe dado depois da carga do registro das antigas.
-- Nada e apagado. Idempotente. Volta: supabase/voltas/20261227_texto_das_ligacoes_antigas.sql.

create table if not exists public.transcricoes_antigas (
  ligacao_id    uuid primary key references public.call_sessions(id) on delete restrict,
  -- [[quem fala, texto, inicio, fim], ...] na ordem da conversa
  trechos       jsonb not null check (jsonb_typeof(trechos) = 'array' and jsonb_array_length(trechos) > 0),
  segundos      numeric not null check (segundos > 0),
  modelo        text not null,
  audio_sha256  text not null check (audio_sha256 ~ '^[0-9a-f]{64}$'),
  transcrita_em timestamptz not null,
  created_at    timestamptz not null default now()
);
comment on table public.transcricoes_antigas is
  'Texto das ligacoes do sistema anterior. Leitura so por transcricao_antiga(); escrita so pela carga.';
alter table public.transcricoes_antigas enable row level security;
revoke all on public.transcricoes_antigas from public, anon, authenticated, service_role;
drop trigger if exists nao_apaga on public.transcricoes_antigas;
create trigger nao_apaga before delete on public.transcricoes_antigas
  for each row execute function public.gravacao_recusa_apagar();
drop trigger if exists nao_trunca on public.transcricoes_antigas;
create trigger nao_trunca before truncate on public.transcricoes_antigas
  for each statement execute function public.gravacao_recusa_apagar();
drop trigger if exists texto_fixo on public.transcricoes_antigas;
create trigger texto_fixo before update on public.transcricoes_antigas
  for each row execute function public.gravacao_nao_muda('ligacao_id', 'trechos', 'audio_sha256');

-- ---------------------------------------------------------------------------
-- Leitura
-- ---------------------------------------------------------------------------
create or replace function public.ligacoes_com_texto(p_ligacoes uuid[])
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $fn$
  select t.ligacao_id
    from public.transcricoes_antigas t
    join public.call_sessions s on s.id = t.ligacao_id
   where t.ligacao_id = any (p_ligacoes) and s.arquivada_em is null
     and ((select public.gravacao_ve_todas()) or s.atendente_ref in (select public.gravacao_atendentes_visiveis()))
$fn$;
comment on function public.ligacoes_com_texto(uuid[]) is 'Destas ligacoes antigas, quais tem texto que a pessoa logada pode ler.';

create or replace function public.transcricao_antiga(p_ligacao uuid)
returns table (speaker text, text text, start_time numeric, end_time numeric)
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if not exists (select 1 from public.ligacoes_com_texto(array[p_ligacao])) then
    -- A mesma resposta para o que nao existe e o que nao e dela: nao conta a ninguem que a ligacao existe.
    raise exception 'Seu acesso nao inclui esta ligacao' using errcode = '42501';
  end if;
  perform public.log_audit_event('transcricao_lida', 'call_session', p_ligacao::text, jsonb_build_object('origem', 'bitrix'));
  return query
    select f.fala ->> 0, f.fala ->> 1, (f.fala ->> 2)::numeric, (f.fala ->> 3)::numeric
      from public.transcricoes_antigas t, jsonb_array_elements(t.trechos) with ordinality f(fala, ordem)
     where t.ligacao_id = p_ligacao
     order by f.ordem;
end;
$fn$;
comment on function public.transcricao_antiga(uuid) is
  'Texto de uma ligacao antiga, para quem pode ouvi-la. Cada leitura fica na auditoria.';

revoke all on function public.ligacoes_com_texto(uuid[]), public.transcricao_antiga(uuid) from public, anon, service_role;
grant execute on function public.ligacoes_com_texto(uuid[]), public.transcricao_antiga(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Carga
-- ---------------------------------------------------------------------------
create or replace function public.carga_bitrix_textos(p_lote jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_saida jsonb;
begin
  with entrada as (
    select e.*, s.id as ligacao_id
      from jsonb_to_recordset(p_lote) as e(ref text, trechos jsonb, segundos numeric, modelo text, audio_sha256 text, transcrita_em timestamptz)
      left join public.call_sessions s on s.origem_sistema = 'bitrix' and s.origem_ref = e.ref
  ), nova as (
    insert into public.transcricoes_antigas (ligacao_id, trechos, segundos, modelo, audio_sha256, transcrita_em)
    select ligacao_id, trechos, segundos, modelo, audio_sha256, transcrita_em from entrada where ligacao_id is not null
    on conflict (ligacao_id) do nothing
    returning 1
  )
  select jsonb_build_object(
    'recebidas',   (select count(*) from entrada),
    'inseridas',   (select count(*) from nova),
    'sem_ligacao', coalesce((select jsonb_agg(ref) from entrada where ligacao_id is null), '[]'))
    into v_saida;
  return v_saida;
end;
$fn$;

create or replace function public.carga_bitrix_conferir_textos()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $fn$
  select jsonb_build_object(
    'com_texto',      count(*),
    'segundos_texto', coalesce(round(sum(t.segundos)), 0),
    'falas',          coalesce(sum(jsonb_array_length(t.trechos)), 0),
    'letras',         coalesce(sum((select sum(length(f ->> 1)) from jsonb_array_elements(t.trechos) f)), 0))
    from public.transcricoes_antigas t
$fn$;
revoke all on function public.carga_bitrix_textos(jsonb), public.carga_bitrix_conferir_textos() from public, anon, authenticated;
grant execute on function public.carga_bitrix_textos(jsonb), public.carga_bitrix_conferir_textos() to service_role;
