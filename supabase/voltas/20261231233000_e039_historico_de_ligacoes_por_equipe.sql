-- Volta da 20261231233000_e039_historico_de_ligacoes_por_equipe.sql.
--
-- Devolve call_sessions e get_call_history_with_summaries ao estado do ar antes desta entrega:
--   * policies: so as da 20261227040000 e da 20261227010000 (a permissiva ligacoes_leitura_por_papel sai;
--     historico_por_equipe volta ao texto original);
--   * funcao: corpo copiado letra por letra do que o banco tinha (pg_get_functiondef do ar),
--     SECURITY INVOKER e `set search_path to 'public'` (o texto de hoje: a 20261227010000 gravou
--     `alter function ... security invoker`, e o que esta no ar tem `SET search_path TO 'public'`);
--     o GRANT fica para authenticated e service_role, como no ar;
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

-- Funcao: texto de hoje do ar (pg_get_functiondef), com SECURITY INVOKER e search_path 'public'.
-- Corpo copiado caractere por caractere do ar: maiusculas, indentacao e `public.` nas tabelas.
create or replace function public.get_call_history_with_summaries(p_limit integer default 100, p_offset integer default 0, p_search text default null::text, p_status text default null::text, p_sentiment text default null::text)
 returns json
 language plpgsql
 set search_path to 'public'
as $function$
DECLARE
    result json;
BEGIN
    WITH history AS (
        SELECT 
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
        FROM public.call_sessions s
        LEFT JOIN public.call_summaries cs ON s.id = cs.call_session_id
        WHERE 
            (p_search IS NULL OR p_search = '' OR 
             s.caller_name ILIKE '%' || p_search || '%' OR 
             s.caller_phone ILIKE '%' || p_search || '%' OR 
             s.agent_name ILIKE '%' || p_search || '%')
            AND (p_status IS NULL OR p_status = 'all' OR s.status = p_status)
            AND (p_sentiment IS NULL OR p_sentiment = 'all' OR cs.overall_sentiment = p_sentiment)
        ORDER BY s.started_at DESC
        LIMIT p_limit
        OFFSET p_offset
    )
    SELECT json_agg(h) INTO result FROM history h;
    
    RETURN COALESCE(result, '[]'::json);
END;
$function$;

revoke all on function public.get_call_history_with_summaries(integer, integer, text, text, text) from public, anon;
grant execute on function public.get_call_history_with_summaries(integer, integer, text, text, text) to authenticated, service_role;

drop function if exists public.ligacao_meus_vinculos();
drop function if exists public.ligacao_nomes_visiveis();
drop function if exists public.ligacao_minha_ref();
drop function if exists public.ligacao_ve_equipe();
drop function if exists public.ligacao_ve_tudo();

commit;
