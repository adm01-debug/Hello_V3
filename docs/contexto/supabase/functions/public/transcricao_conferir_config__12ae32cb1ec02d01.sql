CREATE OR REPLACE FUNCTION public.transcricao_conferir_config()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_valida boolean := (select c.valida from public.transcricao_config() c);
begin
  if not v_valida then
    perform public.transcricao_avisar('config', 'Transcrição parada: teto mal configurado',
      'O valor de transcricao_teto_mensal não é válido. As ligações esperam na fila até ele ser corrigido, e nada é cobrado.');
  end if;
  return v_valida;
end;
$function$
