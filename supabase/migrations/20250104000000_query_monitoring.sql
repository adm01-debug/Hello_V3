-- pg_stat_statements e uma view da extensao: o Postgres recusa indice nela
-- ("cannot create index on relation"). O monitoramento continua funcionando
-- pelas consultas abaixo; nao ha indice possivel aqui.
-- CREATE INDEX idx_queries_duration ON pg_stat_statements(mean_time DESC);
-- CREATE INDEX idx_queries_calls ON pg_stat_statements(calls DESC);

CREATE OR REPLACE VIEW slow_queries AS
SELECT
  query,
  calls,
  -- PG13+ renomeou total_time para total_exec_time
  total_exec_time / 1000 AS total_seconds,
  mean_exec_time / 1000 AS avg_seconds,
  max_exec_time / 1000 AS max_seconds
FROM pg_stat_statements
WHERE mean_exec_time > 100
ORDER BY mean_exec_time DESC
LIMIT 50;
