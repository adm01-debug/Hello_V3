-- Enable realtime for security alerts table
ALTER TABLE public.security_alerts REPLICA IDENTITY FULL;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='security_alerts') THEN ALTER PUBLICATION supabase_realtime ADD TABLE public.security_alerts; END IF; END $$;

-- Enable realtime for blocked access logs
ALTER TABLE public.blocked_access_logs REPLICA IDENTITY FULL;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='blocked_access_logs') THEN ALTER PUBLICATION supabase_realtime ADD TABLE public.blocked_access_logs; END IF; END $$;

-- Enable realtime for rate limit alerts
ALTER TABLE public.rate_limit_alerts REPLICA IDENTITY FULL;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='rate_limit_alerts') THEN ALTER PUBLICATION supabase_realtime ADD TABLE public.rate_limit_alerts; END IF; END $$;