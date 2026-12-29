CREATE OR REPLACE FUNCTION public.carga_bitrix_textos(p_lote jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_item        jsonb;
  v_ligacao     uuid;
  v_n           integer;
  v_recebidas   integer := 0;
  v_inseridas   integer := 0;
  v_sem_ligacao jsonb := '[]';
  v_recusadas   jsonb := '[]';
begin
  for v_item in select jsonb_array_elements(p_lote) loop
    v_recebidas := v_recebidas + 1;
    select s.id into v_ligacao from public.call_sessions s where s.origem_sistema = 'bitrix' and s.origem_ref = v_item ->> 'ref';
    if not found then
      v_sem_ligacao := v_sem_ligacao || jsonb_build_array(v_item ->> 'ref');
      continue;
    end if;
    begin
      insert into public.transcricoes_antigas (ligacao_id, trechos, segundos, modelo, audio_sha256, transcrita_em)
      select v_ligacao, e.trechos, e.segundos, e.modelo, e.audio_sha256, e.transcrita_em
        from jsonb_to_record(v_item) as e(trechos jsonb, segundos numeric, modelo text, audio_sha256 text, transcrita_em timestamptz)
      on conflict (ligacao_id) do nothing;
      get diagnostics v_n = row_count;
      v_inseridas := v_inseridas + v_n;
    exception when data_exception or integrity_constraint_violation then
      v_recusadas := v_recusadas || jsonb_build_array(v_item ->> 'ref');
    end;
  end loop;
  return jsonb_build_object('recebidas', v_recebidas, 'inseridas', v_inseridas, 'sem_ligacao', v_sem_ligacao, 'recusadas', v_recusadas);
end;
$function$
