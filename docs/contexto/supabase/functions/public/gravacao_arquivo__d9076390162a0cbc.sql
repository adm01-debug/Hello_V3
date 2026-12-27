CREATE OR REPLACE FUNCTION public.gravacao_arquivo(p_gravacao uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'call_session_id', r.call_session_id,
    'caminho', case when public.gravacao_caminho_valido(r.file_path) and exists (
                 select 1 from storage.objects o
                  where o.bucket_id = 'call-recordings' and o.name = r.file_path) then r.file_path end)
    from public.call_recordings r
   where r.id = p_gravacao
$function$
