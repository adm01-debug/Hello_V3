-- Gravacoes de ligacao: quem ouve o que, com registro de cada escuta.
--
-- Decisao do dono (26/12/2026): atendente ouve as proprias, gestor as da equipe, diretoria e
-- administrador todas. Ninguem baixa. Nada e apagado.
--
-- Como fica:
--   * o arquivo de audio so sai pela edge `ouvir-gravacao`, que confere o papel, registra a
--     escuta em `gravacao_escutas` e devolve um link de 60 s. O bucket `call-recordings` deixa
--     de ter leitura, alteracao e exclusao pelo cliente, para qualquer papel;
--   * "de quem e a ligacao" passa a ser um identificador (`atendente_ref`), gravado pelo banco na
--     entrada, e nao mais o nome, que pode repetir entre duas pessoas;
--   * equipe = quem tem o gestor como superior no Departamento Pessoal (dono desse dado), em
--     qualquer nivel abaixo. Sem superior informado la, o gestor ouve so as proprias;
--   * diretoria e administrador = papel `admin` do Hello.
--
-- Valores de `atendente_ref`: 'agente:<agents.id>' (ligacao do Hello) ou 'bitrix:<bitrix_users.id>'
-- (ligacao antiga). Nulo = atendente desconhecido: so `admin` ouve.
--
-- Producao em 26/12/2026: 0 gravacoes, 0 ligacoes e 0 arquivos no bucket. Idempotente.
-- Rollback: recriar as policies de call_recordings (20251224124524, 20251225190920 e 20260515174404)
-- e as tres storage_* (20261122360000 e 20261207030000), devolver `grant all on
-- public.call_recordings to authenticated` e a funcao rh_espelho_sincronizar (20261212180000). As
-- colunas, a tabela de escutas e os gatilhos podem ficar: sozinhos nao abrem nada.

-- ---------------------------------------------------------------------------
-- 1. Colunas
-- ---------------------------------------------------------------------------
alter table public.call_sessions            add column if not exists atendente_ref text,
                                            add column if not exists origem_detalhe jsonb;
alter table public.call_recordings          add column if not exists atendente_ref text;
alter table public.bitrix_users             add column if not exists colaborador_origem_id uuid;
alter table public.rh_colaboradores_espelho add column if not exists supervisor_origem_id uuid;

comment on column public.call_sessions.atendente_ref is
  'Quem atendeu, por identificador: agente:<agents.id> ou bitrix:<bitrix_users.id>. Preenchido pelo banco; o cliente nao altera.';
comment on column public.call_recordings.atendente_ref is
  'Quem atendeu a ligacao gravada, congelado na entrada. Decide quem pode ouvir. Nulo = so admin.';
comment on column public.bitrix_users.colaborador_origem_id is
  'public.colaboradores.id no DP V3. Liga o usuario do sistema antigo a pessoa de hoje.';
comment on column public.rh_colaboradores_espelho.supervisor_origem_id is
  'colaboradores.supervisor_id no DP V3 (dono do dado). Define a equipe do gestor.';

create unique index if not exists call_recordings_file_path_uk on public.call_recordings (file_path);
create index if not exists idx_call_recordings_atendente
  on public.call_recordings (atendente_ref, recorded_at desc);
create index if not exists idx_call_sessions_atendente
  on public.call_sessions (atendente_ref, started_at desc) where atendente_ref is not null;
create index if not exists idx_rh_colaboradores_espelho_supervisor
  on public.rh_colaboradores_espelho (supervisor_origem_id) where supervisor_origem_id is not null;

-- ---------------------------------------------------------------------------
-- 2. Quem a pessoa logada pode ouvir
-- ---------------------------------------------------------------------------
create or replace function public.gravacao_colaboradores_visiveis()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $fn$
  with recursive equipe(id) as (
    select coalesce(p.colaborador_origem_id, a.colaborador_origem_id)
      from public.user_profiles p
      left join public.agents a on a.id = p.agent_id
     where p.id = auth.uid()
       and coalesce(p.colaborador_origem_id, a.colaborador_origem_id) is not null
       and public.get_user_role() in ('agent', 'supervisor', 'admin')
    union -- sem ALL: um ciclo na hierarquia termina sozinho
    select e.origem_id
      from public.rh_colaboradores_espelho e
      join equipe on e.supervisor_origem_id = equipe.id
     where public.is_admin_or_supervisor()
  )
  select id from equipe
