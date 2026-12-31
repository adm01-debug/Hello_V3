-- Volta da 20261231233000_e039_historico_de_ligacoes_por_equipe.sql.
-- Devolve call_sessions a leitura da main (so as restrictivas da 20261227040000 e da 20261227010000)
-- e a get_call_history_with_summaries ao corpo original (SECURITY DEFINER, corpos iguais aos de
-- 20260507210614_dd491d22). Os helpers ligacao_* nao existem na main: sao apagados.
begin;

drop policy if exists ligacoes_leitura_por_papel    on public.call_sessions;
drop policy if exists ligacoes_historico_por_equipe on public.call_sessions;

-- historico_por_equipe: texto identico ao da 20261227040000 (restrictiva for all).
drop policy if exists historico_por_equipe on public.call_sessions;
create policy historico_por_equipe on public.call_sessions
  as restrictive for all to authenticated
  using (
    (select public.gravacao_ve_todas())
    or atendente_ref in (select public.gravacao_atendentes_visiveis())
    or criada_por in (select public.logins_visiveis())
  )
  with check (true);

create or replace function public.get_call_history_with_summaries(
    p_limit integer default 100,
    p_offset integer default 0,
    p_search text default null,
    p_status text default null,
    p_sentiment text default null
)
returns json as $$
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
$$ language plpgsql security definer set search_path = public;

revoke all on function public.get_call_history_with_summaries(integer, integer, text, text, text) from public, anon;
grant execute on function public.get_call_history_with_summaries(integer, integer, text, text, text) to authenticated;

drop function if exists public.ligacao_nomes_visiveis();
drop function if exists public.ligacao_minha_ref();
drop function if exists public.ligacao_ve_equipe();
drop function if exists public.ligacao_ve_tudo();

commit;
