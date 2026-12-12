CREATE OR REPLACE FUNCTION public.dp_ler_colaboradores()
 RETURNS TABLE(origem_id uuid, nome text, nome_social text, cargo text, departamento text, matricula text, email text, status text, data_admissao date, data_desligamento date, cargo_nivel text, cargo_cbo text, origem_atualizado_em timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_dsn text;
  v_sql text;
BEGIN
  SELECT decrypted_secret INTO v_dsn
    FROM vault.decrypted_secrets WHERE name = 'dp_hellov3_dsn';
  IF v_dsn IS NULL OR position('PENDENTE' in v_dsn) > 0 THEN
    RAISE EXCEPTION 'dp_ler_colaboradores: DSN do DP ausente ou nao configurado (vault.dp_hellov3_dsn)';
  END IF;

  v_sql := $rem$
    SELECT c.id,
           COALESCE(NULLIF(btrim(c.nome_social), ''), c.nome_completo),
           NULLIF(btrim(c.nome_social), ''),
           c.cargo,
           c.departamento,
           c.matricula,
           COALESCE(NULLIF(btrim(c.email), ''), NULLIF(btrim(c.email_corporativo), '')),
           c.status,
           c.data_admissao,
           c.data_desligamento,
           k.nivel_hierarquico::text,
           k.cbo,
           c.updated_at
      FROM public.colaboradores c
      LEFT JOIN public.cargos k ON k.id = c.cargo_id
  $rem$;

  RETURN QUERY
  SELECT * FROM dblink(v_dsn, v_sql) AS t(
    origem_id uuid, nome text, nome_social text, cargo text, departamento text,
    matricula text, email text, status text, data_admissao date, data_desligamento date,
    cargo_nivel text, cargo_cbo text, origem_atualizado_em timestamptz
  );
END;
$function$
