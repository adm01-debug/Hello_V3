CREATE OR REPLACE FUNCTION public.carga_bitrix_gravacoes(p_lote jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_saida jsonb;
begin
  with entrada as (
    select g.ref, g.caminho, g.bytes, g.sha256, g.duracao_segundos,
           s.id as ligacao_id, s.started_at, s.atendente_ref,
           exists (select 1 from storage.objects o
                    where o.bucket_id = 'call-recordings' and o.name = g.caminho
                      and (o.metadata->>'size')::bigint = g.bytes) as no_bucket
      from jsonb_to_recordset(p_lote) as g(
        ref text, caminho text, bytes bigint, sha256 text, duracao_segundos integer)
      left join public.call_sessions s on s.origem_sistema = 'bitrix' and s.origem_ref = g.ref
  ), nova as (
    insert into public.call_recordings (
      call_session_id, file_path, file_size_bytes, sha256, duration_seconds, recorded_at,
      created_at, participant_count, source, atendente_ref)
    select ligacao_id, caminho, bytes, sha256, duracao_segundos, started_at, started_at, 2,
           'bitrix', atendente_ref
      from entrada where ligacao_id is not null and no_bucket
    on conflict (file_path) do nothing
    returning 1
  )
  select jsonb_build_object(
    'recebidas',   (select count(*) from entrada),
    'inseridas',   (select count(*) from nova),
    -- Recusadas voltam pelo numero da origem: a carga mostra quais faltam.
    'sem_ligacao', coalesce((select jsonb_agg(ref) from entrada where ligacao_id is null), '[]'),
    'sem_arquivo', coalesce((select jsonb_agg(ref) from entrada where not no_bucket), '[]'))
    into v_saida;
  return v_saida;
end;
$function$
