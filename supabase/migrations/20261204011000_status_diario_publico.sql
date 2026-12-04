-- Etapa 240 (A-102): a pagina publica /status trazia ate 20.000 linhas de cada
-- tabela e agrupava por dia no navegador, a cada visita e a cada 5 minutos.
-- Estas duas RPCs fazem o GROUP BY no banco e devolvem no maximo 90 linhas,
-- uma por dia. SECURITY DEFINER porque a pagina e anonima e as tabelas de
-- origem nao tem leitura para anon; o retorno e so contagem agregada.

CREATE OR REPLACE FUNCTION public.status_trunk_daily(p_days integer DEFAULT 90)
RETURNS TABLE (dia date, ok bigint, total bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (h.checked_at AT TIME ZONE 'UTC')::date AS dia,
         count(*) FILTER (WHERE h.reachable) AS ok,
         count(*) AS total
    FROM public.voip_trunk_health_checks h
   WHERE h.checked_at >= (now() - make_interval(days => least(greatest(coalesce(p_days, 90), 1), 365)))
   GROUP BY 1
   ORDER BY 1;
$$;

REVOKE ALL ON FUNCTION public.status_trunk_daily(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.status_trunk_daily(integer) TO anon, authenticated;

-- webhook_flush_metrics guarda lote e nao mensagem: cada linha vale `sent`
-- sucessos e `failed` falhas. A soma por dia reproduz exatamente o que a
-- pagina fazia em JavaScript (empurrava `sent` copias saudaveis e `failed`
-- copias falhas para o mesmo dia).
CREATE OR REPLACE FUNCTION public.status_webhook_daily(p_days integer DEFAULT 90)
RETURNS TABLE (dia date, ok bigint, total bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (m.created_at AT TIME ZONE 'UTC')::date AS dia,
         coalesce(sum(greatest(m.sent, 0)), 0)::bigint AS ok,
         (coalesce(sum(greatest(m.sent, 0)), 0) + coalesce(sum(greatest(m.failed, 0)), 0))::bigint AS total
    FROM public.webhook_flush_metrics m
   WHERE m.created_at >= (now() - make_interval(days => least(greatest(coalesce(p_days, 90), 1), 365)))
   GROUP BY 1
   ORDER BY 1;
$$;

REVOKE ALL ON FUNCTION public.status_webhook_daily(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.status_webhook_daily(integer) TO anon, authenticated;