-- Etapa 238 (onda 6, achado A-102): paginacao nas listagens administrativas.
--
-- Evidencia que motivou: sete telas trocavam paginacao por `.limit()` alto
-- (`useWebhookHealthData` 10.000, alertas de seguranca 5.000, export da trilha
-- de auditoria 5.000, `AgentQualityRanking` 5.000 x 2, SLA 2.000, conflitos de
-- lock 1.000, painel de seguranca 1.000). No PostgREST a resposta vem truncada
-- em silencio quando passa do teto, e nas telas que mostram NUMERO o numero
-- saia errado: o ranking de qualidade tela trazia as linhas e calculava media
-- por agente no navegador, entao bastaria passar de 5.000 linhas para o
-- "melhor agente" virar o agente que apareceu primeiro.
--
-- Esta migration move para o banco os tres agregados que a tela mostra como
-- numero. O cliente deixa de receber milhares de linhas e recebe algumas.
-- As listagens que mostram LINHA ja ganharam `.range()` no cliente (mesma etapa).
--
-- Seguranca: SECURITY DEFINER com `SET search_path`, sem `anon`, e as duas
-- funcoes administrativas confirmam `is_admin_or_supervisor()` no corpo.
--
-- Sem alteracao de dado. Reverter = `DROP FUNCTION` das tres.

