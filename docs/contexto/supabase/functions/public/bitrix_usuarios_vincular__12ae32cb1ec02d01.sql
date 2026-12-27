CREATE OR REPLACE FUNCTION public.bitrix_usuarios_vincular()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  with pessoas as (
    select lower(btrim(e.email)) as email, min(e.origem_id::text)::uuid as origem_id,
           min(public.primeiro_nome_normalizado(e.nome)) as nome
      from public.rh_colaboradores_espelho e
     where nullif(btrim(e.email), '') is not null
     group by 1 having count(*) = 1 -- e-mail repetido nao identifica ninguem
  )
  update public.bitrix_users b
     set colaborador_origem_id = p.origem_id
    from pessoas p
   where b.colaborador_origem_id is null
     and lower(btrim(b.email)) = p.email
     and public.primeiro_nome_normalizado(b.name) = p.nome;
  return null;
end;
$function$
