-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- 🔔 MIGRATION: Templates e Webhooks
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- =====================================================
-- TEMPLATES DE NOTIFICAÇÃO
-- =====================================================
CREATE TABLE IF NOT EXISTS notification_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Identificação
  system TEXT NOT NULL, -- 'compras', 'finance', 'wms', etc.
  event_type TEXT NOT NULL, -- 'pedido.aprovacao', 'estoque.baixo', etc.
  channel TEXT NOT NULL, -- 'email', 'sms', 'whatsapp', 'push', 'in_app'
  
  -- Template
  title_template TEXT NOT NULL, -- "{{user_name}}, nova aprovação pendente"
  message_template TEXT NOT NULL,
  
  -- Variáveis disponíveis
  variables TEXT[], -- ['user_name', 'pedido_id', 'valor', 'data']
  
  -- Configurações
  default_priority INT DEFAULT 1,
  default_category TEXT DEFAULT 'system',
  
  -- Metadata
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraint: Unique por sistema + evento + canal
  CONSTRAINT unique_template UNIQUE (system, event_type, channel),
  CONSTRAINT valid_channel CHECK (channel IN ('email', 'sms', 'whatsapp', 'push', 'in_app'))
);

COMMENT ON TABLE notification_templates IS 'Templates reutilizáveis de notificações';
COMMENT ON COLUMN notification_templates.title_template IS 'Template com variáveis: {{var_name}}';
COMMENT ON COLUMN notification_templates.variables IS 'Lista de variáveis disponíveis para substituição';

-- Índices
CREATE INDEX idx_templates_system ON notification_templates(system, event_type);
CREATE INDEX idx_templates_active ON notification_templates(is_active) WHERE is_active = true;

-- RLS (todos podem ler templates)
ALTER TABLE notification_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view templates"
ON notification_templates FOR SELECT
USING (true);

-- Apenas admins podem modificar (implementar via service_role)

-- Trigger updated_at
CREATE TRIGGER trigger_templates_updated_at
BEFORE UPDATE ON notification_templates
FOR EACH ROW
EXECUTE FUNCTION update_notifications_updated_at();

-- Função para renderizar template
CREATE OR REPLACE FUNCTION render_notification_template(
  p_system TEXT,
  p_event_type TEXT,
  p_channel TEXT,
  p_variables JSONB
)
RETURNS TABLE (title TEXT, message TEXT) AS $$
DECLARE
  v_template RECORD;
  v_title TEXT;
  v_message TEXT;
  v_key TEXT;
  v_value TEXT;
BEGIN
  -- Buscar template
  SELECT * INTO v_template
  FROM notification_templates
  WHERE system = p_system
    AND event_type = p_event_type
    AND channel = p_channel
    AND is_active = true;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Template não encontrado: %.%.%', p_system, p_event_type, p_channel;
  END IF;
  
  v_title := v_template.title_template;
  v_message := v_template.message_template;
  
  -- Substituir variáveis
  FOR v_key, v_value IN SELECT * FROM jsonb_each_text(p_variables)
  LOOP
    v_title := replace(v_title, '{{' || v_key || '}}', v_value);
    v_message := replace(v_message, '{{' || v_key || '}}', v_value);
  END LOOP;
  
  RETURN QUERY SELECT v_title, v_message;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- WEBHOOKS - CONFIGURAÇÃO
-- =====================================================
CREATE TABLE IF NOT EXISTS webhook_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id UUID, -- Para webhooks de organização
  
  -- Identificação
  name TEXT NOT NULL,
  description TEXT,
  
  -- Endpoint
  url TEXT NOT NULL,
  secret TEXT, -- Para HMAC signature validation
  
  -- Eventos
  events TEXT[] NOT NULL, -- ['notification.created', 'notification.read', 'notification.deleted']
  
  -- Filtros
  source_systems TEXT[], -- Apenas notificações desses sistemas
  categories TEXT[], -- Apenas essas categorias
  
  -- Configuração
  is_active BOOLEAN DEFAULT true,
  
  -- Retry policy
  max_retries INT DEFAULT 3,
  retry_delay_seconds INT DEFAULT 60,
  timeout_seconds INT DEFAULT 30,
  
  -- Headers customizados
  custom_headers JSONB DEFAULT '{}'::jsonb,
  
  -- Tracking
  last_triggered_at TIMESTAMPTZ,
  total_calls INT DEFAULT 0,
  successful_calls INT DEFAULT 0,
  failed_calls INT DEFAULT 0,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT valid_url CHECK (url ~* '^https?://'),
  CONSTRAINT valid_max_retries CHECK (max_retries >= 0 AND max_retries <= 10),
  CONSTRAINT valid_timeout CHECK (timeout_seconds > 0 AND timeout_seconds <= 300)
);

