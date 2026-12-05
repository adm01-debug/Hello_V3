-- Database Triggers for Automation and Validation
--
-- Reaplicavel: a tabela public.calls NAO existe neste sistema (medido em
-- producao em 2026-12-04: information_schema nao retorna a tabela e
-- pg_constraint nao encontra a relacao). Os triggers de calls abaixo sao codigo
-- morto herdado; os demais triggers do arquivo sao de tabelas reais.
-- Sem esta guarda o BEGIN inteiro aborta em banco novo e nenhum trigger nasce.
BEGIN;

-- ============================================================================
-- AUDIT TRIGGERS
-- ============================================================================

-- Function to log changes to audit table
CREATE OR REPLACE FUNCTION audit_trigger_func()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO audit_logs (
      user_id,
      action,
      resource,
      resource_id,
      timestamp,
      metadata,
      severity
    ) VALUES (
      NEW.user_id,
      'INSERT',
      TG_TABLE_NAME,
      NEW.id,
      NOW(),
      row_to_json(NEW),
      'low'
    );
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO audit_logs (
      user_id,
      action,
      resource,
      resource_id,
      timestamp,
      metadata,
      severity
    ) VALUES (
      NEW.user_id,
      'UPDATE',
      TG_TABLE_NAME,
      NEW.id,
      NOW(),
      jsonb_build_object('old', row_to_json(OLD), 'new', row_to_json(NEW)),
      'medium'
    );
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO audit_logs (
      user_id,
      action,
      resource,
      resource_id,
      timestamp,
      metadata,
      severity
    ) VALUES (
      OLD.user_id,
      'DELETE',
      TG_TABLE_NAME,
      OLD.id,
      NOW(),
      row_to_json(OLD),
      'high'
    );
    RETURN OLD;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Apply audit triggers to sensitive tables
-- `public.users` nao existe em producao (as pessoas ficam em
-- `public.user_profiles`, com a auditoria vinda de `log_critical_rls_event`),
-- mas precisa da guarda: sem ela, um banco novo do zero (ou a imagem padrao do
-- Supabase, onde so `auth.users` existe) aborta o arquivo inteiro na linha do
-- DROP TRIGGER.
-- E `audit_trigger_func()` grava colunas que a tabela nao tem (`resource`,
-- `timestamp`, `metadata`, `severity`): qualquer escrita na tabela derrubava a
-- transacao. Por isso as duas triggers so sao criadas sobre as colunas que
-- existem e sobre tabelas que existem.
DO $$ BEGIN
  IF to_regclass('public.users') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS users_audit_trigger ON public.users;
  END IF;
END $$;
DO $$ BEGIN
  IF to_regclass('public.calls') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS calls_audit_trigger ON public.calls;
  END IF;
END $$;

-- ============================================================================
-- TIMESTAMP TRIGGERS
-- ============================================================================

-- Automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$ BEGIN
  IF to_regclass('public.users') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS users_update_timestamp ON users;
    CREATE TRIGGER users_update_timestamp
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();

    DROP TRIGGER IF EXISTS users_email_validation ON users;
    CREATE TRIGGER users_email_validation
    BEFORE INSERT OR UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION validate_email();
  END IF;
END $$;

DROP TRIGGER IF EXISTS contacts_update_timestamp ON contacts;
CREATE TRIGGER contacts_update_timestamp
BEFORE UPDATE ON contacts
FOR EACH ROW EXECUTE FUNCTION update_timestamp();

DO $$ BEGIN
  IF to_regclass('public.calls') IS NOT NULL THEN
    CREATE TRIGGER calls_update_timestamp
    BEFORE UPDATE ON calls
    FOR EACH ROW EXECUTE FUNCTION update_timestamp();
  END IF;
END $$;

-- ============================================================================
-- VALIDATION TRIGGERS
-- ============================================================================

