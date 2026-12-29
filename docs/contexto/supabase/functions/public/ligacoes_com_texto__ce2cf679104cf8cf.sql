CREATE OR REPLACE FUNCTION public.ligacoes_com_texto(p_ligacoes uuid[])
 RETURNS SETOF uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select t.ligacao_id
    from public.transcricoes_antigas t
    join public.call_sessions s on s.id = t.ligacao_id
   where t.ligacao_id = any (p_ligacoes) and s.arquivada_em is null
     and ((select public.gravacao_ve_todas()) or s.atendente_ref in (select public.gravacao_atendentes_visiveis()))
$function$