$fn$;

comment on function public.gravacao_colaboradores_visiveis() is
  'Colaborador da pessoa logada e, se for gestora, todos abaixo dela no DP.';

create or replace function public.gravacao_atendentes_visiveis()
returns setof text
language sql
stable
security definer
set search_path = ''
as $fn$
  select 'agente:' || p.agent_id
    from public.user_profiles p
   where p.id = auth.uid()
     and p.agent_id is not null
     and public.get_user_role() in ('agent', 'supervisor', 'admin')
  union
  select 'agente:' || a.id
    from public.agents a
   where a.colaborador_origem_id in (select public.gravacao_colaboradores_visiveis())
  union
  select 'bitrix:' || b.id
    from public.bitrix_users b
   where b.colaborador_origem_id in (select public.gravacao_colaboradores_visiveis())
$fn$;

comment on function public.gravacao_atendentes_visiveis() is
  'atendente_ref que a pessoa logada pode ouvir. Admin nao depende dela (ouve todas).';

revoke all on function public.gravacao_colaboradores_visiveis() from public, anon, authenticated;
revoke all on function public.gravacao_atendentes_visiveis()    from public, anon;
grant execute on function public.gravacao_colaboradores_visiveis() to service_role;
grant execute on function public.gravacao_atendentes_visiveis()    to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 3. O banco preenche o atendente; o cliente nao escolhe
-- ---------------------------------------------------------------------------
create or replace function public.ligacao_define_atendente()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  -- Mesmo sinal usado em prevent_role_escalation: aqui dentro current_user e o dono da funcao.
  v_api boolean := coalesce(current_setting('role', true), '') in ('authenticated', 'anon');
begin
  if tg_op = 'UPDATE' then
    if v_api then
      new.atendente_ref := old.atendente_ref;
    end if;
    return new;
  end if;

  if v_api or new.atendente_ref is null then
    if new.agent_name is not null and new.agent_name = public.get_user_agent_name() then
      new.atendente_ref := 'agente:' || public.get_user_agent_id();
    else
      -- Nome repetido entre atendentes nao identifica ninguem: fica nulo (so admin ouve).
      select case when count(*) = 1 then 'agente:' || min(a.id::text) end
        into new.atendente_ref
        from public.agents a
       where a.name = new.agent_name;
    end if;
  end if;
  return new;
end;
$fn$;

create or replace function public.gravacao_define_atendente()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_api boolean := coalesce(current_setting('role', true), '') in ('authenticated', 'anon');
begin
  if v_api or new.atendente_ref is null then
    select s.atendente_ref into new.atendente_ref
      from public.call_sessions s
     where s.id = new.call_session_id;
    -- Gravacao sem ligacao (conferencia): e de quem gravou.
    if new.call_session_id is null and public.get_user_agent_id() is not null then
      new.atendente_ref := 'agente:' || public.get_user_agent_id();
    end if;
  end if;
  return new;
end;
$fn$;

create or replace function public.gravacao_recusa_apagar()
returns trigger
language plpgsql
set search_path = ''
as $fn$
begin
  raise exception '%.%: % recusado, gravacao, transcricao e registro de escuta nao se apagam (regra do dono, 26/12/2026)',
    tg_table_schema, tg_table_name, tg_op using errcode = '42501';
end;
$fn$;

revoke all on function public.ligacao_define_atendente()  from public, anon, authenticated;
revoke all on function public.gravacao_define_atendente() from public, anon, authenticated;
revoke all on function public.gravacao_recusa_apagar()    from public, anon, authenticated;

drop trigger if exists ligacao_atendente_entrada on public.call_sessions;
create trigger ligacao_atendente_entrada
  before insert on public.call_sessions
  for each row execute function public.ligacao_define_atendente();

drop trigger if exists ligacao_atendente_fixo on public.call_sessions;
create trigger ligacao_atendente_fixo
  before update of atendente_ref on public.call_sessions
  for each row execute function public.ligacao_define_atendente();

drop trigger if exists gravacao_atendente_entrada on public.call_recordings;
create trigger gravacao_atendente_entrada
  before insert on public.call_recordings
  for each row execute function public.gravacao_define_atendente();

-- O gatilho de auditoria de DELETE que ja existia (audit_call_recordings_delete) continua.
drop trigger if exists gravacao_nao_apaga on public.call_recordings;
create trigger gravacao_nao_apaga
  before delete on public.call_recordings
  for each row execute function public.gravacao_recusa_apagar();

