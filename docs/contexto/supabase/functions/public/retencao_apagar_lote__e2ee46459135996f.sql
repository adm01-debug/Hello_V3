CREATE OR REPLACE FUNCTION public.retencao_apagar_lote(p_tabela text, p_prazo_dias integer, p_lote integer DEFAULT 5000)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_total integer := 0;
  v_lote integer;
begin
  if p_tabela not in ('login_attempts','call_quality_metrics','voip_trunk_health_checks',
                      'rls_audit_logs','webhook_flush_metrics') then
    raise exception 'retencao_apagar_lote: tabela nao permitida %', p_tabela;
  end if;
  if p_prazo_dias < 1 then
    raise exception 'retencao_apagar_lote: prazo invalido %', p_prazo_dias;
  end if;

  loop
    execute format(
      'delete from public.%I where ctid in (select ctid from public.%I where created_at < now() - make_interval(days => $1) limit $2)',
      p_tabela, p_tabela)
      using p_prazo_dias, p_lote;
    get diagnostics v_lote = row_count;
    v_total := v_total + v_lote;
    exit when v_lote < p_lote;
  end loop;

  insert into public.retencao_execucoes (classe, apagadas) values (p_tabela, v_total);
  return v_total;
end;
$function$
