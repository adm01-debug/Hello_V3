CREATE OR REPLACE FUNCTION helpers.notification_source_type_valido(valor text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'helpers', 'public', 'pg_temp'
AS $function$ SELECT valor IS NULL OR valor = ANY (ARRAY['agent_ranking', 'api_endpoint', 'authentication', 'auto_coaching', 'cadence', 'consent_record', 'cron_health', 'extension_bulk', 'idle_index_hotspot', 'integration', 'optimistic_lock_hotspot', 'password_reset_request', 'queue_health', 'suspicious_index_drop_activity', 'system', 'system_maintenance', 'table_bloat_hotspot', 'voip_quality_alerts', 'voip_trunk', 'voip_trunk_offline', 'webhook', 'webhook_failure_spike']::text[]) $function$
