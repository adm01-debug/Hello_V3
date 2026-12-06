-- Etapas 139/140/147 (A-125, A-126): colunas de status/tipo em texto livre.
--
-- Este arquivo fecha o LOTE de CHECKs que sobraram depois de
-- 20261204210000 (dialer_queue/dialer_campaigns), 20261204260000
-- (audit_logs.resource_type), 20261204270000 (cadence_steps.step_type),
-- 20261204290000 (notifications.source_type) e 20261204310000
-- (call_scorecards.status), e resolve a etapa 147 (call_sessions/conversations).
--
-- Metodo (o mesmo pedido no plano): levantar o que existe em producao, comparar
-- com o que o codigo escreve, NORMALIZAR antes e so entao criar o CHECK.
-- Medicao em producao (REST, 2026-12-05) e o que cada dominio recebe:
--
--   compliance_rules.rule_type        6 linhas: forbidden_term, forbidden_topic,
--                                     required_disclaimer, required_phrase, required_topic
--   geo_settings.mode                 1 linha: allowlist (o CHECK da tabela ja
--                                     criou o vocabulario; aqui so documenta)
--   goal_violations.metric_type       0 linhas -- dominio de dashboard_goals.metric_type
--   goal_violations.threshold_type    0 linhas -- default 'warning'
--   voip_recommendation_actions.action_type  0 linhas
--   call_sessions.status            101 linhas, todas 'completed'
--   conversations.status              1 linha, 'open' (o CHECK ja nasceu em 20260417001411)
--   badges.requirement_type           0 linhas -- seed do proprio repositorio
--   call_control_audit_logs.event_type 0 linhas
--   churn_risk_signals.signal_type    0 linhas
--   contact_interactions.interaction_type 0 linhas
--   cultural_hints.context_type       0 linhas
--   dashboard_goals.metric_type       0 linhas -- seed do proprio repositorio
--   fraud_signals.signal_type         0 linhas
--   kb_article_history.change_type    0 linhas
--   objection_library.objection_type  0 linhas
--   renewals.renewal_type             0 linhas
--   surveys.survey_type               0 linhas
--   time_off_requests.request_type    0 linhas
--   redaction_log.pattern_type        0 linhas
--
-- Tabela vazia aceita qualquer conjunto: onde nao havia dado para medir, o
-- conjunto foi tirado do codigo/seed do repositorio e esta escrito no COMMENT.
-- Toda linha fora do dominio e normalizada ANTES (abaixo), entao o CHECK nunca
-- aborta a migration por causa de dado legado.

BEGIN;

-- 1. Normalizacao. Nas tabelas medidas nao havia valor fora do dominio; estes
--    UPDATEs existem para o caso de banco restaurado/legado e sao no-op hoje.
UPDATE public.compliance_rules
   SET rule_type = 'forbidden_term'
 WHERE rule_type IS NULL
    OR rule_type NOT IN ('forbidden_term','forbidden_topic','required_disclaimer','required_phrase','required_topic');

UPDATE public.geo_settings
   SET mode = 'allowlist'
 WHERE mode IS NULL
    OR mode NOT IN ('allowlist','blocklist');

UPDATE public.goal_violations
   SET threshold_type = 'warning'
 WHERE threshold_type IS NULL
    OR threshold_type NOT IN ('warning','critical');

UPDATE public.dashboard_goals
   SET metric_type = 'service_level'
 WHERE metric_type IS NULL
    OR metric_type NOT IN ('service_level','abandonment_rate','avg_wait_time','avg_handle_time');

UPDATE public.goal_violations
   SET metric_type = 'service_level'
 WHERE metric_type IS NULL
    OR metric_type NOT IN ('service_level','abandonment_rate','avg_wait_time','avg_handle_time');

UPDATE public.call_sessions
   SET status = 'completed'
 WHERE status IS NULL
    OR status NOT IN ('active','ringing','on_hold','completed','missed','abandoned','failed','cancelled');

-- 2. CHECKs. O nome segue a convencao do Postgres (<tabela>_<coluna>_check),
--    para o linter e o `pg_constraint` reconhecerem como constraint de tabela.
ALTER TABLE public.compliance_rules
  DROP CONSTRAINT IF EXISTS compliance_rules_rule_type_check;