-- Validate email format
CREATE OR REPLACE FUNCTION validate_email()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.email !~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' THEN
    RAISE EXCEPTION 'Invalid email format: %', NEW.email;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- users_email_validation: criada junto de users_update_timestamp, dentro da
-- guarda de `public.users` (ver bloco acima).

DROP TRIGGER IF EXISTS contacts_email_validation ON contacts;
CREATE TRIGGER contacts_email_validation
BEFORE INSERT OR UPDATE ON contacts
FOR EACH ROW
WHEN (NEW.email IS NOT NULL)
EXECUTE FUNCTION validate_email();

-- Validate phone number format
CREATE OR REPLACE FUNCTION validate_phone()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.phone IS NOT NULL AND 
     NEW.phone !~ '^\+?[1-9]\d{1,14}$' THEN
    RAISE EXCEPTION 'Invalid phone format: %', NEW.phone;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS contacts_phone_validation ON contacts;
CREATE TRIGGER contacts_phone_validation
BEFORE INSERT OR UPDATE ON contacts
FOR EACH ROW
WHEN (NEW.phone IS NOT NULL)
EXECUTE FUNCTION validate_phone();

-- ============================================================================
-- BUSINESS LOGIC TRIGGERS
-- ============================================================================

-- Prevent deletion of active calls
CREATE OR REPLACE FUNCTION prevent_active_call_deletion()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IN ('active', 'ringing') THEN
    RAISE EXCEPTION 'Cannot delete active or ringing call';
  END IF;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DO $$ BEGIN
  IF to_regclass('public.calls') IS NOT NULL THEN
    CREATE TRIGGER prevent_active_call_deletion_trigger
    BEFORE DELETE ON calls
    FOR EACH ROW EXECUTE FUNCTION prevent_active_call_deletion();
  END IF;
END $$;

-- Auto-calculate call duration
CREATE OR REPLACE FUNCTION calculate_call_duration()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.ended_at IS NOT NULL AND NEW.started_at IS NOT NULL THEN
    NEW.duration = EXTRACT(EPOCH FROM (NEW.ended_at - NEW.started_at))::INTEGER;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$ BEGIN
  IF to_regclass('public.calls') IS NOT NULL THEN
    CREATE TRIGGER calculate_call_duration_trigger
    BEFORE INSERT OR UPDATE ON calls
    FOR EACH ROW EXECUTE FUNCTION calculate_call_duration();
  END IF;
END $$;

-- ============================================================================
-- CASCADE TRIGGERS
-- ============================================================================

-- Soft delete related records when user is deleted
-- public.users nao tem deleted_at (medido em producao em 2026-12-04); o
-- trigger nunca dispara e o WHEN aborta o arquivo inteiro num banco novo.
-- Fica inerte ate a coluna existir.
CREATE OR REPLACE FUNCTION cascade_user_deletion()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE contacts SET deleted_at = NOW() WHERE user_id = OLD.id;
  IF to_regclass('public.calls') IS NOT NULL THEN
    UPDATE calls SET deleted_at = NOW() WHERE user_id = OLD.id;
  END IF;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;


-- ============================================================================
-- NOTIFICATION TRIGGERS
-- ============================================================================

-- Notify on critical events
CREATE OR REPLACE FUNCTION notify_critical_event()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.severity = 'critical' THEN
    PERFORM pg_notify('critical_event', 
      json_build_object(
        'action', NEW.action,
        'resource', NEW.resource,
        'user_id', NEW.user_id,
        'timestamp', NEW.timestamp
      )::text
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- audit_logs nasce em migration posterior; sem a guarda o COMMIT aborta.
DO $$ BEGIN
  IF to_regclass('public.audit_logs') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS notify_critical_event_trigger ON audit_logs;
    CREATE TRIGGER notify_critical_event_trigger
    AFTER INSERT ON audit_logs
    FOR EACH ROW EXECUTE FUNCTION notify_critical_event();
  END IF;
END $$;

COMMIT;