drop trigger if exists gravacao_nao_trunca on public.call_recordings;
create trigger gravacao_nao_trunca
  before truncate on public.call_recordings
  for each statement execute function public.gravacao_recusa_apagar();

drop trigger if exists ligacao_antiga_nao_apaga on public.call_sessions;
create trigger ligacao_antiga_nao_apaga
  before delete on public.call_sessions
  for each row when (old.origem_sistema = 'bitrix')
  execute function public.gravacao_recusa_apagar();

-- Apagar a ligacao deixava a gravacao sem telefone, data e atendente (SET NULL). Agora recusa.
alter table public.call_recordings drop constraint if exists call_recordings_call_session_id_fkey;
alter table public.call_recordings
  add constraint call_recordings_call_session_id_fkey
  foreign key (call_session_id) references public.call_sessions(id) on delete restrict;

-- Linhas que ja existirem ganham o atendente quando o nome e de uma pessoa so.
update public.call_sessions s
   set atendente_ref = 'agente:' || u.id
  from (select name, min(id::text) as id from public.agents group by name having count(*) = 1) u
 where s.atendente_ref is null and s.agent_name = u.name;

update public.call_recordings r
   set atendente_ref = s.atendente_ref
  from public.call_sessions s
 where r.atendente_ref is null and s.id = r.call_session_id and s.atendente_ref is not null;

-- ---------------------------------------------------------------------------
-- 4. O vinculo pessoa -> colaborador decide acesso: so administrador muda
-- ---------------------------------------------------------------------------
create or replace function public.guard_vinculo_colaborador()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if new.colaborador_origem_id is distinct from old.colaborador_origem_id
     and coalesce(current_setting('role', true), '') in ('authenticated', 'anon')
     and not public.is_admin() then
    raise exception 'Somente administrador vincula colaborador' using errcode = '42501';
  end if;
  return new;
end;
$fn$;

revoke all on function public.guard_vinculo_colaborador() from public, anon, authenticated;

drop trigger if exists guard_vinculo_colaborador on public.agents;
create trigger guard_vinculo_colaborador
  before update of colaborador_origem_id on public.agents
  for each row execute function public.guard_vinculo_colaborador();

drop trigger if exists guard_vinculo_colaborador on public.user_profiles;
create trigger guard_vinculo_colaborador
  before update of colaborador_origem_id on public.user_profiles
  for each row execute function public.guard_vinculo_colaborador();

-- ---------------------------------------------------------------------------
-- 5. Linhas: call_recordings
-- ---------------------------------------------------------------------------
alter table public.call_recordings enable row level security;

drop policy if exists "Admins can manage call_recordings"                 on public.call_recordings;
drop policy if exists "Strict isolation: Agents view own recordings"      on public.call_recordings;
drop policy if exists "Validated insert call_recordings"                  on public.call_recordings;
drop policy if exists gravacoes_leitura_por_papel                         on public.call_recordings;
drop policy if exists gravacoes_entrada                                   on public.call_recordings;

create policy gravacoes_leitura_por_papel on public.call_recordings
  for select to authenticated
  using (
    (select public.is_admin())
    or atendente_ref = any (array(select public.gravacao_atendentes_visiveis()))
  );

-- O caminho do arquivo tem de ser o da propria ligacao.
create policy gravacoes_entrada on public.call_recordings
  for insert to authenticated
  with check (
    file_path like 'recordings/%'
    and (call_session_id is null or file_path like 'recordings/' || call_session_id::text || '/%')
    and (
      (select public.is_admin_or_supervisor())
      or exists (
        select 1 from public.call_sessions cs
         where cs.id = call_recordings.call_session_id
           and cs.agent_name = public.get_user_agent_name()
      )
    )
  );

revoke all on public.call_recordings from anon, authenticated;
grant select, insert on public.call_recordings to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Linhas: ligacoes antigas (origem 'bitrix') seguem a mesma regra
--    As ligacoes do proprio Hello continuam com as policies que ja tinham.
-- ---------------------------------------------------------------------------
drop policy if exists ligacoes_antigas_leitura     on public.call_sessions;
drop policy if exists ligacoes_antigas_so_do_papel on public.call_sessions;
drop policy if exists ligacoes_antigas_sem_insert  on public.call_sessions;
drop policy if exists ligacoes_antigas_sem_update  on public.call_sessions;
drop policy if exists ligacoes_antigas_sem_delete  on public.call_sessions;

