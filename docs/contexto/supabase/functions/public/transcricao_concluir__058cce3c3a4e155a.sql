CREATE OR REPLACE FUNCTION public.transcricao_concluir(p_gravacao uuid, p_reserva uuid, p_trechos jsonb, p_segundos numeric DEFAULT NULL::numeric)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_valeu boolean;
begin
  if jsonb_array_length(p_trechos) = 0 then
    raise exception 'transcricao sem texto' using errcode = '22023';
  end if;
  update public.gravacao_transcricoes
     set situacao = 'pronta', concluida_em = now()
   where gravacao_id = p_gravacao and reserva = p_reserva and situacao = 'enviando';
  v_valeu := found;
  -- Reserva perdida tambem foi paga: o gasto fecha dos dois jeitos.
  perform public.transcricao_fechar_gasto(p_reserva, 'cobrado', p_segundos);
  if not v_valeu then
    return false;
  end if;
  insert into public.call_transcriptions (gravacao_id, call_session_id, speaker, text, start_time, end_time)
  select r.id, r.call_session_id, t.speaker, t.text, t.start_time, t.end_time
    from public.call_recordings r,
         jsonb_to_recordset(p_trechos) as t(speaker text, text text, start_time numeric, end_time numeric)
   where r.id = p_gravacao;
  return true;
end;
$function$
