CREATE OR REPLACE FUNCTION public.gravacao_registrar_escuta(p_gravacao uuid, p_finalidade text DEFAULT 'ouvir'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid     uuid := auth.uid();
  v_ligacao uuid;
  v_ref     text;
  v_colab   uuid;
  v_agente  uuid;
  v_acesso  text;
  v_nome    text;
  v_id      uuid;
begin
  if v_uid is null then
    raise exception 'sessao ausente' using errcode = '42501';
  end if;

  select r.call_session_id, r.atendente_ref into v_ligacao, v_ref
    from public.call_recordings r where r.id = p_gravacao;
  if not found then
    return jsonb_build_object('permitido', false, 'motivo', 'NAO_ENCONTRADA');
  end if;

  select p.agent_id, coalesce(p.colaborador_origem_id, a.colaborador_origem_id), p.full_name
    into v_agente, v_colab, v_nome
    from public.user_profiles p left join public.agents a on a.id = p.agent_id
   where p.id = v_uid;

  if v_ref in (select public.gravacao_atendentes_visiveis()) then
    v_acesso := case
      when v_ref = 'agente:' || v_agente
        or exists (select 1 from public.agents a
                    where 'agente:' || a.id = v_ref and a.colaborador_origem_id = v_colab)
        or exists (select 1 from public.bitrix_users b
                    where 'bitrix:' || b.id = v_ref and b.colaborador_origem_id = v_colab)
      then 'propria' else 'equipe' end;
  elsif public.gravacao_ve_todas() then
    v_acesso := 'todas';
  end if;

  insert into public.gravacao_escutas
    (gravacao_id, ligacao_id, usuario_id, usuario_nome, usuario_email, papel, acesso, finalidade, resultado)
  values
    (p_gravacao, v_ligacao, v_uid, v_nome,
     (select u.email from auth.users u where u.id = v_uid),
     public.gravacao_papel(), v_acesso, p_finalidade,
     case when v_acesso is null then 'negada' else 'liberada' end)
  returning id into v_id;

  return jsonb_strip_nulls(jsonb_build_object(
    'permitido', v_acesso is not null,
    'motivo',    case when v_acesso is null then 'SEM_PERMISSAO' end,
    'escuta_id', v_id));
end;
$function$
