CREATE OR REPLACE FUNCTION public.gravacao_recusa_apagar()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  raise exception '%.%: % recusado, ligacao, gravacao, transcricao e registro de escuta nao se apagam (regra do dono, 26/12/2026)',
    tg_table_schema, tg_table_name, tg_op using errcode = '42501';
end;
$function$
