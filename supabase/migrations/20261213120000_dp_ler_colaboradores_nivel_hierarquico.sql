-- Corrige dp_ler_colaboradores(): cargos do DP nao tem coluna `nivel`.
--
-- A migration 20261206210000 escreveu `k.nivel` no SQL enviado por dblink ao DP.
-- Medido no DP (frjbfeamybqsejlvmqbl) em 2026-12-12: `public.cargos` tem
-- `nivel_hierarquico integer` (14 cargos, valores 1..5) e nao tem `nivel`.
-- Enquanto `vault.dp_hellov3_dsn` era placeholder o erro nao aparecia, porque a
-- funcao abortava antes no guard de DSN. Com o DSN real (role de leitura
-- `dp_reader`), o cron `sync-colaboradores-dp-hourly` (jobid 147) passou a falhar
-- com `ERROR: 42703: column k.nivel does not exist` - reproduzido em producao
-- com BEGIN/ROLLBACK antes desta correcao.
--
-- Tambem registra o provisionamento feito no DP para o Hello_V3 poder ler o
-- espelho (o DP e outro projeto, entao nao entra como migration la):
--   CREATE ROLE dp_reader LOGIN PASSWORD ... NOSUPERUSER NOCREATEDB NOCREATEROLE;
--   GRANT CONNECT ON DATABASE postgres TO dp_reader;
--   GRANT USAGE ON SCHEMA public TO dp_reader;
--   GRANT SELECT (cargo, cargo_id, data_admissao, data_desligamento, departamento,
--     email, email_corporativo, id, matricula, nome_completo, nome_social, status,
--     updated_at) ON public.colaboradores TO dp_reader;  -- 13 colunas, nenhum grant por tabela
--   GRANT SELECT (cbo, id, nivel_hierarquico) ON public.cargos TO dp_reader;
--   CREATE POLICY dp_reader_select ON public.colaboradores FOR SELECT TO dp_reader USING (true);
--   CREATE POLICY dp_reader_select ON public.cargos FOR SELECT TO dp_reader USING (true);
-- As duas tabelas tem RLS habilitada (colaboradores_self_read, colaboradores_time_read,
-- colaboradores_rh_manage, tenant_cargos); sem uma policy para dp_reader o leitor via
-- 0 linhas. Verificado como dp_reader depois da policy: 16 linhas em colaboradores e a
-- query do contrato retorna 16 (cargo_id e NULL nas 16, entao cargo_nivel sai NULL hoje).
--
-- Idempotente. Nenhum dado alterado, nenhuma funcionalidade removida.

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
$function$;

COMMENT ON FUNCTION public.dp_ler_colaboradores() IS
  'Le colaboradores do DP V3 por dblink (DSN em vault.dp_hellov3_dsn, role dp_reader). cargo_nivel vem de cargos.nivel_hierarquico.';
REVOKE ALL ON FUNCTION public.dp_ler_colaboradores() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dp_ler_colaboradores() TO postgres, service_role;
