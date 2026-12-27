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
--   * diretoria e administrador = papel `admin` do Hello;
--   * desligado no DP ou com papel desativado nao ouve nem transcreve, nem as proprias.
--
-- Valores de `atendente_ref`: 'agente:<agents.id>' (ligacao do Hello) ou 'bitrix:<bitrix_users.id>'
-- (ligacao antiga). Nulo = atendente desconhecido: so `admin` ouve.
--
-- Substitui a 20261226173000, que entrou na main e nunca foi aplicada; roda igual com ou sem ela.
-- Volta: supabase/voltas/20261227_gravacoes.sql.
-- Producao em 27/12/2026: 0 gravacoes, 0 ligacoes e 0 arquivos no bucket. Idempotente.

-- ---------------------------------------------------------------------------
-- 1. Colunas
-- ---------------------------------------------------------------------------
alter table public.call_sessions            add column if not exists atendente_ref text,
                                            add column if not exists origem_detalhe jsonb,
                                            add column if not exists arquivada_em   timestamptz,
                                            add column if not exists arquivada_por  uuid,
                                            add column if not exists arquivo_motivo text;
alter table public.call_recordings          add column if not exists atendente_ref text;
alter table public.bitrix_users             add column if not exists colaborador_origem_id uuid;
alter table public.rh_colaboradores_espelho add column if not exists supervisor_origem_id uuid;

comment on column public.call_sessions.atendente_ref is
  'Quem atendeu, por identificador: agente:<agents.id> ou bitrix:<bitrix_users.id>. Preenchido pelo banco; o cliente nao altera.';
comment on column public.call_sessions.arquivada_em is
  'Ligacao fora das telas e dos relatorios por atendente. Nao se apaga: quem arquiva diz o motivo (ligacao_arquivar).';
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
-- Papel que vale para ouvir. Nulo = nao ouve nem transcreve nada, nem o proprio: pessoa desligada
-- no DP, papel desativado ou vencido, ou papel sem escuta (viewer). O papel do perfil so serve para
-- quem nunca teve papel cadastrado, e so como atendente.
create or replace function public.gravacao_papel()
returns text
language sql
stable
security definer
set search_path = ''
as $fn$
  with eu as (
    select p.role, coalesce(p.colaborador_origem_id, a.colaborador_origem_id) as colaborador
      from public.user_profiles p
      left join public.agents a on a.id = p.agent_id
     where p.id = auth.uid()
  ), papeis as (
    select ur.role::text as papel,
           coalesce(ur.is_active, true) and (ur.expires_at is null or ur.expires_at > now()) as vale
      from public.user_roles ur where ur.user_id = auth.uid()
  )
  select case
    when eu.colaborador is not null and not exists (
           select 1 from public.rh_colaboradores_espelho e
            where e.origem_id = eu.colaborador
              and lower(e.status) !~ '^(deslig|inativ|demit)'
              and (e.data_desligamento is null or e.data_desligamento > current_date)) then null
    when exists (select 1 from papeis where vale and papel = 'admin')      then 'admin'
    when exists (select 1 from papeis where vale and papel = 'supervisor') then 'supervisor'
    when exists (select 1 from papeis where vale and papel = 'agent')      then 'agent'
    when not exists (select 1 from papeis) and eu.role = 'agent'           then 'agent'
  end
  from eu
$fn$;

create or replace function public.gravacao_ve_todas()
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$ select coalesce(public.gravacao_papel() = 'admin', false) $fn$;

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
       and public.gravacao_papel() is not null
    union -- sem ALL: um ciclo na hierarquia termina sozinho
    select e.origem_id
      from public.rh_colaboradores_espelho e
      join equipe on e.supervisor_origem_id = equipe.id
     where public.gravacao_papel() in ('supervisor', 'admin')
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
     and public.gravacao_papel() is not null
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

revoke all on function public.gravacao_papel()    from public, anon;
revoke all on function public.gravacao_ve_todas() from public, anon;
grant execute on function public.gravacao_papel(), public.gravacao_ve_todas() to authenticated, service_role;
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

