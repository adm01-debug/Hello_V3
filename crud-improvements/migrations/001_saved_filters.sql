-- Migration: Saved Filters
-- Permite que usuários salvem filtros customizados para qualquer entidade
-- Suporta filtro padrão por entidade

-- Tabela principal
CREATE TABLE IF NOT EXISTS saved_filters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL, -- ex: 'produtos', 'pedidos', 'colaboradores', 'lancamentos'
  name TEXT NOT NULL,
  description TEXT,
  filters JSONB NOT NULL, -- Estrutura do filtro em JSON
  is_default BOOLEAN DEFAULT false,
  is_public BOOLEAN DEFAULT false, -- Permite compartilhar filtro com outros usuários
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_filter_name_per_user UNIQUE (user_id, entity_type, name),
  CONSTRAINT valid_filter_name CHECK (char_length(name) >= 3 AND char_length(name) <= 100)
);

-- Índices para performance
CREATE INDEX idx_saved_filters_user ON saved_filters(user_id);
CREATE INDEX idx_saved_filters_entity ON saved_filters(entity_type);
CREATE INDEX idx_saved_filters_default ON saved_filters(user_id, entity_type, is_default) WHERE is_default = true;
CREATE INDEX idx_saved_filters_public ON saved_filters(entity_type, is_public) WHERE is_public = true;

-- Trigger para atualizar updated_at
CREATE OR REPLACE FUNCTION update_saved_filters_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER saved_filters_updated_at
BEFORE UPDATE ON saved_filters
FOR EACH ROW
EXECUTE FUNCTION update_saved_filters_updated_at();

-- RLS (Row Level Security)
ALTER TABLE saved_filters ENABLE ROW LEVEL SECURITY;

-- Policy: Usuários podem ver seus próprios filtros
CREATE POLICY "Users can view own filters"
ON saved_filters FOR SELECT
USING (auth.uid() = user_id);

-- Policy: Usuários podem ver filtros públicos
CREATE POLICY "Users can view public filters"
ON saved_filters FOR SELECT
USING (is_public = true);

-- Policy: Usuários podem criar seus filtros
CREATE POLICY "Users can create own filters"
ON saved_filters FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Policy: Usuários podem atualizar seus filtros
CREATE POLICY "Users can update own filters"
ON saved_filters FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Policy: Usuários podem deletar seus filtros
CREATE POLICY "Users can delete own filters"
ON saved_filters FOR DELETE
USING (auth.uid() = user_id);

-- Função para garantir apenas 1 filtro padrão por entidade por usuário
CREATE OR REPLACE FUNCTION ensure_single_default_filter()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_default = true THEN
    -- Remove default de outros filtros da mesma entidade do mesmo usuário
    UPDATE saved_filters
    SET is_default = false
    WHERE user_id = NEW.user_id
      AND entity_type = NEW.entity_type
      AND id != NEW.id
      AND is_default = true;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER ensure_single_default
BEFORE INSERT OR UPDATE ON saved_filters
FOR EACH ROW
WHEN (NEW.is_default = true)
EXECUTE FUNCTION ensure_single_default_filter();

-- Tabela para estatísticas de uso (opcional, para analytics)
CREATE TABLE IF NOT EXISTS saved_filters_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filter_id UUID NOT NULL REFERENCES saved_filters(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  used_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_filter_usage_filter ON saved_filters_usage(filter_id);
CREATE INDEX idx_filter_usage_date ON saved_filters_usage(used_at DESC);

-- RLS para usage
ALTER TABLE saved_filters_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own usage"
ON saved_filters_usage FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own usage"
ON saved_filters_usage FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- View para filtros mais usados
CREATE OR REPLACE VIEW saved_filters_popular AS
SELECT 
  sf.id,
  sf.name,
  sf.entity_type,
  sf.is_public,
  COUNT(sfu.id) as usage_count,
  COUNT(DISTINCT sfu.user_id) as unique_users
FROM saved_filters sf
LEFT JOIN saved_filters_usage sfu ON sf.id = sfu.filter_id
WHERE sf.is_public = true
GROUP BY sf.id, sf.name, sf.entity_type, sf.is_public
ORDER BY usage_count DESC;

-- Comentários para documentação
COMMENT ON TABLE saved_filters IS 'Armazena filtros salvos pelos usuários para diferentes entidades do sistema';
COMMENT ON COLUMN saved_filters.entity_type IS 'Tipo da entidade (tabela) que o filtro se aplica';
COMMENT ON COLUMN saved_filters.filters IS 'Objeto JSON contendo a estrutura do filtro';
COMMENT ON COLUMN saved_filters.is_default IS 'Se true, este filtro é carregado automaticamente ao acessar a entidade';
COMMENT ON COLUMN saved_filters.is_public IS 'Se true, outros usuários podem ver e usar este filtro';
