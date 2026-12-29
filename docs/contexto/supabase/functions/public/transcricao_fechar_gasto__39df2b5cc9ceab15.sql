CREATE OR REPLACE FUNCTION public.transcricao_fechar_gasto(p_reserva uuid, p_situacao text, p_segundos numeric)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  update public.transcricao_gastos g
     set situacao = p_situacao,
         custo_usd = case when p_situacao in ('nao_cobrado', 'servico_recusou') then 0
                          when p_segundos > 0 and g.segundos > 0 then round(g.custo_usd * p_segundos / g.segundos, 6)
                          else g.custo_usd end,
         segundos = case when p_segundos > 0 then p_segundos else g.segundos end
   where g.reserva = p_reserva and g.situacao = 'reservado'
$function$