-- Caminhos aceitos: recordings/<ligacao>/<nome>, recordings/<nome> (conferencia) e, na carga,
-- bitrix/<ano>/<mes>/<numero>.mp3. Nome so com letras, numeros, - e _, e pontos entre eles.
create or replace function public.gravacao_caminho_valido(p_caminho text)
returns boolean
language sql
immutable
set search_path = ''
as $fn$
  select coalesce(
    p_caminho ~ '^recordings/([0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/)?[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)*$'
    or p_caminho ~ '^bitrix/[0-9]{4}/[0-9]{2}/[0-9]+\.mp3$', false)
$fn$;
revoke all on function public.gravacao_caminho_valido(text) from public, anon;
grant execute on function public.gravacao_caminho_valido(text) to authenticated, service_role;

alter table public.call_recordings drop constraint if exists call_recordings_caminho_valido;
alter table public.call_recordings
  add constraint call_recordings_caminho_valido check (public.gravacao_caminho_valido(file_path));

create or replace function public.gravacao_define_atendente()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_api boolean := coalesce(current_setting('role', true), '') in ('authenticated', 'anon');
begin
  -- Quem registra pelo aplicativo tem de ter enviado exatamente aquele arquivo.
  if v_api and not exists (
       select 1 from storage.objects o
        where o.bucket_id = 'call-recordings' and o.name = new.file_path
          and o.owner_id = auth.uid()::text) then
    raise exception 'Arquivo da gravacao nao encontrado' using errcode = '42501';
  end if;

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
  raise exception '%.%: % recusado, ligacao, gravacao, transcricao e registro de escuta nao se apagam (regra do dono, 26/12/2026)',
    tg_table_schema, tg_table_name, tg_op using errcode = '42501';
end;
$fn$;

-- De quem e, qual ligacao, qual arquivo e o texto nao mudam depois de gravados, nem pelo servidor. So
-- se completa o que estava vazio.
create or replace function public.gravacao_nao_muda()
returns trigger
language plpgsql
set search_path = ''
as $fn$
declare
  v_antes jsonb := to_jsonb(old);
  v_agora jsonb := to_jsonb(new);
  v_campo text;
begin
  foreach v_campo in array tg_argv loop
    if v_antes -> v_campo <> 'null'::jsonb and v_antes -> v_campo is distinct from v_agora -> v_campo then
      raise exception '%.%: % nao muda depois de gravado', tg_table_schema, tg_table_name, v_campo
        using errcode = '42501';
    end if;
  end loop;
  return new;
end;
$fn$;
revoke all on function public.gravacao_nao_muda() from public, anon, authenticated;

revoke all on function public.ligacao_define_atendente()  from public, anon, authenticated;
revoke all on function public.gravacao_define_atendente() from public, anon, authenticated;