ALTER TABLE public.compliance_rules
  ADD CONSTRAINT compliance_rules_rule_type_check
  CHECK (rule_type IN ('forbidden_term','forbidden_topic','required_disclaimer','required_phrase','required_topic'));

ALTER TABLE public.geo_settings
  DROP CONSTRAINT IF EXISTS geo_settings_mode_check;
ALTER TABLE public.geo_settings
  ADD CONSTRAINT geo_settings_mode_check
  CHECK (mode IN ('allowlist','blocklist'));

ALTER TABLE public.goal_violations
  DROP CONSTRAINT IF EXISTS goal_violations_threshold_type_check;
ALTER TABLE public.goal_violations
  ADD CONSTRAINT goal_violations_threshold_type_check
  CHECK (threshold_type IN ('warning','critical'));

ALTER TABLE public.goal_violations
  DROP CONSTRAINT IF EXISTS goal_violations_metric_type_check;
ALTER TABLE public.goal_violations
  ADD CONSTRAINT goal_violations_metric_type_check
  CHECK (metric_type IN ('service_level','abandonment_rate','avg_wait_time','avg_handle_time'));

ALTER TABLE public.dashboard_goals
  DROP CONSTRAINT IF EXISTS dashboard_goals_metric_type_check;
ALTER TABLE public.dashboard_goals
  ADD CONSTRAINT dashboard_goals_metric_type_check
  CHECK (metric_type IN ('service_level','abandonment_rate','avg_wait_time','avg_handle_time'));

-- Etapa 147: a tabela mais escrita do produto. Qualquer erro aqui derruba a
-- gravacao de chamada, por isso o conjunto e o minimo que o codigo ja escreve:
--   active/ringing/on_hold -> useQueueMetrics:18 (CHAMADA_EM_CURSO), useSupervisorPanel, useTrunkRealtimeMetrics
--   completed/missed       -> useAgentRanking:314, metricas de fila (etapa 103)
--   abandoned              -> metricas de fila/abandono (etapas 103/104), useSupervisorPanel:151
--   failed/cancelled       -> desfechos de erro/cancelamento
ALTER TABLE public.call_sessions
  DROP CONSTRAINT IF EXISTS call_sessions_status_check;
ALTER TABLE public.call_sessions
  ADD CONSTRAINT call_sessions_status_check
  CHECK (status IN ('active','ringing','on_hold','completed','missed','abandoned','failed','cancelled'));

-- 3. Significado documentado.
COMMENT ON COLUMN public.call_sessions.status IS
  'active|ringing|on_hold = chamada em curso (CHAMADA_EM_CURSO em useQueueMetrics); completed = atendida e encerrada; missed = nao atendida; abandoned = desistiu na espera; failed = erro; cancelled = cancelada antes de completar. Etapa 147.';
COMMENT ON COLUMN public.compliance_rules.rule_type IS
  'forbidden_term|forbidden_topic|required_disclaimer|required_phrase|required_topic. Medido em producao em 2026-12-05 (6 linhas). Etapa 139.';
COMMENT ON COLUMN public.geo_settings.mode IS
  'allowlist = so os itens listados podem discar; blocklist = os listados nao podem. Era texto livre e validate-geo nunca lia a coluna (A-068). Etapa 139.';
COMMENT ON COLUMN public.dashboard_goals.metric_type IS
  'service_level|abandonment_rate|avg_wait_time|avg_handle_time (seed de 20251224142716). Etapa 140.';
COMMENT ON COLUMN public.goal_violations.metric_type IS
  'Mesmo dominio de dashboard_goals.metric_type. Etapa 140.';
COMMENT ON COLUMN public.goal_violations.threshold_type IS
  'warning = estourou o limiar de alerta; critical = limiar critico. Etapa 140.';

-- 4. `conversations.status` ja tem CHECK desde 20260417001411 (open/pending/
--    resolved/closed/snoozed). O bloco abaixo garante o mesmo dominio num banco
--    criado do zero, sem afrouxar o que ja existe.
DO $guard$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.conversations'::regclass
       AND conname = 'conversations_status_check'
  ) THEN
    ALTER TABLE public.conversations
      ADD CONSTRAINT conversations_status_check
      CHECK (status IN ('open','pending','resolved','closed','snoozed'));
  END IF;
END
$guard$;

COMMIT;
