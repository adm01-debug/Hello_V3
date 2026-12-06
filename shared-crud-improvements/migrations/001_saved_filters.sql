-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- 💾 MIGRATION: Saved Filters
-- 
-- Funcionalidade: Tabela para armazenar filtros personalizados por usuário
-- Prioridade: P1 (CRÍTICA - 14 sistemas precisam)
-- Criado: 2026-01-02
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- Criar tabela saved_filters
CREATE TABLE IF NOT EXISTS saved_filters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL, -- ex: 'produtos', 'pedidos', 'colaboradores'
  name TEXT NOT NULL,
  filters JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraint: Nome único por usuário e tipo de entidade
  CONSTRAINT unique_filter_name_per_user UNIQUE (user_id, entity_type, name),
  
  -- Validações
  CONSTRAINT filters_not_empty CHECK (jsonb_typeof(filters) = 'object'),
  CONSTRAINT name_not_empty CHECK (char_length(trim(name)) > 0)
);

-- Comentários para documentação
COMMENT ON TABLE saved_filters IS 'Armazena filtros personalizados salvos pelos usuários';
COMMENT ON COLUMN saved_filters.entity_type IS 'Tipo de entidade (tabela/módulo) onde o filtro se aplica';
COMMENT ON COLUMN saved_filters.filters IS 'Estrutura JSON com os filtros aplicados';
COMMENT ON COLUMN saved_filters.is_default IS 'Se true, este filtro é carregado automaticamente';

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_saved_filters_user_entity 
  ON saved_filters(user_id, entity_type);

CREATE INDEX IF NOT EXISTS idx_saved_filters_default 
  ON saved_filters(user_id, entity_type, is_default) 
  WHERE is_default = true;

CREATE INDEX IF NOT EXISTS idx_saved_filters_created 
  ON saved_filters(created_at DESC);

-- Índice GIN para busca em JSONB
CREATE INDEX IF NOT EXISTS idx_saved_filters_filters_gin 
  ON saved_filters USING GIN (filters);

-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- RLS (Row Level Security)
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- Habilitar RLS
ALTER TABLE saved_filters ENABLE ROW LEVEL SECURITY;

-- Policy: Usuários podem ver apenas seus próprios filtros
CREATE POLICY "Users can view own filters"
ON saved_filters FOR SELECT
USING (auth.uid() = user_id);

-- Policy: Usuários podem inserir seus próprios filtros
CREATE POLICY "Users can insert own filters"
ON saved_filters FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Policy: Usuários podem atualizar seus próprios filtros
CREATE POLICY "Users can update own filters"
ON saved_filters FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Policy: Usuários podem deletar seus próprios filtros
CREATE POLICY "Users can delete own filters"
ON saved_filters FOR DELETE
USING (auth.uid() = user_id);

-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- TRIGGERS
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- Trigger para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_saved_filters_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_saved_filters_updated_at
BEFORE UPDATE ON saved_filters
FOR EACH ROW
EXECUTE FUNCTION update_saved_filters_updated_at();

-- Trigger para garantir apenas 1 filtro default por user+entity
CREATE OR REPLACE FUNCTION ensure_single_default_filter()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_default = true THEN
    -- Remove default de todos os outros filtros deste user+entity
    UPDATE saved_filters
    SET is_default = false
    WHERE user_id = NEW.user_id
      AND entity_type = NEW.entity_type
      AND id != NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_ensure_single_default
BEFORE INSERT OR UPDATE ON saved_filters
FOR EACH ROW
WHEN (NEW.is_default = true)
EXECUTE FUNCTION ensure_single_default_filter();

-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- FUNÇÕES AUXILIARES
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- Função para buscar filtro padrão de um usuário
CREATE OR REPLACE FUNCTION get_default_filter(
  p_user_id UUID,
  p_entity_type TEXT
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  filters JSONB,
  created_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sf.id,
    sf.name,
    sf.filters,
    sf.created_at
  FROM saved_filters sf
  WHERE sf.user_id = p_user_id
    AND sf.entity_type = p_entity_type
    AND sf.is_default = true
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Função para contar filtros de um usuário
CREATE OR REPLACE FUNCTION count_user_filters(
  p_user_id UUID,
  p_entity_type TEXT DEFAULT NULL
)
RETURNS INTEGER AS $$
DECLARE
  filter_count INTEGER;
BEGIN
  IF p_entity_type IS NULL THEN
    SELECT COUNT(*)::INTEGER INTO filter_count
    FROM saved_filters
    WHERE user_id = p_user_id;
  ELSE
    SELECT COUNT(*)::INTEGER INTO filter_count
    FROM saved_filters
    WHERE user_id = p_user_id
      AND entity_type = p_entity_type;
  END IF;
  
  RETURN filter_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- DADOS DE EXEMPLO (OPCIONAL - APENAS PARA TESTES)
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- Descomentar para inserir filtros de exemplo (apenas dev/staging)
/*
-- Exemplo: Filtro para produtos em estoque baixo
INSERT INTO saved_filters (user_id, entity_type, name, filters, is_default)
SELECT 
  auth.uid(),
  'produtos',
  'Estoque Baixo',
  jsonb_build_object(
    'estoque_atual', jsonb_build_object('lte', 10),
    'status', 'ativo'
  ),
  false
WHERE auth.uid() IS NOT NULL;

-- Exemplo: Filtro para pedidos pendentes
INSERT INTO saved_filters (user_id, entity_type, name, filters, is_default)
SELECT 
  auth.uid(),
  'pedidos',
  'Pendentes Hoje',
  jsonb_build_object(
    'status', 'pendente',
    'created_at', jsonb_build_object('gte', current_date)
  ),
  true
WHERE auth.uid() IS NOT NULL;
*/

-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- VERIFICAÇÃO E TESTES
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- Verificar se tabela foi criada
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE tablename = 'saved_filters') THEN
    RAISE NOTICE '✅ Tabela saved_filters criada com sucesso';
  ELSE
    RAISE EXCEPTION '❌ Erro: Tabela saved_filters não foi criada';
  END IF;
END $$;

-- Verificar RLS
DO $$
BEGIN
  IF (SELECT relrowsecurity FROM pg_class WHERE relname = 'saved_filters') THEN
    RAISE NOTICE '✅ RLS habilitado em saved_filters';
  ELSE
    RAISE WARNING '⚠️  RLS NÃO está habilitado em saved_filters';
  END IF;
END $$;

-- Verificar policies
DO $$
DECLARE
  policy_count INTEGER;
BEGIN
  SELECT COUNT(*)::INTEGER INTO policy_count
  FROM pg_policies
  WHERE tablename = 'saved_filters';
  
  IF policy_count >= 4 THEN
    RAISE NOTICE '✅ % policies criadas em saved_filters', policy_count;
  ELSE
    RAISE WARNING '⚠️  Apenas % policies encontradas (esperado: 4+)', policy_count;
  END IF;
END $$;
