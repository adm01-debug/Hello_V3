CREATE OR REPLACE FUNCTION public.transcricao_reservar(p_gravacao uuid, p_usuario uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_reserva uuid;
  v_situacao text;
begin
  insert into public.gravacao_transcricoes as t (gravacao_id, situacao, pedida_por)
  values (p_gravacao, 'enviando', p_usuario)
  on conflict (gravacao_id) do update
    set situacao = 'enviando', reserva = gen_random_uuid(), pedida_por = excluded.pedida_por,
        pedida_em = now(), concluida_em = null
    where t.situacao = 'falhou'
       or (t.situacao = 'enviando' and t.pedida_em < now() - interval '5 minutes')
  returning t.reserva into v_reserva;
  if v_reserva is not null then
    return jsonb_build_object('situacao', 'reservada', 'reserva', v_reserva);
  end if;
  select t.situacao into v_situacao from public.gravacao_transcricoes t where t.gravacao_id = p_gravacao;
  return jsonb_build_object('situacao', v_situacao);
end;
$function$
