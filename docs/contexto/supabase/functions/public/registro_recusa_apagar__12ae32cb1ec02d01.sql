CREATE OR REPLACE FUNCTION public.registro_recusa_apagar()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  raise exception '%.%: % recusado, registro nao se apaga (regra do dono, 27/12/2026)', tg_table_schema, tg_table_name, tg_op
    using errcode = '42501';
end;
$function$
