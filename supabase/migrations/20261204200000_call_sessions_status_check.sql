-- Etapa 147 (A-126): o status de call_sessions era texto livre.
--
-- Conjunto consolidado a partir do que o produto realmente le e escreve:
--   active/ringing/on_hold  -> src/hooks/useQueueMetrics.ts (CHAMADA_EM_CURSO), useActiveCallsRealtime
--   completed               -> useCallSession, useSupervisorPanel, global-load-test
--   abandoned/missed        -> useSupervisorPanel (taxa de abandono, etapa 104)
--   failed                  -> fim anormal (sem atendimento apos ring)
--
-- conversations ja tem o CHECK (open/pending/resolved/closed/snoozed) desde a criacao;
-- aqui so a coluna que faltava. Um erro de grafia aqui vira metrica errada semanas depois.
--
-- call_sessions e a tabela mais escrita do produto: a normalizacao vem ANTES do CHECK e so
-- toca valor que nao esta no conjunto (hoje: zero linhas).

BEGIN;

UPDATE public.call_sessions
   SET status = 'completed'
 WHERE status IS NOT NULL
   AND status NOT IN ('active','ringing','on_hold','completed','abandoned','missed','failed');

ALTER TABLE public.call_sessions
  DROP CONSTRAINT IF EXISTS call_sessions_status_check;

ALTER TABLE public.call_sessions
  ADD CONSTRAINT call_sessions_status_check
  CHECK (status IN ('active','ringing','on_hold','completed','abandoned','missed','failed'));

-- status e nullable com default 'active': NULL continua aceito (chamada antiga sem status).
COMMENT ON COLUMN public.call_sessions.status IS
  'Ciclo da chamada: active|ringing|on_hold|completed|abandoned|missed|failed (etapa 147).';

COMMIT;
