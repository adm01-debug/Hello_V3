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
-- `etapa224.senha`. Em producao (migrations.yml) nada disso e definido e o DSN
-- sai sem senha, recusado por qualquer pg_hba que autentique em loopback. Tambem
-- nao basta ler `:'conninfo'` aqui: o trigger que grava a auditoria roda em outro
-- contexto e nao ve a variavel do psql. Por isso o conninfo (que ja autenticou a
-- sessao) vira GUC uma unica vez, e a funcao de trigger le dele.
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
                  '')), false);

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
  v_dsn     text := current_setting('etapa225.dsn', true);
  v_dsn_alt text := format('host=127.0.0.1 port=%s dbname=%s user=%s password=%s',
                           current_setting('port', true), current_database(), current_user,
                           COALESCE(NULLIF(current_setting('etapa224.senha', true), ''),
                                    NULLIF(current_setting('olc_auditoria_fallback.senha', true), ''),
                                    ''));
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
  --     Duas tentativas: a porta externa informada pelo runner e, se ela nao for
  --     alcancavel de dentro do servidor, a porta interna de escuta.
  BEGIN
    PERFORM r FROM dblink(v_dsn, 'SELECT 1') AS t(r integer);
  EXCEPTION WHEN OTHERS THEN
    BEGIN
      PERFORM r FROM dblink(v_dsn_alt, 'SELECT 1') AS t(r integer);
      v_dsn := v_dsn_alt;
    EXCEPTION WHEN OTHERS THEN
      RAISE EXCEPTION 'ETAPA_225: canal de leitura por dblink nao respondeu (%); a auditoria nao pode ser verificada', SQLERRM;
    END;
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