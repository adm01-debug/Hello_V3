-- Ligacao e dado de cliente: a propria atendente, o gestor dela e o administrador.
--
-- Decisoes da coordenacao:
--   * 27/12/2026: enquanto o Departamento Pessoal nao disser quem e da equipe, o gestor ve so o proprio, e nao mais
--     todos. A tela avisa (`minha_equipe()`). Quando o DP preencher o superior, a equipe aparece sozinha.
--   * 29/12/2026: nada se decide por nome. A linha guarda o codigo do atendente (`atendente_ref`) e o login que a
--     criou (`criada_por`); o nome serve so para mostrar. O mesmo criterio vale para tudo o que tem conteudo de
--     ligacao ou dado de cliente.
--
-- Mesma regra do audio (20261227010000) e do texto (20261227030000), das quais depende. As regras que ja existiam
-- continuam; esta so estreita. Nada e apagado. Idempotente. Volta: supabase/voltas/20261227_historico_por_equipe.sql.
-- Prova: supabase/tests/historico_por_equipe_rls_test.sql.

-- ---------------------------------------------------------------------------
-- 1. De quem e, e quem criou
-- ---------------------------------------------------------------------------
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

-- Quem grava ainda manda o nome. Ele vira codigo uma vez, na gravacao, e o codigo e que vale dai em diante.
-- Nome que mais de um atendente usa nao diz de quem e: fica sem codigo, e so o administrador ve.
create or replace function public.preenche_atendente_ref()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_api   constant boolean := coalesce(current_setting('role', true), '') in ('authenticated', 'anon');
  v_nome  constant text := to_jsonb(new) ->> tg_argv[0];
begin
  if tg_op = 'UPDATE' then
    if v_nome is not distinct from (to_jsonb(old) ->> tg_argv[0]) then
      if v_api then new.atendente_ref := old.atendente_ref; end if;
      return new;
    elsif not v_api and new.atendente_ref is distinct from old.atendente_ref then
      return new;
    end if;
  elsif not v_api and new.atendente_ref is not null then
    return new;
  end if;
  new.atendente_ref := (select 'agente:' || min(a.id::text) from public.agents a where a.name = v_nome having count(*) = 1);
  return new;
end;
$fn$;
revoke all on function public.preenche_atendente_ref() from public, anon, authenticated;

do $colunas$
declare
  v record;
