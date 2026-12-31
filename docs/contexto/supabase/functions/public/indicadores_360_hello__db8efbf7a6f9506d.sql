CREATE OR REPLACE FUNCTION public.indicadores_360_hello(p_chave text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  -- Data de estreia (Q51/Q55): antes dela o dado nao e real e nao entra.
  c_estreia constant date := DATE '2027-01-05';
  -- Endereco completo: o clique do diretor abre a tela daqui (o contrato recusa link sem https://).
  c_site constant text := 'https://hello-v3.vercel.app';
  v_empresa    text;
  v_nome       text;
  v_itens      jsonb := '[]'::jsonb;
  v_hoje       date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_base       date;
  v_n          int;
  v_soma       numeric;
BEGIN
  -- ---- 1. autenticacao da chave (o PostgREST traduz 42501 em 401) ----
  SELECT c.nome, c.empresa_id INTO v_nome, v_empresa
    FROM public.indicadores_360_chaves c
   WHERE c.chave_hash = encode(extensions.digest(p_chave, 'sha256'), 'hex')
     AND c.ativo
     AND (c.expira_em IS NULL OR c.expira_em > now())
   LIMIT 1;

  IF v_nome IS NULL THEN
    RAISE EXCEPTION 'chave invalida para indicadores-360' USING ERRCODE = '42501';
  END IF;

  -- Dia de referencia: nunca antes da estreia.
  v_base := GREATEST(v_hoje, c_estreia);

  -- ---- 2. P09.F2.I01 ligacoes feitas (dia) ----
  SELECT count(*), COALESCE(sum(cs.duration_seconds), 0)
    INTO v_n, v_soma
    FROM public.call_sessions cs
   WHERE cs.direction = 'outbound'
     AND cs.status IN ('completed', 'missed', 'failed')
     AND (cs.started_at AT TIME ZONE 'America/Sao_Paulo')::date = v_base;
  IF v_n > 0 THEN
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P09.F2.I01',
      'recorte', jsonb_build_object('empresa', v_empresa, 'setor', NULL, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL),
      'periodo', jsonb_build_object('tipo', 'dia', 'inicio', v_base, 'fim', v_base),
      'valor', v_n, 'unidade', 'ligacoes', 'n_amostra', v_n,
      'referencia_abrir', c_site || '/calls'
    );
  END IF;

  -- ---- 3. P09.F2.I02 ligacoes recebidas (dia) ----
  SELECT count(*), COALESCE(sum(cs.duration_seconds), 0)
    INTO v_n, v_soma
    FROM public.call_sessions cs
   WHERE cs.direction = 'inbound'
     AND (cs.started_at AT TIME ZONE 'America/Sao_Paulo')::date = v_base;
  IF v_n > 0 THEN
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P09.F2.I02',
      'recorte', jsonb_build_object('empresa', v_empresa, 'setor', NULL, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL),
      'periodo', jsonb_build_object('tipo', 'dia', 'inicio', v_base, 'fim', v_base),
      'valor', v_n, 'unidade', 'ligacoes', 'n_amostra', v_n,
      'referencia_abrir', c_site || '/calls'
    );
  END IF;

  -- ---- 4. P09.F1.I05 ligacoes perdidas (dia) ----
  SELECT count(*), 0 INTO v_n, v_soma
    FROM public.call_sessions cs
   WHERE cs.status = 'missed'
     AND (cs.started_at AT TIME ZONE 'America/Sao_Paulo')::date = v_base;
  IF v_n > 0 THEN
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P09.F1.I05',
      'recorte', jsonb_build_object('empresa', v_empresa, 'setor', NULL, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL),
      'periodo', jsonb_build_object('tipo', 'dia', 'inicio', v_base, 'fim', v_base),
      'valor', v_n, 'unidade', 'ligacoes', 'n_amostra', v_n,
      'referencia_abrir', c_site || '/history'
    );
  END IF;

  -- ---- 5. P10.F10.I03 ligacao sem registro (mes) ----
  -- Chamada que aconteceu e ficou sem dono: sem atendente e sem colaborador.
  SELECT count(*), 0 INTO v_n, v_soma
    FROM public.call_sessions cs
   WHERE cs.status = 'completed'
     AND COALESCE(cs.atendente_ref, cs.agent_name, '') = ''
     AND (cs.started_at AT TIME ZONE 'America/Sao_Paulo')::date
         BETWEEN GREATEST(date_trunc('month', v_base)::date, c_estreia) AND v_base;
  IF v_n > 0 THEN
    v_itens := v_itens || jsonb_build_object(
      'codigo', 'P10.F10.I03',
      'recorte', jsonb_build_object('empresa', v_empresa, 'setor', NULL, 'pessoa', NULL, 'cliente', NULL, 'ramo', NULL, 'produto', NULL),
      'periodo', jsonb_build_object('tipo', 'mes', 'inicio', GREATEST(date_trunc('month', v_base)::date, c_estreia), 'fim', v_base),
      'valor', v_n, 'unidade', 'ligacoes', 'n_amostra', v_n,
      'referencia_abrir', c_site || '/history'
    );
  END IF;

  RETURN jsonb_build_object(
    'contrato_versao', '1',
    'fonte', 'hello',
    'gerado_em', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'sinal_de_vida', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'data_de_estreia', to_char(c_estreia, 'YYYY-MM-DD'),
    'itens', v_itens
  );
END;
$function$
