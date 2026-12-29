-- Volta de 20261227040000_historico_por_equipe.sql.
--
-- NAO e migration e nenhum workflow roda este arquivo: e para uma emergencia, com decisao do dono.
-- ATENCAO: devolve ao gestor o historico de TODAS as equipes. Antes, confira o vinculo login-ramal-pessoa e o
-- superior no DP, que costumam ser a causa de alguem nao ver o que deveria.
-- Ficam as colunas `criada_por` e `atendente_ref`, os gatilhos que as preenchem e as funcoes: nada e apagado, e a tela
-- so deixa de ter o que avisar.
begin;
do $volta$
declare
  v_tabela text;
begin
  for v_tabela in select tablename from pg_policies where schemaname = 'public' and policyname = 'historico_por_equipe' loop
    execute format('drop policy historico_por_equipe on public.%I', v_tabela);
  end loop;
end
$volta$;
-- O painel volta a mostrar a todos com quem cada atendente esta falando.
CREATE OR REPLACE FUNCTION public.get_agents_with_active_calls()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    result json;
BEGIN
    SELECT json_agg(json_build_object(
        'id', a.id,
        'name', a.name,
        'status', a.status,
        'avatar_url', a.avatar_url,
        'extension', a.extension,
        'active_call_started_at', s.started_at,
        'active_call_caller', s.caller_name
    )) INTO result
    FROM public.agents a
    LEFT JOIN (
        SELECT DISTINCT ON (agent_name) agent_name, started_at, caller_name
        FROM public.call_sessions
        WHERE status = 'active'
        ORDER BY agent_name, started_at DESC
    ) s ON a.name = s.agent_name;
    
    RETURN COALESCE(result, '[]'::json);
END;
$function$;
commit;
