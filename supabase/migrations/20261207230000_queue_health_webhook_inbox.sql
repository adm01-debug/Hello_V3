-- Etapa 232 (achados A-066, A-074): a fila de entrada de webhook entra no vigia.
--
-- Medido em 2026-12-07: `queue_health_rows()` devolvia 2 linhas
-- (`crm_sync_queue`, `notifications_nao_lidas`) e `webhook_inbox` - criada na
-- 20261129240000 e alimentada por todo webhook de terceiro - ficava fora. Um
-- webhook que o provedor entregou mas que travou em `received`/`queued`, ou que
-- falhou `attempts` vezes, nao gerava alerta: `crm_sync_queue` parecia saudavel
-- porque o trabalho nem chegou la.
--
-- Forma: mesma funcao, terceira linha. Nenhum cron novo - o
-- `cron-watchdog-hourly` ja chama `check_queue_health()`.
-- Idempotente: CREATE OR REPLACE.

CREATE OR REPLACE FUNCTION public.queue_health_rows()
RETURNS TABLE (
  fila text,
  pendentes bigint,
  falhas bigint,
  mais_antigo_horas numeric,
  tentativas_max integer,
  estado text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
#variable_conflict use_column
DECLARE
  v_pend bigint;
  v_falha bigint;
  v_idade numeric;
  v_max_att integer;
BEGIN
  -- crm_sync_queue: pending = aguardando envio; failed = esgotou tentativas.
  SELECT count(*) FILTER (WHERE status IN ('pending', 'processing')),
         count(*) FILTER (WHERE status = 'failed'),
         COALESCE(round(EXTRACT(EPOCH FROM (now() - min(created_at) FILTER (
           WHERE status IN ('pending', 'processing')))) / 3600.0, 1), 0),
         COALESCE(max(attempts), 0)
    INTO v_pend, v_falha, v_idade, v_max_att
    FROM public.crm_sync_queue;

  fila := 'crm_sync_queue';
  pendentes := v_pend;
  falhas := v_falha;
  mais_antigo_horas := v_idade;
  tentativas_max := v_max_att;
  estado := CASE
    WHEN v_falha > 50 THEN 'falhas_demais'
    WHEN v_pend > 100 THEN 'enchendo'
    WHEN v_idade > 1 THEN 'travada'
    ELSE 'ok' END;
  RETURN NEXT;

  -- notificacoes nao lidas por usuario: nao e fila de trabalho, mas o mesmo
  -- padrao (acumula calado). Limiar alto (500) para nao virar ruido.
  SELECT count(*), 0,
         COALESCE(round(EXTRACT(EPOCH FROM (now() - min(created_at))) / 3600.0, 1), 0),
         0
    INTO v_pend, v_falha, v_idade, v_max_att
    FROM public.notifications
   WHERE NOT COALESCE(is_read, false)
     AND NOT COALESCE(is_archived, false);

  fila := 'notifications_nao_lidas';
  pendentes := v_pend;
  falhas := 0;
  mais_antigo_horas := v_idade;
  tentativas_max := 0;
  estado := CASE WHEN v_pend > 500 THEN 'enchendo' ELSE 'ok' END;
  RETURN NEXT;

  -- webhook_inbox (etapa 232): entrada de webhook que nao virou trabalho. O
  -- check_cron_health nao olhava esta fila, e ela e o ponto onde um webhook
  -- recusado pelo provedor desaparece calado (purge-webhook-inbox so limpa
  -- depois de 30 dias, entao "enchendo" aqui e fila real parada).
  SELECT count(*) FILTER (WHERE status IN ('received', 'queued')),
         count(*) FILTER (WHERE status = 'failed'),
         COALESCE(round(EXTRACT(EPOCH FROM (now() - min(received_at) FILTER (
           WHERE status IN ('received', 'queued')))) / 3600.0, 1), 0),
         COALESCE(max(attempts), 0)
    INTO v_pend, v_falha, v_idade, v_max_att
    FROM public.webhook_inbox;

  fila := 'webhook_inbox';
  pendentes := v_pend;
  falhas := v_falha;
  mais_antigo_horas := v_idade;
  tentativas_max := v_max_att;
  estado := CASE
    WHEN v_falha > 50 THEN 'falhas_demais'
    WHEN v_pend > 100 THEN 'enchendo'
    WHEN v_idade > 1 THEN 'travada'
    ELSE 'ok' END;
  RETURN NEXT;
END;
$fn$;

COMMENT ON FUNCTION public.queue_health_rows() IS
  'Saude das filas internas (etapa 232, em 2026-12-07 inclui webhook_inbox): pendentes, falhas, idade do item mais antigo e tentativas. Consumida por check_cron_health.';

REVOKE ALL ON FUNCTION public.queue_health_rows() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.queue_health_rows() TO service_role;
