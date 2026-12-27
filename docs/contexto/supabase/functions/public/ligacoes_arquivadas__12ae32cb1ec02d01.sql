CREATE OR REPLACE FUNCTION public.ligacoes_arquivadas()
 RETURNS TABLE(ligacao_id uuid, cliente_nome text, telefone text, atendente_nome text, iniciada_em timestamp with time zone, duracao_segundos integer, arquivada_em timestamp with time zone, arquivada_por_nome text, motivo text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select s.id, s.caller_name, s.caller_phone, s.agent_name, s.started_at, s.duration_seconds, s.arquivada_em,
         (select coalesce(p.full_name, p.email) from public.user_profiles p where p.id = s.arquivada_por), s.arquivo_motivo
    from public.call_sessions s
   where s.arquivada_em is not null
     and public.gravacao_papel() in ('admin', 'supervisor')
     and (public.gravacao_ve_todas() or s.atendente_ref in (select public.gravacao_atendentes_visiveis()))
   order by s.arquivada_em desc
$function$
