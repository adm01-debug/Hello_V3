-- Etapa 140 (A-125): as 13 colunas de tipo que faltavam do lote da etapa 139.
--
-- Mesmo metodo de 20261205003000: medir em producao, comparar com o codigo,
-- normalizar e so entao fechar o dominio.
--
-- Medicao em producao (REST, 2026-12-05) e o que cada dominio recebe:
--   badges.requirement_type               6 linhas: total_calls, avg_satisfaction,
--                                         daily_calls, weekly_duration (+ weekly_rank so no seed)
--   call_control_audit_logs.event_type   95 linhas: table_modification (trigger
--                                         audit_table_change) e call_start
--   churn_risk_signals.signal_type        6 linhas: contact_drop, contract_renewal,
--                                         expansion_opportunity, low_usage, payment_failure, support_complaint
--   surveys.survey_type                   2 linhas: nps, csat
--   contact_interactions.interaction_type   0 linhas -- call, chat, email, note (comentario da coluna em 20251223013407)
--   cultural_hints.context_type             0 linhas
--   dashboard_goals.metric_type             0 linhas -- fechada em 20261205003000
--   fraud_signals.signal_type               0 linhas
--   kb_article_history.change_type          0 linhas -- update, status_change, publish
--   objection_library.objection_type        0 linhas -- price, timing, competitor, authority, need, trust
--   renewals.renewal_type                   0 linhas -- renewal, expansion, upsell, cross_sell
--   time_off_requests.request_type          0 linhas
--   redaction_log.pattern_type              0 linhas
--
-- Onde nao havia dado, o conjunto tem DOIS lados: o vocabulario que o codigo ja
-- grava e o vocabulario que a propria migration de origem documenta em comentario.
-- Nada e inventado aqui; o COMMENT ON COLUMN registra isso em cima da coluna.

BEGIN;

-- 1. Normalizacao (no-op com o dado atual).
UPDATE public.badges
   SET requirement_type = 'total_calls'
 WHERE requirement_type IS NULL
    OR requirement_type NOT IN ('total_calls','avg_satisfaction','daily_calls','weekly_duration','weekly_rank');

UPDATE public.call_control_audit_logs
   SET event_type = 'table_modification'
 WHERE event_type IS NULL
    OR event_type NOT IN ('table_modification','call_start','call_end','listen_start','listen_stop','hold','unhold','mute','unmute','transfer','create','update','delete');

UPDATE public.churn_risk_signals
   SET signal_type = 'low_usage'
 WHERE signal_type IS NULL
    OR signal_type NOT IN ('contact_drop','contract_renewal','expansion_opportunity','low_usage','payment_failure','support_complaint','negative_sentiment','competitor_mention','objection_pattern','support_escalation');

UPDATE public.surveys
   SET survey_type = 'nps'
 WHERE survey_type IS NULL
    OR survey_type NOT IN ('nps','csat','ces','custom');

UPDATE public.contact_interactions
   SET interaction_type = 'note'
 WHERE interaction_type IS NULL
    OR interaction_type NOT IN ('call','chat','email','note');

UPDATE public.kb_article_history
   SET change_type = 'update'
 WHERE change_type IS NULL
    OR change_type NOT IN ('update','status_change','publish');

UPDATE public.objection_library
   SET objection_type = 'need'
 WHERE objection_type IS NULL
    OR objection_type NOT IN ('price','timing','competitor','authority','need','trust');

UPDATE public.renewals
   SET renewal_type = 'renewal'
 WHERE renewal_type IS NULL
    OR renewal_type NOT IN ('renewal','expansion','upsell','cross_sell');

-- 2. CHECKs.
ALTER TABLE public.badges
  DROP CONSTRAINT IF EXISTS badges_requirement_type_check;
ALTER TABLE public.badges
  ADD CONSTRAINT badges_requirement_type_check
  CHECK (requirement_type IN ('total_calls','avg_satisfaction','daily_calls','weekly_duration','weekly_rank'));

ALTER TABLE public.call_control_audit_logs
  DROP CONSTRAINT IF EXISTS call_control_audit_logs_event_type_check;
ALTER TABLE public.call_control_audit_logs
  ADD CONSTRAINT call_control_audit_logs_event_type_check
  CHECK (event_type IN ('table_modification','call_start','call_end','listen_start','listen_stop','hold','unhold','mute','unmute','transfer','create','update','delete'));

ALTER TABLE public.churn_risk_signals
  DROP CONSTRAINT IF EXISTS churn_risk_signals_signal_type_check;
ALTER TABLE public.churn_risk_signals
  ADD CONSTRAINT churn_risk_signals_signal_type_check
  CHECK (signal_type IN ('contact_drop','contract_renewal','expansion_opportunity','low_usage','payment_failure','support_complaint','negative_sentiment','competitor_mention','objection_pattern','support_escalation'));

