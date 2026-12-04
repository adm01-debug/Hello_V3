-- Enable pg_cron and pg_net extensions for scheduled jobs
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
-- pg_net ja vem instalada (schema extensions) na imagem oficial do Supabase;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Grant usage permissions
GRANT USAGE ON SCHEMA cron TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA cron TO postgres;