-- Restaura a publicacao `supabase_realtime`, que ficou SEM tabelas.
--
-- Evidencia (producao, 2026-12-14):
--   select tablename from pg_publication_tables where pubname = 'supabase_realtime';  -- 0 linhas
--   historico de migrations: 21 `ALTER PUBLICATION ... ADD TABLE` contra 23 `DROP TABLE`
--   (lotes 20260403173838, 20260403173933, 20260403174132, 20260403174223 e 20260418123303).
--   Com a publicacao vazia, TODA assinatura `postgres_changes` do app e inerte: 38 arquivos em src/ usam o recurso.
--
-- O que NAO volta: public.meeting_summaries. Ela saiu da publicacao em 20260418123303 por vazamento cross-agent
-- (Onda 23 P0) e nunca teve policy que isolasse por agente; o acompanhamento do resumo passou a ser por releitura.
--
-- Seguranca: todas as tabelas listadas estao com RLS habilitado e policies (medido em 2026-12-14: 2 a 8 policies
-- cada). `postgres_changes` respeita RLS por assinante, entao o reenquadramento nao expoe linha de outro tenant.
--
-- Custo: reativar Realtime aumenta mensagens no plano (Supabase Cobra por mensagens/coneccoes). Decisao do dono --
-- este arquivo fica pronto e a PR aberta ate a autorizacao explicita.

DO $$
DECLARE
  alvo text[] := ARRAY[
    'call_alerts', 'contact_alerts', 'call_sessions', 'barge_in_sessions', 'whisper_messages',
    'voip_trunks', 'voip_trunk_usage_metrics', 'agents', 'agent_badges', 'live_assist_signals',
    'audit_logs', 'security_alerts', 'notifications', 'deals', 'conversations', 'conversation_messages',
    'parked_calls', 'hold_events', 'hold_alert_settings', 'dialer_queue', 'dialer_campaigns',
    'scheduled_callbacks', 'goal_violations', 'cadences', 'cadence_enrollments', 'cadence_steps',
    'crm_sync_queue', 'crm_field_suggestions', 'coaching_recommendations', 'live_sentiment_snapshots',
    'rate_limit_alerts', 'blocked_access_logs', 'user_profiles'
  ];
  t text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    RAISE EXCEPTION 'publicacao supabase_realtime nao existe; este ambiente precisa dela antes';
  END IF;

  FOREACH t IN ARRAY alvo LOOP
    IF to_regclass(format('public.%I', t)) IS NULL THEN
      RAISE NOTICE 'realtime: tabela public.% nao existe, ignorada', t;
      CONTINUE;
    END IF;
    IF EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t
    ) THEN
      CONTINUE;
    END IF;
    EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
  END LOOP;
END $$;

-- Conferir depois de aplicar:
--   select count(*) from pg_publication_tables where pubname = 'supabase_realtime';  -- esperado 33
--   select tablename from pg_publication_tables where pubname='supabase_realtime' and tablename='meeting_summaries'; -- 0 linhas
