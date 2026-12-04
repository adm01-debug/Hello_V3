-- Etapa 140 — CHECK nas 13 colunas de tipo restantes
--
-- Metodo da etapa 139: levantar (banco + codigo), comparar, normalizar, restringir.
-- Medido em 2026-12-04 (public.exec_sql). 5 tabelas tinham dados, 8 estavam vazias
-- (para estas o conjunto veio do codigo; nao houve dado real para validar).
--
-- Fora do escopo, por desenho:
--   kb_article_history.change_type       valores vem da trigger/labels: create, update,
--                                        status, status_change, neutral (testes) — sem
--                                        fonte unica confiavel; CHECK apertaria sem base.
--   redaction_log.pattern_type           CSV gerado por redact-sensitive-audio
--                                        ('cpf,card' ou 'none') — texto livre por desenho.
--   cultural_hints.context_type          texto livre do catalogo de dicas (sem formulario).

-- 1) badges.requirement_type ----------------------------------------------------
-- Codigo (useGamification.ts:244) so avalia 5 tipos; o banco tem 5 linhas com
-- rotulos da primeira versao ('calls','duration','performance','satisfaction','survey')
-- que nunca sao avaliados. Normaliza para os tipos reais do seed
-- (20251224023654_29935900...) e restringe.
with corrigidas as (
  update public.badges set requirement_type = case requirement_type
      when 'calls'         then 'total_calls'
      when 'duration'      then 'weekly_duration'
      when 'performance'   then 'daily_calls'
      when 'satisfaction'  then 'avg_satisfaction'
      when 'survey'        then 'avg_satisfaction'
      else requirement_type end
   where requirement_type in ('calls','duration','performance','satisfaction','survey')
  returning 1)
select count(*) from corrigidas;

alter table public.badges
  drop constraint if exists badges_requirement_type_check,
  add constraint badges_requirement_type_check
  check (requirement_type in
    ('total_calls','avg_satisfaction','weekly_duration','daily_calls','weekly_rank'));
comment on column public.badges.requirement_type is
  'Como o badge e conquistado: total_calls | avg_satisfaction | weekly_duration | daily_calls | weekly_rank.';

-- 2) call_control_audit_logs.event_type -----------------------------------------
-- Dados: call_start(1), table_modification(94). Codigo acrescenta create/update/
-- delete (voip-trunks-manage) e listen_start/listen_stop (supervisao).
alter table public.call_control_audit_logs
  drop constraint if exists call_control_audit_logs_event_type_check,
  add constraint call_control_audit_logs_event_type_check
  check (event_type in
    ('call_start','call_end','table_modification','create','update','delete',
     'listen_start','listen_stop'));

-- 3) churn_risk_signals.signal_type ---------------------------------------------
-- Dados: 6 tipos. Codigo (detect-churn-risk / useChurnRisk) acrescenta
-- competitor_mention, negative_sentiment, objection_pattern.
alter table public.churn_risk_signals
  drop constraint if exists churn_risk_signals_signal_type_check,
  add constraint churn_risk_signals_signal_type_check
  check (signal_type in
    ('low_usage','payment_failure','contract_renewal','contact_drop','support_complaint',
     'expansion_opportunity','competitor_mention','negative_sentiment','objection_pattern'));

-- 4) contact_interactions.interaction_type ---------------------------------------
-- Tabela vazia. Codigo grava 'call' (ActiveCallBar.tsx:167); a UI exibe os tipos
-- de uso geral do CRM.
alter table public.contact_interactions
  drop constraint if exists contact_interactions_interaction_type_check,
  add constraint contact_interactions_interaction_type_check
  check (interaction_type in ('call','email','meeting','whatsapp','note','task','survey','visit'));

-- 5) dashboard_goals.metric_type -------------------------------------------------
-- Tabela vazia. Fonte unica: METRIC_TYPES (useDashboardGoals.ts:34).
alter table public.dashboard_goals
  drop constraint if exists dashboard_goals_metric_type_check,
  add constraint dashboard_goals_metric_type_check
  check (metric_type in ('service_level','abandonment_rate','avg_wait_time','avg_handle_time'));

-- 6) fraud_signals.signal_type ---------------------------------------------------
-- Tabela vazia. verify-voice grava 'voice_mismatch'; o restante vem da analise de
-- voz (VoiceSecurity.tsx).
alter table public.fraud_signals
  drop constraint if exists fraud_signals_signal_type_check,
  add constraint fraud_signals_signal_type_check
  check (signal_type in
    ('voice_mismatch','voice_clone_suspect','replay_attack','background_voice',
     'synthetic_audio','deepfake_suspect','unusual_pattern'));

-- 7) objection_library.objection_type -------------------------------------------
-- Tabela vazia. Contrato declarado na criacao da tabela
-- (20260417110551_...sql: 'price, timing, competitor, authority, need, trust').
alter table public.objection_library
  drop constraint if exists objection_library_objection_type_check,
  add constraint objection_library_objection_type_check
  check (objection_type in ('price','timing','competitor','authority','need','trust'));
comment on column public.objection_library.objection_type is
  'Tipo de objecao: price | timing | competitor | authority | need | trust (contrato da tabela).';

-- 8) renewals.renewal_type -------------------------------------------------------
-- Tabela vazia. Renewals.tsx:17 trata 'renewal' como renovacao e todo o resto como
-- expansao; o codigo so emite 'renewal'.
alter table public.renewals
  drop constraint if exists renewals_renewal_type_check,
  add constraint renewals_renewal_type_check
  check (renewal_type in ('renewal','expansion'));

-- 9) surveys.survey_type ---------------------------------------------------------
-- Dados: nps, csat. Default do formulario e 'nps' (useSurveys.ts:97).
alter table public.surveys
  drop constraint if exists surveys_survey_type_check,
  add constraint surveys_survey_type_check
  check (survey_type in ('nps','csat','ces','custom'));

-- 10) time_off_requests.request_type --------------------------------------------
-- Tabela vazia. Tipos do fluxo de ausencia usado por useTimeOff/Scheduling.
alter table public.time_off_requests
  drop constraint if exists time_off_requests_request_type_check,
  add constraint time_off_requests_request_type_check
  check (request_type in ('vacation','day_off','sick_leave','personal','unpaid'));
