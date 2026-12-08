-- Etapa 225 (seguimento): a auditoria de conflito do lock otimista se perdia fora de producao.
--
-- O conflito e gravado em `optimistic_lock_conflicts` e, logo depois, o trigger lanca
-- `OPTIMISTIC_LOCK_CONFLICT` para recusar a escrita. Como esse RAISE EXCEPTION aborta a
-- subtransacao do trigger, o INSERT local feito ali era DESFEITO junto — a recusa saia
-- sem rastro nenhum. Em producao isso nunca apareceu porque o INSERT vai por `dblink`
-- (outra sessao, outro commit, nao participa da transacao que aborta). Mas o caminho
-- do dblink tem duas fragilidades que anulavam a auditoria em qualquer outro ambiente:
--
-- 1. `enforce_optimistic_lock` declara `SET search_path TO 'public'`, e `dblink` nao
--    nasce em `public` num banco criado do zero — em producao ele foi instalado em
--    `public` por historico, num projeto novo/supabase local fica em `extensions`.
--    Toda chamada levantava `function dblink_exec(text, unknown) does not exist`.
--
-- 2. Quando o dblink falhava, o fallback local esbarrava na RLS: a funcao e
--    SECURITY DEFINER e roda como dono da tabela, mas `olc_writer_insert` so liberava
--    `optimistic_lock_writer`. E mesmo se passasse, o RAISE EXCEPTION desfaria tudo
--    (motivo acima).
--
-- Correcao: (a) o `search_path` passa a incluir o schema onde `dblink` realmente esta;
-- (b) o fallback local deixa de ser INSERT direto e passa a sair por `dblink` para o
-- PROPRIO banco desta sessao (via `dblink_connect` com uma connstring montada dos
-- parametros de servidor atuais, sem senha), que e a mesma tecnica de "commit fora da
-- transacao" usada em producao; (c) a policy continua liberando a role de privilegio
-- minimo e passa a liberar tambem o dono da tabela, para o caso de o canal local
-- rodar como ele.
--
-- A sonda `supabase/tests/etapa_225_lock_otimista_rls_test.sql` cobre os tres pontos.
--
-- Idempotente.

DO $fix$
DECLARE
  v_dblink_schema text;
  v_owner         text;
