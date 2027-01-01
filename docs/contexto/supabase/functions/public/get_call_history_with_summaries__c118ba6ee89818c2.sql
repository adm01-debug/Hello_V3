CREATE OR REPLACE FUNCTION public.get_call_history_with_summaries(p_limit integer DEFAULT 100, p_offset integer DEFAULT 0, p_search text DEFAULT NULL::text, p_status text DEFAULT NULL::text, p_sentiment text DEFAULT NULL::text)
 RETURNS json
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
    result json;
begin
    with history as (
        select
            s.id,
            s.caller_name,
            s.caller_phone,
            s.agent_name,
            s.started_at,
            s.ended_at,
            s.duration_seconds,
            s.status,
            s.direction,
            cs.overall_sentiment,
            cs.main_topics,
            cs.customer_satisfaction
        from public.call_sessions s
        left join public.call_summaries cs on s.id = cs.call_session_id
        where
            (p_search is null or p_search = ''
             or s.caller_name ilike '%' || p_search || '%'
             or s.caller_phone ilike '%' || p_search || '%'
             or s.agent_name ilike '%' || p_search || '%')
            and (p_status is null or p_status = 'all' or s.status = p_status)
            and (p_sentiment is null or p_sentiment = 'all' or cs.overall_sentiment = p_sentiment)
        order by s.started_at desc
        limit p_limit
        offset p_offset
    )
    select json_agg(h) into result from history h;

    return coalesce(result, '[]'::json);
end;
$function$