COMMENT ON TABLE webhook_configs IS 'Configurações de webhooks para notificações';
COMMENT ON COLUMN webhook_configs.secret IS 'Secret para gerar HMAC signature (X-Webhook-Signature)';
COMMENT ON COLUMN webhook_configs.events IS 'Eventos que disparam o webhook';

-- Índices
CREATE INDEX idx_webhooks_user ON webhook_configs(user_id);
CREATE INDEX idx_webhooks_active ON webhook_configs(is_active) WHERE is_active = true;
CREATE INDEX idx_webhooks_events ON webhook_configs USING GIN(events);

-- RLS
ALTER TABLE webhook_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own webhooks"
ON webhook_configs FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Trigger updated_at
CREATE TRIGGER trigger_webhooks_updated_at
BEFORE UPDATE ON webhook_configs
FOR EACH ROW
EXECUTE FUNCTION update_notifications_updated_at();

-- =====================================================
-- WEBHOOKS - LOGS
-- =====================================================
CREATE TABLE IF NOT EXISTS webhook_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_id UUID NOT NULL REFERENCES webhook_configs(id) ON DELETE CASCADE,
  
  -- Request
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  
  -- Response
  status_code INT,
  response_body TEXT,
  response_time_ms INT,
  success BOOLEAN,
  error_message TEXT,
  
  -- Retry
  attempt_number INT DEFAULT 1,
  is_retry BOOLEAN DEFAULT false,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE webhook_logs IS 'Logs de chamadas de webhooks';

-- Índices
CREATE INDEX idx_webhook_logs_webhook ON webhook_logs(webhook_id, created_at DESC);
CREATE INDEX idx_webhook_logs_failed ON webhook_logs(webhook_id, success) WHERE success = false;

-- Particionamento por data (opcional, para performance em produção)
-- CREATE INDEX idx_webhook_logs_created ON webhook_logs(created_at DESC);

-- RLS
ALTER TABLE webhook_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own webhook logs"
ON webhook_logs FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM webhook_configs
    WHERE webhook_configs.id = webhook_logs.webhook_id
      AND webhook_configs.user_id = auth.uid()
  )
);

-- Função para limpar logs antigos (executar via cron)
CREATE OR REPLACE FUNCTION cleanup_old_webhook_logs(p_days INT DEFAULT 30)
RETURNS INT AS $$
DECLARE
  v_count INT;
BEGIN
  DELETE FROM webhook_logs
  WHERE created_at < NOW() - (p_days || ' days')::INTERVAL;
  
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- PUSH SUBSCRIPTIONS (Web Push)
-- =====================================================
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Subscription data (PushSubscription object)
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL, -- public key
  auth TEXT NOT NULL, -- auth secret
  
  -- Metadata
  user_agent TEXT,
  device_name TEXT,
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  last_used_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT unique_subscription UNIQUE (user_id, endpoint)
);

COMMENT ON TABLE push_subscriptions IS 'Subscriptions de Web Push por usuário/device';

-- Índices
CREATE INDEX idx_push_subs_user ON push_subscriptions(user_id, is_active);

-- RLS
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own push subscriptions"
ON push_subscriptions FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Verificações
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE tablename = 'notification_templates') THEN
    RAISE NOTICE '✅ Tabela notification_templates criada';
  END IF;
  
  IF EXISTS (SELECT FROM pg_tables WHERE tablename = 'webhook_configs') THEN
    RAISE NOTICE '✅ Tabela webhook_configs criada';
  END IF;
  
  IF EXISTS (SELECT FROM pg_tables WHERE tablename = 'webhook_logs') THEN
    RAISE NOTICE '✅ Tabela webhook_logs criada';
  END IF;
  
  IF EXISTS (SELECT FROM pg_tables WHERE tablename = 'push_subscriptions') THEN
    RAISE NOTICE '✅ Tabela push_subscriptions criada';
  END IF;
END $$;
