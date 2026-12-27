-- Etapa 226 — sonda da entrada de webhooks.
-- Prova contra o banco real:
--   1. o mesmo evento reenviado nao cria linha nova (chave provider+event_id);
--   2. o primeiro recebimento enfileira no CRM e marca 'queued';
--   3. tipo sem mapeamento e guardado e marcado 'ignored' (nao se perde);
--   4. anon/authenticated nao leem nem escrevem (RLS + grants);
--   5. a purga nunca apaga o que ainda nao foi processado e, depois da 20261227020000, recusa tudo.

\set ON_ERROR_STOP on
BEGIN;

DO $etapa226$
DECLARE
  v_primeiro record;
  v_segundo  record;
  v_linhas   integer;
  v_fila     integer;
  v_status   text;
  v_antes    integer;
  v_apagadas integer;
  v_id       uuid;
BEGIN
  -- (4) permissao antes de tudo: se anon le, o resto nem importa
  IF has_table_privilege('anon', 'public.webhook_inbox', 'SELECT') THEN
    RAISE EXCEPTION 'ETAPA_226: anon le a entrada de webhooks';
  END IF;
  IF has_table_privilege('authenticated', 'public.webhook_inbox', 'SELECT') THEN
    RAISE EXCEPTION 'ETAPA_226: authenticated le a entrada de webhooks';
  END IF;
  IF has_function_privilege('authenticated', 'public.webhook_inbox_receive(text,text,text,jsonb,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'ETAPA_226: authenticated chama a recepcao de webhooks';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
                  WHERE n.nspname = 'public' AND c.relname = 'webhook_inbox' AND c.relrowsecurity) THEN
    RAISE EXCEPTION 'ETAPA_226: RLS desligada na webhook_inbox';
  END IF;

  -- (1) primeira entrega
  SELECT * INTO v_primeiro FROM public.webhook_inbox_receive(
    'sonda226', 'evt-001', 'contact.created', '{"nome":"Fulano"}'::jsonb, 'crm_sync_contact');
  IF NOT v_primeiro.created THEN
    RAISE EXCEPTION 'ETAPA_226: primeira entrega veio como duplicada';
  END IF;

  -- (1) reenvio identico
  SELECT * INTO v_segundo FROM public.webhook_inbox_receive(
    'sonda226', 'evt-001', 'contact.created', '{"nome":"Fulano"}'::jsonb, 'crm_sync_contact');
  IF v_segundo.created THEN
    RAISE EXCEPTION 'ETAPA_226: reenvio criou linha nova (idempotencia quebrada)';
  END IF;
  IF v_segundo.inbox_id <> v_primeiro.inbox_id THEN
    RAISE EXCEPTION 'ETAPA_226: reenvio devolveu outro inbox_id (% vs %)',
      v_segundo.inbox_id, v_primeiro.inbox_id;
  END IF;

  SELECT count(*) INTO v_linhas FROM public.webhook_inbox
   WHERE provider = 'sonda226' AND event_id = 'evt-001';
  IF v_linhas <> 1 THEN
    RAISE EXCEPTION 'ETAPA_226: esperava 1 linha para o evento, achei %', v_linhas;
  END IF;

  -- (2) enfileirou no CRM uma unica vez
  SELECT count(*) INTO v_fila FROM public.crm_sync_queue
   WHERE action = 'crm_sync_contact'
     AND payload->>'event_id' = 'evt-001';
  IF v_fila <> 1 THEN
    RAISE EXCEPTION 'ETAPA_226: esperava 1 item na fila do CRM, achei %', v_fila;
  END IF;

  SELECT status INTO v_status FROM public.webhook_inbox WHERE id = v_primeiro.inbox_id;
  IF v_status <> 'queued' THEN
    RAISE EXCEPTION 'ETAPA_226: evento enfileirado deveria estar queued, esta %', v_status;
  END IF;

  -- (3) tipo sem mapeamento nao se perde
  SELECT * INTO v_primeiro FROM public.webhook_inbox_receive(
    'sonda226', 'evt-002', 'ping.sem.mapa', '{}'::jsonb, NULL);
  SELECT status INTO v_status FROM public.webhook_inbox WHERE id = v_primeiro.inbox_id;
  IF v_status <> 'ignored' THEN
    RAISE EXCEPTION 'ETAPA_226: evento sem mapeamento deveria ficar ignored, ficou %', v_status;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.webhook_inbox WHERE id = v_primeiro.inbox_id) THEN
    RAISE EXCEPTION 'ETAPA_226: evento sem mapeamento foi descartado (deveria ser guardado)';
  END IF;

  -- (5) retencao: antigo e processado sai; antigo e nao processado fica
  INSERT INTO public.webhook_inbox (provider, event_id, event_type, payload, status, received_at)
  VALUES ('sonda226', 'evt-velho-processado', 'x', '{}'::jsonb, 'processed', now() - interval '40 days'),
         ('sonda226', 'evt-velho-recebido', 'x', '{}'::jsonb, 'received', now() - interval '40 days');

  BEGIN
    v_apagadas := public.purge_webhook_inbox(30);
    IF v_apagadas < 1 THEN
      RAISE EXCEPTION 'ETAPA_226: purga nao apagou o evento antigo ja processado';
    END IF;
  EXCEPTION WHEN feature_not_supported THEN
    IF NOT EXISTS (SELECT 1 FROM public.webhook_inbox
                    WHERE provider = 'sonda226' AND event_id = 'evt-velho-processado') THEN
      RAISE EXCEPTION 'ETAPA_226: purga recusou mas o evento sumiu';
    END IF;
  END;
  IF NOT EXISTS (SELECT 1 FROM public.webhook_inbox
                  WHERE provider = 'sonda226' AND event_id = 'evt-velho-recebido') THEN
    RAISE EXCEPTION 'ETAPA_226: purga apagou evento ainda nao processado (esconde falha)';
  END IF;

  -- job diario registrado
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'purge-webhook-inbox') THEN
    RAISE EXCEPTION 'ETAPA_226: job purge-webhook-inbox nao esta agendado';
  END IF;

  RAISE NOTICE 'ETAPA_226 OK: idempotencia, enfileiramento, ignored guardado, RLS e retencao';

  DELETE FROM public.crm_sync_queue WHERE payload->>'event_id' IN ('evt-001', 'evt-002');
  DELETE FROM public.webhook_inbox WHERE provider = 'sonda226';
END;
$etapa226$;

ROLLBACK;