-- Volta de 20261227010000_gravacoes_acesso_por_papel.sql e 20261227011000_carga_ligacoes_antigas.sql.
--
-- NAO e migration e nenhum workflow roda este arquivo: e para uma emergencia, com decisao do dono.
-- Devolve as regras de acesso e as funcoes ao que eram antes. Nao apaga nada: ficam as colunas novas,
-- `gravacao_escutas`, `gravacao_transcricoes`, as ligacoes antigas ja carregadas e os gatilhos que
-- recusam exclusao e alteracao (regra do dono, 26/12/2026).
--
-- Antes de rodar:
--   * publique as versoes anteriores de ouvir-gravacao, transcribe-recording e da tela, que dependem
--     das funcoes removidas aqui;
--   * se as ligacoes antigas ja estiverem no banco, saiba que elas voltam a aparecer em call_sessions
--     para gestor e administrador e a somar nos relatorios.
-- Depois de rodar, para voltar a frente: reaplique as duas migrations (sao idempotentes).

begin;

-- call_recordings
drop policy if exists gravacoes_leitura_por_papel on public.call_recordings;
drop policy if exists gravacoes_entrada           on public.call_recordings;
drop policy if exists "Admins can manage call_recordings"            on public.call_recordings;
drop policy if exists "Strict isolation: Agents view own recordings" on public.call_recordings;
drop policy if exists "Validated insert call_recordings"             on public.call_recordings;
create policy "Admins can manage call_recordings" on public.call_recordings
  for all to authenticated using (public.is_admin_or_supervisor());
create policy "Strict isolation: Agents view own recordings" on public.call_recordings
  for select to authenticated
  using (public.is_admin_or_supervisor() or exists (
    select 1 from public.call_sessions cs
     where cs.id = call_recordings.call_session_id and cs.agent_name = public.get_user_agent_name()));
create policy "Validated insert call_recordings" on public.call_recordings
  for insert to authenticated
  with check (public.is_admin_or_supervisor() or exists (
    select 1 from public.call_sessions cs
     where cs.id = call_recordings.call_session_id and cs.agent_name = public.get_user_agent_name()));
grant all on public.call_recordings to anon, authenticated;

-- call_sessions e call_transcriptions: saem as regras novas, as antigas nunca foram tocadas
drop policy if exists ligacoes_antigas_so_na_lista on public.call_sessions;
drop policy if exists ligacoes_antigas_sem_insert  on public.call_sessions;
drop policy if exists ligacoes_antigas_sem_update  on public.call_sessions;
drop policy if exists ligacoes_antigas_sem_delete  on public.call_sessions;
drop policy if exists transcricao_segue_a_ligacao         on public.call_transcriptions;
drop policy if exists transcricao_de_quem_ouve            on public.call_transcriptions;
drop policy if exists transcricao_de_gravacao_so_pela_edge on public.call_transcriptions;
drop policy if exists transcricao_so_a_propria            on public.call_transcriptions;

-- bitrix_users
drop policy if exists "Admins can manage bitrix users" on public.bitrix_users;
create policy "Admins can manage bitrix users" on public.bitrix_users
  for all to authenticated
  using (exists (select 1 from public.user_roles
                  where user_roles.user_id = (select auth.uid()) and user_roles.role = 'admin'::public.app_role));

-- armazenamento
drop policy if exists storage_select_authenticated on storage.objects;
drop policy if exists storage_insert_authenticated on storage.objects;
drop policy if exists storage_delete_authenticated on storage.objects;
create policy storage_select_authenticated on storage.objects for select to authenticated
  using (bucket_id in ('call-recordings', 'queue-audio', 'data-lake-exports', 'virtual-fax-docs'));
create policy storage_insert_authenticated on storage.objects for insert to authenticated
  with check (bucket_id in ('call-recordings', 'queue-audio', 'data-lake-exports', 'virtual-fax-docs'));
create policy storage_delete_authenticated on storage.objects for delete to authenticated
  using (bucket_id in ('call-recordings', 'queue-audio', 'data-lake-exports', 'virtual-fax-docs')
         and public.is_admin_or_supervisor());

