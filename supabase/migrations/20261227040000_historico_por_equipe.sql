-- Historico de chamadas e o que sai dele: atendente o proprio, gestor o da equipe, administrador tudo.
--
-- Decisao da coordenacao (27/12/2026): enquanto o Departamento Pessoal nao disser quem e da equipe, o gestor ve so
-- o proprio, e nao mais todos. A tela avisa (`minha_equipe()`). Quando o DP preencher o superior, a equipe aparece
-- sozinha: nada precisa ser ligado aqui.
--
-- Mesma regra do audio (20261227010000) e do texto (20261227030000), das quais depende. Nada e apagado.
-- Idempotente. Volta: supabase/voltas/20261227_historico_por_equipe.sql.

-- ---------------------------------------------------------------------------
-- 1. Quem criou a ligacao e a interacao com o contato
--    A tela grava e le de volta. Gestor sem vinculo nao tem `atendente_ref`: sem isto, nao conseguiria registrar
--    nem ver a propria ligacao.
-- ---------------------------------------------------------------------------
alter table public.call_sessions        add column if not exists criada_por uuid default auth.uid();
alter table public.contact_interactions add column if not exists criada_por uuid default auth.uid();
comment on column public.call_sessions.criada_por is
  'Login que registrou a ligacao pela tela. O banco preenche; o cliente nao escolhe. Nulo = entrou pelo servidor.';
comment on column public.contact_interactions.criada_por is 'Login que registrou a interacao pela tela. O banco preenche.';

create or replace function public.preenche_criada_por()
returns trigger
language plpgsql
set search_path = ''
as $fn$
begin
  if coalesce(current_setting('role', true), '') in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.criada_por := auth.uid();
    else
      new.criada_por := old.criada_por;
    end if;
  end if;
  return new;
end;
$fn$;
revoke all on function public.preenche_criada_por() from public, anon, authenticated;
drop trigger if exists preenche_criada_por on public.call_sessions;
create trigger preenche_criada_por
  before insert or update of criada_por on public.call_sessions
  for each row execute function public.preenche_criada_por();
drop trigger if exists preenche_criada_por on public.contact_interactions;
create trigger preenche_criada_por
  before insert or update of criada_por on public.contact_interactions
  for each row execute function public.preenche_criada_por();

-- ---------------------------------------------------------------------------
-- 2. Nomes de atendente que a pessoa pode ver
--    Varias tabelas guardam so o nome. Nome repetido so vale se todos os que o usam sao visiveis.
-- ---------------------------------------------------------------------------
create or replace function public.nomes_visiveis()
returns setof text
language sql
stable
security definer
set search_path = ''
as $fn$
  select a.name
    from public.agents a
   group by a.name
  having bool_and('agente:' || a.id in (select public.gravacao_atendentes_visiveis()))
$fn$;
revoke all on function public.nomes_visiveis() from public, anon;
grant execute on function public.nomes_visiveis() to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 3. A ligacao
-- ---------------------------------------------------------------------------
drop policy if exists historico_por_equipe on public.call_sessions;
create policy historico_por_equipe on public.call_sessions
  as restrictive for all to authenticated
  using ((select public.gravacao_ve_todas())
         or atendente_ref in (select public.gravacao_atendentes_visiveis())
         or (criada_por = (select auth.uid()) and (select public.gravacao_papel()) is not null))
  with check (true);

-- ---------------------------------------------------------------------------
-- 4. O que sai da ligacao: segue a ligacao (a subconsulta passa pela regra 3) ou o nome do atendente
-- ---------------------------------------------------------------------------
do $derivadas$
declare
  v_tabela text;
  v_regra  text;
  v_tipo   text;
begin
  foreach v_tabela in array array[
    'hold_events', 'call_scorecards', 'call_alerts', 'call_quality_metrics', 'call_control_audit_logs',
    'coaching_timestamps', 'coaching_assignments', 'contact_interactions', 'voicemail_messages', 'topic_detections',
    'live_sentiment_snapshots', 'whisper_messages', 'barge_in_sessions', 'crm_field_suggestions', 'manager_alerts',
    'fraud_signals'] loop
    v_regra := '(select public.gravacao_ve_todas())';
    select c.data_type into v_tipo from information_schema.columns c
     where c.table_schema = 'public' and c.table_name = v_tabela and c.column_name = 'call_session_id';
    if v_tipo = 'uuid' then
      v_regra := v_regra || format(' or exists (select 1 from public.call_sessions cs where cs.id = %I.call_session_id)', v_tabela);
    elsif v_tipo is not null then
      -- call_control_audit_logs guarda o numero da ligacao como texto, e nem sempre e um uuid.
      v_regra := v_regra || format(
        ' or exists (select 1 from public.call_sessions cs where cs.id = case when %1$I.call_session_id ~* %2$L then %1$I.call_session_id::uuid end)',
        v_tabela, '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$');
    end if;
    if exists (select 1 from information_schema.columns c
                where c.table_schema = 'public' and c.table_name = v_tabela and c.column_name = 'agent_name') then
      v_regra := v_regra || ' or agent_name in (select public.nomes_visiveis())';
    end if;
    -- Sussurro e escuta ao vivo: quem fez tambem ve.
    if exists (select 1 from information_schema.columns c
                where c.table_schema = 'public' and c.table_name = v_tabela and c.column_name = 'supervisor_name') then
      v_regra := v_regra || ' or supervisor_name = (select public.get_user_agent_name())';
    end if;
    -- A trilha guarda tambem o que nao e ligacao (papel, bloqueio de login). Nessas linhas vale so a regra que ja havia.
    if v_tabela = 'call_control_audit_logs' then
      v_regra := v_regra || ' or (event_type = ''table_modification'' and call_session_id is null)';
    end if;
    if v_tabela = 'contact_interactions' then
      v_regra := v_regra || ' or (criada_por = (select auth.uid()) and (select public.gravacao_papel()) is not null)';
    end if;
    execute format('drop policy if exists historico_por_equipe on public.%I', v_tabela);
    execute format('create policy historico_por_equipe on public.%I as restrictive for all to authenticated using (%s) with check (true)',
                   v_tabela, v_regra);
  end loop;
end
$derivadas$;

drop policy if exists historico_por_equipe on public.scorecard_responses;
create policy historico_por_equipe on public.scorecard_responses
  as restrictive for all to authenticated
  using (exists (select 1 from public.call_scorecards sc where sc.id = scorecard_responses.scorecard_id))
  with check (true);

-- ---------------------------------------------------------------------------
-- 5. Para a tela avisar por que o gestor ve so o proprio
-- ---------------------------------------------------------------------------
create or replace function public.minha_equipe()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $fn$
  select jsonb_build_object(
    'papel',   public.gravacao_papel(),
    'ligado',  exists (select 1 from public.user_profiles p
                         left join public.agents a on a.id = p.agent_id
                        where p.id = auth.uid() and coalesce(p.colaborador_origem_id, a.colaborador_origem_id) is not null),
    'pessoas', greatest((select count(*) from public.gravacao_colaboradores_visiveis()) - 1, 0))
$fn$;
comment on function public.minha_equipe() is
  'Papel de quem esta logado, se o login tem pessoa do DP e quantas pessoas ha na equipe. So sobre a propria pessoa.';
revoke all on function public.minha_equipe() from public, anon;
grant execute on function public.minha_equipe() to authenticated;
