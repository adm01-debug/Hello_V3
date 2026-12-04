CREATE OR REPLACE FUNCTION public.get_contact_interaction_metrics(p_days integer DEFAULT 90)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_desde timestamptz := now() - make_interval(days => greatest(coalesce(p_days, 90), 1));
  v_resultado jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'autenticacao obrigatoria' USING ERRCODE = '42501';
  END IF;

  SELECT jsonb_build_object(
    'window_days', greatest(coalesce(p_days, 90), 1),
    'total', (SELECT count(*) FROM public.contact_interactions WHERE created_at >= v_desde),
    'distinct_contacts', (SELECT count(DISTINCT contact_id) FROM public.contact_interactions WHERE created_at >= v_desde),
    'por_tipo', coalesce((
      SELECT jsonb_object_agg(t.interaction_type, t.qtd)
      FROM (
        SELECT coalesce(interaction_type, 'desconhecido') AS interaction_type, count(*) AS qtd
        FROM public.contact_interactions
        WHERE created_at >= v_desde
        GROUP BY 1
      ) t
    ), '{}'::jsonb),
    'por_dia', coalesce((
      SELECT jsonb_agg(jsonb_build_object('date', to_char(d.dia, 'YYYY-MM-DD'), 'count', d.qtd) ORDER BY d.dia)
      FROM (
        SELECT date_trunc('day', created_at AT TIME ZONE 'UTC')::date AS dia, count(*) AS qtd
        FROM public.contact_interactions
        WHERE created_at >= v_desde
        GROUP BY 1
      ) d
    ), '[]'::jsonb),
    'sentimento', coalesce((
      SELECT jsonb_object_agg(coalesce(s.sentiment, 'desconhecido'), s.qtd)
      FROM (
        SELECT sentiment, count(*) AS qtd
        FROM public.contact_interactions
        WHERE created_at >= v_desde
        GROUP BY 1
      ) s
    ), '{}'::jsonb)
  ) INTO v_resultado;

  RETURN v_resultado;
END;
$function$