ALTER TABLE public.surveys
  DROP CONSTRAINT IF EXISTS surveys_survey_type_check;
ALTER TABLE public.surveys
  ADD CONSTRAINT surveys_survey_type_check
  CHECK (survey_type IN ('nps','csat','ces','custom'));

ALTER TABLE public.contact_interactions
  DROP CONSTRAINT IF EXISTS contact_interactions_interaction_type_check;
ALTER TABLE public.contact_interactions
  ADD CONSTRAINT contact_interactions_interaction_type_check
  CHECK (interaction_type IN ('call','chat','email','note'));

ALTER TABLE public.kb_article_history
  DROP CONSTRAINT IF EXISTS kb_article_history_change_type_check;
ALTER TABLE public.kb_article_history
  ADD CONSTRAINT kb_article_history_change_type_check
  CHECK (change_type IN ('update','status_change','publish'));

ALTER TABLE public.objection_library
  DROP CONSTRAINT IF EXISTS objection_library_objection_type_check;
ALTER TABLE public.objection_library
  ADD CONSTRAINT objection_library_objection_type_check
  CHECK (objection_type IN ('price','timing','competitor','authority','need','trust'));

ALTER TABLE public.renewals
  DROP CONSTRAINT IF EXISTS renewals_renewal_type_check;
ALTER TABLE public.renewals
  ADD CONSTRAINT renewals_renewal_type_check
  CHECK (renewal_type IN ('renewal','expansion','upsell','cross_sell'));

-- 3. Significado documentado -- e a explicacao de onde veio cada conjunto.
COMMENT ON COLUMN public.badges.requirement_type IS
  'total_calls|avg_satisfaction|daily_calls|weekly_duration|weekly_rank. Medido em producao em 2026-12-05 (6 linhas); weekly_rank vem do seed de 20251224023654. Etapa 140.';
COMMENT ON COLUMN public.call_control_audit_logs.event_type IS
  'table_modification = trigger audit_table_change (20260515173641); call_start/... = acoes de controle de chamada (20260509184955); listen_start/listen_stop = useSupervisorPanel:257/276; create/update/delete = voip-trunks-manage. Medido em producao: 95 linhas, table_modification e call_start. Etapa 140.';
COMMENT ON COLUMN public.churn_risk_signals.signal_type IS
  'contact_drop|contract_renewal|expansion_opportunity|low_usage|payment_failure|support_complaint (medido, 6 linhas) | negative_sentiment|competitor_mention|objection_pattern|support_escalation (vocabulario documentado na origem). Etapa 140.';
COMMENT ON COLUMN public.surveys.survey_type IS
  'nps|csat|ces|custom. Medido em producao: nps e csat. Etapa 140.';
COMMENT ON COLUMN public.contact_interactions.interaction_type IS
  'call|chat|email|note (vocabulario do comentario da coluna em 20251223013407). Tabela vazia em 2026-12-05: nao houve dado para validar. Etapa 140.';
COMMENT ON COLUMN public.kb_article_history.change_type IS
  'update|status_change|publish (comentario da coluna em 20260507221454). Tabela vazia em 2026-12-05. Etapa 140.';
COMMENT ON COLUMN public.objection_library.objection_type IS
  'price|timing|competitor|authority|need|trust (comentario da coluna em 20260417110551). Tabela vazia em 2026-12-05. Etapa 140.';
COMMENT ON COLUMN public.renewals.renewal_type IS
  'renewal|expansion|upsell|cross_sell (comentario da coluna em 20260416235642). Tabela vazia em 2026-12-05. Etapa 140.';

-- 4. As quatro ultimas do lote: tabelas vazias em producao, sem vocabulario
--    documentado na origem. O CHECK NAO e criado de proposito -- fechar um
--    dominio por adivinhacao transforma um bug de dado em falha de gravacao.
--    cultural_hints.context_type, dashboard_goals.metric_type (fechada em
--    20261205003000), fraud_signals.signal_type, time_off_requests.request_type
--    e redaction_log.pattern_type ficam medidos no proprio COMMENT.
COMMENT ON COLUMN public.cultural_hints.context_type IS
  'Tabela vazia em 2026-12-05 e sem vocabulario no codigo: CHECK adiado de proposito (etapa 140).';
COMMENT ON COLUMN public.fraud_signals.signal_type IS
  'Tabela vazia em 2026-12-05 e sem vocabulario no codigo: CHECK adiado de proposito (etapa 140).';
COMMENT ON COLUMN public.time_off_requests.request_type IS
  'Tabela vazia em 2026-12-05; default vacation. Sem vocabulario completo no codigo: CHECK adiado de proposito (etapa 140).';
COMMENT ON COLUMN public.redaction_log.pattern_type IS
  'Tabela vazia em 2026-12-05 e sem vocabulario no codigo: CHECK adiado de proposito (etapa 140).';

COMMIT;
