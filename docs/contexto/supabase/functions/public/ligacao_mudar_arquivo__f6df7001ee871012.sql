CREATE OR REPLACE FUNCTION public.ligacao_mudar_arquivo(p_ligacao uuid, p_motivo text, p_arquivar boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_motivo text := btrim(coalesce(p_motivo, ''));
  v_antes  public.call_sessions%rowtype;
begin
  if coalesce(public.gravacao_papel(), '') not in ('admin', 'supervisor') or not public.ligacao_ouvivel(p_ligacao) then
    raise exception 'Seu acesso nao permite arquivar esta ligacao' using errcode = '42501';
  end if;
  if char_length(v_motivo) not between 5 and 500 then
    raise exception 'Escreva o motivo (de 5 a 500 letras)' using errcode = '22023';
  end if;
  select * into v_antes from public.call_sessions where id = p_ligacao for update;
  if not found then
    raise exception 'Ligacao nao encontrada' using errcode = 'P0002';
  end if;
  if (v_antes.arquivada_em is not null) = p_arquivar then
    raise exception 'A ligacao ja esta %', case when p_arquivar then 'arquivada' else 'aberta' end using errcode = '55000';
  end if;
  if p_arquivar and v_antes.status in ('active', 'ringing', 'on_hold') then
    raise exception 'Ligacao em andamento nao se arquiva' using errcode = '55000';
  end if;

  perform set_config('app.arquivando_ligacao', p_ligacao::text, true);
  update public.call_sessions
     set arquivada_em   = case when p_arquivar then now() end,
         arquivada_por  = case when p_arquivar then auth.uid() end,
         arquivo_motivo = case when p_arquivar then v_motivo end
   where id = p_ligacao;
  perform set_config('app.arquivando_ligacao', '', true);

  perform public.log_audit_event(
    case when p_arquivar then 'ligacao_arquivada' else 'ligacao_reaberta' end, 'call_session', p_ligacao::text,
    jsonb_build_object('motivo', v_motivo, 'arquivada_em', v_antes.arquivada_em,
                       'arquivada_por', v_antes.arquivada_por, 'motivo_anterior', v_antes.arquivo_motivo));
end;
$function$
