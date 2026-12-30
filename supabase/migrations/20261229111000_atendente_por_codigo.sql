-- De quem e a ligacao: pelo codigo ou pelo ramal, nunca pelo nome. E so o administrador muda quem e quem.
--
--   * Cadastro de atendente: trocar nome ou ramal e apagar, so o administrador. O vinculo com o DP ja era. O gestor segue
--     criando ramal sem vinculo, com nome que ninguem tem. O estado (disponivel, ocupado) e o resto nao mudam.
--   * Ligacao, espera, qualidade, registro e recado gravados pela tela: de quem esta logado.
--   * Gravados pelo servidor: `atendente_ref` com 'agente:<id>', 'bitrix:<id>' ou 'ramal:<numero>', que o banco troca pelo
--     codigo do atendente. O que sai de uma ligacao segue a ligacao. So com o nome, fica sem dono: so o administrador ve.
--   * O nome passa a vir do codigo: a linha guarda o nome do cadastro, e a tela nao o troca depois.
--
-- Nao apaga nada. Idempotente. Depende da 20261227040000. Volta: supabase/voltas/20261229_atendente_por_codigo.sql.

-- ---------------------------------------------------------------------------
-- 1. Quem e quem: so o administrador
-- ---------------------------------------------------------------------------
create or replace function public.guard_identidade_atendente()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if coalesce(current_setting('role', true), '') not in ('authenticated', 'anon') or public.gravacao_ve_todas() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if exists (select 1 from public.agents a where a.id <> new.id and lower(btrim(a.name)) = lower(btrim(new.name))) then
      raise exception 'Ja existe atendente com este nome' using errcode = '42501';
    end if;
  elsif new.name is distinct from old.name or new.extension is distinct from old.extension then
    raise exception 'Somente administrador muda nome ou ramal de atendente' using errcode = '42501';
  end if;
  return new;
end;
$fn$;
revoke all on function public.guard_identidade_atendente() from public, anon, authenticated;
-- Sem "update of": outro gatilho pode ter mudado a coluna antes. O zz faz rodar por ultimo.
drop trigger if exists zz_guard_identidade_atendente on public.agents;
create trigger zz_guard_identidade_atendente before insert or update on public.agents
  for each row execute function public.guard_identidade_atendente();

drop policy if exists cadastro_so_do_administrador_delete on public.agents;
create policy cadastro_so_do_administrador_delete on public.agents
  as restrictive for delete to authenticated using ((select public.gravacao_ve_todas()));

-- ---------------------------------------------------------------------------
-- 2. A ligacao
-- ---------------------------------------------------------------------------
create or replace function public.atendente_do_ramal(p_ref text)
returns text
language sql
stable
security definer
set search_path = ''
as $fn$
  select case when p_ref like 'ramal:%'
    then (select 'agente:' || a.id from public.agents a where a.extension = btrim(substr(p_ref, 7)))
    else p_ref end
$fn$;
comment on function public.atendente_do_ramal(text) is
  '''ramal:<numero>'' vira ''agente:<agents.id>''. Ramal que nao existe vira nulo. O resto passa igual.';
create or replace function public.atendente_nome(p_ref text, p_nome text)
returns text
language sql
stable
security definer
set search_path = ''
as $fn$ select coalesce((select a.name from public.agents a where 'agente:' || a.id = p_ref), p_nome) $fn$;
comment on function public.atendente_nome(text, text) is 'Nome do cadastro para um codigo de atendente; sem cadastro, o nome que veio.';
revoke all on function public.atendente_do_ramal(text), public.atendente_nome(text, text) from public, anon, authenticated;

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
  if v_api and tg_op = 'UPDATE' then
    new.atendente_ref := old.atendente_ref;
    new.agent_name := old.agent_name;
    return new;
  elsif v_api then
    new.atendente_ref := 'agente:' || public.get_user_agent_id();
  else
    new.atendente_ref := public.atendente_do_ramal(new.atendente_ref);
  end if;
  new.agent_name := public.atendente_nome(new.atendente_ref, new.agent_name);
  return new;
end;
$fn$;
drop trigger if exists ligacao_atendente_fixo on public.call_sessions;
create trigger ligacao_atendente_fixo
  before update of atendente_ref, agent_name on public.call_sessions
  for each row execute function public.ligacao_define_atendente();

-- ---------------------------------------------------------------------------
-- 3. O que a telefonia grava em volta da ligacao
-- ---------------------------------------------------------------------------
create or replace function public.registro_define_atendente()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_api    constant boolean := coalesce(current_setting('role', true), '') in ('authenticated', 'anon');
  v_linha  constant jsonb := to_jsonb(new);
begin
  if v_api and tg_op = 'UPDATE' then
    new.atendente_ref := old.atendente_ref;
    new.agent_name := old.agent_name;
    return new;
  elsif (v_linha ->> 'call_session_id') is not null then
    new.atendente_ref := (select s.atendente_ref from public.call_sessions s where s.id = (v_linha ->> 'call_session_id')::uuid);
  elsif v_api then
    new.atendente_ref := 'agente:' || public.get_user_agent_id();
  else
    new.atendente_ref := coalesce(public.atendente_do_ramal(new.atendente_ref), 'agente:' || (v_linha ->> 'agent_id'));
  end if;
  new.agent_name := public.atendente_nome(new.atendente_ref, new.agent_name);
  return new;
end;
$fn$;
revoke all on function public.registro_define_atendente() from public, anon, authenticated;

do $gatilhos$
declare
  v_tabela text;
begin
  foreach v_tabela in array array['hold_events', 'call_quality_metrics', 'call_records', 'voicemail_messages'] loop
    execute format('drop trigger if exists zz_preenche_atendente_ref on public.%I', v_tabela);
    execute format('create trigger zz_preenche_atendente_ref before insert or update on public.%I for each row execute function public.registro_define_atendente()', v_tabela);
    execute format('comment on column public.%I.atendente_ref is %L', v_tabela, 'De quem e: agente:<agents.id>. Vem da ligacao, de quem esta logado ou do ramal; nunca do nome. Nulo = so o administrador.');
  end loop;
end
$gatilhos$;
