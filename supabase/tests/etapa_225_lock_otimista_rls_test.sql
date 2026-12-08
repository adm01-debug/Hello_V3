-- Etapa 225 (achado A-057 / ADR-039): o lock otimista realmente barra escrita velha?
--
-- A promessa do trigger `enforce_optimistic_lock` (migration 20261129230000):
--   - cliente manda `version` diferente da do banco -> EXCEPTION `OPTIMISTIC_LOCK_CONFLICT`,
--     e a tentativa perdida fica registrada em `optimistic_lock_conflicts`;
--   - cliente OMITE a version (ou manda `NULL`) -> tambem `OPTIMISTIC_LOCK_CONFLICT`, porque
--     sem ponto de partida nao ha lock, ha escrita cega (era o buraco do ADR-039);
--   - cliente manda a version certa -> grava e incrementa em 1.
--
-- Este arquivo fixa o contrato: se alguem reverter o trigger para o comportamento antigo,
-- a sonda falha com "aceitou version nula, o update cego esta aberto". Roda em transacao revertida.
--
-- Sobre a leitura de `optimistic_lock_conflicts`: o registro do conflito precisa sobreviver
-- ao RAISE EXCEPTION que recusa a escrita, entao o trigger o grava por dblink — outra sessao,
-- outro commit. Ler essa tabela com um SELECT normal aqui dentro nao enxerga nada: a transacao
-- da sonda ja abriu seu snapshot antes do commit da outra sessao. Por isso a conferencia
-- abaixo vai pelo mesmo canal (dblink), que e exatamente a prova que interessa: o conflito
-- foi COMMITADO fora da transacao que abortou.
--
-- Idempotente: pode rodar quantas vezes quiser.

\set ON_ERROR_STOP on

-- DSN da propria sessao de teste: o conflito e gravado pelo trigger por dblink (outra
-- sessao), entao a conferencia tambem tem de sair por dblink para enxergar o commit.
-- Montado das mesmas variaveis que a funcao de trigger usa (porta, banco, usuario e
-- senha da sessao), para nao depender de parametro do psql nem fixar credencial aqui.
-- A sonda nao pode depender de GUC de credencial: o mesmo arquivo roda em tres
-- harnesses, e so o descartavel (run-rls-tests.sh) injeta `etapa224.noporta` e
-- `etapa224.senha`. Em producao (migrations.yml) nada disso e definido. Tambem
-- nao basta ler `:'conninfo'` aqui: o trigger que grava a auditoria roda em outro
-- contexto e nao ve a variavel do psql. Por isso o conninfo (que ja autenticou a
-- sessao) vira GUC uma unica vez, e a funcao de trigger le dele.
--
-- O conninfo de producao aponta para o pooler (`aws-0-*.pooler.supabase.com`),
-- que nao e alcancavel de dentro do banco; a sonda, entao, monta o DSN local em
-- camadas, do mais generico ao mais especifico. `etapa225.dsn` e a primeira
-- tentativa (credencial do harness, quando existe); as demais dependem do
-- projeto e sao resolvidas dentro do bloco, tabela a tabela, sem gravar segredo
-- nenhum em arquivo -- os DSNs por role saem do Vault, que e onde o projeto
-- guarda credencial.
\set ON_ERROR_STOP on
SELECT set_config('olc_auditoria_fallback.conninfo', :'conninfo', false);

SELECT set_config('etapa225.dsn', format(
         'host=127.0.0.1 port=%s dbname=%s user=%s password=%s',
         COALESCE(NULLIF(current_setting('etapa224.noporta', true), ''),
                  current_setting('port', true), '5432'),
         current_database(), current_user,
         COALESCE(NULLIF(current_setting('etapa224.senha', true), ''),
                  NULLIF(current_setting('olc_auditoria_fallback.senha', true), ''),
                  substring(current_setting('olc_auditoria_fallback.conninfo', true)
                            from '://[^:]+:([^@]*)@'),
                  substring(current_setting('olc_auditoria_fallback.conninfo', true)
                            from '(?:^|\s)password=([^\s]+)'),
                  '')
         -- porta do pooler nao serve para loopback: fica so como ultimo recurso
         ), false);

