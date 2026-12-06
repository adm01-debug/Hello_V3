-- Etapa 021 — migra as senhas de tronco que ainda estão em XOR para o Vault.
--
-- A etapa 020 criou `voip_trunks.vault_secret_name` e as RPCs
-- `voip_trunk_secret_upsert/_read/_delete`, mas nenhuma migration copiou o valor
-- antigo (`sip_password_encrypted`, XOR base64 com a service_role como chave) para
-- `vault.secrets`. Enquanto isso não acontecer, o caminho XOR continua em uso e a
-- etapa 022 (remover a coluna) não pode entrar.
--
-- Como o XOR só pode ser decifrado na edge (a chave é `SUPABASE_SERVICE_ROLE_KEY`,
-- que não está no banco), a migration não move o valor: ela **cria a fila** em
-- `voip_trunk_senha_pendente()` e a edge `voip-trunks-manage` migra cada linha na
-- primeira vez que a lê (`resolverSenhaDoTrunk`, ação `migrar`). É idempotente e não
-- grava senha em lugar nenhum novo.
--
-- FALHA ESPERADA (de propósito): se o schema `vault` não existir, a view de pendências
-- levanta exceção. Uma migration que "passa" sem cofre disponível daria a falsa
-- impressão de que a etapa 021 está pronta.

do $$
begin
  if to_regclass('vault.secrets') is null then
    raise exception 'etapa 021 exige o schema vault (aplique a 20261129120000 antes)'
      using errcode = '42P01';
  end if;
end;
$$;

-- 2. `sip_password_encrypted` nasceu NOT NULL (20260515170309), então um tronco que já
--    foi para o cofre (etapa 020) não consegue deixar a coluna nula. Soltar o
--    NOT NULL é pré-requisito para a coluna virar "só legado" e ser removida na 022.
alter table public.voip_trunks
  alter column sip_password_encrypted drop not null;

-- 3. Auditoria não pode derrubar a migração da senha.
--
-- `log_critical_rls_event()` (20260522194835) grava em `audit_logs` dentro do gatilho
-- `audit_voip_trunks_change`. Como é `SECURITY DEFINER` sem `exception`, qualquer
-- problema em `audit_logs` (ex.: a constraint de `20261204260000` recriada na mesma
-- tabela) aborta o INSERT/UPDATE no tronco — e a senha nunca chega ao cofre. Auditoria
-- que falha não pode derrubar a operação de negócio: passa a registrar o erro como
-- WARNING e segue. O corpo é o mesmo, com o INSERT envolvido em `begin ... exception`.
create or replace function public.log_critical_rls_event()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid;
begin
  v_user_id := auth.uid();

  begin
    insert into public.audit_logs (
      user_id, action, resource_type, resource_id, details, ip_address
    ) values (
      v_user_id,
      tg_op || '_SENSITIVE',
      tg_table_name,
      case when tg_op = 'DELETE' then old.id::text else new.id::text end,
      jsonb_build_object(
        'operation', tg_op,
        'table', tg_table_name,
        'old_data', case when tg_op in ('DELETE', 'UPDATE') then to_jsonb(old) else null end,
        'new_data', case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) else null end,
        'context', 'Database Trigger'
      ),
      inet_client_addr()::text
    );
  exception when others then
    raise warning 'log_critical_rls_event: auditoria de %.% falhou (%): %',
      tg_table_schema, tg_table_name, sqlstate, sqlerrm;
  end;

  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

-- Troncos cuja senha ainda está só no formato antigo. `security_invoker` para que a
-- RLS de `voip_trunks` continue valendo para quem consultar a view.
create or replace view public.voip_trunk_senha_pendente
with (security_invoker = true)
as
select t.id,
       t.name,
       t.vault_secret_name,
       t.sip_password_encrypted is not null as tem_formato_antigo
  from public.voip_trunks t
 where t.sip_password_encrypted is not null
   and (t.vault_secret_name is null
        or not exists (select 1 from vault.secrets s where s.name = t.vault_secret_name));

comment on view public.voip_trunk_senha_pendente is
  'Etapa 021: troncos com senha só no formato XOR antigo. A edge voip-trunks-manage (ação migrate-pending-passwords) leva cada um para o Vault.';

revoke all on public.voip_trunk_senha_pendente from anon, authenticated;
grant select on public.voip_trunk_senha_pendente to service_role;

-- Contagem para o relatório de fechamento da etapa (service_role apenas).
create or replace function public.voip_trunk_senha_pendente_total()
returns bigint
language sql
security definer
set search_path = public, pg_temp
as $$
  select count(*) from public.voip_trunk_senha_pendente;
$$;

revoke all on function public.voip_trunk_senha_pendente_total() from public, anon, authenticated;
grant execute on function public.voip_trunk_senha_pendente_total() to service_role;
