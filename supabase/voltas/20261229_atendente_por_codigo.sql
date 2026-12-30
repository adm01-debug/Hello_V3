-- Volta de 20261229111000_atendente_por_codigo.sql.
--
-- NAO e migration e nenhum workflow roda este arquivo: e para uma emergencia, com decisao do dono.
begin;
drop trigger if exists zz_guard_identidade_atendente on public.agents;
drop policy if exists cadastro_so_do_administrador_delete on public.agents;
-- Como a 20261227010000 deixou.
create or replace function public.ligacao_define_atendente()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  -- Mesmo sinal usado em prevent_role_escalation: aqui dentro current_user e o dono da funcao.
  v_api boolean := coalesce(current_setting('role', true), '') in ('authenticated', 'anon');
begin
  if tg_op = 'UPDATE' then
    if v_api then
      new.atendente_ref := old.atendente_ref;
    end if;
    return new;
  end if;

  if v_api or new.atendente_ref is null then
    if new.agent_name is not null and new.agent_name = public.get_user_agent_name() then
      new.atendente_ref := 'agente:' || public.get_user_agent_id();
    else
      -- Nome repetido entre atendentes nao identifica ninguem: fica nulo (so admin ouve).
      select case when count(*) = 1 then 'agente:' || min(a.id::text) end
        into new.atendente_ref
        from public.agents a
       where a.name = new.agent_name;
    end if;
  end if;
  return new;
end;
$fn$;drop trigger if exists ligacao_atendente_fixo on public.call_sessions;
create trigger ligacao_atendente_fixo
  before update of atendente_ref on public.call_sessions
  for each row execute function public.ligacao_define_atendente();

do $gatilhos$
declare
  v_tabela text;
begin
  foreach v_tabela in array array['hold_events', 'call_quality_metrics', 'call_records', 'voicemail_messages'] loop
    execute format('drop trigger if exists zz_preenche_atendente_ref on public.%I', v_tabela);
    execute format('create trigger zz_preenche_atendente_ref before insert or update on public.%I for each row execute function public.preenche_atendente_ref(''agent_name'')', v_tabela);
  end loop;
end
$gatilhos$;
drop function if exists public.registro_define_atendente();
drop function if exists public.guard_identidade_atendente();
drop function if exists public.atendente_do_ramal(text);
drop function if exists public.atendente_nome(text, text);
commit;
