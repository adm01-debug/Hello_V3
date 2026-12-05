-- Etapa 239 (A-102): useContactInsights baixava `select('*')` de
-- contact_interactions inteira (sem janela e sem limite) e calculava o painel
-- no navegador. A tabela cresce todo mes; o painel piora e, ao passar do teto
-- de linhas do PostgREST, passa a mostrar dado truncado sem avisar.
-- Esta RPC devolve so os agregados: total do periodo, serie diaria, contatos
-- distintos e a distribuicao por tipo. SECURITY DEFINER porque a agregacao
-- deve sair igual para qualquer usuario do painel; o retorno e so contagem.

CREATE OR REPLACE FUNCTION public.contact_insights_metrics(p_days integer DEFAULT 90)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;

REVOKE ALL ON FUNCTION public.contact_insights_metrics(integer) FROM PUBLIC;
-- O Supabase concede EXECUTE a anon/authenticated por ALTER DEFAULT PRIVILEGES
-- em toda funcao nova; revogar de PUBLIC sozinho nao fecha a porta.
REVOKE ALL ON FUNCTION public.contact_insights_metrics(integer) FROM anon;
GRANT EXECUTE ON FUNCTION public.contact_insights_metrics(integer) TO authenticated, service_role;