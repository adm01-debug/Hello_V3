-- Registro alterado guarda o valor anterior.
--
-- A 20261227090000 impede apagar; alterar continua preciso (login certo zera a contagem, alerta se resolve, IP se
-- desbloqueia, conta excluida perde o vinculo). Aqui cada alteracao dessas sete tabelas grava como a linha era e como
-- ficou em `call_control_audit_logs`, que tambem nao se apaga. Supervisor le essa tabela, mas nao le auditoria nem alerta
-- de seguranca: a trilha dessas duas so administrador ve. A alteracao da propria trilha tambem, porque a copia da linha
-- pode trazer uma delas dentro.
--
-- Usa a `audit_table_change()`, que ja faz isso para perfis e papeis. Alteracao que nao muda nada nao grava.
-- Nada e apagado. Idempotente. Volta: supabase/voltas/20261227_registro_guarda_anterior.sql.
do $trilha$
declare
  v_tabela text;
begin
  foreach v_tabela in array array['login_attempts', 'account_lockouts', 'audit_logs', 'call_control_audit_logs',
                                  'security_alerts', 'password_reset_requests', 'rate_limit_logs'] loop
    execute format('drop trigger if exists registro_guarda_anterior on public.%I', v_tabela);
    execute format('create trigger registro_guarda_anterior after update on public.%I for each row when (old.* is distinct from new.*) execute function public.audit_table_change()', v_tabela);
    -- `always`: vale tambem em sessao que desliga gatilhos comuns.
    execute format('alter table public.%I enable always trigger registro_guarda_anterior', v_tabela);
  end loop;
end
$trilha$;

drop policy if exists trilha_de_registro_so_admin on public.call_control_audit_logs;
create policy trilha_de_registro_so_admin on public.call_control_audit_logs
  as restrictive for select to authenticated
  using (event_type <> 'table_modification' or coalesce(details ->> 'table', '') not in ('audit_logs', 'security_alerts', 'call_control_audit_logs')
         or (select public.is_admin()));
