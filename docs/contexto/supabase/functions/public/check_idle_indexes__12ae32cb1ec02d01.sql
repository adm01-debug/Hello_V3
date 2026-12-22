CREATE OR REPLACE FUNCTION public.check_idle_indexes()
 RETURNS TABLE(schemaname text, relname text, indexrelname text, index_size_bytes bigint, index_size_pretty text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select
    s.schemaname::text,
    s.relname::text,
    s.indexrelname::text,
    pg_relation_size(s.indexrelid)::bigint as index_size_bytes,
    pg_size_pretty(pg_relation_size(s.indexrelid))::text as index_size_pretty
  from pg_stat_user_indexes s
  join pg_index i on i.indexrelid = s.indexrelid
  where s.schemaname = 'public'
    and s.idx_scan = 0
    and not i.indisunique
    and not i.indisprimary
    and pg_relation_size(s.indexrelid) > 1048576
    and public.is_admin_user((select auth.uid()))
  order by pg_relation_size(s.indexrelid) desc;
$function$
