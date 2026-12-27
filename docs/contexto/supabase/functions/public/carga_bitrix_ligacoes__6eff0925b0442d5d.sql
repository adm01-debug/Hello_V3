CREATE OR REPLACE FUNCTION public.carga_bitrix_ligacoes(p_lote jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_recebidas   integer := jsonb_array_length(p_lote);
  v_inseridas   integer;
  v_atualizadas integer;
begin
  with gravadas as (
  insert into public.call_sessions as s (
    caller_name, caller_phone, agent_name, atendente_ref, started_at, ended_at, duration_seconds,
    status, direction, created_at, bitrix_call_id, origem_sistema, origem_ref,
    cliente_singu_contato_id, cliente_singu_empresa_id, origem_detalhe)
  select l.cliente_nome, l.telefone, l.atendente_nome, 'bitrix:' || l.atendente_id,
         l.iniciada_em, l.iniciada_em + make_interval(secs => coalesce(l.duracao_segundos, 0)),
         l.duracao_segundos, l.status, l.direcao, l.iniciada_em, l.call_id, 'bitrix', l.ref,
         l.singu_contato_id, l.singu_empresa_id, l.detalhe
    from jsonb_to_recordset(p_lote) as l(
      ref text, call_id text, telefone text, cliente_nome text, atendente_id text, atendente_nome text,
      iniciada_em timestamptz, duracao_segundos integer, status text, direcao text,
      singu_contato_id uuid, singu_empresa_id uuid, detalhe jsonb)
  on conflict (origem_ref) where origem_sistema = 'bitrix' do update
    set caller_name              = coalesce(excluded.caller_name, s.caller_name),
        cliente_singu_contato_id = coalesce(excluded.cliente_singu_contato_id, s.cliente_singu_contato_id),
        cliente_singu_empresa_id = coalesce(excluded.cliente_singu_empresa_id, s.cliente_singu_empresa_id),
        origem_detalhe           = coalesce(s.origem_detalhe, '{}') || coalesce(excluded.origem_detalhe, '{}')
    where (coalesce(excluded.caller_name, s.caller_name),
           coalesce(excluded.cliente_singu_contato_id, s.cliente_singu_contato_id),
           coalesce(excluded.cliente_singu_empresa_id, s.cliente_singu_empresa_id),
           coalesce(s.origem_detalhe, '{}') || coalesce(excluded.origem_detalhe, '{}'))
      is distinct from
          (s.caller_name, s.cliente_singu_contato_id, s.cliente_singu_empresa_id, s.origem_detalhe)
  returning (xmax = 0) as nova -- xmax zerado = linha criada agora
  )
  select count(*) filter (where nova), count(*) filter (where not nova)
    into v_inseridas, v_atualizadas from gravadas;
  return jsonb_build_object('recebidas', v_recebidas, 'inseridas', v_inseridas,
                            'atualizadas', v_atualizadas,
                            'ja_existiam', v_recebidas - v_inseridas - v_atualizadas);
end;
$function$