-- preenchimento e vinculos: saem os gatilhos (ficam os que recusam exclusao e alteracao)
drop trigger if exists ligacao_atendente_entrada  on public.call_sessions;
drop trigger if exists ligacao_atendente_fixo     on public.call_sessions;
drop trigger if exists gravacao_atendente_entrada on public.call_recordings;
drop trigger if exists guard_vinculo_colaborador  on public.agents;
drop trigger if exists guard_vinculo_colaborador  on public.user_profiles;
drop trigger if exists bitrix_usuarios_vincular   on public.bitrix_users;
drop trigger if exists bitrix_usuarios_vincular   on public.rh_colaboradores_espelho;

-- lista, escuta, transcricao e carga
drop view if exists public.gravacoes_lista;
drop function if exists public.gravacoes_lista_linhas();
drop function if exists public.gravacao_registrar_escuta(uuid, text);
drop function if exists public.gravacao_arquivo(uuid);
drop function if exists public.transcricao_reservar(uuid, uuid);
drop function if exists public.transcricao_concluir(uuid, uuid, jsonb);
drop function if exists public.transcricao_falhar(uuid, uuid);
drop function if exists public.carga_bitrix_usuarios(jsonb);
drop function if exists public.carga_bitrix_ligacoes(jsonb);
drop function if exists public.carga_bitrix_gravacoes(jsonb);

-- `gravacao_escutas` fica, e so administrador le
drop policy if exists escutas_leitura on public.gravacao_escutas;
create policy escutas_leitura on public.gravacao_escutas for select to authenticated
  using ((select public.is_admin()) or usuario_id = (select auth.uid()));

-- funcoes que ja existiam
alter function public.get_call_history_with_summaries(integer, integer, text, text, text) security definer;

drop trigger if exists z_ligacao_registrada_publica on public.call_sessions;
create trigger z_ligacao_registrada_publica
  after insert or update of status on public.call_sessions
  for each row
  when (new.status in ('completed', 'missed', 'abandoned')
        -- ligacao antiga ja carregada continua fora do barramento
        and new.origem_sistema is distinct from 'bitrix')
  execute function public.publica_ligacao_registrada();

CREATE OR REPLACE FUNCTION public.get_agent_performance()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    result json;
BEGIN
    WITH perf AS (
        SELECT 
            agent_name,
            COUNT(*) as total_calls,
            AVG(duration_seconds) as avg_duration,
            COUNT(*) FILTER (WHERE status = 'completed') as completed_calls
        FROM public.call_sessions
        WHERE agent_name IS NOT NULL
        GROUP BY agent_name
    ),
    summaries AS (
        SELECT 
            s.agent_name,
            AVG(cs.customer_satisfaction) as avg_satisfaction,
            AVG(cs.agent_performance_score) as avg_performance
        FROM public.call_sessions s
        JOIN public.call_summaries cs ON s.id = cs.call_session_id
        WHERE s.agent_name IS NOT NULL
        GROUP BY s.agent_name
    )
    SELECT json_agg(json_build_object(
        'name', p.agent_name,
        'totalCalls', p.total_calls,
        'avgDuration', COALESCE(ROUND(p.avg_duration), 0),
        'completedCalls', p.completed_calls,
        'avgSatisfaction', COALESCE(ROUND(s.avg_satisfaction, 1), 0),
        'avgPerformance', COALESCE(ROUND(s.avg_performance, 1), 0)
    )) INTO result
    FROM perf p
    LEFT JOIN summaries s ON p.agent_name = s.agent_name;
    
    RETURN COALESCE(result, '[]'::json);
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_agent_financial_leaderboard(p_days integer DEFAULT 30)
 RETURNS TABLE(agent_name text, total_calls bigint, total_seconds bigint, estimated_cost_cents bigint, revenue_cents numeric, deals_won bigint, profit_cents numeric, cac_cents numeric, roi_percent numeric)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'authentication_required';
  END IF;
  IF NOT public.is_admin_or_supervisor() THEN
    RAISE EXCEPTION 'admin_or_supervisor_only';
  END IF;

  RETURN QUERY
  WITH calls AS (
    SELECT
      COALESCE(cs.agent_name, 'sem-agente') AS agent_name,
      COUNT(*) AS total_calls,
      COALESCE(SUM(cs.duration_seconds), 0)::bigint AS total_seconds,
      COALESCE(SUM(cs.duration_seconds * 15 / 60), 0)::bigint AS estimated_cost_cents
    FROM public.call_sessions cs
    WHERE cs.started_at > now() - (p_days || ' days')::interval
    GROUP BY 1
  ),
  revenue AS (
    SELECT
      COALESCE(d.owner_agent_name, 'sem-agente') AS agent_name,
      COALESCE(SUM(d.value_cents), 0)::numeric AS revenue_cents,
      COUNT(*)::bigint AS deals_won
    FROM public.deals d
    WHERE d.status = 'won' AND d.updated_at > now() - (p_days || ' days')::interval
    GROUP BY 1
  )
  SELECT
    COALESCE(c.agent_name, r.agent_name),
    COALESCE(c.total_calls, 0),
    COALESCE(c.total_seconds, 0),
    COALESCE(c.estimated_cost_cents, 0),
    COALESCE(r.revenue_cents, 0),
    COALESCE(r.deals_won, 0),
    COALESCE(r.revenue_cents, 0) - COALESCE(c.estimated_cost_cents, 0)::numeric,
    CASE WHEN COALESCE(r.deals_won,0) > 0
      THEN ROUND(COALESCE(c.estimated_cost_cents,0)::numeric / r.deals_won, 0)
      ELSE 0 END,
    CASE WHEN COALESCE(c.estimated_cost_cents,0) > 0
      THEN ROUND(((COALESCE(r.revenue_cents,0) - c.estimated_cost_cents::numeric) / c.estimated_cost_cents::numeric) * 100, 1)
      ELSE 0 END
  FROM calls c
  FULL JOIN revenue r ON r.agent_name = c.agent_name
  ORDER BY 5 DESC NULLS LAST;
