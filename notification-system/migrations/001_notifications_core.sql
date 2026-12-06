-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- 🔔 MIGRATION: Sistema de Notificações - Core Tables
-- Prioridade: P1 (CRÍTICA)
-- Sistemas Impactados: 16 sistemas
-- Data: 2026-01-02
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- =====================================================
-- TABELA PRINCIPAL: notifications
-- =====================================================
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Conteúdo
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info', -- 'info', 'success', 'warning', 'error', 'urgent'
  category TEXT, -- 'approval', 'alert', 'reminder', 'system', 'social'
  
  -- Origem
  source_system TEXT NOT NULL, -- 'compras', 'wms', 'dp', 'finance', etc.
  source_entity_type TEXT, -- 'pedido', 'colaborador', 'lancamento'
  source_entity_id UUID,
  
  -- Canais de entrega
  channels TEXT[] DEFAULT ARRAY['in_app'], -- ['in_app', 'email', 'push', 'sms', 'whatsapp']
  
  -- Status de leitura
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMPTZ,
  
  -- Agrupamento
  group_key TEXT, -- Chave para agrupar notificações similares
  is_grouped BOOLEAN DEFAULT false,
  group_count INT DEFAULT 1,
  
  -- Ações
  action_url TEXT, -- URL para navegação
  action_label TEXT, -- Ex: "Aprovar", "Ver detalhes"
  action_data JSONB, -- Dados extras para a ação
  
  -- Prioridade e agendamento
  priority INT DEFAULT 1, -- 0=baixa, 1=normal, 2=alta, 3=urgente
  scheduled_for TIMESTAMPTZ, -- Para notificações agendadas
  expires_at TIMESTAMPTZ, -- Auto-expiração
  
  -- Tracking de entrega
  delivered_at TIMESTAMPTZ,
  delivery_status JSONB DEFAULT '{}'::jsonb, -- {email: 'sent', push: 'failed'}
  
  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT valid_type CHECK (type IN ('info', 'success', 'warning', 'error', 'urgent')),
  CONSTRAINT valid_priority CHECK (priority >= 0 AND priority <= 3),
  CONSTRAINT valid_channels CHECK (
    channels <@ ARRAY['in_app', 'email', 'push', 'sms', 'whatsapp']
  )
);

-- Comentários
COMMENT ON TABLE notifications IS 'Notificações omnichannel para todos os sistemas';
COMMENT ON COLUMN notifications.channels IS 'Array de canais onde a notificação será enviada';
COMMENT ON COLUMN notifications.group_key IS 'Chave para agrupar notificações similares (ex: "compras:pedido:aprovacao")';
COMMENT ON COLUMN notifications.delivery_status IS 'Status de entrega por canal: {email: "sent", push: "failed", sms: "delivered"}';

-- Índices otimizados
CREATE INDEX idx_notif_user_created ON notifications(user_id, created_at DESC);
CREATE INDEX idx_notif_user_unread ON notifications(user_id, is_read) WHERE NOT is_read;
CREATE INDEX idx_notif_scheduled ON notifications(scheduled_for) WHERE scheduled_for IS NOT NULL AND scheduled_for > NOW();
CREATE INDEX idx_notif_group_key ON notifications(group_key, created_at DESC) WHERE group_key IS NOT NULL;
CREATE INDEX idx_notif_source ON notifications(source_system, source_entity_type, source_entity_id);
CREATE INDEX idx_notif_priority ON notifications(user_id, priority DESC, created_at DESC) WHERE NOT is_read;
CREATE INDEX idx_notif_expires ON notifications(expires_at) WHERE expires_at IS NOT NULL;

-- Índice GIN para busca em JSONB
CREATE INDEX idx_notif_metadata_gin ON notifications USING GIN (metadata);
CREATE INDEX idx_notif_delivery_gin ON notifications USING GIN (delivery_status);

-- =====================================================
-- RLS (Row Level Security)
-- =====================================================
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Usuários veem apenas suas próprias notificações
CREATE POLICY "Users view own notifications"
ON notifications FOR SELECT
USING (auth.uid() = user_id);

-- Usuários podem marcar suas notificações como lidas
CREATE POLICY "Users update own notifications"
ON notifications FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Usuários podem deletar suas próprias notificações
CREATE POLICY "Users delete own notifications"
ON notifications FOR DELETE
USING (auth.uid() = user_id);

