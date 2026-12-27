CREATE OR REPLACE FUNCTION public.gravacao_nao_muda()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_antes jsonb := to_jsonb(old);
  v_agora jsonb := to_jsonb(new);
  v_campo text;
begin
  foreach v_campo in array tg_argv loop
    if v_antes -> v_campo <> 'null'::jsonb and v_antes -> v_campo is distinct from v_agora -> v_campo then
      raise exception '%.%: % nao muda depois de gravado', tg_table_schema, tg_table_name, v_campo
        using errcode = '42501';
    end if;
  end loop;
  return new;
end;
$function$
