CREATE OR REPLACE FUNCTION public.call_patterns_by_contact(p_contact_ids uuid[], p_per_contact integer DEFAULT 500, p_timezone text DEFAULT 'America/Sao_Paulo'::text)
 RETURNS TABLE(contact_id uuid, hour_bucket integer, day_bucket integer, attempts bigint, answered bigint, last_attempt_at timestamp with time zone, last_answered_at timestamp with time zone, avg_answered_seconds numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH ranked AS (
    SELECT
      s.contact_id,
      s.started_at,
      s.duration_seconds,
      s.status,
      row_number() OVER (PARTITION BY s.contact_id ORDER BY s.started_at DESC) AS rn
    FROM public.call_sessions s
    WHERE s.contact_id = ANY (p_contact_ids)
      AND s.started_at IS NOT NULL
  ),
  windowed AS (
    SELECT
      r.contact_id,
      r.started_at,
      r.duration_seconds,
      (r.duration_seconds > 5 AND coalesce(r.status, '') <> 'failed') AS is_answered,
      extract(hour FROM (r.started_at AT TIME ZONE p_timezone))::integer AS hour_bucket,
      extract(dow FROM (r.started_at AT TIME ZONE p_timezone))::integer AS day_bucket
    FROM ranked r
    WHERE r.rn <= greatest(coalesce(p_per_contact, 500), 1)
  )
  SELECT
    w.contact_id,
    w.hour_bucket,
    w.day_bucket,
    count(*) AS attempts,
    count(*) FILTER (WHERE w.is_answered) AS answered,
    max(w.started_at) AS last_attempt_at,
    max(w.started_at) FILTER (WHERE w.is_answered) AS last_answered_at,
    round(avg(w.duration_seconds) FILTER (WHERE w.is_answered), 2) AS avg_answered_seconds
  FROM windowed w
  GROUP BY w.contact_id, w.hour_bucket, w.day_bucket;
$function$
