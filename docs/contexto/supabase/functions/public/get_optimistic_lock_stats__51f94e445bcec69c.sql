CREATE OR REPLACE FUNCTION public.get_optimistic_lock_stats(p_since timestamp with time zone, p_table text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_resultado jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'autenticacao obrigatoria' USING ERRCODE = '42501';
  END IF;

  WITH base AS (
    SELECT c.table_name, c.user_id, c.attempted_at
    FROM public.optimistic_lock_conflicts c
    WHERE c.attempted_at >= p_since
      AND (p_table IS NULL OR p_table = '' OR p_table = 'all' OR c.table_name = p_table)
  )
  SELECT jsonb_build_object(
    'total', (SELECT count(*) FROM base),
    'top_tables', coalesce((
      SELECT jsonb_agg(jsonb_build_object('table_name', t.table_name, 'count', t.qtd) ORDER BY t.qtd DESC, t.table_name)
      FROM (
        SELECT table_name, count(*) AS qtd FROM base GROUP BY table_name ORDER BY 2 DESC, 1 LIMIT 5
      ) t
    ), '[]'::jsonb),
    'top_users', coalesce((
      SELECT jsonb_agg(jsonb_build_object('user_id', u.user_id, 'count', u.qtd) ORDER BY u.qtd DESC, u.user_id)
      FROM (
        SELECT user_id, count(*) AS qtd FROM base WHERE user_id IS NOT NULL GROUP BY user_id ORDER BY 2 DESC, 1 LIMIT 5
      ) u
    ), '[]'::jsonb),
    'timeline', coalesce((
      SELECT jsonb_agg(jsonb_build_object('date', to_char(d.dia, 'YYYY-MM-DD'), 'count', d.qtd) ORDER BY d.dia)
      FROM (
        SELECT (attempted_at AT TIME ZONE 'UTC')::date AS dia, count(*) AS qtd FROM base GROUP BY 1
      ) d
    ), '[]'::jsonb)
  ) INTO v_resultado;

  RETURN v_resultado;
END;
$function$
