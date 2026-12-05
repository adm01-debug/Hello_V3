-- Etapa 241: os paineis (executivo, supervisor, metricas de fila) recortam a
-- call_sessions por created_at, e nenhum dos 7 indices da tabela tinha essa
-- coluna como primeira. Medido em base descartavel de 200 mil linhas: a consulta
-- do painel executivo passa de seq/status-created para Index Scan em created_at.
CREATE INDEX IF NOT EXISTS idx_call_sessions_created_at ON public.call_sessions (created_at DESC);