-- Sistemas podem criar notificações (via service_role)
-- INSERT será feito via Edge Functions com service_role key

-- =====================================================
-- TRIGGERS
-- =====================================================

-- Atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_notifications_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_notifications_updated_at
BEFORE UPDATE ON notifications
FOR EACH ROW
EXECUTE FUNCTION update_notifications_updated_at();

-- Auto-marcar como lida quando read_at é definido
CREATE OR REPLACE FUNCTION auto_mark_notification_read()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.read_at IS NOT NULL AND NEW.read_at != OLD.read_at THEN
    NEW.is_read = true;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_auto_mark_read
BEFORE UPDATE ON notifications
FOR EACH ROW
WHEN (NEW.read_at IS DISTINCT FROM OLD.read_at)
EXECUTE FUNCTION auto_mark_notification_read();

-- =====================================================
-- FUNÇÕES AUXILIARES
-- =====================================================

-- Marcar notificação como lida
CREATE OR REPLACE FUNCTION mark_notification_read(p_notification_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE notifications
  SET 
    is_read = true,
    read_at = NOW(),
    updated_at = NOW()
  WHERE id = p_notification_id
    AND user_id = auth.uid()
    AND NOT is_read;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION mark_notification_read IS 'Marca uma notificação como lida pelo usuário atual';

-- Marcar todas as notificações como lidas
CREATE OR REPLACE FUNCTION mark_all_notifications_read()
RETURNS INT AS $$
DECLARE
  v_count INT;
BEGIN
  UPDATE notifications
  SET 
    is_read = true,
    read_at = NOW(),
    updated_at = NOW()
  WHERE user_id = auth.uid()
    AND NOT is_read;
  
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION mark_all_notifications_read IS 'Marca todas as notificações não lidas do usuário como lidas';

-- Contar notificações não lidas
CREATE OR REPLACE FUNCTION count_unread_notifications()
RETURNS INT AS $$
DECLARE
  v_count INT;
BEGIN
  SELECT COUNT(*)::INT INTO v_count
  FROM notifications
  WHERE user_id = auth.uid()
    AND NOT is_read
    AND (expires_at IS NULL OR expires_at > NOW());
  
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Deletar notificações expiradas (rodar via cron)
CREATE OR REPLACE FUNCTION delete_expired_notifications()
RETURNS INT AS $$
DECLARE
  v_count INT;
BEGIN
  DELETE FROM notifications
  WHERE expires_at IS NOT NULL
    AND expires_at < NOW();
  
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Buscar notificações agrupadas
CREATE OR REPLACE FUNCTION get_grouped_notifications(
  p_limit INT DEFAULT 50,
  p_include_read BOOLEAN DEFAULT false
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  message TEXT,
  type TEXT,
  category TEXT,
  source_system TEXT,
  is_read BOOLEAN,
  read_at TIMESTAMPTZ,
  action_url TEXT,
  action_label TEXT,
  priority INT,
  group_count INT,
  is_grouped BOOLEAN,
  created_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT ON (COALESCE(n.group_key, n.id::TEXT))
    n.id,
    CASE 
      WHEN n.is_grouped AND n.group_count > 1 
      THEN n.title || ' (' || n.group_count || ')'
      ELSE n.title
    END as title,
    n.message,
    n.type,
    n.category,
    n.source_system,
    n.is_read,
    n.read_at,
    n.action_url,
    n.action_label,
    n.priority,
    n.group_count,
    n.is_grouped,
    n.created_at
  FROM notifications n
  WHERE n.user_id = auth.uid()
    AND (p_include_read OR NOT n.is_read)
    AND (n.expires_at IS NULL OR n.expires_at > NOW())
  ORDER BY COALESCE(n.group_key, n.id::TEXT), n.created_at DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- VERIFICAÇÕES
-- =====================================================
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE tablename = 'notifications') THEN
    RAISE NOTICE '✅ Tabela notifications criada com sucesso';
  ELSE
    RAISE EXCEPTION '❌ Erro: Tabela notifications não foi criada';
  END IF;
  
  IF (SELECT relrowsecurity FROM pg_class WHERE relname = 'notifications') THEN
    RAISE NOTICE '✅ RLS habilitado em notifications';
  ELSE
    RAISE WARNING '⚠️  RLS NÃO está habilitado';
  END IF;
END $$;
