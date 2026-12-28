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

-- Cada fala e [quem, texto, inicio, fim]. O texto gravado nao se altera nem se substitui: o que entrasse errado ficaria
-- errado para sempre, entao a tabela so aceita o que a leitura sabe abrir.
create or replace function public.transcricao_trechos_validos(p_trechos jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $fn$
  select case
    when jsonb_typeof(p_trechos) is distinct from 'array' then false
    when jsonb_array_length(p_trechos) = 0 then false
    else (select bool_and(case
        when jsonb_typeof(f) <> 'array' then false
        when jsonb_array_length(f) <> 4 then false
        when jsonb_typeof(f -> 0) <> 'string' or jsonb_typeof(f -> 1) <> 'string'
          or jsonb_typeof(f -> 2) <> 'number' or jsonb_typeof(f -> 3) <> 'number' then false
        else f ->> 1 ~ '\S' and (f ->> 2)::numeric >= 0 and (f ->> 3)::numeric >= (f ->> 2)::numeric end)
      from jsonb_array_elements(p_trechos) f) end
$fn$;
revoke all on function public.transcricao_trechos_validos(jsonb) from public, anon, authenticated;

create table if not exists public.transcricoes_antigas (
  ligacao_id    uuid primary key references public.call_sessions(id) on delete restrict,
  -- [[quem fala, texto, inicio, fim], ...] na ordem da conversa
  trechos       jsonb not null check (public.transcricao_trechos_validos(trechos)),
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
-- `always`: vale tambem em sessao que desliga gatilhos comuns.
alter table public.transcricoes_antigas enable always trigger nao_apaga;
alter table public.transcricoes_antigas enable always trigger nao_trunca;
alter table public.transcricoes_antigas enable always trigger texto_fixo;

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
-- Uma ligacao com dado invalido nao derruba as outras do lote: volta em `recusadas`, e nada dela e gravado.
create or replace function public.carga_bitrix_textos(p_lote jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_item        jsonb;
  v_ligacao     uuid;
  v_n           integer;
  v_recebidas   integer := 0;
  v_inseridas   integer := 0;
  v_sem_ligacao jsonb := '[]';
  v_recusadas   jsonb := '[]';
begin
  for v_item in select jsonb_array_elements(p_lote) loop
    v_recebidas := v_recebidas + 1;
    select s.id into v_ligacao from public.call_sessions s where s.origem_sistema = 'bitrix' and s.origem_ref = v_item ->> 'ref';
    if not found then
      v_sem_ligacao := v_sem_ligacao || jsonb_build_array(v_item ->> 'ref');
      continue;
    end if;
    begin
      insert into public.transcricoes_antigas (ligacao_id, trechos, segundos, modelo, audio_sha256, transcrita_em)
      select v_ligacao, e.trechos, e.segundos, e.modelo, e.audio_sha256, e.transcrita_em
        from jsonb_to_record(v_item) as e(trechos jsonb, segundos numeric, modelo text, audio_sha256 text, transcrita_em timestamptz)
      on conflict (ligacao_id) do nothing;
      get diagnostics v_n = row_count;
      v_inseridas := v_inseridas + v_n;
    exception when data_exception or integrity_constraint_violation then
      v_recusadas := v_recusadas || jsonb_build_array(v_item ->> 'ref');
    end;
  end loop;
  return jsonb_build_object('recebidas', v_recebidas, 'inseridas', v_inseridas, 'sem_ligacao', v_sem_ligacao, 'recusadas', v_recusadas);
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