create policy ligacoes_antigas_leitura on public.call_sessions
  for select to authenticated
  using (
    origem_sistema = 'bitrix'
    and (
      (select public.is_admin())
      or atendente_ref = any (array(select public.gravacao_atendentes_visiveis()))
    )
  );

create policy ligacoes_antigas_so_do_papel on public.call_sessions
  as restrictive for select to authenticated
  using (
    origem_sistema is distinct from 'bitrix'
    or (select public.is_admin())
    or atendente_ref = any (array(select public.gravacao_atendentes_visiveis()))
  );

create policy ligacoes_antigas_sem_insert on public.call_sessions
  as restrictive for insert to authenticated
  with check (origem_sistema is distinct from 'bitrix');

create policy ligacoes_antigas_sem_update on public.call_sessions
  as restrictive for update to authenticated
  using (origem_sistema is distinct from 'bitrix')
  with check (origem_sistema is distinct from 'bitrix');

create policy ligacoes_antigas_sem_delete on public.call_sessions
  as restrictive for delete to authenticated
  using (origem_sistema is distinct from 'bitrix');

-- A tela de historico le por esta funcao: ela passa a seguir as mesmas regras das tabelas.
alter function public.get_call_history_with_summaries(integer, integer, text, text, text) security invoker;
-- Ja existe em producao; escrito aqui para a funcao nao depender do privilegio padrao do projeto.
grant select on public.call_summaries to authenticated;

-- Transcricao e a gravacao por escrito. A que nasce de uma gravacao (gravacao_id) segue exatamente
-- o acesso do audio; a feita ao vivo segue a ligacao, como hoje. As subconsultas passam pela RLS de
-- call_recordings e call_sessions. Gravacao sem ligacao (conferencia) tambem guarda o texto.
alter table public.call_transcriptions
  add column if not exists gravacao_id uuid references public.call_recordings(id) on delete restrict,
  alter column call_session_id drop not null;
alter table public.call_transcriptions drop constraint if exists transcricao_tem_origem;
alter table public.call_transcriptions add constraint transcricao_tem_origem
  check (call_session_id is not null or gravacao_id is not null);
create index if not exists idx_call_transcriptions_gravacao
  on public.call_transcriptions (gravacao_id, start_time) where gravacao_id is not null;

comment on column public.call_transcriptions.gravacao_id is
  'Gravacao que originou o texto (edge transcribe-recording). Nulo = transcricao feita ao vivo.';

drop policy if exists transcricao_segue_a_ligacao on public.call_transcriptions;
create policy transcricao_segue_a_ligacao on public.call_transcriptions
  as restrictive for select to authenticated
  using (case when gravacao_id is not null
    then exists (select 1 from public.call_recordings r where r.id = call_transcriptions.gravacao_id)
    else exists (select 1 from public.call_sessions cs where cs.id = call_transcriptions.call_session_id) end);

drop policy if exists transcricao_de_quem_ouve on public.call_transcriptions;
create policy transcricao_de_quem_ouve on public.call_transcriptions
  for select to authenticated
  using (gravacao_id is not null
    and exists (select 1 from public.call_recordings r where r.id = call_transcriptions.gravacao_id));

-- Ja existe em producao; escrito aqui para nao depender do privilegio padrao do projeto.
grant select, insert, update on public.call_transcriptions to authenticated;

-- O texto de uma gravacao so entra pela edge e nao se altera; nenhuma transcricao se apaga.
drop policy if exists transcricao_de_gravacao_so_pela_edge on public.call_transcriptions;
create policy transcricao_de_gravacao_so_pela_edge on public.call_transcriptions
  as restrictive for insert to authenticated with check (gravacao_id is null);
drop policy if exists transcricao_de_gravacao_nao_muda on public.call_transcriptions;
create policy transcricao_de_gravacao_nao_muda on public.call_transcriptions
  as restrictive for update to authenticated using (gravacao_id is null) with check (gravacao_id is null);
drop trigger if exists transcricao_nao_apaga on public.call_transcriptions;
create trigger transcricao_nao_apaga
  before delete on public.call_transcriptions
  for each row execute function public.gravacao_recusa_apagar();
drop trigger if exists transcricao_nao_trunca on public.call_transcriptions;
create trigger transcricao_nao_trunca
  before truncate on public.call_transcriptions
  for each statement execute function public.gravacao_recusa_apagar();

