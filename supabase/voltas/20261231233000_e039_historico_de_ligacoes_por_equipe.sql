-- Volta da 20261231233000_e039_historico_de_ligacoes_por_equipe.sql.
--
-- Devolve call_sessions e get_call_history_with_summaries ao estado do ar antes desta entrega:
--   * policies: so as da 20261227040000 e da 20261227010000 (a permissiva ligacoes_leitura_por_papel sai;
--     historico_por_equipe volta ao texto original);
--   * funcao: corpo copiado letra por letra do que o banco tinha (pg_get_functiondef do ar), inclusive
--     o `SECURITY DEFINER` + `search_path = public` que estao no catalogo hoje;
--   * helpers ligacao_ve_tudo, ligacao_ve_equipe, ligacao_minha_ref, ligacao_nomes_visiveis e
--     ligacao_meus_vinculos: nao existem no estado do ar, sao apagados.
--
-- O repositorio nao tem tabela de controle de migration (`migration_status`/`schema_migrations` nao
-- registram o arquivo), e por isso o arquivo inteiro e a volta: roda na mao, numa transacao.
-- Testado num banco descartavel: o pg_get_functiondef da funcao, as policies de call_sessions e
-- comentario/ACL dos helpers comparados antes e depois sao identicos.
begin;

drop policy if exists ligacoes_leitura_por_papel      on public.call_sessions;
drop policy if exists ligacoes_historico_por_equipe   on public.call_sessions;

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

-- Funcao: corpo do ar (pg_get_functiondef). `SECURITY DEFINER` + `search_path = public` ficam escritos
-- aqui porque e assim, caractere por caracter, que a funcao esta no ar: a 20261227010000 rodou
-- `alter function ... security invoker`, mas a 20260507210614 reescreveu a definicao inteira com
-- `security definer` e o catalogo ficou DEFINER. A entrega nao toca nisso (o corpo fica identico ao
-- do ar), entao a volta tambem nao; mudar a security e entrega propria.
create or replace function public.get_call_history_with_summaries(p_limit integer default 100, p_offset integer default 0, p_search text default null::text, p_status text default null::text, p_sentiment text default null::text)
returns json
language plpgsql
security definer
set search_path = public
as $function$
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
$function$;


revoke all on function public.get_call_history_with_summaries(integer, integer, text, text, text) from public, anon;
grant execute on function public.get_call_history_with_summaries(integer, integer, text, text, text) to authenticated;

drop function if exists public.ligacao_meus_vinculos();
drop function if exists public.ligacao_nomes_visiveis();
drop function if exists public.ligacao_minha_ref();
drop function if exists public.ligacao_ve_equipe();
drop function if exists public.ligacao_ve_tudo();

commit;
