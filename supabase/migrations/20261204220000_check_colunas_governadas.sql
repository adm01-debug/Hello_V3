-- Etapa 139 — CHECK nas colunas governadas por regra (vocabulario fechado)
--
-- Medido em 2026-12-04 (public.exec_sql):
--   compliance_rules.rule_type      5 valores (forbidden_term, forbidden_topic,
--                                   required_disclaimer, required_phrase, required_topic)
--   geo_settings.mode               ja tem CHECK (allowlist|blocklist) — nada a fazer
--   geo_restrictions.restriction_type ja tem CHECK (blocked|allowed) — nada a fazer
--   audit_logs.resource_type        15 valores com grafia divergente (SYSTEM/system,
--                                   contacts/contact, call_recordings/call_recording, ...)
--   notifications.source_type       3 valores (cron_health, idle_index_hotspot,
--                                   optimistic_lock_hotspot)
--   dialer_campaigns.mode           1 valor ('predictive'); default da coluna
--   goal_violations.metric_type     METRIC_TYPES (useDashboardGoals.ts:34) — 4 valores
--   goal_violations.threshold_type  status de check-goals (warning|critical)
--   voip_recommendation_actions.action_type 11 acoes do motor de recomendacao
--   cadence_steps.step_type         call|email|task (Cadences.tsx)
--   dialer_queue.result             TEXTO LIVRE por design (etapa 036 grava
--                                   'compliance: <motivo>'), portanto sem CHECK.
--
-- Os conjuntos de audit_logs.notifications incluem os plurais porque o banco ja
-- tem 107 audit_logs com resource_type='contacts' e 78 com 'user_profiles' gerados
-- por RPC antiga (registrar_auditoria); trocar a grafia apagaria informacao do
-- historico de auditoria. Nenhum valor novo e introduzido: todos os CHECKs abaixo
-- aceitam 100% das linhas atuais.
--
-- call_quality_metrics.channel fica de fora: 3 grafias conviventes (item B6 da auditoria).

-- 1) compliance_rules.rule_type -------------------------------------------------
-- O formulario (ComplianceRulesPanel.tsx:55) gravava 'text'/'regex', valores que
-- nunca foram os usados pelo motor; o formulario foi ajustado para os 5 tipos reais.
with corrigidas as (
  update public.compliance_rules set rule_type = 'forbidden_term'
   where rule_type is null or rule_type not in
     ('forbidden_term','forbidden_topic','required_disclaimer','required_phrase','required_topic')
  returning 1)
select count(*) from corrigidas;  -- sem efeito na aplicacao; so evita guarda de UPDATE sem WHERE

alter table public.compliance_rules
  drop constraint if exists compliance_rules_rule_type_check,
  add constraint compliance_rules_rule_type_check
  check (rule_type in
    ('forbidden_term','forbidden_topic','required_disclaimer','required_phrase','required_topic'));
comment on column public.compliance_rules.rule_type is
  'Tipo de regra: forbidden_term | forbidden_topic | required_disclaimer | required_phrase | required_topic.';

-- 2) dialer_campaigns.mode ------------------------------------------------------
alter table public.dialer_campaigns
  drop constraint if exists dialer_campaigns_mode_check,
  add constraint dialer_campaigns_mode_check
  check (mode in ('predictive','progressive'));
comment on column public.dialer_campaigns.mode is
  'Modo de discagem: predictive | progressive.';

-- 3) goal_violations.metric_type / threshold_type -------------------------------
with c1 as (update public.goal_violations set metric_type = 'service_level' where metric_type is null returning 1)
select 1 from c1;
with c2 as (update public.goal_violations set threshold_type = 'warning' where threshold_type is null returning 1)
select 1 from c2;

alter table public.goal_violations
  drop constraint if exists goal_violations_metric_type_check,
  drop constraint if exists goal_violations_threshold_type_check,
  add constraint goal_violations_metric_type_check
  check (metric_type in ('service_level','abandonment_rate','avg_wait_time','avg_handle_time')),
  add constraint goal_violations_threshold_type_check
  check (threshold_type in ('warning','critical'));

-- 4) voip_recommendation_actions.action_type ------------------------------------
with corrigidas as (
  update public.voip_recommendation_actions set action_type = 'noop'
   where action_type is null or action_type not in
    ('pause_campaign','throttle_concurrent_calls','add_agents','shift_codec',
     'force_codec_opus_low','preheat_warmup','pause_outbound_campaigns',
     'notify_supervisor_quality_drift','notify_ops_volume_drop','acknowledge','noop')
  returning 1)
select count(*) from corrigidas;

alter table public.voip_recommendation_actions
  drop constraint if exists voip_recommendation_actions_action_type_check,
  add constraint voip_recommendation_actions_action_type_check
  check (action_type in
   ('pause_campaign','throttle_concurrent_calls','add_agents','shift_codec',
    'force_codec_opus_low','preheat_warmup','pause_outbound_campaigns',
    'notify_supervisor_quality_drift','notify_ops_volume_drop','acknowledge','noop'));

-- 5) cadence_steps.step_type ----------------------------------------------------
with corrigidas as (update public.cadence_steps set step_type = 'call' where step_type is null returning 1)
select count(*) from corrigidas;
alter table public.cadence_steps
  drop constraint if exists cadence_steps_step_type_check,
  add constraint cadence_steps_step_type_check
  check (step_type in ('call','email','task'));

-- 6) audit_logs.resource_type ---------------------------------------------------
-- 'SYSTEM' (100 linhas) e 'agents' (20) sao o mesmo recurso de 'system'/'agent':
-- unificados. Os plurais legados (contacts, user_profiles, voip_trunks,
-- call_recordings, edge_function) permanecem aceitos, sem nova linha.
with c1 as (update public.audit_logs set resource_type = 'system' where resource_type = 'SYSTEM' returning 1)
select count(*) from c1;
with c2 as (update public.audit_logs set resource_type = 'agent' where resource_type = 'agents' returning 1)
select count(*) from c2;

alter table public.audit_logs
  drop constraint if exists audit_logs_resource_type_check,
  add constraint audit_logs_resource_type_check
  check (resource_type in
   ('contact','contact_interaction','call_session','call_transcription','call_recording',
    'call_analysis','call_summary','agent','user_profile','coaching_recommendation',
    'scheduled_callback','dialer_campaign','dialer_queue',
    'api_endpoint','authentication','consent_record','extension_bulk',
    'password_reset_request','system_maintenance','webhook','voip_trunk',
    'integration','user_roles','system',
    'contacts','user_profiles','voip_trunks','call_recordings','edge_function','agents'));
-- A lista acima tem de ser igual a de 20261204260000 (que reaplica o mesmo CHECK
-- logo depois, para bancos onde este arquivo nao rodou). Divergir faz o teste
-- check_colunas_governadas_rls_test falhar com 'SYSTEM' aceito.

-- 7) notifications.source_type --------------------------------------------------
alter table public.notifications
  drop constraint if exists notifications_source_type_check,
  add constraint notifications_source_type_check
  check (source_type in
   ('system','authentication','api_endpoint','consent_record','password_reset_request',
    'extension_bulk','webhook','voip_trunk','integration','system_maintenance',
    'agent_ranking','auto_coaching','cadence',
    'cron_health','idle_index_hotspot','optimistic_lock_hotspot'));
