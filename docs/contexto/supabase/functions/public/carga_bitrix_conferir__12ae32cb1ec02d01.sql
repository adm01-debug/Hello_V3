CREATE OR REPLACE FUNCTION public.carga_bitrix_conferir()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'ligacoes',            count(s.id),
    'segundos_ligacao',    coalesce(sum(s.duration_seconds), 0),
    'recebidas',           count(s.id) filter (where s.direction = 'inbound'),
    'audio_na_copia',      count(s.id) filter (where s.origem_detalhe ? 'audio'),
    'bytes_na_copia',      coalesce(sum((s.origem_detalhe->'audio'->>'bytes')::bigint), 0),
    'com_audio',           count(r.id),
    'bytes_audio',         coalesce(sum(r.file_size_bytes), 0),
    'segundos_audio',      coalesce(sum(r.duration_seconds), 0),
    'sem_atendente',       count(s.id) filter (where s.atendente_ref is null),
    'primeira',            min(s.started_at),
    'ultima',              max(s.started_at),
    'usuarios',            (select count(*) from public.bitrix_users),
    'usuarios_vinculados', (select count(*) from public.bitrix_users where colaborador_origem_id is not null),
    'arquivos_no_bucket',  (select count(*) from storage.objects
                             where bucket_id = 'call-recordings' and name like 'bitrix/%'))
    from public.call_sessions s
    left join public.call_recordings r on r.call_session_id = s.id
   where s.origem_sistema = 'bitrix'
$function$
