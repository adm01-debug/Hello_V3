-- Espelho rastreavel dos colaboradores do Departamento Pessoal V3 (frjbfeamybqsejlvmqbl).
--
-- O DP e o dono do colaborador e do cargo. O Hello V3 precisa da pessoa em tres
-- pontos: `agents` (quem atende), `user_profiles.full_name` e qualquer tela que
-- mostre "agente". Antes disto cada agente era digitado a mao e o cargo nao
-- existia em lugar nenhum.
--
-- Contrato (docs/espelho-colaboradores-dp.md no Singu_V2 e regra de espelho aqui):
--   * o espelho NUNCA e editado no Hello: toda linha carrega `origem_id`;
--   * a sincronizacao e idempotente e roda pela edge `sync-colaboradores-dp`;
--   * o DP e lido por dblink com um papel de privilegio minimo cujo DSN mora no
--     Vault (`dp_hellov3_dsn`), nunca em texto de migration.
--
-- Idempotente: pode rodar em producao sem duplicar nada.

CREATE EXTENSION IF NOT EXISTS dblink;

CREATE TABLE IF NOT EXISTS public.rh_colaboradores_espelho (
  origem_id UUID PRIMARY KEY,
  nome TEXT NOT NULL,
  nome_social TEXT,
  cargo TEXT NOT NULL,
  departamento TEXT,
  matricula TEXT,
  email TEXT,
  status TEXT NOT NULL,
  data_admissao DATE,
  data_desligamento DATE,
  -- `cargos.nivel`/`cbo` do DP, quando o cargo tem cadastro no catalogo
  cargo_nivel TEXT,
  cargo_cbo TEXT,
  origem_atualizado_em TIMESTAMPTZ,
  sincronizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  sincronizacao_erro TEXT
);

COMMENT ON TABLE public.rh_colaboradores_espelho IS
  'Espelho somente-leitura de public.colaboradores (Departamento Pessoal V3). Dono do dado: DP V3.';
COMMENT ON COLUMN public.rh_colaboradores_espelho.origem_id IS
  'public.colaboradores.id no DP V3 (frjbfeamybqsejlvmqbl). Chave de referencia para qualquer vinculo no Hello.';

CREATE INDEX IF NOT EXISTS idx_rh_colaboradores_espelho_email
  ON public.rh_colaboradores_espelho (lower(email)) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_rh_colaboradores_espelho_status
  ON public.rh_colaboradores_espelho (status);

ALTER TABLE public.rh_colaboradores_espelho ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Equipe ve o espelho de colaboradores" ON public.rh_colaboradores_espelho;
CREATE POLICY "Equipe ve o espelho de colaboradores"
  ON public.rh_colaboradores_espelho FOR SELECT
  TO authenticated
  USING (true);

-- Escrita so pela edge (service_role) — nao existe policy de INSERT/UPDATE/DELETE.
REVOKE ALL ON public.rh_colaboradores_espelho FROM anon, authenticated;
GRANT SELECT ON public.rh_colaboradores_espelho TO authenticated;
GRANT ALL ON public.rh_colaboradores_espelho TO service_role;

-- Vinculo agente -> colaborador: o agente ganha o id do DP, sem copiar cargo.
ALTER TABLE public.agents
  ADD COLUMN IF NOT EXISTS colaborador_origem_id UUID;

COMMENT ON COLUMN public.agents.colaborador_origem_id IS
  'public.colaboradores.id no DP V3. Fonte do cargo/departamento; o Hello nao edita.';

ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS colaborador_origem_id UUID;

COMMENT ON COLUMN public.user_profiles.colaborador_origem_id IS
  'public.colaboradores.id no DP V3 (frjbfeamybqsejlvmqbl).';

-- DSN de leitura do DP. Criado como placeholder inerte: o valor real entra
-- pelo secret da edge e por `vault.update_secret` operado pelo dono; enquanto
-- o DSN nao for valido a sincronizacao falha com erro visivel, nao em silencio.
DO $guard$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM vault.secrets WHERE name = 'dp_hellov3_dsn') THEN
    PERFORM vault.create_secret(
      'host=db.frjbfeamybqsejlvmqbl.supabase.co port=5432 dbname=postgres user=dp_reader password=PENDENTE sslmode=require connect_timeout=5',
      'dp_hellov3_dsn',
      'DSN de leitura (role dp_reader) do Departamento Pessoal V3 usado pelo espelho rh_colaboradores_espelho'
    );
  END IF;
END
$guard$;

