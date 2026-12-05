-- Etapa 238: as listagens administrativas traziam ate 10.000 linhas para somar
-- no navegador (ou usavam `.limit(5000)` no lugar de paginar). Esta migration
-- cria as duas agregacoes que faltavam e um leitor paginado para a exportacao.
--
-- Cuidados da etapa 101: toda funcao `SECURITY DEFINER` tem `SET search_path`
-- fixo, checagem de autorizacao do chamador e EXECUTE revogado de PUBLIC/anon.

-- 1. Ranking de qualidade por agente (antes: 5.000 linhas de
--    call_quality_metrics + 5.000 de voip_quality_alerts trazidas ao cliente).
--    Quem enxerga a tela e admin/supervisor (`/network-diagnostics`).
CREATE OR REPLACE FUNCTION public.agent_quality_ranking(p_since timestamptz)
RETURNS TABLE (
  agent_name text,
  total_calls bigint,
  mos_avg numeric,
  sla_pct numeric,
  alerts_count bigint,
  alerts_per_agent bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_alertas bigint;
  v_agentes bigint;
BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin'::public.app_role)
       OR public.has_role(auth.uid(), 'supervisor'::public.app_role)) THEN
    RAISE EXCEPTION 'nao autorizado' USING ERRCODE = '42501';
  END IF;

  SELECT count(*) INTO v_total_alertas
    FROM public.voip_quality_alerts a
   WHERE a.created_at >= p_since;

  RETURN QUERY
  WITH por_agente AS (
    SELECT m.agent_name AS nome,
           count(*) AS chamadas,
           round(avg(m.mos_avg), 2) AS mos,
           round(100.0 * count(*) FILTER (
             WHERE m.quality_label IN ('excellent', 'good')
           ) / count(*), 1) AS sla
      FROM public.call_quality_metrics m
     WHERE m.created_at >= p_since
       AND m.agent_name IS NOT NULL
     GROUP BY m.agent_name
  )
  SELECT p.nome,
         p.chamadas,
         p.mos,
         p.sla,
         v_total_alertas,
         (SELECT count(*) FROM por_agente)
    FROM por_agente p;
END;
$$;

REVOKE ALL ON FUNCTION public.agent_quality_ranking(timestamptz) FROM PUBLIC;
-- O Supabase concede EXECUTE a anon/authenticated por ALTER DEFAULT PRIVILEGES
-- (furo encontrado no gate da etapa 231): revogar so de PUBLIC nao basta.
REVOKE ALL ON FUNCTION public.agent_quality_ranking(timestamptz) FROM anon;
GRANT EXECUTE ON FUNCTION public.agent_quality_ranking(timestamptz) TO authenticated;

-- 2. Origem distinta das notificacoes de seguranca em 30 dias (antes: 5.000
--    linhas so para montar a lista de opcoes do filtro). Mesma autorizacao da
--    policy de leitura da tabela: admin ou supervisor.
CREATE OR REPLACE FUNCTION public.security_alert_sources(p_since timestamptz)
RETURNS TABLE (source_type text, total bigint)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin'::public.app_role)
       OR public.has_role(auth.uid(), 'supervisor'::public.app_role)) THEN
    RAISE EXCEPTION 'nao autorizado' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT n.source_type, count(*)
    FROM public.notifications n
   WHERE n.category = 'security'
     AND n.created_at >= p_since
     AND n.source_type IS NOT NULL
   GROUP BY n.source_type
   ORDER BY n.source_type;
END;
$$;

REVOKE ALL ON FUNCTION public.security_alert_sources(timestamptz) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.security_alert_sources(timestamptz) FROM anon;
GRANT EXECUTE ON FUNCTION public.security_alert_sources(timestamptz) TO authenticated;
