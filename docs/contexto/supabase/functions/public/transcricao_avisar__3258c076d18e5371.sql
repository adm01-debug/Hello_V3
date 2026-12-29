CREATE OR REPLACE FUNCTION public.transcricao_avisar(p_tipo text, p_titulo text, p_mensagem text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_mes constant date := date_trunc('month', now() at time zone 'America/Sao_Paulo')::date;
begin
  insert into public.transcricao_meses (mes) values (v_mes) on conflict do nothing;
  update public.transcricao_meses
     set avisado_perto_em   = case when p_tipo = 'perto'   then now() else avisado_perto_em end,
         avisado_teto_em    = case when p_tipo = 'teto'    then now() else avisado_teto_em end,
         avisado_servico_em = case when p_tipo = 'servico' then now() else avisado_servico_em end,
         avisado_config_em  = case when p_tipo = 'config'  then now() else avisado_config_em end,
         avisado_desistiu_em = case when p_tipo = 'desistiu' then now() else avisado_desistiu_em end
   where mes = v_mes
     and case p_tipo when 'perto'   then avisado_perto_em is null and avisado_teto_em is null
                     when 'teto'    then avisado_teto_em is null
                     when 'servico' then avisado_servico_em is null or avisado_servico_em < now() - interval '1 day'
                     when 'config'  then avisado_config_em is null or avisado_config_em < now() - interval '1 day'
                     when 'desistiu' then avisado_desistiu_em is null or avisado_desistiu_em < now() - interval '1 day' end;
  if not found then return; end if;
  insert into public.notifications (user_id, title, message, type, category, severity, source_type, source_id, action_url, action_label)
  select distinct ur.user_id, p_titulo, p_mensagem, 'warning', 'system', 'warning', 'system',
         format('transcricao_%s:%s', p_tipo, to_char(v_mes, 'YYYY-MM')), '/recordings', 'Ver gravações'
    from public.user_roles ur
   where ur.role = 'admin' and coalesce(ur.is_active, true) and (ur.expires_at is null or ur.expires_at > now());
exception when others then
  -- O bloco inteiro volta atras, inclusive a marca de avisado: a proxima reserva tenta de novo.
  raise warning 'transcricao: aviso nao gravado: %', sqlerrm;
end;
$function$
