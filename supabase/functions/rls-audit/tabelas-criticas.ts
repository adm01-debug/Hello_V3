// Tabelas que a auditoria de RLS de /admin/security-audit precisa cobrir.
// Fica em modulo proprio para o teste conseguir validar a lista sem executar
// `serve()` do index.ts. Curada a mao: entrou incompleta uma vez e a auditoria
// reportava "tudo verde" sem ter olhado para kb_articles (unica tabela com
// coluna vector: guarda embeddings e o texto integral dos artigos).
export const TABELAS_CRITICAS = [
  "call_control_audit_logs",
  "call_sessions",
  "call_recordings",
  "kb_articles",
  "voip_trunks",
  // Espelho do DP: guarda nome, cargo, departamento e status de pessoa real,
  // copiados de outro projeto. A policy e o grant existem na migration
  // 20261206210000_espelho_colaboradores_dp.sql, mas a auditoria nunca olhou
  // para eles — entrou aqui em 2026-12-17.
  "rh_colaboradores_espelho",
  "rh_colaboradores_espelho_estado",
];
