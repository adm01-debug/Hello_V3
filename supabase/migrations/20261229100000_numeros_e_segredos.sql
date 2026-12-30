-- Numeros da semana e segredos de webhook: cada um no seu acesso.
--
--   * Numeros da semana de um atendente: grava o proprio, o gestor direto dele ou o administrador. A leitura nao muda.
--   * Segredo de webhook: so o administrador, como a tela (/admin/webhook-health) ja exige.
--
-- Usa as funcoes da 20261227010000. Nao apaga nada. Idempotente. Volta: supabase/voltas/20261229_numeros_e_segredos.sql.

CREATE OR REPLACE FUNCTION public.increment_weekly_stats(p_agent_id uuid, p_week_start date, p_calls integer DEFAULT 0, p_duration_seconds integer DEFAULT 0, p_badges integer DEFAULT 0, p_points integer DEFAULT 0, p_avg_satisfaction numeric DEFAULT NULL::numeric, p_avg_performance numeric DEFAULT NULL::numeric)
 RETURNS agent_weekly_stats
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_row public.agent_weekly_stats;
begin
  if p_agent_id is null then
    raise exception 'increment_weekly_stats: p_agent_id obrigatorio';
  end if;
  -- Pela tela: o proprio, o gestor direto e o administrador. O servidor segue igual.
  if coalesce(current_setting('role', true), '') in ('authenticated', 'anon')
     and not public.gravacao_ve_todas()
     and not exists (select 1 from public.gravacao_atendentes_visiveis() v where v = 'agente:' || p_agent_id) then
    raise exception 'increment_weekly_stats: atendente fora do seu acesso' using errcode = '42501';
  end if;
  if p_week_start is null then
    raise exception 'increment_weekly_stats: p_week_start obrigatorio';
  end if;
  if coalesce(p_calls, 0) < 0 or coalesce(p_duration_seconds, 0) < 0
     or coalesce(p_badges, 0) < 0 or coalesce(p_points, 0) < 0 then
    raise exception 'increment_weekly_stats: incremento negativo nao e aceito';
  end if;

  insert into public.agent_weekly_stats as s (
    agent_id, week_start, total_calls, total_duration_seconds,
    badges_earned, points_earned, avg_satisfaction, avg_performance, updated_at
  )
  values (
    p_agent_id, p_week_start, coalesce(p_calls, 0), coalesce(p_duration_seconds, 0),
    coalesce(p_badges, 0), coalesce(p_points, 0),
    coalesce(p_avg_satisfaction, 0), coalesce(p_avg_performance, 0), now()
  )
  on conflict (agent_id, week_start) do update set
    total_calls = s.total_calls + excluded.total_calls,
    total_duration_seconds = s.total_duration_seconds + excluded.total_duration_seconds,
    badges_earned = s.badges_earned + excluded.badges_earned,
    points_earned = s.points_earned + excluded.points_earned,
    avg_satisfaction = coalesce(p_avg_satisfaction, s.avg_satisfaction),
    avg_performance = coalesce(p_avg_performance, s.avg_performance),
    updated_at = now()
  returning * into v_row;

  return v_row;
end;
$function$;

-- A mesma regra para quem grava direto na tabela.
do $regras$
declare
  v_cmd text;
  c_regra constant text := '(select public.gravacao_ve_todas()) or (''agente:'' || agent_id) in (select public.gravacao_atendentes_visiveis())';
begin
  foreach v_cmd in array array['insert', 'update', 'delete'] loop
    execute format('drop policy if exists numeros_por_equipe_%s on public.agent_weekly_stats', v_cmd);
    execute format('create policy numeros_por_equipe_%1$s on public.agent_weekly_stats as restrictive for %1$s to authenticated %2$s %3$s', v_cmd,
      case when v_cmd <> 'insert' then 'using (' || c_regra || ')' end, case when v_cmd <> 'delete' then 'with check (' || c_regra || ')' end);
  end loop;
end
$regras$;

alter policy "Admins can manage webhook secrets" on public.webhook_secrets
  using ((select public.is_admin())) with check ((select public.is_admin()));
