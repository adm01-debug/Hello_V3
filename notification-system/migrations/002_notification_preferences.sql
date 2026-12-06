-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- 🔔 MIGRATION: Preferências de Notificação
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

CREATE TABLE IF NOT EXISTS notification_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  
  -- Canais globais habilitados
  email_enabled BOOLEAN DEFAULT true,
  push_enabled BOOLEAN DEFAULT true,
  sms_enabled BOOLEAN DEFAULT false,
  whatsapp_enabled BOOLEAN DEFAULT false,
  
  -- Preferências por categoria
  preferences JSONB DEFAULT '{
    "approval": {
      "channels": ["in_app", "email", "push"],
      "priority": 3,
      "sound": true
    },
    "alert": {
      "channels": ["in_app", "push", "sms"],
      "priority": 2,
      "sound": true
    },
    "reminder": {
      "channels": ["in_app", "email"],
      "priority": 1,
      "sound": false
    },
    "system": {
      "channels": ["in_app"],
      "priority": 0,
      "sound": false
    },
    "social": {
      "channels": ["in_app"],
      "priority": 0,
      "sound": false
    }
  }'::jsonb,
  
  -- Do Not Disturb
  dnd_enabled BOOLEAN DEFAULT false,
  dnd_start_time TIME, -- Ex: '22:00:00'
  dnd_end_time TIME,   -- Ex: '08:00:00'
  dnd_days INT[], -- [0,6] = Sábado e Domingo (0=Dom, 6=Sáb)
  dnd_allow_urgent BOOLEAN DEFAULT true, -- Permite notificações urgentes mesmo em DND
  
  -- Digest (resumo diário/semanal)
  digest_enabled BOOLEAN DEFAULT false,
  digest_frequency TEXT DEFAULT 'daily', -- 'daily', 'weekly'
  digest_time TIME DEFAULT '09:00:00',
  digest_days INT[], -- Para weekly: [1] = Segunda-feira
  
  -- Agrupamento
  grouping_enabled BOOLEAN DEFAULT true,
  grouping_window_minutes INT DEFAULT 5, -- Agrupar notificações em janela de 5min
  
  -- Contatos
  phone_number TEXT,
  phone_number_verified BOOLEAN DEFAULT false,
  whatsapp_number TEXT,
  whatsapp_number_verified BOOLEAN DEFAULT false,
  
  -- Configurações de som
  sound_enabled BOOLEAN DEFAULT true,
  sound_volume NUMERIC(3,2) DEFAULT 0.50 CHECK (sound_volume >= 0 AND sound_volume <= 1),
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT valid_digest_frequency CHECK (digest_frequency IN ('daily', 'weekly', 'monthly')),
  CONSTRAINT valid_grouping_window CHECK (grouping_window_minutes > 0 AND grouping_window_minutes <= 60)
);

COMMENT ON TABLE notification_preferences IS 'Preferências de notificação por usuário';
COMMENT ON COLUMN notification_preferences.dnd_days IS 'Dias da semana para DND: 0=Dom, 1=Seg, ..., 6=Sáb';
COMMENT ON COLUMN notification_preferences.preferences IS 'Preferências detalhadas por categoria de notificação';

-- Índices
CREATE INDEX idx_notif_prefs_user ON notification_preferences(user_id);
CREATE INDEX idx_notif_prefs_digest ON notification_preferences(digest_enabled, digest_time) WHERE digest_enabled = true;

-- RLS
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own preferences"
ON notification_preferences FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Trigger para criar preferências padrão quando usuário é criado
CREATE OR REPLACE FUNCTION create_default_notification_preferences()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO notification_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_user_created_preferences
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION create_default_notification_preferences();

-- Trigger para updated_at
CREATE TRIGGER trigger_notif_prefs_updated_at
BEFORE UPDATE ON notification_preferences
FOR EACH ROW
EXECUTE FUNCTION update_notifications_updated_at();

-- Função para verificar se está em horário DND
CREATE OR REPLACE FUNCTION is_dnd_active(p_user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_prefs RECORD;
  v_now TIME;
  v_day INT;
BEGIN
  SELECT * INTO v_prefs
  FROM notification_preferences
  WHERE user_id = p_user_id;
  
  -- Se não encontrou ou DND desabilitado
  IF NOT FOUND OR NOT v_prefs.dnd_enabled THEN
    RETURN false;
  END IF;
  
  v_now := CURRENT_TIME;
  v_day := EXTRACT(DOW FROM NOW()); -- 0=Dom, 1=Seg, ..., 6=Sáb
  
  -- Verificar se hoje é dia de DND
  IF v_prefs.dnd_days IS NOT NULL AND v_day = ANY(v_prefs.dnd_days) THEN
    RETURN true;
  END IF;
  
  -- Verificar horário
  IF v_prefs.dnd_start_time IS NOT NULL AND v_prefs.dnd_end_time IS NOT NULL THEN
    IF v_prefs.dnd_start_time < v_prefs.dnd_end_time THEN
      -- Mesmo dia: Ex: 08:00 - 18:00
      RETURN v_now >= v_prefs.dnd_start_time AND v_now < v_prefs.dnd_end_time;
    ELSE
      -- Atravessa meia-noite: Ex: 22:00 - 08:00
      RETURN v_now >= v_prefs.dnd_start_time OR v_now < v_prefs.dnd_end_time;
    END IF;
  END IF;
  
  RETURN false;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION is_dnd_active IS 'Verifica se o usuário está em horário Do Not Disturb';

-- Função para obter preferências de canal para uma categoria
CREATE OR REPLACE FUNCTION get_notification_channels(
  p_user_id UUID,
  p_category TEXT DEFAULT 'system'
)
RETURNS TEXT[] AS $$
DECLARE
  v_prefs RECORD;
  v_channels TEXT[];
BEGIN
  SELECT * INTO v_prefs
  FROM notification_preferences
  WHERE user_id = p_user_id;
  
  -- Se não encontrou, retorna apenas in_app
  IF NOT FOUND THEN
    RETURN ARRAY['in_app'];
  END IF;
  
  -- Extrair canais da categoria
  v_channels := ARRAY(
    SELECT jsonb_array_elements_text(
      v_prefs.preferences -> p_category -> 'channels'
    )
  );
  
  -- Filtrar canais desabilitados globalmente
  v_channels := ARRAY(
    SELECT unnest(v_channels)
    WHERE 
      (unnest = 'in_app') OR
      (unnest = 'email' AND v_prefs.email_enabled) OR
      (unnest = 'push' AND v_prefs.push_enabled) OR
      (unnest = 'sms' AND v_prefs.sms_enabled) OR
      (unnest = 'whatsapp' AND v_prefs.whatsapp_enabled)
  );
  
  -- Se vazio, retorna in_app como fallback
  IF array_length(v_channels, 1) IS NULL THEN
    RETURN ARRAY['in_app'];
  END IF;
  
  RETURN v_channels;
END;
$$ LANGUAGE plpgsql;

-- Verificação
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE tablename = 'notification_preferences') THEN
    RAISE NOTICE '✅ Tabela notification_preferences criada com sucesso';
  END IF;
END $$;
