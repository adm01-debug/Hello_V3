CREATE OR REPLACE FUNCTION public.gravacoes_lista_linhas()
 RETURNS TABLE(id uuid, ligacao_id uuid, gravacao_id uuid, tem_audio boolean, telefone text, cliente_nome text, atendente_nome text, iniciada_em timestamp with time zone, duracao_segundos integer, direcao text, status text, origem text, audio_arquivado boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with regra as materialized (
    select public.gravacao_ve_todas() as todas, array(select public.gravacao_atendentes_visiveis()) as refs
  )
  select coalesce(r.id, s.id), s.id, r.id, r.id is not null, s.caller_phone, s.caller_name, s.agent_name,
         s.started_at, coalesce(s.duration_seconds, r.duration_seconds), s.direction, s.status,
         coalesce(s.origem_sistema, 'hello'),
         -- O som existe na copia local do sistema antigo, mas ainda nao foi trazido para o Hello.
         r.id is null and coalesce(s.origem_detalhe ? 'audio', false)
    from regra, public.call_sessions s
    left join public.call_recordings r on r.call_session_id = s.id
   where s.status not in ('active', 'ringing', 'on_hold') and s.arquivada_em is null
     and (regra.todas or s.atendente_ref = any (regra.refs))
  union all
  select r.id, null, r.id, true, null, null, null, r.recorded_at, r.duration_seconds, null, null,
         case when r.source = 'internal' then 'hello' else r.source end, false
    from regra, public.call_recordings r
   where r.call_session_id is null and (regra.todas or r.atendente_ref = any (regra.refs))
$function$
