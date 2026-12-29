CREATE OR REPLACE FUNCTION public.transcricao_config()
 RETURNS TABLE(usd numeric, preco_hora numeric, aviso_percentual numeric, automatica_desde timestamp with time zone, valida boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v jsonb;
begin
  select s.value into v from public.system_settings s where s.key = 'transcricao_teto_mensal';
  if jsonb_typeof(v) = 'object' and jsonb_typeof(v -> 'usd') = 'number' and jsonb_typeof(v -> 'preco_hora') = 'number'
     and (v ->> 'usd')::numeric >= 0 and (v ->> 'preco_hora')::numeric > 0 then
    usd := (v ->> 'usd')::numeric;
    preco_hora := (v ->> 'preco_hora')::numeric;
    valida := true;
  else
    usd := 0; preco_hora := 0; valida := false;
  end if;
  aviso_percentual := case when jsonb_typeof(v -> 'aviso_percentual') = 'number' then (v ->> 'aviso_percentual')::numeric else 80 end;
  begin
    automatica_desde := (v ->> 'automatica_desde')::timestamptz;
  exception when others then
    automatica_desde := null;
  end;
  return next;
end;
$function$