-- 1) Ranking de qualidade por agente (24 h) ---------------------------------
--
-- Mesma conta que o navegador fazia: media de `mos_avg`, % de qualidade
-- excelente/bom e total de chamadas, por `agent_name`.
CREATE OR REPLACE FUNCTION public.get_agent_quality_ranking(p_hours integer DEFAULT 24)
RETURNS TABLE (
  agent_name text,
  total_calls bigint,
  mos_avg numeric,
  sla_pct numeric
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin_or_supervisor() THEN
    RAISE EXCEPTION 'apenas administradores e supervisores veem o ranking de qualidade'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
    SELECT q.agent_name::text,
           count(*)::bigint AS total_calls,
           round(avg(coalesce(q.mos_avg, 0)), 2) AS mos_avg,
           round(
             100.0 * count(*) FILTER (WHERE q.quality_label IN ('excellent', 'good'))
             / greatest(count(*), 1), 1
           ) AS sla_pct
    FROM public.call_quality_metrics q
    WHERE q.created_at >= now() - make_interval(hours => greatest(coalesce(p_hours, 24), 1))
      AND q.agent_name IS NOT NULL
    GROUP BY q.agent_name
    ORDER BY 3 DESC NULLS LAST, 1;
END;
$$;

REVOKE ALL ON FUNCTION public.get_agent_quality_ranking(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_agent_quality_ranking(integer) TO authenticated;

-- 2) Conformidade de SLA (janela em dias) -----------------------------------
--
-- Antes: 2.000 conversas para o navegador somar violacoes. O `total` agora e
-- a contagem real no periodo (sem teto), nao o tamanho da amostra.
CREATE OR REPLACE FUNCTION public.get_sla_compliance(p_days integer DEFAULT 7)
RETURNS TABLE (
  channel text,
  total bigint,
  breached bigint,
  compliance_pct numeric
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin_or_supervisor() THEN
    RAISE EXCEPTION 'apenas administradores e supervisores veem a conformidade de SLA'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
    SELECT coalesce(c.channel, 'unknown')::text AS channel,
           count(*)::bigint AS total,
           count(*) FILTER (WHERE c.sla_breached)::bigint AS breached,
           round(100.0 * (count(*) - count(*) FILTER (WHERE c.sla_breached))
                 / greatest(count(*), 1), 0) AS compliance_pct
    FROM public.conversations c
    WHERE c.created_at >= now() - make_interval(days => greatest(coalesce(p_days, 7), 1))
      -- Etapa 112 (A-039): so entram as conversas que ja tinham prazo e ja venceram
      -- e cuja situacao o `enforce-sla` avalia. Fechar ou adiar uma atrasada tirava
      -- a violacao do numerador e o indicador subia sozinho.
      AND c.status IN ('open', 'pending', 'snoozed', 'closed')
      AND c.sla_resolution_due_at IS NOT NULL
      AND c.sla_resolution_due_at < now()
    GROUP BY 1
    ORDER BY 2 DESC, 1;
END;
$$;

REVOKE ALL ON FUNCTION public.get_sla_compliance(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_sla_compliance(integer) TO authenticated;

-- 3) Metricas de insights de contato (etapa 239) ------------------------------
--
-- `useContactInsights` fazia `select('*')` em `contact_interactions` sem limite
-- e sem janela, e calculava tudo no navegador. Aqui o banco devolve so os
-- numeros do painel, com janela padrao de 90 dias.
--
-- Devolve jsonb em vez de varias linhas porque as agrupamentos tem granularidade
-- diferente (tipo, dia, sentimento, top topicos).
CREATE OR REPLACE FUNCTION public.get_contact_interaction_metrics(p_days integer DEFAULT 90)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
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
$$;

REVOKE ALL ON FUNCTION public.get_contact_interaction_metrics(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_contact_interaction_metrics(integer) TO authenticated;

-- 4) Conflitos de bloqueio otimista (etapa 238) ------------------------------
--
-- Antes: 1.000 linhas para o navegador montar total, top 5 tabelas, top 5
-- usuarios e serie diaria. Passando de 1.000 conflitos no periodo, o "total"
-- mentia. Aqui so os numeros saem do banco; as 50 ocorrencias recentes tem
-- consulta propria paginada no cliente (`GET_CONFLICTS_RECENT_LIMIT`).
CREATE OR REPLACE FUNCTION public.get_optimistic_lock_stats(
  p_since timestamptz,
  p_table text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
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
$$;

REVOKE ALL ON FUNCTION public.get_optimistic_lock_stats(timestamptz, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_optimistic_lock_stats(timestamptz, text) TO authenticated;

-- 5) Metricas diarias de flush de webhook (etapa 238) ------------------------
--
-- `SecurityAuditDashboard` trazia 1.000 linhas de `webhook_flush_metrics` por
-- 14 dias para somar por dia no navegador. A RPC devolve uma linha por dia.
-- `avg_age_ms`/`avg_duration_ms` sao medias; `sent`/`failed` sao somas.
CREATE OR REPLACE FUNCTION public.get_webhook_flush_daily(p_days integer DEFAULT 14)
RETURNS TABLE (
  day text,
  sent bigint,
  failed bigint,
  avg_age_ms numeric,
  avg_duration_ms numeric,
  runs bigint
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin_or_supervisor() THEN
    RAISE EXCEPTION 'apenas administradores e supervisores veem as metricas de flush'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
    SELECT to_char((m.created_at AT TIME ZONE 'UTC')::date, 'YYYY-MM-DD') AS day,
           coalesce(sum(m.sent), 0)::bigint AS sent,
           coalesce(sum(m.failed), 0)::bigint AS failed,
           round(avg(m.oldest_age_ms), 0) AS avg_age_ms,
           round(avg(m.duration_ms), 0) AS avg_duration_ms,
           count(*)::bigint AS runs
    FROM public.webhook_flush_metrics m
    WHERE m.created_at >= now() - make_interval(days => greatest(coalesce(p_days, 14), 1))
    GROUP BY 1
    ORDER BY 1;
END;
$$;

REVOKE ALL ON FUNCTION public.get_webhook_flush_daily(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_webhook_flush_daily(integer) TO authenticated;

-- Absorvidas da PR #513 (mesma etapa, outra sessao): o ranking por agente
-- (com a contagem de alertas do periodo) e as origens distintas de alerta de
-- seguranca que a tela usa como filtro. Nomes mantidos como estavam la para o
-- front e o gate SQL continuarem valendo.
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
