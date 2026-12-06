-- Etapa 243 — indices trigram para as buscas por substring que existem no codigo.
--
-- Versao renumerada: estava como 20261204060000 na PR #570 (ver a 242).
-- Medido em producao em 2026-12-05: os tres indices e a extensao pg_trgm JA
-- existem, criados por fora; este arquivo passa a ser o registro deles no
-- repositorio, para um ambiente novo nascer igual.
--
-- Levantamento: `grep -rn "\.ilike(" src/ supabase/functions/` → 4 chamadas, todas `ILIKE '%termo%'`,
-- que sem trigram varre a tabela inteira:
--   • src/pages/roles/RoleAuditTrail.tsx:127  → audit_logs.user_email  (filtro de auditoria, aplicado
--     junto de resource_type IN (...) + created_at >= janela);
--   • src/hooks/useClientErrors.ts:67         → client_errors.route   (tela /admin/client-errors,
--     combinada com o recorte "só os não resolvidos");
--   • supabase/functions/email-inbound/index.ts:123 → conversations.subject (threading de e-mail).
-- `useMeetingSummary.ts:192` (meeting_summaries.summary) fica de fora DE PROPÓSITO: o resumo é texto
-- longo que cresce a cada chamada, e o índice trigram dobraria o armazenamento dessa coluna sem que a
-- busca seja o caminho quente da tela (o padrão lá é a lista dos 50 mais recentes).
-- call_sessions (caller_name/caller_phone/agent_name) e contacts já têm trigram
-- (20260522143147_ddedbdf5, 20261125120000): não são tocados.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Audit_Logs cresce a cada ação do sistema; o filtro por e-mail é sobre `user_email` sozinho.
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_email_trgm
  ON public.audit_logs USING gin (user_email gin_trgm_ops);

-- Client_errors: busca por trecho da rota, nas telas de erro do navegador.
CREATE INDEX IF NOT EXISTS idx_client_errors_route_trgm
  ON public.client_errors USING gin (route gin_trgm_ops);

-- Conversations: threading de e-mail por subject normalizado (Re:/Fwd: removidos).
CREATE INDEX IF NOT EXISTS idx_conversations_subject_trgm
  ON public.conversations USING gin (subject gin_trgm_ops);