END;
$function$;

CREATE OR REPLACE FUNCTION public.rh_espelho_sincronizar()
 RETURNS TABLE(origem_total integer, gravados integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_total integer := 0;
  v_gravados integer := 0;
  v_origem_max timestamptz;
BEGIN
  -- Uma leitura so do DP: o dblink e o custo real desta rotina.
  CREATE TEMP TABLE rh_dp_colaboradores ON COMMIT DROP AS
    SELECT * FROM public.dp_ler_colaboradores();

  SELECT count(*), max(c.origem_atualizado_em)
    INTO v_total, v_origem_max
    FROM rh_dp_colaboradores c;

  INSERT INTO public.rh_colaboradores_espelho AS e (
    origem_id, nome, nome_social, cargo, departamento, matricula, email, status,
    data_admissao, data_desligamento, cargo_nivel, cargo_cbo,
    origem_atualizado_em, sincronizado_em, sincronizacao_erro
  )
  SELECT c.origem_id, c.nome, c.nome_social, c.cargo, c.departamento, c.matricula,
         c.email, c.status, c.data_admissao, c.data_desligamento, c.cargo_nivel,
         c.cargo_cbo, c.origem_atualizado_em, now(), NULL
  FROM rh_dp_colaboradores c
  ON CONFLICT (origem_id) DO UPDATE SET
    nome = EXCLUDED.nome,
    nome_social = EXCLUDED.nome_social,
    cargo = EXCLUDED.cargo,
    departamento = EXCLUDED.departamento,
    matricula = EXCLUDED.matricula,
    email = EXCLUDED.email,
    status = EXCLUDED.status,
    data_admissao = EXCLUDED.data_admissao,
    data_desligamento = EXCLUDED.data_desligamento,
    cargo_nivel = EXCLUDED.cargo_nivel,
    cargo_cbo = EXCLUDED.cargo_cbo,
    origem_atualizado_em = EXCLUDED.origem_atualizado_em,
    sincronizado_em = EXCLUDED.sincronizado_em,
    sincronizacao_erro = NULL;

  GET DIAGNOSTICS v_gravados = ROW_COUNT;

  PERFORM public.rh_espelho_registrar_sync(v_origem_max, v_total, NULL);

  RETURN QUERY SELECT v_total, v_gravados;
EXCEPTION
  WHEN OTHERS THEN
    -- A tela mostra "ultima falha: ..." a partir de rh_colaboradores_espelho_estado,
    -- entao o erro fica gravado antes de subir para o cron.
    PERFORM public.rh_espelho_registrar_sync(NULL, NULL, left(SQLERRM, 500));
    RAISE;
END;
$function$
;

commit;
