-- Etapa 225 (achado A-057 / ADR-039): o lock otimista realmente barra escrita velha?
--
-- A promessa do trigger `enforce_optimistic_lock` (migration 20261122210000) e:
--   - cliente manda `version` diferente da do banco -> EXCEPTION `OPTIMISTIC_LOCK_CONFLICT`,
--     e a tentativa perdida fica registrada em `optimistic_lock_conflicts`;
--   - cliente manda a version certa -> grava e incrementa em 1;
--   - cliente NAO manda version (`NULL`) -> nao ha divergencia a comparar, entao grava e
--     incrementa (o "caso contrario" descrito no COMMENT do trigger).
--
-- Este arquivo fixa o contrato e denuncia o buraco: hoje o trigger trata `NEW.version IS NULL`
-- como caminho normal, mas nada garante que ele nao sobrescreva a version do banco nem que o
-- conflito seja audado. Roda em transacao revertida.
--
-- Idempotente: pode rodar quantas vezes quiser.

\set ON_ERROR_STOP on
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
  SELECT count(*) INTO v_antes FROM public.optimistic_lock_conflicts
   WHERE table_name = 'contacts' AND record_id = v_id::text;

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

  SELECT count(*) INTO v_confl FROM public.optimistic_lock_conflicts
   WHERE table_name = 'contacts' AND record_id = v_id::text;
  IF v_confl <= v_antes THEN
    RAISE EXCEPTION 'ETAPA_225: conflito nao foi auditado (% antes, % depois)', v_antes, v_confl;
  END IF;

  -- (3) update SEM version: recusado. Aceitar aqui era escrita cega — o trigger
  --     preenchia OLD.version + 1 e sobrescrevia o registro de outra pessoa.
  BEGIN
    UPDATE public.contacts SET name = 'Sonda 225 sem version', version = NULL WHERE id = v_id;
    RAISE EXCEPTION 'ETAPA_225: aceitou version nula, o update cego esta aberto';
  EXCEPTION WHEN others THEN
    IF SQLERRM <> 'OPTIMISTIC_LOCK_CONFLICT' THEN
      RAISE EXCEPTION 'ETAPA_225: update sem version deu o erro errado: %', SQLERRM;
    END IF;
  END;

  SELECT version INTO v_apos FROM public.contacts WHERE id = v_id;
  IF v_apos <> v_versao + 1 THEN
    RAISE EXCEPTION 'ETAPA_225: a tentativa com version nula mexeu na version (% -> %)',
      v_versao + 1, v_apos;
  END IF;

  -- (4) nada disso pode vazar para outra tabela: o conflito e por tabela + id
  SELECT count(*) INTO v_confl FROM public.optimistic_lock_conflicts
   WHERE table_name <> 'contacts' AND record_id = v_id::text;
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