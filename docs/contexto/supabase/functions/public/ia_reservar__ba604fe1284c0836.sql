CREATE OR REPLACE FUNCTION public.ia_reservar(p_funcao text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_dia    constant date := (now() at time zone 'America/Sao_Paulo')::date;
  v_cfg    jsonb;
  v_texto  text;
  v_valida boolean;
  v_teto   integer := 0;
  v_n      integer;
begin
  select s.value into v_cfg from public.system_settings s where s.key = 'ia_teto_diario';
  -- Excecao escrita para a funcao vale mesmo quando esta errada: nao cai no padrao.
  if v_cfg ? 'funcoes' and jsonb_typeof(v_cfg -> 'funcoes') <> 'object' then
    v_texto := null;
  elsif v_cfg -> 'funcoes' ? p_funcao then
    v_texto := v_cfg -> 'funcoes' ->> p_funcao;
  else
    v_texto := v_cfg ->> 'padrao';
  end if;
  -- Ate 6 digitos: numero negativo, quebrado ou texto e configuracao invalida.
  v_valida := coalesce(v_texto ~ '^[0-9]{1,6}$', false);
  if v_valida then v_teto := v_texto::integer; end if;

  insert into public.ia_uso_diario (funcao, dia, teto) values (p_funcao, v_dia, v_teto) on conflict do nothing;

  -- Conta e confere no mesmo comando: chamadas ao mesmo tempo nao passam do teto.
  update public.ia_uso_diario set chamadas = chamadas + 1, teto = v_teto
   where funcao = p_funcao and dia = v_dia and chamadas < v_teto
  returning chamadas into v_n;
  if v_n is null then
    update public.ia_uso_diario set recusadas = recusadas + 1, teto = v_teto where funcao = p_funcao and dia = v_dia;
  end if;

  -- Avisa ao usar a ultima vaga ou na primeira recusa, o que vier antes; uma vez por dia. Zero de proposito nao avisa.
  -- Aviso que falha nao derruba a reserva: fica para a proxima chamada.
  if (v_n is null or v_n = v_teto) and not (v_valida and v_teto = 0) then
    begin
      update public.ia_uso_diario set avisado_em = now() where funcao = p_funcao and dia = v_dia and avisado_em is null;
      if found then
        insert into public.notifications (user_id, title, message, type, category, severity, source_type, source_id, metadata)
        select distinct ur.user_id,
               case when v_valida then 'Limite diário de IA atingido' else 'Limite diário de IA mal configurado' end,
               case when v_valida
                 then format('A função %s chegou ao limite de %s chamadas de IA hoje e volta amanhã.', p_funcao, v_teto)
                 else format('A função %s está recusando tudo: o valor dela em ia_teto_diario não é um número válido.', p_funcao) end,
               'warning', 'system', 'warning', 'system',
               format('ia_teto:%s:%s', p_funcao, v_dia),
               jsonb_build_object('funcao', p_funcao, 'dia', v_dia, 'teto', v_teto)
          from public.user_roles ur
         where ur.role = 'admin' and coalesce(ur.is_active, true) and (ur.expires_at is null or ur.expires_at > now());
      end if;
    exception when others then
      raise warning 'ia_reservar: aviso de % nao gravado: %', p_funcao, sqlerrm;
    end;
  end if;

  return jsonb_build_object('permitido', v_n is not null, 'chamadas', v_n, 'teto', v_teto);
end;
$function$