BEGIN
  SELECT n.nspname INTO v_dblink_schema
    FROM pg_extension e JOIN pg_namespace n ON n.oid = e.extnamespace
   WHERE e.extname = 'dblink';

  IF v_dblink_schema IS NULL THEN
    RAISE EXCEPTION 'olc_auditoria_fallback: extensao dblink ausente; enforce_optimistic_lock depende dela';
  END IF;

  -- (c) policy: role minima do dblink + dono da tabela (como o SECURITY DEFINER executa).
  SELECT tableowner INTO v_owner FROM pg_tables
   WHERE schemaname = 'public' AND tablename = 'optimistic_lock_conflicts';
  IF v_owner IS NULL THEN
    RAISE EXCEPTION 'olc_auditoria_fallback: tabela public.optimistic_lock_conflicts nao existe';
  END IF;

  EXECUTE 'DROP POLICY IF EXISTS olc_writer_insert ON public.optimistic_lock_conflicts';
  EXECUTE format(
    'CREATE POLICY olc_writer_insert ON public.optimistic_lock_conflicts '
    'FOR INSERT TO optimistic_lock_writer, %I '
    'WITH CHECK ('
    '  table_name IS NOT NULL '
    '  AND record_id IS NOT NULL '
    '  AND attempted_at IS NOT NULL'
    ')',
    v_owner
  );

  -- (a) + (b) funcao de trigger reescrita com o caminho de auditoria confiavel.
  EXECUTE replace($fn$
    CREATE OR REPLACE FUNCTION public.enforce_optimistic_lock()
    RETURNS trigger
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path TO @@DBLINK_SCHEMA@@, public
    AS $body$
    DECLARE
      v_table    text := TG_TABLE_NAME;
      v_record   text := COALESCE(NEW.id::text, OLD.id::text);
      v_user     uuid := auth.uid();
      v_dsn      text;
      v_dsn_local text;
      v_senha     text;
      v_conn     text;
      v_sql      text;
    BEGIN
      -- O registro do conflito tem de sobreviver ao RAISE EXCEPTION logo abaixo. Por isso
      -- ele nunca e um INSERT direto aqui: sai por dblink (outra sessao), que commita
      -- independente do destino desta transacao.
      v_sql := format(
        'INSERT INTO public.optimistic_lock_conflicts '
        '(table_name, record_id, user_id, client_version, current_version) '
        'VALUES (%L, %L, %L, %L, %L)',
        v_table, v_record, v_user, NEW.version, OLD.version
      );

      IF TG_OP = 'UPDATE' AND (NEW.version IS NULL OR NEW.version <> OLD.version) THEN
        -- 1o canal: a conexao dedicada de privilegio minimo (producao).
        BEGIN
          SELECT decrypted_secret::text INTO v_dsn
            FROM vault.decrypted_secrets
           WHERE name = 'optimistic_lock_dblink_dsn';

          IF v_dsn IS NOT NULL THEN
            PERFORM dblink_exec(v_dsn, v_sql);
            v_conn := 'dedicado';
          END IF;
        EXCEPTION WHEN OTHERS THEN
          -- DSN dedicado ausente ou fora do ar: cai no 2o canal abaixo.
          NULL;
        END;

        -- 2o canal: o proprio banco desta sessao. Usado quando o DSN dedicado nao esta
        -- configurado ou nao alcanca o servidor (CI, banco descartavel, projeto novo).
        IF v_conn IS NULL THEN
          -- Servidor desta sessao. `current_setting('port')` e a porta INTERNA do
          -- servidor e nao serve de destino: no harness de CI o Postgres escuta
          -- 5432 dentro do container e e publicado em outra porta (55501 aqui,
          -- 5432 no CI), entao o loopback tem de usar a porta EXTERNA, que so o
          -- runner conhece e injeta em `etapa224.noporta`.
          -- A credencial vem das fontes que cada harness oferece, em ordem:
          -- `etapa224.senha` (run-rls-tests.sh), `olc_auditoria_fallback.senha`
          -- (apply-migrations.sh) e, por fim, a extraida do conninfo que o
          -- migrations.yml carimba em `olc_auditoria_fallback.conninfo`. Sem elas
          -- o pg_hba padrao do Postgres recusa loopback com "password or GSSAPI
          -- delegated credentials required"; na imagem Supabase o loopback e
          -- `trust` e a senha nao e usada.
          v_senha := COALESCE(
            NULLIF(current_setting('etapa224.senha', true), ''),
            NULLIF(current_setting('olc_auditoria_fallback.senha', true), ''),
            substring(current_setting('olc_auditoria_fallback.conninfo', true)
                      from '://[^:]+:([^@]*)@'),
            substring(current_setting('olc_auditoria_fallback.conninfo', true)
                      from '(?:^|\s)password=([^\s]+)'));
          FOREACH v_dsn_local IN ARRAY ARRAY[
            format('host=127.0.0.1 port=%s dbname=%s user=%s password=%s',
              COALESCE(NULLIF(current_setting('etapa224.noporta', true), ''),
                       current_setting('port', true), '5432'),
              current_database(), current_user, COALESCE(v_senha, '')),
            format('host=127.0.0.1 port=%s dbname=%s user=%s password=%s',
              current_setting('port', true),
              current_database(), current_user, COALESCE(v_senha, '')),
            format('host=%s port=%s dbname=%s user=%s password=%s',
              COALESCE(inet_server_addr()::text, 'localhost'),
              COALESCE(NULLIF(current_setting('etapa224.noporta', true), ''),
                       current_setting('port', true), '5432'),
              current_database(), current_user, COALESCE(v_senha, ''))
          ] LOOP
            BEGIN
              PERFORM dblink_exec(v_dsn_local, v_sql);
              v_conn := 'local';
              EXIT;
            EXCEPTION WHEN OTHERS THEN
              -- dsn_local recusado: tenta o proximo da lista. O motivo vai para o log do
              -- servidor porque o trigger nao pode abortar a escrita do cliente por causa
              -- da auditoria; sem ele, um fallback quebrado parece "conflito sem registro".
              RAISE WARNING 'olc_auditoria_fallback: % falhou (%): %', v_dsn_local, SQLSTATE, SQLERRM;
              NULL;
            END;
          END LOOP;
        END IF;
      END IF;

      IF NEW.version IS NULL THEN
        RAISE EXCEPTION 'OPTIMISTIC_LOCK_CONFLICT'
          USING HINT = 'Informe a versao do registro. Sem ela a gravacao seria cega. Recarregue antes de salvar.';
      END IF;

      IF NEW.version <> OLD.version THEN
        RAISE EXCEPTION 'OPTIMISTIC_LOCK_CONFLICT'
          USING HINT = 'Registro alterado por outro usuario. Recarregue antes de salvar.';
      END IF;

      NEW.version := OLD.version + 1;
      RETURN NEW;
    END;
    $body$;
  $fn$, '@@DBLINK_SCHEMA@@', quote_ident(v_dblink_schema));
END
$fix$;

COMMENT ON FUNCTION public.enforce_optimistic_lock() IS
  'Trigger BEFORE UPDATE de locking otimista. Sem version no NEW (NULL) ou com version divergente, audita o conflito em optimistic_lock_conflicts via dblink — canal dedicado de privilegio minimo e, se indisponivel, o proprio banco desta sessao (o RAISE EXCEPTION que se segue desfaria um INSERT direto) — e lanca OPTIMISTIC_LOCK_CONFLICT. No caminho feliz faz NEW.version := OLD.version + 1.';

COMMENT ON POLICY olc_writer_insert ON public.optimistic_lock_conflicts IS
  'Auditoria de conflito do lock otimista: libera INSERT para a role de privilegio minimo do dblink e para o dono da tabela.';