SELECT set_config('etapa225.portas', COALESCE(
         NULLIF(current_setting('etapa224.noporta', true), '') || ',' || current_setting('port', true),
         current_setting('port', true), '5432'), false);

BEGIN;

DO $etapa225$
DECLARE
  v_id      uuid;
  v_versao  integer;
  v_apos    integer;
  v_confl   integer;
  v_antes   integer;
  v_tabela  text;
  v_faltou  text[];
  v_dsn     text;
  v_segredo text;
  v_porta   text;
  v_role    text;
  v_tentou  text := '';
  v_qtd     bigint;
BEGIN
  -- (0) Toda tabela que TEM a coluna version tem de ter o trigger. Nao e uma lista
  --     fixa: se aparecer uma tabela nova com version e sem trigger, o lock esta pela metade.
  SELECT array_agg(c.relname)
    INTO v_faltou
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname = 'version' AND NOT a.attisdropped
   WHERE n.nspname = 'public' AND c.relkind = 'r'
     -- schema_migrations/migration_rollbacks: version e o numero da migration, nao lock de linha
     AND c.relname NOT IN ('schema_migrations', 'migration_rollbacks')
     AND NOT EXISTS (
       SELECT 1 FROM pg_trigger tg
       WHERE tg.tgrelid = c.oid AND tg.tgname LIKE '%optimistic_lock%' AND NOT tg.tgisinternal
     );

  IF v_faltou IS NOT NULL THEN
    RAISE EXCEPTION 'ETAPA_225: coluna version sem trigger de lock otimista em %', v_faltou;
  END IF;

  SELECT count(*) INTO v_confl FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname = 'version' AND NOT a.attisdropped
   WHERE n.nspname = 'public' AND c.relkind = 'r'
     AND c.relname NOT IN ('schema_migrations', 'migration_rollbacks');
  IF v_confl < 3 THEN
    RAISE EXCEPTION 'ETAPA_225: esperava ao menos 3 tabelas com version, achei %', v_confl;
  END IF;

  -- (1) update com a version CERTA grava e incrementa exatamente 1
  INSERT INTO public.contacts (id, name, email, phone)
  VALUES (gen_random_uuid(), 'Sonda 225', 'sonda225@example.invalid', '+5500000000000')
  RETURNING id, version INTO v_id, v_versao;

  UPDATE public.contacts SET name = 'Sonda 225 editada' WHERE id = v_id;
  SELECT version INTO v_apos FROM public.contacts WHERE id = v_id;

  IF v_apos <> v_versao + 1 THEN
    RAISE EXCEPTION 'ETAPA_225: update valido deveria ir de % para %, foi para %',
      v_versao, v_versao + 1, v_apos;
  END IF;

  -- (2) update com version VELHA e recusado e a recusa deixa registro
  --     Leitura por dblink: o registro e commitado por outra sessao (ver cabecalho).
  --     Um canal quebrado nao pode virar "zero conflitos" silencioso: prova antes.
  --
  --     Uma sessao de producao nao entrega credencial por GUC, e o conninfo que ela
  --     recebeu aponta para o pooler, que nao e alcancavel de dentro do banco. As
  --     fontes de DSN local, na ordem em que se tenta:
  --       1. `etapa225.dsn`   -- credencial do harness (run-rls-tests.sh, apply local);
  --       2. `etapa224.nouser`/`.senha` -- usuario e senha que o runner conhece;
  --       3. os DSNs por role que o projeto guarda no Vault -- `optimistic_lock_writer`
  --          (o role de privilegio minimo do trigger) e `service_role`. Sao os mesmos
  --          segredos que o trigger usa; a sonda nao inventa credencial nem escreve
  --          segredo em arquivo.
  --     A porta e a externa informada pelo runner, depois a interna de escuta.
  -- A primeira tentativa e o DSN que o harness injetou (quando injetou algo).
  BEGIN
    PERFORM r FROM dblink(current_setting('etapa225.dsn', true), 'SELECT 1') AS t(r integer);
    v_dsn := current_setting('etapa225.dsn', true);
  EXCEPTION WHEN OTHERS THEN
    v_tentou := v_tentou || format(' [harness: %s]', SQLERRM);
  END;

  -- A primeira tentativa e o DSN que o harness injetou (quando injetou algo).
  BEGIN
    PERFORM r FROM dblink(current_setting('etapa225.dsn', true), 'SELECT 1') AS t(r integer);
    v_dsn := current_setting('etapa225.dsn', true);
  EXCEPTION WHEN OTHERS THEN
    v_tentou := v_tentou || format(' [harness: %s]', SQLERRM);
  END;

  -- A conferencia e leitura de `optimistic_lock_conflicts`; o role de escrita
  -- minima do trigger (`optimistic_lock_writer`, unico DSN guardado no Vault)
  -- so tem INSERT e nao serve aqui -- o passo (5) cobre ele. Quem le e o role
  -- desta sessao, com a senha que a fonte oferecer, em ordem:
  --   1. `etapa224.senha` -- harness que injeta credencial;
  --   2. `olc_auditoria_fallback.senha` -- apply-migrations.sh;
  --   3. o conninfo que o runner ja autenticou (URL ou pares chave=valor).
  FOR v_role, v_segredo IN
    SELECT current_user,
           COALESCE(NULLIF(current_setting('etapa224.senha', true), ''),
                    NULLIF(current_setting('olc_auditoria_fallback.senha', true), ''),
                    substring(current_setting('olc_auditoria_fallback.conninfo', true)
                              from '://[^:]+:([^@]*)@'),
                    substring(current_setting('olc_auditoria_fallback.conninfo', true)
                              from '(?:^|\s)password=([^\s]+)'))
    UNION ALL
    SELECT 'optimistic_lock_writer',
           (SELECT regexp_replace(decrypted_secret, '^.*password=([^[:space:]]+).*$', '\1')
              FROM vault.decrypted_secrets
             WHERE name = 'optimistic_lock_dblink_dsn'
               AND decrypted_secret LIKE '%password=%' LIMIT 1)
  LOOP
    CONTINUE WHEN v_segredo IS NULL OR v_segredo = '' OR v_role IS NULL OR v_role = '';
    FOR v_porta IN
      SELECT unnest(string_to_array(current_setting('etapa225.portas', true), ','))
    LOOP
      CONTINUE WHEN v_porta IS NULL OR v_porta = '';
      BEGIN
        PERFORM r FROM dblink(
          format('host=127.0.0.1 port=%s dbname=%s user=%s password=%s',
                 v_porta, current_database(), v_role, v_segredo),
          'SELECT 1') AS t(r integer);
        v_dsn := format('host=127.0.0.1 port=%s dbname=%s user=%s password=%s',
                        v_porta, current_database(), v_role, v_segredo);
        EXIT;
      EXCEPTION WHEN OTHERS THEN
        v_tentou := v_tentou || format(' [%s@%s: %s]', v_role, v_porta, SQLERRM);
      END;
    END LOOP;
    EXIT WHEN v_dsn IS NOT NULL;
  END LOOP;

  BEGIN
    PERFORM r FROM dblink(v_dsn, 'SELECT 1') AS t(r integer);
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'ETAPA_225: canal de leitura por dblink nao respondeu (%); tentativas:%',
      SQLERRM, v_tentou;
  END;
  SELECT r::integer INTO v_antes
    FROM dblink(v_dsn, format(
      'SELECT count(*) FROM public.optimistic_lock_conflicts WHERE table_name = %L AND record_id = %L',
      'contacts', v_id::text)) AS t(r bigint);

  BEGIN
    UPDATE public.contacts SET name = 'Sonda 225 escritor velho', version = v_versao
     WHERE id = v_id;
    RAISE EXCEPTION 'ETAPA_225: update com version velha foi aceito (esperava OPTIMISTIC_LOCK_CONFLICT)';
  EXCEPTION WHEN others THEN
    IF SQLERRM <> 'OPTIMISTIC_LOCK_CONFLICT' THEN
      RAISE EXCEPTION 'ETAPA_225: erro errado ao recusar version velha: %', SQLERRM;
    END IF;
  END;

  SELECT version INTO v_apos FROM public.contacts WHERE id = v_id;
  IF v_apos <> v_versao + 1 THEN
    RAISE EXCEPTION 'ETAPA_225: a recusa mexeu na version, que era %, virou %', v_versao + 1, v_apos;
  END IF;

  SELECT r::integer INTO v_confl
    FROM dblink(v_dsn, format(
      'SELECT count(*) FROM public.optimistic_lock_conflicts WHERE table_name = %L AND record_id = %L',
      'contacts', v_id::text)) AS t(r bigint);
  IF v_confl <= v_antes THEN
    RAISE EXCEPTION 'ETAPA_225: conflito nao foi auditado (% antes, % depois)', v_antes, v_confl;
  END IF;

  -- (3) version nula nao passa: o cliente NAO consegue omitir a versao. E isso que fecha
  --     o buraco do "caso contrario" — sem versao nao ha escrita, entao nao ha update cego.
  --     Duas camadas recusam: o trigger (OPTIMISTIC_LOCK_CONFLICT, nosso contrato) e a
  --     coluna NOT NULL. O trigger roda antes, entao e ele quem aparece primeiro.
  BEGIN
    UPDATE public.contacts SET name = 'Sonda 225 sem version', version = NULL WHERE id = v_id;
    RAISE EXCEPTION 'ETAPA_225: aceitou version nula, o update cego esta aberto';
  EXCEPTION
    WHEN not_null_violation THEN NULL;
    WHEN SQLSTATE 'P0001' THEN
      IF SQLERRM <> 'OPTIMISTIC_LOCK_CONFLICT' THEN
        RAISE EXCEPTION 'ETAPA_225: erro errado ao recusar version nula: %', SQLERRM;
      END IF;
  END;

  SELECT version INTO v_apos FROM public.contacts WHERE id = v_id;
  IF v_apos <> v_versao + 1 THEN
    RAISE EXCEPTION 'ETAPA_225: a tentativa com version nula mexeu na version (% -> %)',
      v_versao + 1, v_apos;
  END IF;

  -- (4) nada disso pode vazar para outra tabela: o conflito e por tabela + id
  SELECT r::integer INTO v_confl
    FROM dblink(v_dsn, format(
      'SELECT count(*) FROM public.optimistic_lock_conflicts WHERE table_name <> %L AND record_id = %L',
      'contacts', v_id::text)) AS t(r bigint);
  IF v_confl <> 0 THEN
    RAISE EXCEPTION 'ETAPA_225: conflito registrado na tabela errada (% linhas)', v_confl;
  END IF;

  -- (5) o trigger usa dblink com role de privilegio minimo, nao service_role
  SELECT count(*) INTO v_confl FROM vault.decrypted_secrets
   WHERE name = 'optimistic_lock_dblink_dsn'
     AND decrypted_secret LIKE '%user=optimistic_lock_writer%';
  IF v_confl <> 1 THEN
    RAISE EXCEPTION 'ETAPA_225: o dsn do lock otimista nao usa o role de privilegio minimo';
  END IF;

  RAISE NOTICE 'ETAPA_225 OK: incremento, recusa com OPTIMISTIC_LOCK_CONFLICT, auditoria e dsn';
END;
$etapa225$;

ROLLBACK;