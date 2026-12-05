-- Sonda da etapa 083 (A-066, A-080): a fila de sincronizacao do CRM tem quem a
-- consuma? Ate esta etapa tinha edge processadora e nenhum agendador -- o item
-- enfileirado ficava em 'pending' para sempre.
--
-- Tolerante: antes da migration o job nao existe e o teste so avisa; depois
-- dele, o job e o segredo do Vault passam a ser obrigatorios e o gate falha.
DO $gate$
DECLARE v_job int; v_segredo int; v_fn int;
BEGIN
  IF to_regclass('public.crm_sync_queue') IS NULL THEN
    RAISE NOTICE 'PULADO: public.crm_sync_queue ausente';
    RETURN;
  END IF;

  SELECT count(*) INTO v_job FROM cron.job WHERE jobname = 'crm-sync-queue';
  SELECT count(*) INTO v_segredo FROM vault.secrets WHERE name = 'crm_sync_cron_token';
  SELECT count(*) INTO v_fn FROM pg_proc
   WHERE proname = 'token_cron_valido' AND pronamespace = 'public'::regnamespace;

  IF v_job = 0 AND v_segredo = 0 AND v_fn = 0 THEN
    RAISE NOTICE 'PULADO: cron crm-sync-queue ainda nao agendado (migration 20261128110000)';
    RETURN;
  END IF;

  ASSERT v_job = 1, 'cron crm-sync-queue deveria existir exatamente uma vez';
  ASSERT v_segredo = 1, 'segredo crm_sync_cron_token ausente no Vault: o job morreria em 401';
  ASSERT v_fn = 1, 'funcao public.token_cron_valido(text,text) ausente';

  -- A fila nao pode acumular item velho sem tentativa nova: se ha 'pending'
  -- com next_retry_at no passado, o consumo nao esta rodando.
  ASSERT NOT EXISTS (
    SELECT 1 FROM public.crm_sync_queue
     WHERE status = 'pending' AND next_retry_at < now() - interval '15 minutes'
  ), 'crm_sync_queue tem item pendente ha mais de 15 min: o cron nao esta consumindo';
END
$gate$;