-- O que as funcoes de ouvir e transcrever usam para chegar ao arquivo: so caminho valido, e so se
-- existir um objeto com esse nome exato no armazenamento.
create or replace function public.gravacao_arquivo(p_gravacao uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $fn$
  select jsonb_build_object(
    'call_session_id', r.call_session_id,
    'caminho', case when public.gravacao_caminho_valido(r.file_path) and exists (
                 select 1 from storage.objects o
                  where o.bucket_id = 'call-recordings' and o.name = r.file_path) then r.file_path end)
    from public.call_recordings r
   where r.id = p_gravacao
$fn$;
revoke all on function public.gravacao_arquivo(uuid) from public, anon, authenticated;
grant execute on function public.gravacao_arquivo(uuid) to service_role;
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

drop trigger if exists gravacao_fixa on public.call_recordings;
create trigger gravacao_fixa
  before update on public.call_recordings
  for each row execute function public.gravacao_nao_muda('atendente_ref', 'call_session_id', 'file_path');

-- O gatilho de auditoria de DELETE que ja existia (audit_call_recordings_delete) continua.
drop trigger if exists gravacao_nao_apaga on public.call_recordings;
create trigger gravacao_nao_apaga
  before delete on public.call_recordings
  for each row execute function public.gravacao_recusa_apagar();

drop trigger if exists gravacao_nao_trunca on public.call_recordings;
create trigger gravacao_nao_trunca
  before truncate on public.call_recordings
  for each statement execute function public.gravacao_recusa_apagar();

-- Nenhuma ligacao se apaga, com ou sem audio, por ninguem: sai das telas por `ligacao_arquivar`.
drop trigger if exists ligacao_antiga_nao_apaga on public.call_sessions;
drop trigger if exists ligacao_nao_apaga on public.call_sessions;
create trigger ligacao_nao_apaga
  before delete on public.call_sessions
  for each row execute function public.gravacao_recusa_apagar();
drop trigger if exists ligacao_nao_trunca on public.call_sessions;
create trigger ligacao_nao_trunca
  before truncate on public.call_sessions
  for each statement execute function public.gravacao_recusa_apagar();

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
declare
  v_mudou boolean := new.colaborador_origem_id is not null;
begin
  if tg_op = 'UPDATE' then
    v_mudou := new.colaborador_origem_id is distinct from old.colaborador_origem_id;
  end if;
  if v_mudou
     and coalesce(current_setting('role', true), '') in ('authenticated', 'anon')
     and not public.is_admin() then
    raise exception 'Somente administrador vincula colaborador' using errcode = '42501';
  end if;
  return new;
end;
$fn$;

-- O id do ramal identifica o dono da gravacao (agente:<id>): com gravacao, nao se apaga nem troca.
create or replace function public.guard_ramal_com_gravacao()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if exists (select 1 from public.call_recordings r where r.atendente_ref = 'agente:' || old.id) then
    raise exception 'Ramal com gravacao nao se apaga nem troca de id; deixe-o offline' using errcode = '42501';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$fn$;

revoke all on function public.guard_vinculo_colaborador() from public, anon, authenticated;
revoke all on function public.guard_ramal_com_gravacao()  from public, anon, authenticated;

drop trigger if exists guard_vinculo_colaborador on public.agents;
create trigger guard_vinculo_colaborador
  before insert or update of colaborador_origem_id on public.agents
  for each row execute function public.guard_vinculo_colaborador();

drop trigger if exists guard_vinculo_colaborador on public.user_profiles;
create trigger guard_vinculo_colaborador
  before insert or update of colaborador_origem_id on public.user_profiles
  for each row execute function public.guard_vinculo_colaborador();

drop trigger if exists guard_ramal_com_gravacao on public.agents;
create trigger guard_ramal_com_gravacao
  before delete or update of id on public.agents
  for each row execute function public.guard_ramal_com_gravacao();

-- O usuario antigo tambem decide acesso: papel de administrador ativo, como no resto do sistema.
drop policy if exists "Admins can manage bitrix users" on public.bitrix_users;
create policy "Admins can manage bitrix users" on public.bitrix_users
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
-- Ja existe em producao; escrito aqui para nao depender do privilegio padrao do projeto.
grant select, insert, update, delete on public.bitrix_users to authenticated;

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
    (select public.gravacao_ve_todas())
    or atendente_ref = any (array(select public.gravacao_atendentes_visiveis()))
  );

