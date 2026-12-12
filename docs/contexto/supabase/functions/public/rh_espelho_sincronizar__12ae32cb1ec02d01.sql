CREATE OR REPLACE FUNCTION public.rh_espelho_sincronizar()
 RETURNS TABLE(origem_total integer, gravados integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_total integer := 0;
  v_gravados integer := 0;
  v_origem_max timestamptz;
BEGIN
  -- Uma leitura so do DP: o dblink e o custo real desta rotina.
  CREATE TEMP TABLE rh_dp_colaboradores ON COMMIT DROP AS
    SELECT * FROM public.dp_ler_colaboradores();

  SELECT count(*), max(c.origem_atualizado_em)
    INTO v_total, v_origem_max
    FROM rh_dp_colaboradores c;

  INSERT INTO public.rh_colaboradores_espelho AS e (
    origem_id, nome, nome_social, cargo, departamento, matricula, email, status,
    data_admissao, data_desligamento, cargo_nivel, cargo_cbo,
    origem_atualizado_em, sincronizado_em, sincronizacao_erro
  )
  SELECT c.origem_id, c.nome, c.nome_social, c.cargo, c.departamento, c.matricula,
         c.email, c.status, c.data_admissao, c.data_desligamento, c.cargo_nivel,
         c.cargo_cbo, c.origem_atualizado_em, now(), NULL
  FROM rh_dp_colaboradores c
  ON CONFLICT (origem_id) DO UPDATE SET
    nome = EXCLUDED.nome,
    nome_social = EXCLUDED.nome_social,
    cargo = EXCLUDED.cargo,
    departamento = EXCLUDED.departamento,
    matricula = EXCLUDED.matricula,
    email = EXCLUDED.email,
    status = EXCLUDED.status,
    data_admissao = EXCLUDED.data_admissao,
    data_desligamento = EXCLUDED.data_desligamento,
    cargo_nivel = EXCLUDED.cargo_nivel,
    cargo_cbo = EXCLUDED.cargo_cbo,
    origem_atualizado_em = EXCLUDED.origem_atualizado_em,
    sincronizado_em = EXCLUDED.sincronizado_em,
    sincronizacao_erro = NULL;

  GET DIAGNOSTICS v_gravados = ROW_COUNT;

  PERFORM public.rh_espelho_registrar_sync(v_origem_max, v_total, NULL);

  RETURN QUERY SELECT v_total, v_gravados;
EXCEPTION
  WHEN OTHERS THEN
    -- A tela mostra "ultima falha: ..." a partir de rh_colaboradores_espelho_estado,
    -- entao o erro fica gravado antes de subir para o cron.
    PERFORM public.rh_espelho_registrar_sync(NULL, NULL, left(SQLERRM, 500));
    RAISE;
END;
$function$
