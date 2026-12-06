-- Medido em producao (2026-12-06): o CHECK de notifications.source_type recusa
-- 'voip_quality_alerts' (23514). O bridge de voip_quality_alerts (etapa 053)
-- grava esse valor, e em producao o INSERT inteiro do alerta era desfeito --
-- nenhum alerta de qualidade VoIP chegou ao usuario ate hoje
-- (select count(*) from public.voip_quality_alerts = 0).
--
-- A 20261205171000 tinha a correcao, mas ficou 4 dias fora do historico
-- (public.schema_migrations nao a registra). Se ela for aplicada depois, a lista
-- e identica, entao roda-la aqui e no-op. Mantem os 21 valores da etapa 232 e
-- acrescenta so 'voip_quality_alerts'.
DO $mig$
DECLARE
  v_validos text[] := ARRAY[
    'system', 'authentication', 'api_endpoint', 'consent_record',
    'password_reset_request', 'extension_bulk', 'webhook', 'voip_trunk',
    'integration', 'system_maintenance', 'agent_ranking', 'auto_coaching',
    'cadence', 'cron_health', 'idle_index_hotspot', 'optimistic_lock_hotspot',
    'queue_health', 'table_bloat_hotspot', 'suspicious_index_drop_activity',
    'voip_trunk_offline', 'webhook_failure_spike',
    'voip_quality_alerts'
  ];
  v_lista text;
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

  v_lista := (SELECT string_agg(quote_literal(v), ', ' ORDER BY v COLLATE "C")
                FROM unnest(v_validos) AS v);

  EXECUTE 'CREATE SCHEMA IF NOT EXISTS helpers';
  EXECUTE 'GRANT USAGE ON SCHEMA helpers TO anon, authenticated, service_role';
  EXECUTE format(
    'CREATE OR REPLACE FUNCTION helpers.notification_source_type_valido(valor text) '
    'RETURNS boolean LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $q$ '
    'SELECT valor IS NULL OR valor = ANY (ARRAY[%s]::text[]) $q$', v_lista);

  EXECUTE 'ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_source_type_check';
  EXECUTE 'ALTER TABLE public.notifications ADD CONSTRAINT notifications_source_type_check '
       || 'CHECK (helpers.notification_source_type_valido(source_type))';
END
$mig$;