-- O caminho do arquivo tem de ser o da propria ligacao.
create policy gravacoes_entrada on public.call_recordings
  for insert to authenticated
  with check (
    case when call_session_id is null
      then file_path ~ '^recordings/[^/]+$'
      else file_path ~ ('^recordings/' || call_session_id::text || '/[^/]+$') end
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
-- 6. Ligacoes antigas (origem 'bitrix'): so aparecem em `gravacoes_lista`
--    A tabela nao as devolve a nenhum cliente. Assim relatorio, ranking, metas e painel, que somam
--    call_sessions, continuam contando so o Hello, e telefone e cliente antigos tem uma porta so.
--    As ligacoes do proprio Hello continuam com as policies que ja tinham.
-- ---------------------------------------------------------------------------
drop policy if exists ligacoes_antigas_leitura     on public.call_sessions;
drop policy if exists ligacoes_antigas_so_do_papel on public.call_sessions;
drop policy if exists ligacoes_antigas_so_na_lista on public.call_sessions;
drop policy if exists ligacoes_antigas_sem_insert  on public.call_sessions;
drop policy if exists ligacoes_antigas_sem_update  on public.call_sessions;
drop policy if exists ligacoes_antigas_sem_delete  on public.call_sessions;

create policy ligacoes_antigas_so_na_lista on public.call_sessions
  as restrictive for select to authenticated
  using (origem_sistema is distinct from 'bitrix');

create policy ligacoes_antigas_sem_insert on public.call_sessions
  as restrictive for insert to authenticated
  with check (origem_sistema is distinct from 'bitrix');

create policy ligacoes_antigas_sem_update on public.call_sessions
  as restrictive for update to authenticated
  using (origem_sistema is distinct from 'bitrix')
  with check (origem_sistema is distinct from 'bitrix');

-- A tela de historico le por esta funcao: ela passa a seguir as mesmas regras das tabelas.
alter function public.get_call_history_with_summaries(integer, integer, text, text, text) security invoker;
-- Ja existe em producao; escrito aqui para a funcao nao depender do privilegio padrao do projeto.
grant select on public.call_summaries to authenticated;

-- Arquivar no lugar de apagar. A arquivada some das telas e dos relatorios por atendente para todos;
-- gestor (da equipe) e administrador a encontram em `ligacoes_arquivadas()` e podem reabrir. Cada passo fica
-- na auditoria. Os contadores do dia (painel, fila, volume de 24 h) seguem contando: a ligacao aconteceu.
drop policy if exists "Admins can delete call_sessions" on public.call_sessions;
revoke delete, truncate on public.call_sessions from anon, authenticated;
-- Ja existe em producao; escrito aqui para nao depender do privilegio padrao do projeto.
grant select, insert, update on public.call_sessions, public.meeting_summaries, public.tracker_matches to authenticated;
drop policy if exists ligacoes_arquivadas_fora_das_telas on public.call_sessions;
create policy ligacoes_arquivadas_fora_das_telas on public.call_sessions
  as restrictive for select to authenticated using (arquivada_em is null);

-- Quem pode ouvir a ligacao, tenha ela audio ou nao: administrador, o proprio atendente e o gestor dele.
create or replace function public.ligacao_ouvivel(p_ligacao uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select public.gravacao_ve_todas() or exists (
    select 1 from public.call_sessions s
     where s.id = p_ligacao and s.atendente_ref in (select public.gravacao_atendentes_visiveis()))
$fn$;
revoke all on function public.ligacao_ouvivel(uuid) from public, anon;
grant execute on function public.ligacao_ouvivel(uuid) to authenticated, service_role;

-- O arquivamento so muda pelas funcoes abaixo, nunca por gravacao direta do cliente.
create or replace function public.ligacao_arquivo_fixo()
returns trigger
language plpgsql
set search_path = ''
as $fn$
begin
  if coalesce(current_setting('role', true), '') in ('authenticated', 'anon')
     and coalesce(current_setting('app.arquivando_ligacao', true), '') <> new.id::text then
    if tg_op = 'INSERT' then
      new.arquivada_em := null; new.arquivada_por := null; new.arquivo_motivo := null;
    else
      new.arquivada_em := old.arquivada_em; new.arquivada_por := old.arquivada_por; new.arquivo_motivo := old.arquivo_motivo;
    end if;
  end if;
  return new;
end;
$fn$;
revoke all on function public.ligacao_arquivo_fixo() from public, anon, authenticated;
drop trigger if exists ligacao_arquivo_fixo on public.call_sessions;
create trigger ligacao_arquivo_fixo
  before insert or update of arquivada_em, arquivada_por, arquivo_motivo on public.call_sessions
  for each row execute function public.ligacao_arquivo_fixo();

create or replace function public.ligacao_mudar_arquivo(p_ligacao uuid, p_motivo text, p_arquivar boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_motivo text := btrim(coalesce(p_motivo, ''));
  v_antes  public.call_sessions%rowtype;
begin
  if coalesce(public.gravacao_papel(), '') not in ('admin', 'supervisor') or not public.ligacao_ouvivel(p_ligacao) then
    raise exception 'Seu acesso nao permite arquivar esta ligacao' using errcode = '42501';
  end if;
  if char_length(v_motivo) not between 5 and 500 then
    raise exception 'Escreva o motivo (de 5 a 500 letras)' using errcode = '22023';
  end if;
  select * into v_antes from public.call_sessions where id = p_ligacao for update;
  if not found then
    raise exception 'Ligacao nao encontrada' using errcode = 'P0002';
  end if;
  if (v_antes.arquivada_em is not null) = p_arquivar then
    raise exception 'A ligacao ja esta %', case when p_arquivar then 'arquivada' else 'aberta' end using errcode = '55000';
  end if;
  if p_arquivar and v_antes.status in ('active', 'ringing', 'on_hold') then
    raise exception 'Ligacao em andamento nao se arquiva' using errcode = '55000';
  end if;

  perform set_config('app.arquivando_ligacao', p_ligacao::text, true);
  update public.call_sessions
     set arquivada_em   = case when p_arquivar then now() end,
         arquivada_por  = case when p_arquivar then auth.uid() end,
         arquivo_motivo = case when p_arquivar then v_motivo end
   where id = p_ligacao;
  perform set_config('app.arquivando_ligacao', '', true);

  perform public.log_audit_event(
    case when p_arquivar then 'ligacao_arquivada' else 'ligacao_reaberta' end, 'call_session', p_ligacao::text,
    jsonb_build_object('motivo', v_motivo, 'arquivada_em', v_antes.arquivada_em,
                       'arquivada_por', v_antes.arquivada_por, 'motivo_anterior', v_antes.arquivo_motivo));
end;
$fn$;

create or replace function public.ligacao_arquivar(p_ligacao uuid, p_motivo text)
returns void language sql security definer set search_path = ''
as $fn$ select public.ligacao_mudar_arquivo(p_ligacao, p_motivo, true) $fn$;

create or replace function public.ligacao_reabrir(p_ligacao uuid, p_motivo text)
returns void language sql security definer set search_path = ''
as $fn$ select public.ligacao_mudar_arquivo(p_ligacao, p_motivo, false) $fn$;

create or replace function public.ligacoes_arquivadas()
returns table (ligacao_id uuid, cliente_nome text, telefone text, atendente_nome text, iniciada_em timestamptz,
               duracao_segundos integer, arquivada_em timestamptz, arquivada_por_nome text, motivo text)
language sql
stable
security definer
set search_path = ''
as $fn$
  select s.id, s.caller_name, s.caller_phone, s.agent_name, s.started_at, s.duration_seconds, s.arquivada_em,
         (select coalesce(p.full_name, p.email) from public.user_profiles p where p.id = s.arquivada_por), s.arquivo_motivo
    from public.call_sessions s
   where s.arquivada_em is not null
     and public.gravacao_papel() in ('admin', 'supervisor')
     and (public.gravacao_ve_todas() or s.atendente_ref in (select public.gravacao_atendentes_visiveis()))
   order by s.arquivada_em desc
$fn$;

revoke all on function public.ligacao_mudar_arquivo(uuid, text, boolean) from public, anon, authenticated;
revoke all on function public.ligacao_arquivar(uuid, text), public.ligacao_reabrir(uuid, text),
                       public.ligacoes_arquivadas() from public, anon;
grant execute on function public.ligacao_arquivar(uuid, text), public.ligacao_reabrir(uuid, text),
                          public.ligacoes_arquivadas() to authenticated;

-- Resumo e alerta de palavra trazem o que foi dito: seguem a regra do audio, para ler e para mudar.
drop policy if exists resumo_segue_o_audio on public.meeting_summaries;
create policy resumo_segue_o_audio on public.meeting_summaries
  as restrictive for all to authenticated
  using (public.ligacao_ouvivel(call_session_id)) with check (public.ligacao_ouvivel(call_session_id));
drop policy if exists resumo_de_quem_ouve on public.meeting_summaries;
create policy resumo_de_quem_ouve on public.meeting_summaries
  for select to authenticated using (public.ligacao_ouvivel(call_session_id));
drop policy if exists alerta_de_quem_ouve on public.tracker_matches;
create policy alerta_de_quem_ouve on public.tracker_matches
  for select to authenticated using (public.ligacao_ouvivel(call_session_id));
drop policy if exists alerta_segue_o_audio on public.tracker_matches;
create policy alerta_segue_o_audio on public.tracker_matches
  as restrictive for all to authenticated
  using (public.ligacao_ouvivel(call_session_id)) with check (public.ligacao_ouvivel(call_session_id));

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

-- O texto de uma gravacao so entra pela edge e nao se altera; o feito ao vivo so muda por quem fez
-- a ligacao; nenhuma transcricao se apaga.
drop policy if exists transcricao_de_gravacao_so_pela_edge on public.call_transcriptions;
create policy transcricao_de_gravacao_so_pela_edge on public.call_transcriptions
  as restrictive for insert to authenticated with check (gravacao_id is null);
drop policy if exists transcricao_de_gravacao_nao_muda on public.call_transcriptions;
drop policy if exists transcricao_so_a_propria on public.call_transcriptions;
create policy transcricao_so_a_propria on public.call_transcriptions
  as restrictive for update to authenticated
  using (gravacao_id is null and exists (
    select 1 from public.call_sessions cs
     where cs.id = call_transcriptions.call_session_id and cs.agent_name = public.get_user_agent_name()))
  with check (gravacao_id is null and exists (
    select 1 from public.call_sessions cs
     where cs.id = call_transcriptions.call_session_id and cs.agent_name = public.get_user_agent_name()));
drop trigger if exists transcricao_nao_apaga on public.call_transcriptions;
create trigger transcricao_nao_apaga
  before delete on public.call_transcriptions
  for each row execute function public.gravacao_recusa_apagar();
drop trigger if exists transcricao_de_gravacao_fixa on public.call_transcriptions;
create trigger transcricao_de_gravacao_fixa
  before update on public.call_transcriptions
  for each row when (old.gravacao_id is not null)
  execute function public.gravacao_nao_muda('text', 'speaker', 'gravacao_id');
drop trigger if exists transcricao_nao_trunca on public.call_transcriptions;
create trigger transcricao_nao_trunca
  before truncate on public.call_transcriptions
  for each statement execute function public.gravacao_recusa_apagar();

-- Uma transcricao por gravacao. Quem reserva envia o audio; os demais esperam o texto. Reserva sem
-- desfecho por 5 minutos (a funcao vive no maximo 150 s) pode ser retomada.
create table if not exists public.gravacao_transcricoes (
  gravacao_id  uuid primary key references public.call_recordings(id) on delete restrict,
  situacao     text not null check (situacao in ('enviando', 'pronta', 'falhou')),
  reserva      uuid not null default gen_random_uuid(),
  pedida_por   uuid,
  pedida_em    timestamptz not null default now(),
  concluida_em timestamptz
);
comment on table public.gravacao_transcricoes is
  'Situacao da transcricao de cada gravacao. Garante um envio so ao servico externo por vez.';
alter table public.gravacao_transcricoes enable row level security;
revoke all on public.gravacao_transcricoes from public, anon, authenticated;
grant select, insert, update on public.gravacao_transcricoes to service_role;

create or replace function public.transcricao_reservar(p_gravacao uuid, p_usuario uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_reserva uuid;
  v_situacao text;
begin
  insert into public.gravacao_transcricoes as t (gravacao_id, situacao, pedida_por)
  values (p_gravacao, 'enviando', p_usuario)
  on conflict (gravacao_id) do update
    set situacao = 'enviando', reserva = gen_random_uuid(), pedida_por = excluded.pedida_por,
        pedida_em = now(), concluida_em = null
    where t.situacao = 'falhou'
       or (t.situacao = 'enviando' and t.pedida_em < now() - interval '5 minutes')
  returning t.reserva into v_reserva;
  if v_reserva is not null then
    return jsonb_build_object('situacao', 'reservada', 'reserva', v_reserva);
  end if;
  select t.situacao into v_situacao from public.gravacao_transcricoes t where t.gravacao_id = p_gravacao;
  return jsonb_build_object('situacao', v_situacao);
end;
$fn$;

-- Texto e situacao na mesma transacao. Falso = a reserva ja nao e desta chamada: nada e gravado.
create or replace function public.transcricao_concluir(p_gravacao uuid, p_reserva uuid, p_trechos jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if jsonb_array_length(p_trechos) = 0 then
    raise exception 'transcricao sem texto' using errcode = '22023';
  end if;
  update public.gravacao_transcricoes
     set situacao = 'pronta', concluida_em = now()
   where gravacao_id = p_gravacao and reserva = p_reserva and situacao = 'enviando';
  if not found then
    return false;
  end if;
  insert into public.call_transcriptions (gravacao_id, call_session_id, speaker, text, start_time, end_time)
  select r.id, r.call_session_id, t.speaker, t.text, t.start_time, t.end_time
    from public.call_recordings r,
         jsonb_to_recordset(p_trechos) as t(speaker text, text text, start_time numeric, end_time numeric)
   where r.id = p_gravacao;
  return true;
end;
$fn$;

create or replace function public.transcricao_falhar(p_gravacao uuid, p_reserva uuid)
returns void
language sql
security definer
set search_path = ''
as $fn$
  update public.gravacao_transcricoes set situacao = 'falhou', concluida_em = now()
   where gravacao_id = p_gravacao and reserva = p_reserva and situacao = 'enviando'
$fn$;

revoke all on function public.transcricao_reservar(uuid, uuid)        from public, anon, authenticated;
revoke all on function public.transcricao_concluir(uuid, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.transcricao_falhar(uuid, uuid)          from public, anon, authenticated;
grant execute on function public.transcricao_reservar(uuid, uuid), public.transcricao_concluir(uuid, uuid, jsonb),
                          public.transcricao_falhar(uuid, uuid) to service_role;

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
    or case when bucket_id = 'call-recordings' and name like 'recordings/%'
                 and public.gravacao_caminho_valido(name) then
         -- na raiz (conferencia) ou na pasta de uma ligacao que a pessoa pode gravar
         (storage.foldername(name))[2] is null
         or (select public.is_admin_or_supervisor())
         or exists (select 1 from public.call_sessions cs
                     where cs.id::text = (storage.foldername(name))[2]
                       and cs.agent_name = public.get_user_agent_name())
       else false end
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
  using ((select public.gravacao_ve_todas()) or usuario_id = (select auth.uid()));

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
  elsif public.gravacao_ve_todas() then
    v_acesso := 'todas';
  end if;

  insert into public.gravacao_escutas
    (gravacao_id, ligacao_id, usuario_id, usuario_nome, usuario_email, papel, acesso, finalidade, resultado)
  values
    (p_gravacao, v_ligacao, v_uid, v_nome,
     (select u.email from auth.users u where u.id = v_uid),
     public.gravacao_papel(), v_acesso, p_finalidade,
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
create or replace function public.gravacoes_lista_linhas()
returns table (
  id uuid, ligacao_id uuid, gravacao_id uuid, tem_audio boolean, telefone text, cliente_nome text,
  atendente_nome text, iniciada_em timestamptz, duracao_segundos integer, direcao text, status text,
  origem text, audio_arquivado boolean)
language sql
stable
security definer
set search_path = ''
as $fn$
  with regra as materialized (
    select public.gravacao_ve_todas() as todas, array(select public.gravacao_atendentes_visiveis()) as refs
  )
  select coalesce(r.id, s.id), s.id, r.id, r.id is not null, s.caller_phone, s.caller_name, s.agent_name,
         s.started_at, coalesce(s.duration_seconds, r.duration_seconds), s.direction, s.status,
         coalesce(s.origem_sistema, 'hello'),
         -- O som existe na copia local do sistema antigo, mas ainda nao foi trazido para o Hello.
         r.id is null and coalesce(s.origem_detalhe ? 'audio', false)
    from regra, public.call_sessions s
    left join public.call_recordings r on r.call_session_id = s.id
   where s.status not in ('active', 'ringing', 'on_hold') and s.arquivada_em is null
     and (regra.todas or s.atendente_ref = any (regra.refs))
  union all
  select r.id, null, r.id, true, null, null, null, r.recorded_at, r.duration_seconds, null, null,
         case when r.source = 'internal' then 'hello' else r.source end, false
    from regra, public.call_recordings r
   where r.call_session_id is null and (regra.todas or r.atendente_ref = any (regra.refs))
$fn$;
revoke all on function public.gravacoes_lista_linhas() from public, anon;
grant execute on function public.gravacoes_lista_linhas() to authenticated, service_role;

create or replace view public.gravacoes_lista
with (security_invoker = true) as
  select * from public.gravacoes_lista_linhas();

comment on view public.gravacoes_lista is
  'Ligacoes que a pessoa logada pode ouvir, com ou sem audio. Unica porta das ligacoes antigas.';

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