-- ---------------------------------------------------------------------------
-- 7. Arquivos
-- ---------------------------------------------------------------------------
-- As seis primeiras existem em banco criado do repositorio e nao existem mais em producao.
drop policy if exists "Authenticated admins can read call-recordings"   on storage.objects;
drop policy if exists "Agents can read own call-recordings"             on storage.objects;
drop policy if exists "Admins can update call-recordings"               on storage.objects;
drop policy if exists "Admins supervisors upload call-recordings"       on storage.objects;
drop policy if exists "Agents upload own call-recordings"               on storage.objects;
drop policy if exists "Authenticated admins can delete call-recordings" on storage.objects;
drop policy if exists storage_select_authenticated                      on storage.objects;
drop policy if exists storage_insert_authenticated                      on storage.objects;
drop policy if exists storage_delete_authenticated                      on storage.objects;

-- data-lake-exports segue a tabela de controle `data_lake_exports`: so admin. Documento de fax segue
-- `virtual_fax`: quem enviou, gestor e admin.
create policy storage_select_authenticated on storage.objects
  for select to authenticated
  using (
    bucket_id = 'queue-audio'
    or (bucket_id = 'data-lake-exports' and (select public.is_admin()))
    or (bucket_id = 'virtual-fax-docs'
        and ((select public.is_admin_or_supervisor()) or owner_id = (select auth.uid())::text))
  );

create policy storage_insert_authenticated on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('queue-audio', 'data-lake-exports', 'virtual-fax-docs')
    or (bucket_id = 'call-recordings' and (storage.foldername(name))[1] = 'recordings')
  );

create policy storage_delete_authenticated on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('queue-audio', 'data-lake-exports', 'virtual-fax-docs')
    and (select public.is_admin_or_supervisor())
  );

-- Trava da propria migration: policy esquecida que ainda abra o bucket derruba a aplicacao.
do $confere$
declare
  v_sobra text;
begin
  select string_agg(policyname, ', ') into v_sobra
    from pg_policies
   where schemaname = 'storage' and tablename = 'objects'
     and cmd in ('SELECT', 'UPDATE', 'DELETE', 'ALL')
     and (coalesce(qual, '') || coalesce(with_check, '')) like '%call-recordings%';
  if v_sobra is not null then
    raise exception 'ainda existe acesso direto ao bucket call-recordings: %', v_sobra;
  end if;
end
$confere$;

-- ---------------------------------------------------------------------------
-- 8. Registro de quem ouviu
-- ---------------------------------------------------------------------------
create table if not exists public.gravacao_escutas (
  id            uuid primary key default gen_random_uuid(),
  gravacao_id   uuid not null references public.call_recordings(id) on delete restrict,
  ligacao_id    uuid,
  -- Sem FK para auth.users: excluir a conta apagaria ou anonimizaria a trilha.
  usuario_id    uuid not null,
  usuario_nome  text,
  usuario_email text,
  papel         text,
  acesso        text check (acesso in ('propria', 'equipe', 'todas')),
  finalidade    text not null default 'ouvir' check (finalidade in ('ouvir', 'transcrever')),
  resultado     text not null check (resultado in ('liberada', 'negada')),
  ouvida_em     timestamptz not null default now()
);

comment on table public.gravacao_escutas is
  'Quem ouviu (ou tentou ouvir) qual gravacao e quando. So recebe linha nova; nada e alterado nem apagado.';

create index if not exists idx_gravacao_escutas_gravacao on public.gravacao_escutas (gravacao_id, ouvida_em desc);
create index if not exists idx_gravacao_escutas_usuario  on public.gravacao_escutas (usuario_id, ouvida_em desc);

alter table public.gravacao_escutas enable row level security;

drop policy if exists escutas_leitura on public.gravacao_escutas;
create policy escutas_leitura on public.gravacao_escutas
  for select to authenticated
  using ((select public.is_admin()) or usuario_id = (select auth.uid()));

revoke all on public.gravacao_escutas from public, anon, authenticated, service_role;
grant select on public.gravacao_escutas to authenticated, service_role;

drop trigger if exists escuta_nao_muda on public.gravacao_escutas;
create trigger escuta_nao_muda
  before update or delete on public.gravacao_escutas
  for each row execute function public.gravacao_recusa_apagar();

