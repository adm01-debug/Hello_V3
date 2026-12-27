CREATE OR REPLACE FUNCTION public.cleanup_old_data()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  raise exception 'cleanup_old_data: auditoria, controle e qualidade de ligacao nao se apagam (regra do dono)'
    using errcode = '0A000';
end;
$function$
