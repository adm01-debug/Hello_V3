-- Etapa 226 (achado A-073): o webhook-handler validava e descartava o evento.
--
-- Antes: `supabase/functions/webhook-handler/index.ts:71-77` conferia o HMAC (a parte
-- boa, reusada pelas etapas 013/014), validava o payload, fazia `console.log` e
-- devolvia `success: true`. O provedor recebia 200 e o evento desaparecia.
--
-- Agora: o evento e gravado numa tabela de entrada ANTES do 200, com chave de
-- idempotencia (provider + event_id), e o enfileiramento para o CRM sai da mesma
-- transacao. Reenvio do mesmo evento nao cria linha nova.
--
-- RLS restritiva desde a criacao: o payload e conteudo de cliente. Ninguem alem de
-- service_role le ou escreve. Retencao: 30 dias (a purga roda na mesma funcao de
-- retencao dos logs).

CREATE TABLE IF NOT EXISTS public.webhook_inbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  event_id text NOT NULL,
  event_type text NOT NULL,
  payload jsonb NOT NULL,
  status text NOT NULL DEFAULT 'received',
  attempts integer NOT NULL DEFAULT 0,
  last_error text,
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT webhook_inbox_status_check
    CHECK (status IN ('received', 'queued', 'processed', 'failed', 'ignored')),
  CONSTRAINT webhook_inbox_provider_event_unique UNIQUE (provider, event_id)
);

COMMENT ON TABLE public.webhook_inbox IS
  'Entrada dos webhooks externos (etapa 226). Chave de idempotencia (provider, event_id): o mesmo evento reenviado nao cria linha nova. Payload de cliente — apenas service_role acessa.';
COMMENT ON COLUMN public.webhook_inbox.event_id IS
  'Id do evento no provedor de origem. Junto com provider forma a chave de idempotencia.';

CREATE INDEX IF NOT EXISTS idx_webhook_inbox_status_received
  ON public.webhook_inbox (status, received_at)
  WHERE status IN ('received', 'failed');

CREATE INDEX IF NOT EXISTS idx_webhook_inbox_received_at
  ON public.webhook_inbox (received_at);

ALTER TABLE public.webhook_inbox ENABLE ROW LEVEL SECURITY;

-- Nenhuma policy para anon/authenticated: RLS habilitada e sem policy = negado.
-- Revoga os grants que o Supabase da por padrao, senao a tabela fica legivel
-- pela chave anonima mesmo com RLS.
REVOKE ALL ON TABLE public.webhook_inbox FROM anon, authenticated;
GRANT ALL ON TABLE public.webhook_inbox TO service_role;

-- updated_at
CREATE OR REPLACE FUNCTION public.webhook_inbox_touch()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $fn$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS webhook_inbox_touch ON public.webhook_inbox;
CREATE TRIGGER webhook_inbox_touch
  BEFORE UPDATE ON public.webhook_inbox
  FOR EACH ROW EXECUTE FUNCTION public.webhook_inbox_touch();

-- Recepcao idempotente: grava o evento e, na primeira vez, enfileira a sincronizacao
-- do CRM. Devolve created=false quando o evento ja existia — o handler responde 200
-- nos dois casos (reenvio nao e erro).
CREATE OR REPLACE FUNCTION public.webhook_inbox_receive(
  p_provider text,
  p_event_id text,
  p_event_type text,
  p_payload jsonb,
  p_crm_action text DEFAULT NULL
)
RETURNS TABLE (inbox_id uuid, created boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
#variable_conflict use_column
DECLARE
  v_id uuid;
  v_created boolean := false;
BEGIN
  IF p_provider IS NULL OR length(trim(p_provider)) = 0 THEN
    RAISE EXCEPTION 'webhook_inbox_receive: provider obrigatorio';
  END IF;
  IF p_event_id IS NULL OR length(trim(p_event_id)) = 0 THEN
    RAISE EXCEPTION 'webhook_inbox_receive: event_id obrigatorio (chave de idempotencia)';
  END IF;

  INSERT INTO public.webhook_inbox (provider, event_id, event_type, payload)
  VALUES (p_provider, p_event_id, p_event_type, COALESCE(p_payload, '{}'::jsonb))
  ON CONFLICT (provider, event_id) DO NOTHING
  RETURNING id INTO v_id;

  IF v_id IS NULL THEN
    SELECT i.id INTO v_id FROM public.webhook_inbox i
     WHERE i.provider = p_provider AND i.event_id = p_event_id;
    RETURN QUERY SELECT v_id, false;
    RETURN;
  END IF;

  v_created := true;

  IF p_crm_action IS NOT NULL THEN
    INSERT INTO public.crm_sync_queue (action, payload, status)
    VALUES (
      p_crm_action,
      jsonb_build_object('event_id', p_event_id, 'event_type', p_event_type, 'data', p_payload),
      'pending'
    );
    UPDATE public.webhook_inbox SET status = 'queued' WHERE id = v_id;
  ELSE
    UPDATE public.webhook_inbox SET status = 'ignored' WHERE id = v_id;
  END IF;

  RETURN QUERY SELECT v_id, v_created;
END;
$fn$;

COMMENT ON FUNCTION public.webhook_inbox_receive(text, text, text, jsonb, text) IS
  'Recebe um evento de webhook de forma idempotente (etapa 226). created=false no reenvio. Com p_crm_action, enfileira em crm_sync_queue na mesma transacao.';

REVOKE ALL ON FUNCTION public.webhook_inbox_receive(text, text, text, jsonb, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.webhook_inbox_receive(text, text, text, jsonb, text) TO service_role;

-- Retencao: payload de cliente nao pode ficar para sempre (etapa 255 depende disto).
CREATE OR REPLACE FUNCTION public.purge_webhook_inbox(p_dias integer DEFAULT 30)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  v_removidas integer;
BEGIN
  IF p_dias < 1 THEN
    RAISE EXCEPTION 'purge_webhook_inbox: retencao minima de 1 dia (recebido %)', p_dias;
  END IF;

  -- Nunca apaga o que ainda nao foi processado; isso esconderia falha.
  DELETE FROM public.webhook_inbox
   WHERE received_at < now() - make_interval(days => p_dias)
     AND status IN ('processed', 'ignored', 'failed');
  GET DIAGNOSTICS v_removidas = ROW_COUNT;
  RETURN v_removidas;
END;
$fn$;

REVOKE ALL ON FUNCTION public.purge_webhook_inbox(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.purge_webhook_inbox(integer) TO service_role;

-- Purga diaria as 04:20 (fora da janela dos outros jobs).
SELECT cron.unschedule('purge-webhook-inbox')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'purge-webhook-inbox');

SELECT cron.schedule(
  'purge-webhook-inbox',
  '20 4 * * *',
  $$ SELECT public.purge_webhook_inbox(30); $$
);