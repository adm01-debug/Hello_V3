CREATE OR REPLACE FUNCTION public.transcricao_reservar(p_gravacao uuid, p_usuario uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_mes      constant date := date_trunc('month', now() at time zone 'America/Sao_Paulo')::date;
  v_cfg      record;
  v_segundos numeric;
  v_custo    numeric;
  v_gasto    numeric;
  v_situacao text;
  v_reserva  uuid;
begin
  -- Uma reserva por vez no sistema inteiro: a soma do mes e a vaga da gravacao sao conferidas juntas.
  perform pg_advisory_xact_lock(hashtext('transcricao_teto_mensal'));

  select t.situacao into v_situacao from public.gravacao_transcricoes t where t.gravacao_id = p_gravacao
     and not (t.situacao in ('falhou', 'sem_texto') or (t.situacao = 'enviando' and t.pedida_em < now() - interval '5 minutes'));
  if found then
    return jsonb_build_object('situacao', v_situacao);
  end if;

  -- Sem a duracao, supoe o som mais leve que o navegador grava (16 kbps): erra para mais. Zero e negativo sao "nao sei".
  select case when r.duration_seconds > 0 then r.duration_seconds
              when r.file_size_bytes > 0 then ceil(r.file_size_bytes / 2000.0)
              else 1800 end into v_segundos
    from public.call_recordings r where r.id = p_gravacao;
  if not found then
    return jsonb_build_object('situacao', null);
  end if;

  if not public.transcricao_conferir_config() then
    return jsonb_build_object('situacao', 'configuracao_invalida');
  end if;
  select * into v_cfg from public.transcricao_config();
  v_custo := round(v_segundos * v_cfg.preco_hora / 3600, 6);
  select coalesce(sum(g.custo_usd), 0) into v_gasto from public.transcricao_gastos g where g.mes = v_mes;

  if v_cfg.usd = 0 or v_gasto + v_custo > v_cfg.usd then
    insert into public.gravacao_transcricoes as t (gravacao_id, situacao, pedida_por, concluida_em)
    values (p_gravacao, 'sem_texto', p_usuario, now())
    on conflict (gravacao_id) do update set situacao = 'sem_texto', pedida_por = excluded.pedida_por, pedida_em = now(), concluida_em = now();
    -- Zero e desligar de proposito: nao avisa.
    if v_cfg.usd > 0 then
      perform public.transcricao_avisar('teto', 'Teto de transcrição do mês atingido',
        format('O limite de US$ %s foi usado. As próximas ligações do mês ficam sem texto e podem ser transcritas com um clique no mês que vem.', v_cfg.usd));
    end if;
    return jsonb_build_object('situacao', 'sem_texto');
  end if;

  insert into public.gravacao_transcricoes as t (gravacao_id, situacao, pedida_por)
  values (p_gravacao, 'enviando', p_usuario)
  on conflict (gravacao_id) do update
    set situacao = 'enviando', reserva = gen_random_uuid(), pedida_por = excluded.pedida_por, pedida_em = now(), concluida_em = null
  returning t.reserva into v_reserva;
  insert into public.transcricao_gastos (reserva, gravacao_id, mes, segundos, custo_usd) values (v_reserva, p_gravacao, v_mes, v_segundos, v_custo);

  if v_gasto + v_custo >= v_cfg.usd * v_cfg.aviso_percentual / 100 then
    perform public.transcricao_avisar('perto', format('Transcrição do mês em %s%% do limite', floor((v_gasto + v_custo) * 100 / v_cfg.usd)),
      format('Já foram usados US$ %s de US$ %s neste mês. Ao chegar no limite, as próximas ligações ficam sem texto.', round(v_gasto + v_custo, 2), v_cfg.usd));
  end if;
  return jsonb_build_object('situacao', 'reservada', 'reserva', v_reserva);
end;
$function$
