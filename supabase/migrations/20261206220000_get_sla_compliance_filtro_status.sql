-- Etapa 112 (achado A-039), resgatado da PR #637: o indicador de SLA inflava sozinho.
--
-- `get_sla_compliance` contava TODA conversa com prazo vencido, sem olhar a situacao.
-- Fechar ou adiar uma conversa atrasada tirava a violacao do numerador e o percentual
-- de conformidade subia sem nenhuma conversa ter sido respondida dentro do prazo --
-- bastava encerrar as pendentes para "ficar em dia".
--
-- O universo correto e o mesmo que o `enforce-sla` avalia: conversas que ja tinham
-- prazo, ja venceram e cuja situacao ainda e rastreavel (open/pending/snoozed/closed).
-- O comentario da 20261204120000 dizia isso, mas o WHERE nao aplicava o filtro --
-- a migration em producao ficou sem a clausula.
--
-- Idempotente: CREATE OR REPLACE sobre a versao aplicada.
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
