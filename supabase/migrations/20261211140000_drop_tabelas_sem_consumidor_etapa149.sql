-- Etapa 149 (A-124) — Remoção das tabelas sem consumidor em código ou UI
-- Autorizado pelo dono em 2026-12-11
-- Medição pré-remoção (2026-12-05): todas as três com 0 linhas e 0 referências em src/ e supabase/functions/
--
-- password_reset_tokens: estrutura paralela morta — o fluxo real é password_reset_requests
--   + edges request-password-reset / approve-password-reset + PasswordResetApproval.tsx
-- email_verification_tokens: paralela morta — a verificação de e-mail é Supabase Auth (GoTrue)
--   lida via auth.users.email_confirmed_at em VerifyEmail.tsx
-- queue_skill_requirements: só aparecia em types.ts gerado; a tela /skills usa skills/agent_skills

DROP TABLE IF EXISTS public.password_reset_tokens CASCADE;
DROP TABLE IF EXISTS public.email_verification_tokens CASCADE;
DROP TABLE IF EXISTS public.queue_skill_requirements CASCADE;