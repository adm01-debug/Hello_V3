-- Etapa 232 — sonda do vigia das filas.
-- Prova, contra o banco real:
--   1. queue_health_rows() devolve uma linha por fila (3: crm_sync_queue,
--      notifications_nao_lidas, webhook_inbox) e sempre com estado valido;
--   2. fila com item antigo sai como 'travada' e acima de 100 como 'enchendo';
--   3. check_queue_health() notifica admin e respeita o debounce de 6h;
--   4. o job horario existe e chama os dois vigias;
--   5. a funcao nao e executavel por anon/authenticated.

\set ON_ERROR_STOP on
BEGIN;

DO $etapa232$
DECLARE
  v_estado text;
  v_filas integer;
  v_antes integer;
  v_depois integer;
  v_problema jsonb;
  v_cmd text;
  v_lixo uuid;
  v_admin uuid;
  v_webhook_no_vigia boolean;
BEGIN
  -- (5) permissoes
  IF has_function_privilege('anon', 'public.queue_health_rows()', 'EXECUTE') THEN
    RAISE EXCEPTION 'ETAPA_232: anon executa queue_health_rows';
  END IF;
  IF has_function_privilege('authenticated', 'public.check_queue_health()', 'EXECUTE') THEN
    RAISE EXCEPTION 'ETAPA_232: authenticated executa check_queue_health';
  END IF;

  -- (1) uma linha por fila, estado valido
  SELECT count(*) INTO v_filas FROM public.queue_health_rows();
  IF v_filas < 2 THEN
    RAISE EXCEPTION 'ETAPA_232: esperava ao menos 2 filas, veio %', v_filas;
  END IF;
  -- A terceira fila (webhook_inbox) depende da 20261207230000. Enquanto ela nao
  -- estiver no ledger, a sonda avisa e pula o bloco - senao a suite de RLS fica
  -- vermelha por uma migration que ainda aguarda autorizacao para ser aplicada.
  -- Duas pistas, para nao perder cobertura: o ledger pode nao receber a linha
  -- (banco virgem do CI aplica o SQL sem registrar) e o contrario tambem ocorre.
  SELECT EXISTS (
    SELECT 1 FROM public.queue_health_rows() q WHERE q.fila = 'webhook_inbox'
  ) INTO v_webhook_no_vigia;
  -- O banco descartavel do CI aplica o SQL das migrations sem manter o ledger
  -- (public.schema_migrations nem existe la), entao a pista do ledger so pode ser
  -- consultada em SQL dinamico: referencia direta derruba o parse do arquivo.
  IF NOT v_webhook_no_vigia AND to_regclass('public.schema_migrations') IS NOT NULL THEN
    EXECUTE 'SELECT EXISTS (SELECT 1 FROM public.schema_migrations WHERE version = ''20261207230000'')'
      INTO v_webhook_no_vigia;
  END IF;
  IF v_webhook_no_vigia THEN
    SELECT count(*) INTO v_filas FROM public.queue_health_rows() q
     WHERE q.fila IN ('crm_sync_queue', 'notifications_nao_lidas', 'webhook_inbox');
    IF v_filas <> 3 THEN
      RAISE EXCEPTION 'ETAPA_232: fila esperada ausente no vigia (% de 3)', v_filas;
    END IF;
  ELSE
    RAISE NOTICE 'ETAPA_232: 20261207230000 pendente - assercoes de webhook_inbox puladas';
  END IF;
  SELECT q.estado INTO v_estado FROM public.queue_health_rows() q
   WHERE q.estado NOT IN ('ok', 'enchendo', 'travada', 'falhas_demais') LIMIT 1;
  IF v_estado IS NOT NULL THEN
    RAISE EXCEPTION 'ETAPA_232: estado invalido %', v_estado;
  END IF;

  -- (1b) o vigia so notifica admin: garante um admin no proprio teste,
  -- senao o gate depende de o ambiente ja ter alguem com esse papel.
  SELECT ur.user_id INTO v_admin FROM public.user_roles ur
   WHERE ur.role = 'admin' AND COALESCE(ur.is_active, true) LIMIT 1;
  IF v_admin IS NULL THEN
    SELECT p.id INTO v_admin FROM public.user_profiles p LIMIT 1;
    IF v_admin IS NULL THEN
      INSERT INTO auth.users (id, email, email_confirmed_at)
      VALUES (gen_random_uuid(), 'sonda232_' || replace(gen_random_uuid()::text, '-', '') || '@teste.local', now())
      RETURNING id INTO v_admin;
    END IF;
    INSERT INTO public.user_roles (user_id, role, is_active)
    VALUES (v_admin, 'admin', true)
    ON CONFLICT DO NOTHING;
  END IF;

  -- (2) injeta um item velho: a fila tem de acusar 'travada'
  INSERT INTO public.crm_sync_queue (action, payload, status, created_at)
  VALUES ('sonda_232', '{}'::jsonb, 'pending', now() - interval '3 hours')
  RETURNING id INTO v_lixo;

  SELECT q.estado INTO v_estado FROM public.queue_health_rows() q
   WHERE q.fila = 'crm_sync_queue';
  IF v_estado <> 'travada' THEN
    RAISE EXCEPTION 'ETAPA_232: item de 3h deveria dar travada, deu %', v_estado;
  END IF;

  -- acima de 100 pendentes: 'enchendo'
  INSERT INTO public.crm_sync_queue (action, payload, status)
  SELECT 'sonda_232', '{}'::jsonb, 'pending' FROM generate_series(1, 101);
  UPDATE public.crm_sync_queue SET created_at = now() - interval '5 minutes'
   WHERE action = 'sonda_232' AND id <> v_lixo;

  SELECT q.estado, q.pendentes INTO v_estado, v_antes FROM public.queue_health_rows() q
   WHERE q.fila = 'crm_sync_queue';
  IF v_estado <> 'enchendo' THEN
    RAISE EXCEPTION 'ETAPA_232: 102 pendentes deveria dar enchendo, deu % (%)', v_estado, v_antes;
  END IF;

  -- fila de entrada de webhook: item parado tambem vira 'travada'
  IF v_webhook_no_vigia THEN
    INSERT INTO public.webhook_inbox (provider, event_id, event_type, payload, status, received_at)
    VALUES ('sonda_232', 'sonda-232-travada', 'sonda', '{}'::jsonb, 'received',
            now() - interval '3 hours');
    SELECT q.estado INTO v_estado FROM public.queue_health_rows() q WHERE q.fila = 'webhook_inbox';
    IF v_estado <> 'travada' THEN
      RAISE EXCEPTION 'ETAPA_232: webhook_inbox com item de 3h deveria dar travada, deu %', v_estado;
    END IF;
    DELETE FROM public.webhook_inbox WHERE provider = 'sonda_232';
  END IF;

  -- (3) notifica admin uma vez e cala na segunda chamada
  -- O contador de check_queue_health() e global: soma cada insert de qualquer
  -- fila com problema. Contar so crm_sync_queue fazia a sonda divergir assim
  -- que outra fila da producao entrava em estado ruim.
  SELECT count(*) INTO v_antes FROM public.notifications
   WHERE source_type = 'queue_health';

  v_problema := public.check_queue_health();

  SELECT count(*) INTO v_depois FROM public.notifications
   WHERE source_type = 'queue_health';
  IF v_depois <= v_antes THEN
    RAISE EXCEPTION 'ETAPA_232: fila travada nao gerou notificacao (antes=%, depois=%)', v_antes, v_depois;
  END IF;
  IF (v_problema->>'notificacoes_criadas')::int <> (v_depois - v_antes) THEN
    RAISE EXCEPTION 'ETAPA_232: contador divergente % vs %', v_problema, v_depois - v_antes;
  END IF;

  v_antes := v_depois;
  PERFORM public.check_queue_health();
  SELECT count(*) INTO v_depois FROM public.notifications
   WHERE source_type = 'queue_health';
  IF v_depois <> v_antes THEN
    RAISE EXCEPTION 'ETAPA_232: debounce falhou, % -> %', v_antes, v_depois;
  END IF;

  -- (4) o job horario existe e chama os dois vigias
  SELECT j.command INTO v_cmd FROM cron.job j WHERE j.jobname = 'cron-watchdog-hourly';
  IF v_cmd IS NULL THEN
    RAISE EXCEPTION 'ETAPA_232: job cron-watchdog-hourly nao existe';
  END IF;
  IF v_cmd NOT LIKE '%check_cron_health%' OR v_cmd NOT LIKE '%check_queue_health%' THEN
    RAISE EXCEPTION 'ETAPA_232: job nao chama os dois vigias: %', v_cmd;
  END IF;

  RAISE NOTICE 'ETAPA_232 OK: filas=%, estado=% , notificadas=%, debounce ok, job ok',
    v_filas, v_estado, v_antes;

  -- limpeza
  DELETE FROM public.crm_sync_queue WHERE action = 'sonda_232';
  DELETE FROM public.notifications WHERE source_type = 'queue_health' AND source_id = 'crm_sync_queue';
END;
$etapa232$;

ROLLBACK;