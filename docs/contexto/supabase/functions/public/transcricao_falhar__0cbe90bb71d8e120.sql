CREATE OR REPLACE FUNCTION public.transcricao_falhar(p_gravacao uuid, p_reserva uuid)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  update public.gravacao_transcricoes set situacao = 'falhou', concluida_em = now()
   where gravacao_id = p_gravacao and reserva = p_reserva and situacao = 'enviando'
$function$