begin
  -- Quem criou.
  for v in select unnest(array['call_sessions', 'contact_interactions', 'whisper_messages', 'barge_in_sessions', 'video_conferences',
      'contacts', 'accounts', 'renewals', 'success_plans', 'conversations', 'deals', 'scheduled_callbacks', 'dialer_queue', 'queue_items',
      'cadence_enrollments', 'coaching_assignments', 'call_records', 'consent_records', 'consent_history']) as tabela loop
    execute format('alter table public.%I add column if not exists criada_por uuid default auth.uid()', v.tabela);
    execute format('comment on column public.%I.criada_por is %L', v.tabela, 'Login que criou a linha pela tela. O banco preenche; o cliente nao escolhe. Nulo = entrou pelo servidor.');
    execute format('drop trigger if exists preenche_criada_por on public.%I', v.tabela);
    execute format('create trigger preenche_criada_por before insert or update of criada_por on public.%I for each row execute function public.preenche_criada_por()', v.tabela);
  end loop;
  -- De quem e. A ligacao e a gravacao ja tem o seu, da 20261227010000.
  for v in select * from (values
      ('contact_interactions', 'agent_name'), ('coaching_assignments', 'agent_name'), ('manager_alerts', 'agent_name'), ('hold_events', 'agent_name'),
      ('call_quality_metrics', 'agent_name'), ('voicemail_messages', 'agent_name'), ('cadence_enrollments', 'agent_name'), ('call_records', 'agent_name'),
      ('video_conferences', 'host_name'), ('accounts', 'csm_agent_name'), ('renewals', 'owner_agent_name'), ('success_plans', 'owner_agent_name'),
      ('deals', 'owner_agent_name'), ('conversations', 'assigned_agent_name'),
      ('scheduled_callbacks', 'assigned_agent'), ('dialer_queue', 'assigned_agent'), ('queue_items', 'agent_assigned')) as t(tabela, coluna) loop
    execute format('alter table public.%I add column if not exists atendente_ref text', v.tabela);
    execute format('comment on column public.%I.atendente_ref is %L', v.tabela, 'De quem e: agente:<agents.id>. O banco tira do nome na gravacao; decide quem ve. Nulo = so o administrador.');
    execute format('update public.%1$I t set atendente_ref = u.ref from (select a.name, ''agente:'' || min(a.id::text) as ref from public.agents a group by a.name having count(*) = 1) u
                     where t.atendente_ref is null and t.%2$I = u.name', v.tabela, v.coluna);
    -- O nome do gatilho comeca com zz para rodar por ultimo: outro gatilho pode ter acabado de preencher o nome.
    execute format('drop trigger if exists zz_preenche_atendente_ref on public.%I', v.tabela);
    execute format('create trigger zz_preenche_atendente_ref before insert or update on public.%I for each row execute function public.preenche_atendente_ref(%L)', v.tabela, v.coluna);
  end loop;
end
$colunas$;

-- ---------------------------------------------------------------------------
-- 2. Logins que a pessoa pode ver: o proprio e os da equipe
-- ---------------------------------------------------------------------------
create or replace function public.logins_visiveis()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $fn$
  select auth.uid() where public.gravacao_papel() is not null
  union
  select p.id
    from public.user_profiles p
    left join public.agents a on a.id = p.agent_id
   where coalesce(p.colaborador_origem_id, a.colaborador_origem_id) in (select public.gravacao_colaboradores_visiveis())
$fn$;
revoke all on function public.logins_visiveis() from public, anon;
grant execute on function public.logins_visiveis() to authenticated, service_role;

-- A regra de uma tabela le a outra em nome de quem consulta. O privilegio ja existe em producao; o que cada um ve la
-- continua sendo decidido pela regra da propria tabela.
grant select on public.call_sessions, public.contact_interactions, public.call_scorecards, public.accounts, public.success_plans,
  public.conversations, public.deals, public.scheduled_callbacks, public.dialer_queue, public.cadence_enrollments, public.contacts to authenticated;

-- ---------------------------------------------------------------------------
-- 3. A regra. Cada tabela diz por onde se chega ao atendente; administrador ve tudo.
--    As subconsultas passam pela regra da tabela citada.
-- ---------------------------------------------------------------------------
do $regras$
declare
  v record;
  v_regra text;
  c_dono    constant text := 'atendente_ref in (select public.gravacao_atendentes_visiveis())';
  c_criou   constant text := 'criada_por in (select public.logins_visiveis())';
  c_ligacao constant text := 'call_session_id in (select cs.id from public.call_sessions cs)';
  c_conta   constant text := 'account_id in (select a.id from public.accounts a)';
  c_conversa constant text := 'conversation_id in (select c.id from public.conversations c)';
  c_contato constant text := 'contact_id in (select c.id from public.contacts c)';
begin
  for v in select * from (values
      -- a ligacao
      ('call_sessions',            array[c_dono, c_criou]),
      -- o que sai dela
      ('hold_events',              array[c_ligacao, c_dono]),
      ('call_scorecards',          array[c_ligacao]),
      ('call_alerts',              array[c_ligacao]),
      ('call_quality_metrics',     array[c_ligacao, c_dono]),
      -- Guarda o numero da ligacao como texto, e nem sempre e um uuid. Guarda tambem o que nao e ligacao (papel, bloqueio
      -- de login): nessas linhas vale so a regra que ja havia.
      ('call_control_audit_logs',  array['call_session_id in (select cs.id::text from public.call_sessions cs)',
                                         '(event_type = ''table_modification'' and call_session_id is null)']),
      ('coaching_timestamps',      array[c_ligacao]),
      ('coaching_assignments',     array[c_ligacao, c_dono, c_criou]),
      ('contact_interactions',     array[c_ligacao, c_dono, c_criou]),
      ('voicemail_messages',       array[c_dono]),
      ('topic_detections',         array[c_ligacao]),
      ('live_sentiment_snapshots', array[c_ligacao]),
      ('whisper_messages',         array[c_ligacao, c_criou]),
      ('barge_in_sessions',        array[c_ligacao, c_criou]),
      ('crm_field_suggestions',    array[c_ligacao]),
      ('manager_alerts',           array[c_ligacao, c_dono]),
      ('fraud_signals',            array[c_ligacao]),
      ('scorecard_responses',      array['scorecard_id in (select sc.id from public.call_scorecards sc)']),
      ('playlist_items',           array[c_ligacao]),
      ('call_records',             array[c_dono, c_criou, '''agente:'' || agent_id in (select public.gravacao_atendentes_visiveis())']),
      ('video_conferences',        array[c_dono, c_criou]),
      ('ai_call_triage',           array['created_by in (select public.logins_visiveis())']),
      -- a conta do cliente e o que sai dela
      ('accounts',                 array[c_dono, c_criou]),
      ('account_journey_history',  array[c_conta]),
      ('churn_risk_signals',       array[c_conta]),
      ('renewals',                 array[c_conta, c_dono, c_criou]),
      ('success_plans',            array[c_conta, c_dono, c_criou]),
      ('success_plan_milestones',  array['success_plan_id in (select sp.id from public.success_plans sp)']),
      ('survey_responses',         array[c_conta, c_ligacao]),
      -- a conversa por escrito
      ('conversations',            array[c_dono, c_criou]),
      ('conversation_messages',    array[c_conversa]),
      ('chat_sessions',            array[c_conversa]),
      ('email_tickets',            array[c_conversa]),
      ('bot_conversations',        array[c_conversa]),
      -- filas e negocios
      ('deals',                    array[c_dono, c_criou]),
      ('deal_revenue_snapshots',   array['deal_id in (select d.id from public.deals d)']),
      ('cadence_enrollments',      array[c_dono, c_criou]),
      ('cadence_step_runs',        array['enrollment_id in (select e.id from public.cadence_enrollments e)']),
      ('scheduled_callbacks',      array[c_dono, c_criou]),
      ('dialer_queue',             array[c_dono, c_criou]),
      ('queue_items',              array[c_dono, c_criou]),
      ('crm_sync_queue',           array['requested_by in (select public.logins_visiveis())']),
      -- o contato: de quem o criou ou de quem o atende
      ('contacts',                 array[c_criou, 'account_id in (select a.id from public.accounts a)',
                                         'id in (select x.contact_id from public.call_sessions x)', 'id in (select x.contact_id from public.contact_interactions x)',
                                         'id in (select x.contact_id from public.conversations x)', 'id in (select x.contact_id from public.deals x)',
                                         'id in (select x.contact_id from public.scheduled_callbacks x)', 'id in (select x.contact_id from public.dialer_queue x)',
                                         'id in (select x.contact_id from public.cadence_enrollments x)']),
      ('contact_alerts',           array[c_contato]),
      ('contact_engagement_patterns', array[c_contato]),
      ('consent_records',          array[c_contato, c_criou]),
      ('consent_history',          array[c_contato, c_criou])
    ) as t(tabela, caminhos) loop
    v_regra := '(select public.gravacao_ve_todas()) or ' || array_to_string(v.caminhos, ' or ');
    execute format('drop policy if exists historico_por_equipe on public.%I', v.tabela);
    execute format('create policy historico_por_equipe on public.%I as restrictive for all to authenticated using (%s) with check (true)', v.tabela, v_regra);
  end loop;
end
$regras$;

-- Numero que nao se pode chamar: quem liga precisa consultar. Leitor nao liga.
drop policy if exists historico_por_equipe on public.dnc_list;
create policy historico_por_equipe on public.dnc_list
  as restrictive for select to authenticated using ((select public.gravacao_papel()) is not null);

-- ---------------------------------------------------------------------------
-- 4. Ligacoes em curso
-- ---------------------------------------------------------------------------
-- O painel mostra quem esta em ligacao; com quem, so para quem pode ver a ligacao.
create or replace function public.get_agents_with_active_calls()
returns json
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
    result json;
begin
    select json_agg(json_build_object(
        'id', a.id,
        'name', a.name,
        'status', a.status,
        'avatar_url', a.avatar_url,
        'extension', a.extension,
        'active_call_started_at', s.started_at,
        'active_call_caller', case when s.visivel then s.caller_name end
    )) into result
    from public.agents a
    left join (
        select distinct on (c.agent_name) c.agent_name, c.started_at, c.caller_name,
               (select public.gravacao_ve_todas())
               or c.atendente_ref in (select public.gravacao_atendentes_visiveis())
               or c.criada_por in (select public.logins_visiveis()) as visivel
        from public.call_sessions c
        where c.status = 'active'
        order by c.agent_name, c.started_at desc
    ) s on a.name = s.agent_name;

    return coalesce(result, '[]'::json);
end;
$function$;

-- Da primeira versao deste arquivo, que nunca foi aplicada em producao: decidia por nome.
drop function if exists public.nomes_visiveis();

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
