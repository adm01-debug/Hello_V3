-- Etapa 225 (achados A-057, A-091): o lock otimista nao pode aceitar update cego.
--
-- Defeito provado pela sonda `supabase/tests/etapa_225_lock_otimista_rls_test.sql`:
-- o cliente que manda `UPDATE contacts SET name = ..., version = NULL` NAO e barrado.
-- Como a coluna e `NOT NULL` e o trigger e BEFORE, o `enforce_optimistic_lock`
-- caia no ramo "nao houve divergencia", fazia `NEW.version := OLD.version + 1` e o
-- update passava — sobrescrevendo o registro de outra pessoa sem nenhum conflito.
-- Ou seja: quem omitisse a version (ou mandasse NULL de proposito) tinha escrita
-- cega garantida, exatamente o que o ADR-039 queria impedir.
--
-- Correcao: version NULL/omitida vira `OPTIMISTIC_LOCK_CONFLICT` tambem. O cliente
-- tem de dizer de qual versao esta partindo; sem isso nao ha lock, ha sobrescrita.
--
-- Idempotente.

CREATE OR REPLACE FUNCTION public.enforce_optimistic_lock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_table  text := TG_TABLE_NAME;
  v_record text := COALESCE(NEW.id::text, OLD.id::text);
  v_user   uuid := auth.uid();
  v_dsn    text;
BEGIN
  -- Versao ausente nao e "sem conflito": e escrita cega. Recusa e audita como as demais.
  IF NEW.version IS NULL THEN
    BEGIN
      SELECT decrypted_secret::text INTO v_dsn
      FROM vault.decrypted_secrets
      WHERE name = 'optimistic_lock_dblink_dsn';

      IF v_dsn IS NOT NULL THEN
        PERFORM dblink_exec(
          v_dsn,
          format(
            'INSERT INTO public.optimistic_lock_conflicts '
            '(table_name, record_id, user_id, client_version, current_version) '
            'VALUES (%L, %L, %L, %s, %s)',
            v_table, v_record, v_user, NULL, OLD.version
          )
        );
      END IF;
    EXCEPTION WHEN OTHERS THEN
      NULL;
    END;

    BEGIN
      INSERT INTO public.optimistic_lock_conflicts (
        table_name, record_id, user_id, client_version, current_version
      ) VALUES (v_table, v_record, v_user, NULL, OLD.version);
    EXCEPTION WHEN OTHERS THEN
      NULL;
    END;

    RAISE EXCEPTION 'OPTIMISTIC_LOCK_CONFLICT'
      USING HINT = 'Informe a versao do registro. Sem ela a gravacao seria cega. Recarregue antes de salvar.';
  END IF;

  IF NEW.version <> OLD.version THEN
    BEGIN
      SELECT decrypted_secret::text INTO v_dsn
      FROM vault.decrypted_secrets
      WHERE name = 'optimistic_lock_dblink_dsn';

      IF v_dsn IS NOT NULL THEN
        PERFORM dblink_exec(
          v_dsn,
          format(
            'INSERT INTO public.optimistic_lock_conflicts '
            '(table_name, record_id, user_id, client_version, current_version) '
            'VALUES (%L, %L, %L, %s, %s)',
            v_table, v_record, v_user, NEW.version, OLD.version
          )
        );
      END IF;
    EXCEPTION WHEN OTHERS THEN
      NULL; -- sem conexao auxiliar: cai no fallback local abaixo
    END;

    BEGIN
      INSERT INTO public.optimistic_lock_conflicts (
        table_name, record_id, user_id, client_version, current_version
      ) VALUES (v_table, v_record, v_user, NEW.version, OLD.version);
    EXCEPTION WHEN OTHERS THEN
      NULL; -- auditoria nunca pode bloquear o fluxo principal
    END;

    RAISE EXCEPTION 'OPTIMISTIC_LOCK_CONFLICT'
      USING HINT = 'Registro alterado por outro usuário. Recarregue antes de salvar.';
  END IF;

  NEW.version := OLD.version + 1;
  RETURN NEW;
END;
$function$;

COMMENT ON FUNCTION public.enforce_optimistic_lock() IS
'Trigger BEFORE UPDATE de locking otimista. Sem version no NEW (NULL) ou com version divergente, grava o conflito em optimistic_lock_conflicts (dblink com role minimo, fallback local) e lanca OPTIMISTIC_LOCK_CONFLICT. No caminho feliz faz NEW.version = OLD.version + 1. Etapa 225: a versao passou a ser obrigatoria — aceitar NULL aqui era escrita cega.';