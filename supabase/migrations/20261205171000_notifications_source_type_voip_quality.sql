-- Etapa 053 (banco descartavel): o bridge de voip_quality_alerts violava o CHECK
-- de notifications.source_type.
--
-- bridge_voip_alert_to_notification() grava source_type = 'voip_quality_alerts',
-- valor ausente da lista recriada na etapa 232. Em producao o alerta 'poor' ja
-- caia em "violates check constraint "notifications_source_type_check"" e
-- nenhuma notificacao era entregue; o INSERT inteiro do alerta era desfeito.
-- Medido: notifications nao tem uma linha sequer com esse source_type, e a
-- suite (etapa_238_agregacoes_admin_rls_test) reprovava ao inserir um alerta.
--
-- Mantem a lista da etapa 232 e apenas acrescenta o valor que o bridge usa.
--
-- Medido em producao (2026-12-06): `geral`, `login_suspeito`, `promo` e `antiga`
-- NAO estao no CHECK real -- o banco recusa os quatro com 23514. Eles existiam
-- so no teste da etapa 238, que os insere; o teste passou a usar valores que o
-- banco aceita, porque recriar o CHECK com eles aqui faria o banco virgem aceitar
-- o que producao recusa.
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

  -- A regra fica numa funcao IMMUTABLE (schema helpers) e o CHECK so a chama.
  -- O Supabase reescreve o predicado enrolado, e comparar contra isso ficava
  -- ilegivel; assim a lista tem um lugar so e a mensagem de erro e explicita.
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
