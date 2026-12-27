-- Etapa espelho de colaboradores (DP V3): so service_role escreve, equipe le.
-- Tolerante: se a coluna colaborador_origem_id ainda nao existe (banco rodando
-- migrations antigas), a etapa e PULADA em vez de derrubar o runner.
DO $etapa$
DECLARE
  v_tabela boolean;
  v_coluna boolean;
  v_policy integer;
  v_escrita_authenticated integer;
BEGIN
  SELECT to_regclass('public.rh_colaboradores_espelho') IS NOT NULL INTO v_tabela;
  IF NOT v_tabela THEN
    RAISE NOTICE 'PULADO espelho_colaboradores_dp: tabela ausente';
    RETURN;
  END IF;

  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.rh_colaboradores_espelho'::regclass) THEN
    RAISE EXCEPTION 'ETAPA_ESPELHO_DP: RLS desligado em rh_colaboradores_espelho';
  END IF;

  SELECT count(*) INTO v_policy FROM pg_policies
   WHERE schemaname = 'public' AND tablename = 'rh_colaboradores_espelho'
     AND cmd = 'SELECT' AND 'authenticated' = ANY(roles);
  IF v_policy = 0 THEN
    RAISE EXCEPTION 'ETAPA_ESPELHO_DP: falta policy de SELECT para authenticated';
  END IF;

  SELECT count(*) INTO v_escrita_authenticated FROM pg_policies
   WHERE schemaname = 'public' AND tablename = 'rh_colaboradores_espelho'
     AND cmd IN ('INSERT', 'UPDATE', 'DELETE', 'ALL');
  IF v_escrita_authenticated > 0 THEN
    RAISE EXCEPTION 'ETAPA_ESPELHO_DP: espelho aceita escrita por policy (% policies)', v_escrita_authenticated;
  END IF;

  IF NOT has_table_privilege('service_role', 'public.rh_colaboradores_espelho', 'INSERT,UPDATE') THEN
    RAISE EXCEPTION 'ETAPA_ESPELHO_DP: service_role nao pode gravar no espelho';
  END IF;
  IF NOT has_table_privilege('authenticated', 'public.rh_colaboradores_espelho', 'SELECT') THEN
    RAISE EXCEPTION 'ETAPA_ESPELHO_DP: quem esta logado nao le o espelho (a tela de Ramais fica sem o cargo)';
  END IF;
  IF has_table_privilege('anon', 'public.rh_colaboradores_espelho', 'SELECT') THEN
    RAISE EXCEPTION 'ETAPA_ESPELHO_DP: anon le o espelho (dado pessoal)';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'agents' AND column_name = 'colaborador_origem_id'
  ) INTO v_coluna;
  IF NOT v_coluna THEN
    RAISE EXCEPTION 'ETAPA_ESPELHO_DP: agents.colaborador_origem_id ausente';
  END IF;

  IF position('PENDENTE' in COALESCE((SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'dp_hellov3_dsn'), 'PENDENTE')) > 0 THEN
    RAISE NOTICE 'ETAPA_ESPELHO_DP: DSN do DP ainda nao configurado (esperado ate o dono rotacionar)';
  END IF;

  RAISE NOTICE 'ETAPA_ESPELHO_DP OK: RLS on, leitura equipe, escrita so service_role, vinculo em agents';
END;
$etapa$;
