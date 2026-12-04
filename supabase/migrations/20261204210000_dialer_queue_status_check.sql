-- Etapa 148 (A-125): o status da fila do discador era texto livre.
--
-- O discador escreve em laco; um erro de grafia em 'completed'/'dialing' para a campanha
-- silenciosamente (o item nunca sai da fila ou nunca conta como concluido).
--
-- Conjunto consolidado do que o produto realmente escreve:
--   pending   -> api.ts:59 (insert), usePredictiveDialer:184/298 (devolve a fila), retentativa (no_answer/busy/callback)
--   dialing   -> RPC claim_next_dialer_contact (etapa 079)
--   completed -> usePredictiveDialer:318 (desfecho gravado)
--   skipped   -> api.ts:118 (etapa 036: bloqueio de compliance antes de discar)
--   failed    -> edge / retentativas
--
-- `result` NAO ganha CHECK de proposito: ele guarda o desfecho livre do operador e, na etapa 036,
-- `result = 'compliance: <motivo>'`. Um CHECK aqui quebraria o registro do motivo do bloqueio.
--
-- Efeito colateral necessario: `dialer_campaigns` ganha o CHECK do seu proprio status, porque o
-- trigger abaixo passa a copiar o status da fila para a campanha -- sem o CHECK da campanha, a
-- copia poderia gravar valor fora do dominio dela.

BEGIN;

-- 1. Normalizacao (medido: 0 linhas fora do conjunto nas duas tabelas).
UPDATE public.dialer_queue
   SET status = 'pending'
 WHERE status IS NULL
    OR status NOT IN ('pending','dialing','completed','skipped','failed');

UPDATE public.dialer_campaigns
   SET status = 'paused'
 WHERE status IS NULL
    OR status NOT IN ('pending','active','paused','completed');

-- 2. CHECKs.
ALTER TABLE public.dialer_queue
  DROP CONSTRAINT IF EXISTS dialer_queue_status_check;
ALTER TABLE public.dialer_queue
  ADD CONSTRAINT dialer_queue_status_check
  CHECK (status IN ('pending','dialing','completed','skipped','failed'));

ALTER TABLE public.dialer_campaigns
  DROP CONSTRAINT IF EXISTS dialer_campaigns_status_check;
ALTER TABLE public.dialer_campaigns
  ADD CONSTRAINT dialer_campaigns_status_check
  CHECK (status IN ('pending','active','paused','completed'));

-- 3. Significado documentado, para quem for mexer no discador depois.
COMMENT ON COLUMN public.dialer_queue.status IS
  'pending = na fila (inclui retentativa agendada em next_attempt_at); dialing = reivindicado pelo RPC claim_next_dialer_contact; completed = desfecho gravado em result; skipped = bloqueado antes de discar (compliance/DNC, motivo em result); failed = erro definitivo. Etapa 148.';
COMMENT ON COLUMN public.dialer_queue.result IS
  'Desfecho da ultima tentativa: answered|no_answer|busy|voicemail|wrong_number|callback, ou "compliance: <motivo>" quando o item foi pulado antes de discar (etapa 036). Texto livre de proposito.';
COMMENT ON COLUMN public.dialer_campaigns.status IS
  'pending = criada sem iniciar; active = discando; paused = parada pelo operador; completed = encerrada. Etapa 148.';

-- 4. A campanha acompanha o status da fila -- sem isso o CHECK da campanha (item 2) poderia
--    recusar a copia, e a atualizacao do item da fila falharia em cascata.
CREATE OR REPLACE FUNCTION public.dialer_queue_espelha_campanha()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  v_status_campanha text;
BEGIN
  v_status_campanha := CASE NEW.status
    WHEN 'pending'   THEN 'active'
    WHEN 'dialing'   THEN 'active'
    WHEN 'skipped'   THEN 'active'
    WHEN 'failed'    THEN 'active'
    WHEN 'completed' THEN 'completed'
    ELSE NULL
  END;

  -- So mexe na campanha quando ela esta sendo discada: campanha pausada pelo operador continua pausada.
  UPDATE public.dialer_campaigns
     SET status = v_status_campanha,
         updated_at = now()
   WHERE id = NEW.campaign_id
     AND v_status_campanha IS NOT NULL
     AND status IN ('active','pending','completed');

  RETURN NEW;
END;
$fn$;

-- WHEN com OLD so existe em UPDATE: por isso duas triggers no lugar de uma com INSERT OR UPDATE.
DROP TRIGGER IF EXISTS dialer_queue_espelha_campanha_ins ON public.dialer_queue;
CREATE TRIGGER dialer_queue_espelha_campanha_ins
  AFTER INSERT ON public.dialer_queue
  FOR EACH ROW
  EXECUTE FUNCTION public.dialer_queue_espelha_campanha();

DROP TRIGGER IF EXISTS dialer_queue_espelha_campanha_upd ON public.dialer_queue;
CREATE TRIGGER dialer_queue_espelha_campanha_upd
  AFTER UPDATE OF status ON public.dialer_queue
  FOR EACH ROW
  WHEN (NEW.status IS DISTINCT FROM OLD.status)
  EXECUTE FUNCTION public.dialer_queue_espelha_campanha();

REVOKE ALL ON FUNCTION public.dialer_queue_espelha_campanha() FROM PUBLIC;

COMMIT;
