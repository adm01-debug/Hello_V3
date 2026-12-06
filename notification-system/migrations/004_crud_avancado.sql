-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- 🔧 MIGRATION: CRUD Avançado - Notificações
-- Features: Soft Delete, Filtros Salvos, Audit Log
-- Data: 2026-01-02
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- =====================================================
-- 1. SOFT DELETE
-- =====================================================

-- Adicionar campo deleted_at
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- Índice para soft delete
CREATE INDEX IF NOT EXISTS idx_notif_deleted_at 
ON notifications(deleted_at) 
WHERE deleted_at IS NOT NULL;

-- Atualizar RLS para filtrar deleted
DROP POLICY IF EXISTS "Users view own notifications" ON notifications;
CREATE POLICY "Users view own notifications"
ON notifications FOR SELECT
USING (
  auth.uid() = user_id 
  AND deleted_at IS NULL
);

-- Função para soft delete
CREATE OR REPLACE FUNCTION soft_delete_notification(p_notification_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE notifications
  SET 
    deleted_at = NOW(),
    updated_at = NOW()
  WHERE id = p_notification_id
    AND user_id = auth.uid()
    AND deleted_at IS NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION soft_delete_notification IS 'Soft delete de uma notificação';

-- Função para restore
CREATE OR REPLACE FUNCTION restore_notification(p_notification_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE notifications
  SET 
    deleted_at = NULL,
    updated_at = NOW()
  WHERE id = p_notification_id
    AND user_id = auth.uid()
    AND deleted_at IS NOT NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION restore_notification IS 'Restaura uma notificação soft deleted';

-- Função para bulk soft delete
CREATE OR REPLACE FUNCTION bulk_soft_delete_notifications(p_notification_ids UUID[])
RETURNS INT AS $$
DECLARE
  v_count INT;
BEGIN
  UPDATE notifications
  SET 
    deleted_at = NOW(),
    updated_at = NOW()
  WHERE id = ANY(p_notification_ids)
    AND user_id = auth.uid()
    AND deleted_at IS NULL;
  
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Função para hard delete (permanente) de registros soft deleted há > 30 dias
CREATE OR REPLACE FUNCTION cleanup_soft_deleted_notifications()
RETURNS INT AS $$
DECLARE
  v_count INT;
BEGIN
  DELETE FROM notifications
  WHERE deleted_at IS NOT NULL
    AND deleted_at < NOW() - INTERVAL '30 days';
  
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 2. FILTROS SALVOS
-- =====================================================

-- Tabela de filtros salvos
CREATE TABLE IF NOT EXISTS saved_notification_filters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Filtro
  name TEXT NOT NULL,
  description TEXT,
  
  -- Configuração do filtro (JSON)
  filter_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  /*
  Exemplo de filter_config:
  {
    "search": "aprovação",
    "types": ["urgent", "warning"],
    "systems": ["finance", "compras"],
    "priorities": [2, 3],
    "is_read": false,
    "date_range": {
      "from": "2024-01-01",
      "to": "2024-12-31"
    },
    "sort_by": "created_at",
    "sort_order": "desc"
  }
  */
  
  -- Configurações
  is_default BOOLEAN DEFAULT false, -- Filtro padrão ao abrir
  is_shared BOOLEAN DEFAULT false, -- Compartilhado com equipe (futuro)
  
  -- Uso
  usage_count INT DEFAULT 0,
  last_used_at TIMESTAMPTZ,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices
CREATE INDEX idx_saved_filters_user ON saved_notification_filters(user_id, created_at DESC);
CREATE INDEX idx_saved_filters_default ON saved_notification_filters(user_id, is_default) WHERE is_default = true;

-- RLS
ALTER TABLE saved_notification_filters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own filters"
ON saved_notification_filters FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Trigger updated_at
CREATE TRIGGER trigger_saved_filters_updated_at
BEFORE UPDATE ON saved_notification_filters
FOR EACH ROW
EXECUTE FUNCTION update_notifications_updated_at();

-- Apenas 1 filtro padrão por usuário
CREATE OR REPLACE FUNCTION ensure_single_default_filter()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_default = true THEN
    -- Desmarcar outros filtros padrão do mesmo usuário
    UPDATE saved_notification_filters
    SET is_default = false
    WHERE user_id = NEW.user_id
      AND id != NEW.id
      AND is_default = true;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_single_default_filter
BEFORE INSERT OR UPDATE ON saved_notification_filters
FOR EACH ROW
WHEN (NEW.is_default = true)
EXECUTE FUNCTION ensure_single_default_filter();

-- =====================================================
-- 3. AUDIT LOG (HISTÓRICO COMPLETO)
-- =====================================================

-- Tabela de audit log
CREATE TABLE IF NOT EXISTS notification_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Registro afetado
  notification_id UUID REFERENCES notifications(id) ON DELETE SET NULL,
  
  -- Operação
  operation TEXT NOT NULL, -- 'INSERT', 'UPDATE', 'DELETE', 'RESTORE', 'MARK_READ', 'MARK_UNREAD'
  
  -- Dados
  old_data JSONB,
  new_data JSONB,
  changed_fields TEXT[], -- Array de campos que mudaram
  
  -- Contexto
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ip_address INET,
  user_agent TEXT,
  
  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb,
  
  -- Timestamp
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices
CREATE INDEX idx_audit_notification ON notification_audit_log(notification_id, created_at DESC);
CREATE INDEX idx_audit_user ON notification_audit_log(user_id, created_at DESC);
CREATE INDEX idx_audit_operation ON notification_audit_log(operation, created_at DESC);
CREATE INDEX idx_audit_created ON notification_audit_log(created_at DESC);

-- RLS
ALTER TABLE notification_audit_log ENABLE ROW LEVEL SECURITY;

-- Usuários veem audit de suas próprias notificações
CREATE POLICY "Users view own audit logs"
ON notification_audit_log FOR SELECT
USING (
  user_id = auth.uid() OR
  notification_id IN (
    SELECT id FROM notifications WHERE user_id = auth.uid()
  )
);

-- Sistemas gravam audit (via service_role)

-- Trigger automático para audit log
CREATE OR REPLACE FUNCTION log_notification_changes()
RETURNS TRIGGER AS $$
DECLARE
  v_changed_fields TEXT[];
  v_old_data JSONB;
  v_new_data JSONB;
BEGIN
  -- Identificar campos que mudaram
  IF TG_OP = 'UPDATE' THEN
    v_changed_fields := ARRAY(
      SELECT key FROM jsonb_each(to_jsonb(NEW))
      WHERE to_jsonb(NEW)->>key IS DISTINCT FROM to_jsonb(OLD)->>key
    );
    v_old_data := to_jsonb(OLD);
    v_new_data := to_jsonb(NEW);
  ELSIF TG_OP = 'INSERT' THEN
    v_new_data := to_jsonb(NEW);
  ELSIF TG_OP = 'DELETE' THEN
    v_old_data := to_jsonb(OLD);
  END IF;

  -- Inserir no audit log
  INSERT INTO notification_audit_log (
    notification_id,
    operation,
    old_data,
    new_data,
    changed_fields,
    user_id
  ) VALUES (
    COALESCE(NEW.id, OLD.id),
    TG_OP,
    v_old_data,
    v_new_data,
    v_changed_fields,
    auth.uid()
  );

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Aplicar trigger
CREATE TRIGGER trigger_notification_audit
AFTER INSERT OR UPDATE OR DELETE ON notifications
FOR EACH ROW
EXECUTE FUNCTION log_notification_changes();

COMMENT ON TABLE notification_audit_log IS 'Log completo de todas as operações em notificações';

-- =====================================================
-- 4. FUNÇÃO DE BUSCA FULLTEXT
-- =====================================================

-- Função de busca avançada
CREATE OR REPLACE FUNCTION search_notifications(
  p_search_term TEXT DEFAULT NULL,
  p_types TEXT[] DEFAULT NULL,
  p_categories TEXT[] DEFAULT NULL,
  p_source_systems TEXT[] DEFAULT NULL,
  p_priorities INT[] DEFAULT NULL,
  p_is_read BOOLEAN DEFAULT NULL,
  p_date_from TIMESTAMPTZ DEFAULT NULL,
  p_date_to TIMESTAMPTZ DEFAULT NULL,
  p_sort_by TEXT DEFAULT 'created_at',
  p_sort_order TEXT DEFAULT 'desc',
  p_limit INT DEFAULT 50,
  p_offset INT DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  user_id UUID,
  title TEXT,
  message TEXT,
  type TEXT,
  category TEXT,
  source_system TEXT,
  is_read BOOLEAN,
  read_at TIMESTAMPTZ,
  priority INT,
  group_count INT,
  created_at TIMESTAMPTZ,
  total_count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  WITH filtered_notifications AS (
    SELECT 
      n.*,
      COUNT(*) OVER() as total_count
    FROM notifications n
    WHERE n.user_id = auth.uid()
      AND n.deleted_at IS NULL
      -- Busca fulltext
      AND (
        p_search_term IS NULL OR
        n.title ILIKE '%' || p_search_term || '%' OR
        n.message ILIKE '%' || p_search_term || '%' OR
        n.source_system ILIKE '%' || p_search_term || '%' OR
        n.category ILIKE '%' || p_search_term || '%'
      )
      -- Filtro por tipo
      AND (p_types IS NULL OR n.type = ANY(p_types))
      -- Filtro por categoria
      AND (p_categories IS NULL OR n.category = ANY(p_categories))
      -- Filtro por sistema
      AND (p_source_systems IS NULL OR n.source_system = ANY(p_source_systems))
      -- Filtro por prioridade
      AND (p_priorities IS NULL OR n.priority = ANY(p_priorities))
      -- Filtro por leitura
      AND (p_is_read IS NULL OR n.is_read = p_is_read)
      -- Filtro por data
      AND (p_date_from IS NULL OR n.created_at >= p_date_from)
      AND (p_date_to IS NULL OR n.created_at <= p_date_to)
    ORDER BY
      CASE WHEN p_sort_by = 'created_at' AND p_sort_order = 'desc' THEN n.created_at END DESC,
      CASE WHEN p_sort_by = 'created_at' AND p_sort_order = 'asc' THEN n.created_at END ASC,
      CASE WHEN p_sort_by = 'priority' AND p_sort_order = 'desc' THEN n.priority END DESC,
      CASE WHEN p_sort_by = 'priority' AND p_sort_order = 'asc' THEN n.priority END ASC,
      CASE WHEN p_sort_by = 'title' AND p_sort_order = 'desc' THEN n.title END DESC,
      CASE WHEN p_sort_by = 'title' AND p_sort_order = 'asc' THEN n.title END ASC,
      n.created_at DESC -- fallback
    LIMIT p_limit
    OFFSET p_offset
  )
  SELECT 
    fn.id,
    fn.user_id,
    fn.title,
    fn.message,
    fn.type,
    fn.category,
    fn.source_system,
    fn.is_read,
    fn.read_at,
    fn.priority,
    fn.group_count,
    fn.created_at,
    fn.total_count
  FROM filtered_notifications fn;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION search_notifications IS 'Busca avançada com múltiplos filtros e ordenação';

-- =====================================================
-- VERIFICAÇÕES FINAIS
-- =====================================================
DO $$
BEGIN
  -- Soft delete
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'notifications' AND column_name = 'deleted_at') THEN
    RAISE NOTICE '✅ Campo deleted_at adicionado';
  END IF;
  
  -- Filtros salvos
  IF EXISTS (SELECT FROM pg_tables WHERE tablename = 'saved_notification_filters') THEN
    RAISE NOTICE '✅ Tabela saved_notification_filters criada';
  END IF;
  
  -- Audit log
  IF EXISTS (SELECT FROM pg_tables WHERE tablename = 'notification_audit_log') THEN
    RAISE NOTICE '✅ Tabela notification_audit_log criada';
  END IF;
  
  -- Funções
  IF EXISTS (SELECT FROM pg_proc WHERE proname = 'search_notifications') THEN
    RAISE NOTICE '✅ Função search_notifications criada';
  END IF;
  
  RAISE NOTICE '🎉 Migration CRUD Avançado concluída com sucesso!';
END $$;
