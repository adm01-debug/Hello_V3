CREATE OR REPLACE FUNCTION public.ligacao_arquivo_auditado()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if coalesce(current_setting('app.arquivando_ligacao', true), '') <> new.id::text then
    perform public.log_audit_event(
      case when new.arquivada_em is null then 'ligacao_reaberta' else 'ligacao_arquivada' end,
      'call_session', new.id::text,
      jsonb_build_object('motivo', new.arquivo_motivo, 'arquivada_por', new.arquivada_por, 'direto_na_tabela', true,
                         'motivo_anterior', old.arquivo_motivo, 'arquivada_por_anterior', old.arquivada_por));
  end if;
  return null;
end;
$function$
