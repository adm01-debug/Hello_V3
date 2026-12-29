CREATE OR REPLACE FUNCTION public.login_rede(p_endereco text)
 RETURNS text
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare
  v inet;
begin
  -- IPv4 escrito como IPv6 (::ffff:192.0.2.1) e IPv4.
  v := regexp_replace(trim(p_endereco), '^::ffff:(\d+\.\d+\.\d+\.\d+)$', '\1', 'i')::inet;
  return coalesce(case when family(v) = 6 then network(set_masklen(v, 64))::text else host(v) end, 'desconhecido');
exception when others then
  return coalesce(nullif(trim(p_endereco), ''), 'desconhecido');
end;
$function$
