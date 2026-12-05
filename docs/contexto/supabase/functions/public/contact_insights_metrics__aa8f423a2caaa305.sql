CREATE OR REPLACE FUNCTION public.contact_insights_metrics(p_days integer DEFAULT 90)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH janela AS (
    SELECT least(greatest(coalesce(p_days, 90), 1), 730) AS dias
  ), base AS (
    SELECT i.created_at, i.contact_id, i.interaction_type
      FROM public.contact_interactions i, janela j
     WHERE i.created_at >= (now() - make_interval(days => j.dias))
  )
  SELECT jsonb_build_object(
    'total_interactions', (SELECT count(*) FROM base),
    'distinct_contacts', (SELECT count(DISTINCT contact_id) FROM base),
    'window_days', (SELECT dias FROM janela),
    'trend', coalesce((
      SELECT jsonb_agg(jsonb_build_object('date', dia, 'count', qtd) ORDER BY dia)
        FROM (
          SELECT (created_at AT TIME ZONE 'UTC')::date AS dia, count(*) AS qtd
            FROM base
           GROUP BY 1
        ) t
    ), '[]'::jsonb),
    'by_type', coalesce((
      SELECT jsonb_object_agg(tipo, qtd)
        FROM (
          SELECT coalesce(interaction_type, 'outro') AS tipo, count(*) AS qtd
            FROM base
           GROUP BY 1
        ) t
    ), '{}'::jsonb)
  );
$function$
