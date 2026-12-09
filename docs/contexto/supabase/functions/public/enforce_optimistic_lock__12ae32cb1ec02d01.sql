CREATE OR REPLACE FUNCTION public.enforce_optimistic_lock()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'public'
AS $function$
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
    $function$
