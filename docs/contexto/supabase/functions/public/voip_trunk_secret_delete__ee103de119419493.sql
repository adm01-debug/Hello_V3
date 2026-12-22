CREATE OR REPLACE FUNCTION public.voip_trunk_secret_delete(p_nome text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'vault', 'pg_temp'
AS $function$
begin
  perform public.assert_voip_trunk_admin();
  delete from vault.secrets where name = p_nome;
end;
$function$
