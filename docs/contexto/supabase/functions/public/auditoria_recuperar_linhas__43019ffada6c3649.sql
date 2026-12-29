CREATE OR REPLACE FUNCTION public.auditoria_recuperar_linhas(p_linhas jsonb, p_copia date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
