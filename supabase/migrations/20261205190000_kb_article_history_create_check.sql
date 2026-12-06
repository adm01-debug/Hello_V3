-- O gatilho public.handle_kb_article_history() grava change_type = 'create' no
-- INSERT do artigo (20260507221454, linhas 37-45), mas o CHECK da tabela so
-- aceitava 'update', 'status_change' e 'publish'. Resultado: criar um artigo pelo
-- editor derrubava com "violates check constraint
-- kb_article_history_change_type_check" -- o gate da etapa 142A
-- (supabase/tests/kb_article_history_rls_test.sql, teste 8/8) reprovava.
--
-- A lista passa a bater com o que o gatilho realmente grava. Idempotente: derruba
-- e recria o mesmo nome de constraint.
ALTER TABLE public.kb_article_history
  DROP CONSTRAINT IF EXISTS kb_article_history_change_type_check;

ALTER TABLE public.kb_article_history
  ADD CONSTRAINT kb_article_history_change_type_check
  CHECK (change_type IN ('create', 'update', 'status_change', 'publish'));