-- Leitura do DP por dblink. O DSN (`dp_hellov3_dsn` no Vault) aponta para o
-- projeto do DP com o papel `dp_reader`, que so tem SELECT nas colunas que o
-- espelho usa. Sem DSN valido a funcao falha alto: a edge devolve erro e o
-- cron registra, em vez de gravar espelho vazio e parecer que sincronizou.
--
-- O corpo fica em bloco $fn$ unico: `$sql$ ... $sql$` aninhado quebraria a
-- leitura do arquivo no runner de migrations.
CREATE OR REPLACE FUNCTION public.dp_ler_colaboradores()
RETURNS TABLE (
  origem_id uuid,
  nome text,
  nome_social text,
  cargo text,
  departamento text,
  matricula text,
  email text,
  status text,
  data_admissao date,
  data_desligamento date,
  cargo_nivel text,
  cargo_cbo text,
  origem_atualizado_em timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $fn$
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
           k.nivel,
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
$fn$;

COMMENT ON FUNCTION public.dp_ler_colaboradores() IS
  'Le public.colaboradores (DP V3) por dblink com vault.dp_hellov3_dsn. Chamada apenas pela edge sync-colaboradores-dp.';

REVOKE ALL ON FUNCTION public.dp_ler_colaboradores() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dp_ler_colaboradores() TO postgres, service_role;

-- Marca d''agua da sincronizacao: uma linha, escrita so pela edge (service_role).
CREATE TABLE IF NOT EXISTS public.rh_colaboradores_espelho_estado (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  origem_max_atualizado_em timestamptz,
  origem_total integer,
  sincronizado_em timestamptz,
  verificado_em timestamptz NOT NULL DEFAULT now(),
  ultimo_erro text
);
COMMENT ON TABLE public.rh_colaboradores_espelho_estado IS
  'Marca d''agua do espelho de colaboradores (uma linha). Dono: edge sync-colaboradores-dp.';

ALTER TABLE public.rh_colaboradores_espelho_estado ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Equipe ve o estado do espelho de colaboradores" ON public.rh_colaboradores_espelho_estado;
CREATE POLICY "Equipe ve o estado do espelho de colaboradores"
  ON public.rh_colaboradores_espelho_estado FOR SELECT
  TO authenticated
  USING (true);
REVOKE ALL ON public.rh_colaboradores_espelho_estado FROM anon, authenticated;
GRANT SELECT ON public.rh_colaboradores_espelho_estado TO authenticated;
GRANT ALL ON public.rh_colaboradores_espelho_estado TO service_role;

-- Dispara a edge de sincronizacao de hora em hora. O token e dedicado, no
-- Vault, no mesmo padrao dos outros crons (nunca a anon key, que esta no bundle).
DO $guard$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM vault.secrets WHERE name = 'colaboradores_dp_cron_token') THEN
    PERFORM vault.create_secret(
      replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
      'colaboradores_dp_cron_token',
      'Token do cron horario da edge sync-colaboradores-dp'
    );
  END IF;
END
$guard$;

-- Quem escreveu por ultimo numa linha do espelho, quando ela foi escrita e o
-- erro da ultima sync mal-sucedida. A tela mostra "sincronizado ha X" e
-- "ultima falha: ...", entao o cron precisa deixar isso gravado mesmo quando a
-- edge nao chega a rodar.
CREATE OR REPLACE FUNCTION public.rh_espelho_registrar_sync(
  p_origem_max timestamptz DEFAULT NULL,
  p_total integer DEFAULT NULL,
  p_erro text DEFAULT NULL
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $fn$
  INSERT INTO public.rh_colaboradores_espelho_estado AS e
    (id, origem_max_atualizado_em, origem_total, sincronizado_em, verificado_em, ultimo_erro)
  VALUES (
    true,
    p_origem_max,
    p_total,
    CASE WHEN p_erro IS NULL THEN now() END,
    now(),
    p_erro
  )
  ON CONFLICT (id) DO UPDATE SET
    origem_max_atualizado_em = COALESCE(EXCLUDED.origem_max_atualizado_em, e.origem_max_atualizado_em),
    origem_total = COALESCE(EXCLUDED.origem_total, e.origem_total),
    sincronizado_em = COALESCE(EXCLUDED.sincronizado_em, e.sincronizado_em),
    verificado_em = EXCLUDED.verificado_em,
    ultimo_erro = EXCLUDED.ultimo_erro;
$fn$;
REVOKE ALL ON FUNCTION public.rh_espelho_registrar_sync(timestamptz, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rh_espelho_registrar_sync(timestamptz, integer, text) TO postgres, service_role;

SELECT cron.unschedule('sync-colaboradores-dp-hourly')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'sync-colaboradores-dp-hourly');

SELECT cron.schedule(
  'sync-colaboradores-dp-hourly',
  '20 * * * *',
  $job$
    SELECT net.http_post(
      url := public.edge_function_url('sync-colaboradores-dp'),
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'colaboradores_dp_cron_token')
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 120000
    );
  $job$
);

-- Limpa a resposta pendente do pg_net depois de cada disparo. A edge em si
-- registra sucesso e erro em rh_colaboradores_espelho_estado; aqui so se evita
-- acumular resposta HTTP sem leitor.
SELECT cron.unschedule('sync-colaboradores-dp-limpar-respostas')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'sync-colaboradores-dp-limpar-respostas');

SELECT cron.schedule(
  'sync-colaboradores-dp-limpar-respostas',
  '25 * * * *',
  $job$
    DELETE FROM net._http_response WHERE created < now() - interval '1 day';
  $job$
);
