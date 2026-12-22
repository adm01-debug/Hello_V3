CREATE OR REPLACE FUNCTION public.get_index_usage(p_limit integer DEFAULT 200)
 RETURNS TABLE(schemaname text, tablename text, indexname text, index_scans bigint, tuples_read bigint, tuples_fetched bigint, index_size_bytes bigint, index_size_pretty text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select
    s.schemaname::text,
    s.relname::text,
    s.indexrelname::text,
    s.idx_scan::bigint,
    s.idx_tup_read::bigint,
    s.idx_tup_fetch::bigint,
    pg_relation_size(s.indexrelid)::bigint,
    pg_size_pretty(pg_relation_size(s.indexrelid))::text
  from pg_stat_user_indexes s
  where s.schemaname = 'public'
    and public.is_admin_user((select auth.uid()))
  order by s.idx_scan desc, pg_relation_size(s.indexrelid) desc
  limit greatest(1, least(coalesce(p_limit, 200), 1000));
$function$
