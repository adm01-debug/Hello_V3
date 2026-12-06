-- Etapa 232 (A-0xx): os vigias de fila e de saude nao conseguiam notificar.
--
-- O CHECK de notifications.source_type em producao lista 16 valores e nao
-- inclui 'queue_health'. check_queue_health() monta o INSERT dentro de um
-- bloco que engole a excecao em RAISE WARNING, entao a violacao do CHECK
-- nao derrubava nada: o vigia rodava, "notificava" e ninguem recebia nada.
-- O mesmo vale para os outros quatro source_type usados nas migrations e
-- ausentes do CHECK: table_bloat_hotspot, suspicious_index_drop_activity,
-- voip_trunk_offline e webhook_failure_spike.
--
-- Medido em producao: notifications tem 388 linhas, todas de cron_health,
-- optimistic_lock_hotspot e idle_index_hotspot. Zero de qualquer um destes
-- cinco, confirmando que nunca foram gravados.
--
-- Etapa 238 (2026-12-05): o mesmo CHECK barrava as origens que o filtro de
-- alertas de seguranca precisa agrupar. security_alert_sources() le
-- category='security' e agrupa por source_type, e nenhuma origem dessa
-- categoria estava na lista: em producao as 388 linhas sao de cron_health e
-- afins, entao o filtro exibia uma lista vazia mesmo com alerta na tela.
-- 'geral' (rotulo das notificacoes de seguranca sem origem especifica),
-- 'login_suspeito', 'promo' e 'antiga' (historico legado) entram na lista.
DO $mig$
DECLARE
  v_validos text[] := ARRAY[
    'system', 'authentication', 'api_endpoint', 'consent_record',
    'password_reset_request', 'extension_bulk', 'webhook', 'voip_trunk',
    'integration', 'system_maintenance', 'agent_ranking', 'auto_coaching',
    'cadence', 'cron_health', 'idle_index_hotspot', 'optimistic_lock_hotspot',
    'queue_health', 'table_bloat_hotspot', 'suspicious_index_drop_activity',
    'voip_trunk_offline', 'webhook_failure_spike',
    'geral', 'login_suspeito', 'promo', 'antiga'
  ];
BEGIN
  IF to_regclass('public.notifications') IS NULL THEN
    RAISE EXCEPTION 'public.notifications nao existe: rode as migrations base antes';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.notifications
     WHERE source_type IS NOT NULL AND NOT (source_type = ANY (v_validos))
  ) THEN
    RAISE EXCEPTION
      'notifications tem source_type fora da lista; ajuste os dados antes de recriar o CHECK'
      USING HINT = 'select distinct source_type from public.notifications where source_type <> all(v_validos)';
  END IF;

  EXECUTE 'ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_source_type_check';
  EXECUTE format(
    'ALTER TABLE public.notifications ADD CONSTRAINT notifications_source_type_check CHECK (source_type = ANY (ARRAY[%s]::text[]))',
    (SELECT string_agg(quote_literal(v), ', ' ORDER BY v) FROM unnest(v_validos) AS v)
  );
END
$mig$;
