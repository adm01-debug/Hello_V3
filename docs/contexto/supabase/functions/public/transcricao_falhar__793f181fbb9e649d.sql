CREATE OR REPLACE FUNCTION public.transcricao_falhar(p_gravacao uuid, p_reserva uuid, p_desfecho text DEFAULT 'incerto'::text, p_segundos numeric DEFAULT NULL::numeric)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if p_desfecho not in ('incerto', 'nao_cobrado', 'servico_recusou', 'sem_fala') then
    raise exception 'desfecho invalido: %', p_desfecho using errcode = '22023';
  end if;
  update public.gravacao_transcricoes
     set situacao = case when p_desfecho = 'sem_fala' then 'sem_fala' else 'falhou' end, concluida_em = now()
   where gravacao_id = p_gravacao and reserva = p_reserva and situacao = 'enviando';
  perform public.transcricao_fechar_gasto(p_reserva, case when p_desfecho = 'sem_fala' then 'cobrado' else p_desfecho end, p_segundos);
  if p_desfecho = 'servico_recusou' then
    perform public.transcricao_avisar('servico', 'Transcrição parada: o serviço recusou',
      'O serviço de transcrição recusou o pedido. Confira a chave e o crédito. As ligações esperam na fila e nada foi cobrado.');
  elsif p_desfecho <> 'sem_fala' and (select count(*) from public.transcricao_gastos g
                                       where g.gravacao_id = p_gravacao and g.situacao <> 'servico_recusou') >= 3 then
    perform public.transcricao_avisar('desistiu', 'Ligação sem texto depois de três tentativas',
      'O serviço de transcrição falhou três vezes na mesma ligação, em cerca de sete horas. Um clique em transcrever tenta de novo.');
  end if;
end;
$function$
