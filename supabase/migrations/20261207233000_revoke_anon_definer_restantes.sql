-- Hardening (auditoria 2026-12-05, secao "Fora do plano"): fecha as ultimas
-- funcoes SECURITY DEFINER que `anon` ainda executava.
--
-- Medido em producao em 2026-12-07 (`pg_proc` + `has_function_privilege`):
-- depois das migrations 20261122183000 e 20261205005500 sobraram 10 funcoes
-- SECURITY DEFINER com EXECUTE para `anon`. As migrations que as criaram fazem
-- `REVOKE ALL ... FROM PUBLIC` e `GRANT ... TO service_role`, mas o Supabase
-- concede EXECUTE a `anon`/`authenticated` por default privilege em funcao nova
-- de `public` - o REVOKE FROM PUBLIC nao tira essa concessao explicita.
--
-- Gravidade por funcao (todas rodam como o dono, ignorando RLS):
--  - `purgar_logs_por_classe`, `purgar_cron_job_run_details`: apagam log e
--    historico de cron. Chamavel sem login, sem rate limit.
--  - `registrar_indices_sem_uso`, `descartar_indice`: escrevem a tabela de
--    indices sem uso / derrubam indice de verdade.
--  - `status_trunk_daily`, `status_webhook_daily`: relatorio diario, chamado
--    pela tela /status como `authenticated` - so `anon` sai.
--  - `call_scorecards_valida_transicao`, `dialer_queue_espelha_campanha`,
--    `geo_restrictions_protege_ultimo`, `geo_settings_exige_lista`: funcoes de
--    trigger. Trigger nao checa EXECUTE, entao revogar nao quebra a regra.
--
-- Idempotente: `REVOKE` de privilegio inexistente e no-op.

do $$
declare
  v_assinaturas text[] := array[
    'public.call_scorecards_valida_transicao()',
    'public.dialer_queue_espelha_campanha()',
    'public.geo_restrictions_protege_ultimo()',
    'public.geo_settings_exige_lista()',
    'public.descartar_indice(text)',
    'public.purgar_logs_por_classe(integer)',
    'public.purgar_cron_job_run_details(integer)',
    'public.registrar_indices_sem_uso()'
  ];
  -- Relatorio da tela /status: continua disponivel para quem esta logado.
  v_assinaturas_autenticado text[] := array[
    'public.status_trunk_daily(integer)',
    'public.status_webhook_daily(integer)'
  ];
  v_assinatura text;
begin
  foreach v_assinatura in array v_assinaturas loop
    if to_regprocedure(v_assinatura) is null then
      continue;
    end if;
    execute format('revoke all on function %s from public, anon, authenticated', v_assinatura);
    execute format('grant execute on function %s to service_role', v_assinatura);
  end loop;

  foreach v_assinatura in array v_assinaturas_autenticado loop
    if to_regprocedure(v_assinatura) is null then
      continue;
    end if;
    execute format('revoke all on function %s from public, anon', v_assinatura);
    execute format('grant execute on function %s to authenticated, service_role', v_assinatura);
  end loop;
end;
$$;

comment on function public.descartar_indice(text) is
  'Admin: derruba indice medido como sem uso. service_role apenas (hardening 2026-12-07).';
