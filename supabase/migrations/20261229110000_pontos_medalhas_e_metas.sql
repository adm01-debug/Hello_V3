-- Pontos da semana, medalhas e metas: cada um no seu acesso.
--
--   * Pontos da semana: so o servidor soma. A tela le, como hoje.
--   * Medalha: quem da ou tira e o gestor direto da pessoa ou o administrador. O banco soma os pontos dela na semana,
--     e desconta exatamente o que somou se ela for tirada. A tela deixa de mandar pontos.
--   * Meta de uma pessoa: so o gestor direto ou o administrador. A linha passa a guardar o codigo do atendente.
--
-- A leitura nao muda. Nao apaga nada. Idempotente. Depende da 20261227040000 e da 20261229100000.
-- Volta: supabase/voltas/20261229_pontos_medalhas_e_metas.sql.

-- ---------------------------------------------------------------------------
-- 1. Equipe direta: quem tem a pessoa logada como superior no DP. Ninguem e gestor de si mesmo.
-- ---------------------------------------------------------------------------
create or replace function public.gravacao_equipe_direta()
returns setof text
language sql
stable
security definer
set search_path = ''
as $fn$
  with eu as (
    select p.agent_id, coalesce(p.colaborador_origem_id, a.colaborador_origem_id) as colaborador
      from public.user_profiles p
      left join public.agents a on a.id = p.agent_id
     where p.id = auth.uid()
  )
  select 'agente:' || a.id
    from eu
    join public.rh_colaboradores_espelho e on e.supervisor_origem_id = eu.colaborador and e.origem_id <> eu.colaborador
    join public.agents a on a.colaborador_origem_id = e.origem_id and a.id is distinct from eu.agent_id
   where public.gravacao_papel() in ('supervisor', 'admin')
$fn$;
comment on function public.gravacao_equipe_direta() is
  'atendente_ref de quem tem a pessoa logada como superior direto no DP. Nunca inclui a propria pessoa.';
revoke all on function public.gravacao_equipe_direta() from public, anon;
grant execute on function public.gravacao_equipe_direta() to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 2. Pontos da semana: so o servidor grava
-- ---------------------------------------------------------------------------
revoke insert, update, delete, truncate on public.agent_weekly_stats from anon, authenticated;
revoke all on function public.increment_weekly_stats(uuid, date, integer, integer, integer, integer, numeric, numeric) from public, anon, authenticated;
grant execute on function public.increment_weekly_stats(uuid, date, integer, integer, integer, integer, numeric, numeric) to service_role;

-- ---------------------------------------------------------------------------
-- 3. Medalha: o banco soma os pontos dela
-- ---------------------------------------------------------------------------
alter table public.agent_badges
  add column if not exists pontos_creditados integer,
  add column if not exists semana_creditada date;
comment on column public.agent_badges.pontos_creditados is 'Pontos que o banco somou ao dar a medalha. Nulo = medalha anterior a 29/12/2026, sem soma pelo banco.';
comment on column public.agent_badges.semana_creditada is 'Segunda-feira da semana (horario de Brasilia) em que os pontos entraram.';

create or replace function public.medalha_pontos()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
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
$fn$;
revoke all on function public.medalha_pontos() from public, anon, authenticated;

drop trigger if exists medalha_calcula_pontos on public.agent_badges;
create trigger medalha_calcula_pontos before insert on public.agent_badges for each row execute function public.medalha_pontos();
drop trigger if exists medalha_soma_pontos on public.agent_badges;
create trigger medalha_soma_pontos after insert or delete on public.agent_badges for each row execute function public.medalha_pontos();

-- Medalha se da ou se tira; nao se edita.
revoke update, truncate on public.agent_badges from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Meta de uma pessoa: a linha guarda o codigo do atendente (as regras de 20261227040000)
-- ---------------------------------------------------------------------------
alter table public.agent_goals add column if not exists atendente_ref text;
comment on column public.agent_goals.atendente_ref is
  'De quem e: agente:<agents.id>. O banco tira do nome na gravacao; decide quem muda. Nulo = so o administrador.';
update public.agent_goals t set atendente_ref = u.ref
  from (select a.name, 'agente:' || min(a.id::text) as ref from public.agents a group by a.name having count(*) = 1) u
 where t.atendente_ref is null and t.agent_name = u.name;
drop trigger if exists zz_preenche_atendente_ref on public.agent_goals;
create trigger zz_preenche_atendente_ref before insert or update on public.agent_goals
  for each row execute function public.preenche_atendente_ref('agent_name');

-- ---------------------------------------------------------------------------
-- 5. Quem grava medalha e meta: gestor direto ou administrador
-- ---------------------------------------------------------------------------
do $regras$
declare
  v record;
  v_cmd text;
  v_regra text;
begin
  for v in select * from (values
      ('agent_badges', '(''agente:'' || agent_id)'), ('agent_goals', 'atendente_ref')) as t(tabela, dono) loop
    v_regra := format('(select public.gravacao_ve_todas()) or %s in (select public.gravacao_equipe_direta())', v.dono);
    foreach v_cmd in array array['insert', 'update', 'delete'] loop
      execute format('drop policy if exists so_gestor_direto_%s on public.%I', v_cmd, v.tabela);
      execute format('create policy so_gestor_direto_%1$s on public.%2$I as restrictive for %1$s to authenticated %3$s %4$s', v_cmd, v.tabela,
        case when v_cmd <> 'insert' then 'using (' || v_regra || ')' end, case when v_cmd <> 'delete' then 'with check (' || v_regra || ')' end);
    end loop;
  end loop;
end
$regras$;
