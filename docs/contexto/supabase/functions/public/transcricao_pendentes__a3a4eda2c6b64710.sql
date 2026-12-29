CREATE OR REPLACE FUNCTION public.transcricao_pendentes(p_limite integer DEFAULT 5)
 RETURNS SETOF uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select r.id
    from public.transcricao_config() c
    join public.call_recordings r on r.created_at >= c.automatica_desde and coalesce(r.file_path, '') <> ''
    left join public.call_sessions cs on cs.id = r.call_session_id
    left join public.gravacao_transcricoes t on t.gravacao_id = r.id
   where cs.origem_sistema is distinct from 'bitrix'
     and cs.arquivada_em is null
     and (t.gravacao_id is null
          or ((t.situacao = 'falhou' or (t.situacao = 'enviando' and t.pedida_em < now() - interval '15 minutes'))
              -- Espaca as tentativas para atravessar uma queda de horas: a segunda 1 h depois da primeira, a terceira
              -- 6 h depois da segunda.
              and (select case count(*) when 0 then true
                                        when 1 then max(g.criado_em) < now() - interval '1 hour'
                                        when 2 then max(g.criado_em) < now() - interval '6 hours'
                                        else false end
                     from public.transcricao_gastos g where g.gravacao_id = r.id and g.situacao <> 'servico_recusou')))
     -- Servico recusando: espera meia hora em vez de insistir a cada rodada.
     and not exists (select 1 from public.transcricao_gastos g
                      where g.situacao = 'servico_recusou' and g.criado_em > now() - interval '30 minutes')
   order by r.created_at
   limit least(greatest(p_limite, 0), 50)
$function$
