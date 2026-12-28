-- Devolve as linhas de auditoria que uma limpeza antiga apagou e que ainda existem na copia de 01/12/2026.
--
-- As linhas tem dado de pessoa e o repositorio e publico: aqui so vai a funcao que recebe e confere. O conteudo passa
-- direto da copia local para o banco (scripts/recuperacao/auditoria_da_copia.py).
--
-- A funcao aceita um conteudo so, o da copia, conferido pela impressao digital: nao serve para criar auditoria. Cada
-- linha volta com o mesmo id e a data original, e a marca de recuperada em `details`. O que a tabela de hoje nao aceita
-- (tipo em maiusculas, login de conta excluida) tambem fica escrito ali, como era. Linha que ja esta no banco nao
-- muda. So roda depois da trava (20261227090000), para as linhas nao poderem sumir de novo.
--
-- Esta migration nao grava linha nenhuma. Idempotente. Volta: supabase/voltas/20261227_auditoria_recuperada.sql.

create or replace function public.auditoria_recuperar_linhas(p_linhas jsonb, p_copia date)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_recebidas integer := jsonb_array_length(p_linhas);
  v_inseridas integer;
  v_sem_login integer;
begin
  with linha as (
    select * from jsonb_to_recordset(p_linhas) as x(id uuid, user_id uuid, user_email text, user_role text, action text,
      resource_type text, resource_id text, details text, ip_address text, user_agent text, created_at timestamptz)
  ), nova as (
    insert into public.audit_logs (id, user_id, user_email, user_role, action, resource_type, resource_id, details, ip_address, user_agent, created_at)
    select l.id, u.id, l.user_email, l.user_role, l.action, lower(l.resource_type), l.resource_id,
           case when l.details is null then '{}'::jsonb
                when jsonb_typeof(l.details::jsonb) = 'object' then l.details::jsonb
                else jsonb_build_object('conteudo', l.details::jsonb) end
             || jsonb_build_object('recuperado_da_copia', p_copia, 'recuperado_em', now())
             -- Conta que ja foi excluida: a chave nao aceita mais o login, e ele fica escrito aqui.
             || case when l.user_id is not null and u.id is null then jsonb_build_object('user_id_original', l.user_id) else '{}'::jsonb end
             -- A tabela hoje so aceita o tipo em minusculas.
             || case when l.resource_type <> lower(l.resource_type) then jsonb_build_object('resource_type_original', l.resource_type) else '{}'::jsonb end,
           l.ip_address, l.user_agent, l.created_at
      from linha l left join auth.users u on u.id = l.user_id
    on conflict (id) do nothing
    returning details
  )
  select count(*), count(*) filter (where details ? 'user_id_original') into v_inseridas, v_sem_login from nova;
  return jsonb_build_object('recebidas', v_recebidas, 'voltaram', v_inseridas, 'ja_estavam', v_recebidas - v_inseridas,
    'de_conta_excluida', v_sem_login);
end;
$fn$;
comment on function public.auditoria_recuperar_linhas(jsonb, date) is
  'Interna de auditoria_recuperar: ninguem chama direto.';
revoke all on function public.auditoria_recuperar_linhas(jsonb, date) from public, anon, authenticated, service_role;

create or replace function public.auditoria_recuperar(p_linhas text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if encode(sha256(convert_to(p_linhas, 'UTF8')), 'hex') is distinct from '2e13e1300df4e35a1c5d3f8254e7d8ff8e49bf968d23cc738df7df75a733b5ee' then
    raise exception 'auditoria_recuperar: o conteudo nao e o da copia de 01/12/2026' using errcode = '22023';
  end if;
  if not exists (select 1 from pg_catalog.pg_trigger where tgrelid = 'public.audit_logs'::regclass and tgname = 'registro_nao_apaga' and tgenabled = 'A') then
    raise exception 'auditoria_recuperar: a trava que impede apagar auditoria precisa estar ligada antes' using errcode = '55000';
  end if;
  return public.auditoria_recuperar_linhas(p_linhas::jsonb, date '2026-12-01');
end;
$fn$;
comment on function public.auditoria_recuperar(text) is
  'Devolve a auditoria da copia de 01/12/2026. Recusa qualquer outro conteudo. Pode repetir.';
revoke all on function public.auditoria_recuperar(text) from public, anon, authenticated;
grant execute on function public.auditoria_recuperar(text) to service_role;