drop trigger if exists escuta_nao_trunca on public.gravacao_escutas;
create trigger escuta_nao_trunca
  before truncate on public.gravacao_escutas
  for each statement execute function public.gravacao_recusa_apagar();

create or replace function public.gravacao_registrar_escuta(
  p_gravacao   uuid,
  p_finalidade text default 'ouvir'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_uid     uuid := auth.uid();
  v_ligacao uuid;
  v_ref     text;
  v_colab   uuid;
  v_agente  uuid;
  v_acesso  text;
  v_nome    text;
  v_id      uuid;
begin
  if v_uid is null then
    raise exception 'sessao ausente' using errcode = '42501';
  end if;

  select r.call_session_id, r.atendente_ref into v_ligacao, v_ref
    from public.call_recordings r where r.id = p_gravacao;
  if not found then
    return jsonb_build_object('permitido', false, 'motivo', 'NAO_ENCONTRADA');
  end if;

  select p.agent_id, coalesce(p.colaborador_origem_id, a.colaborador_origem_id), p.full_name
    into v_agente, v_colab, v_nome
    from public.user_profiles p left join public.agents a on a.id = p.agent_id
   where p.id = v_uid;

  if v_ref in (select public.gravacao_atendentes_visiveis()) then
    v_acesso := case
      when v_ref = 'agente:' || v_agente
        or exists (select 1 from public.agents a
                    where 'agente:' || a.id = v_ref and a.colaborador_origem_id = v_colab)
        or exists (select 1 from public.bitrix_users b
                    where 'bitrix:' || b.id = v_ref and b.colaborador_origem_id = v_colab)
      then 'propria' else 'equipe' end;
  elsif public.is_admin() then
    v_acesso := 'todas';
  end if;

  insert into public.gravacao_escutas
    (gravacao_id, ligacao_id, usuario_id, usuario_nome, usuario_email, papel, acesso, finalidade, resultado)
  values
    (p_gravacao, v_ligacao, v_uid, v_nome,
     (select u.email from auth.users u where u.id = v_uid),
     public.get_user_role(), v_acesso, p_finalidade,
     case when v_acesso is null then 'negada' else 'liberada' end)
  returning id into v_id;

  return jsonb_strip_nulls(jsonb_build_object(
    'permitido', v_acesso is not null,
    'motivo',    case when v_acesso is null then 'SEM_PERMISSAO' end,
    'escuta_id', v_id));
end;
$fn$;

comment on function public.gravacao_registrar_escuta(uuid, text) is
  'Confere se a pessoa logada pode ouvir a gravacao e registra a escuta (liberada ou negada). Chamada pela edge ouvir-gravacao antes de entregar o link.';

revoke all on function public.gravacao_registrar_escuta(uuid, text) from public, anon;
grant execute on function public.gravacao_registrar_escuta(uuid, text) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 9. Lista para a tela: uma linha por ligacao encerrada, com ou sem audio
-- ---------------------------------------------------------------------------
create or replace view public.gravacoes_lista
with (security_invoker = true) as
  select coalesce(r.id, s.id)                            as id,
         s.id                                            as ligacao_id,
         r.id                                            as gravacao_id,
         r.id is not null                                as tem_audio,
         s.caller_phone                                  as telefone,
         s.caller_name                                   as cliente_nome,
         s.agent_name                                    as atendente_nome,
         s.started_at                                    as iniciada_em,
         coalesce(s.duration_seconds, r.duration_seconds) as duracao_segundos,
         s.direction                                     as direcao,
         s.status                                        as status,
         coalesce(s.origem_sistema, 'hello')             as origem,
         -- O som existe na copia local do sistema antigo, mas ainda nao foi trazido para o Hello.
         r.id is null and coalesce(s.origem_detalhe ? 'audio', false) as audio_arquivado
    from public.call_sessions s
    left join public.call_recordings r on r.call_session_id = s.id
   where s.status not in ('active', 'ringing', 'on_hold')
     and ((select public.is_admin())
          or s.atendente_ref = any (array(select public.gravacao_atendentes_visiveis())))
  union all
  select r.id, null, r.id, true, null, null, null, r.recorded_at, r.duration_seconds, null, null,
         case when r.source = 'internal' then 'hello' else r.source end, false
    from public.call_recordings r
   where r.call_session_id is null;

comment on view public.gravacoes_lista is
  'Ligacoes que a pessoa logada pode ouvir, com ou sem audio. Respeita a RLS das tabelas de origem.';

revoke all on public.gravacoes_lista from public, anon, authenticated;
grant select on public.gravacoes_lista to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 10. Superior de cada colaborador, lido do DP
--     O papel de leitura (dp_reader) so tem algumas colunas liberadas no DP e `supervisor_id`
--     ainda nao e uma delas. Enquanto nao for, a leitura volta vazia e o espelho segue como hoje;
--     quando o DP liberar, a rotina de hora em hora passa a preencher sozinha.
-- ---------------------------------------------------------------------------
create or replace function public.dp_ler_superiores()
returns table (origem_id uuid, supervisor_origem_id uuid)
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_dsn text;
  v_pode boolean;
begin
  select decrypted_secret into v_dsn from vault.decrypted_secrets where name = 'dp_hellov3_dsn';
  if v_dsn is null or position('PENDENTE' in v_dsn) > 0 then
    return;
  end if;
  select t.pode into v_pode
    from dblink(v_dsn, $q$select has_column_privilege('public.colaboradores', 'supervisor_id', 'SELECT')$q$)
      as t(pode boolean);
  if v_pode is not true then
    return;
  end if;
  return query
    select t.id, t.supervisor_id
      from dblink(v_dsn, 'select id, supervisor_id from public.colaboradores') as t(id uuid, supervisor_id uuid);
end;
$fn$;

revoke all on function public.dp_ler_superiores() from public, anon, authenticated;
grant execute on function public.dp_ler_superiores() to service_role;

-- Corpo igual ao de 20261212180000, mais o bloco dos superiores.
create or replace function public.rh_espelho_sincronizar()
returns table (origem_total integer, gravados integer)
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_total integer := 0;
  v_gravados integer := 0;
  v_origem_max timestamptz;
  v_aviso text;
begin
  -- Uma leitura so do DP: o dblink e o custo real desta rotina.
  create temp table rh_dp_colaboradores on commit drop as
    select * from public.dp_ler_colaboradores();

  select count(*), max(c.origem_atualizado_em)
    into v_total, v_origem_max
    from rh_dp_colaboradores c;

  insert into public.rh_colaboradores_espelho as e (
    origem_id, nome, nome_social, cargo, departamento, matricula, email, status,
    data_admissao, data_desligamento, cargo_nivel, cargo_cbo,
    origem_atualizado_em, sincronizado_em, sincronizacao_erro
  )
  select c.origem_id, c.nome, c.nome_social, c.cargo, c.departamento, c.matricula,
         c.email, c.status, c.data_admissao, c.data_desligamento, c.cargo_nivel,
         c.cargo_cbo, c.origem_atualizado_em, now(), null
  from rh_dp_colaboradores c
  on conflict (origem_id) do update set
    nome = excluded.nome,
    nome_social = excluded.nome_social,
    cargo = excluded.cargo,
    departamento = excluded.departamento,
    matricula = excluded.matricula,
    email = excluded.email,
    status = excluded.status,
    data_admissao = excluded.data_admissao,
    data_desligamento = excluded.data_desligamento,
    cargo_nivel = excluded.cargo_nivel,
    cargo_cbo = excluded.cargo_cbo,
    origem_atualizado_em = excluded.origem_atualizado_em,
    sincronizado_em = excluded.sincronizado_em,
    sincronizacao_erro = null;

  get diagnostics v_gravados = row_count;

  -- Falha aqui nao derruba o cadastro; fica escrita no estado que a tela mostra.
  begin
    update public.rh_colaboradores_espelho e
       set supervisor_origem_id = s.supervisor_origem_id
      from public.dp_ler_superiores() s
     where e.origem_id = s.origem_id
       and e.supervisor_origem_id is distinct from s.supervisor_origem_id;
  exception when others then
    v_aviso := left('superiores: ' || sqlerrm, 500);
  end;

  perform public.rh_espelho_registrar_sync(v_origem_max, v_total, null);
  if v_aviso is not null then
    update public.rh_colaboradores_espelho_estado set ultimo_erro = v_aviso where id;
  end if;

  return query select v_total, v_gravados;
exception
  when others then
    -- A tela mostra "ultima falha: ..." a partir de rh_colaboradores_espelho_estado,
    -- entao o erro fica gravado antes de subir para o cron.
    perform public.rh_espelho_registrar_sync(null, null, left(sqlerrm, 500));
    raise;
end;
$fn$;
