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
];
