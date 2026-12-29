CREATE OR REPLACE FUNCTION public.medalha_pontos()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if tg_op = 'DELETE' then
    update public.agent_weekly_stats
       set badges_earned = greatest(badges_earned - 1, 0),
           points_earned = greatest(points_earned - coalesce(old.pontos_creditados, 0), 0)
     where agent_id = old.agent_id and week_start = old.semana_creditada;
    return null;
  end if;
  if tg_when = 'BEFORE' then
    -- Quem da a medalha nao escolhe a data nem os pontos.
    if coalesce(current_setting('role', true), '') in ('authenticated', 'anon') or new.earned_at is null then
      new.earned_at := now();
    end if;
    new.pontos_creditados := (select greatest(b.points, 0) from public.badges b where b.id = new.badge_id);
    new.semana_creditada := date_trunc('week', new.earned_at at time zone 'America/Sao_Paulo')::date;
    return new;
  end if;
  -- Depois de gravada: medalha repetida nao chega aqui, entao nao soma duas vezes.
  perform public.increment_weekly_stats(new.agent_id, new.semana_creditada, 0, 0, 1, coalesce(new.pontos_creditados, 0));
  return null;
end;
$function$
