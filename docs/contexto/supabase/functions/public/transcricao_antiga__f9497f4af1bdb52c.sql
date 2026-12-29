CREATE OR REPLACE FUNCTION public.transcricao_antiga(p_ligacao uuid)
 RETURNS TABLE(speaker text, text text, start_time numeric, end_time numeric)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not exists (select 1 from public.ligacoes_com_texto(array[p_ligacao])) then
    -- A mesma resposta para o que nao existe e o que nao e dela: nao conta a ninguem que a ligacao existe.
    raise exception 'Seu acesso nao inclui esta ligacao' using errcode = '42501';
  end if;
  perform public.log_audit_event('transcricao_lida', 'call_session', p_ligacao::text, jsonb_build_object('origem', 'bitrix'));
  return query
    select f.fala ->> 0, f.fala ->> 1, (f.fala ->> 2)::numeric, (f.fala ->> 3)::numeric
      from public.transcricoes_antigas t, jsonb_array_elements(t.trechos) with ordinality f(fala, ordem)
     where t.ligacao_id = p_ligacao
     order by f.ordem;
end;
$function$
