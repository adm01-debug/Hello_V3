-- O CHECK de `audit_logs.resource_type` existe em producao mas nunca nasceu em
-- nenhuma migration: `20251225185236` cria a tabela sem ele. Sem o CHECK, um
-- banco recriado do zero aceita qualquer texto.
--
-- Vocabulario medido em producao em 2026-12-04 (`pg_get_constraintdef` de
-- `audit_logs_resource_type_check`, 29 itens) mais os que as funcoes do
-- PROPRIO REPOSITORIO gravam e que ainda nao estavam na lista:
--   'agents'          -> `process_audit_log()` grava `TG_TABLE_NAME` e esta
--                        instalada em `public.agents`; sem ele, qualquer
--                        gravacao em `agents` derrubava a transacao do usuario.
--   'edge_function'   -> ja existe em producao, mantido aqui para banco novo.
--
-- Os plurais (`contacts`, `user_profiles`, `voip_trunks`, `call_recordings`)
-- sao nomes de tabela: o trigger grava o nome da tabela, nao um tipo abstrato.
-- Nao "corrija" para o singular — as linhas de producao dependem do plural.

DO $$
DECLARE
    v_validos TEXT[] := ARRAY[
        'contact', 'contact_interaction', 'call_session', 'call_transcription',
        'call_recording', 'call_analysis', 'call_summary', 'agent',
        'user_profile', 'coaching_recommendation', 'scheduled_callback',
        'dialer_campaign', 'dialer_queue', 'api_endpoint', 'authentication',
        'consent_record', 'extension_bulk', 'password_reset_request',
        'system_maintenance', 'webhook', 'voip_trunk', 'integration',
        'user_roles', 'system', 'contacts', 'user_profiles', 'voip_trunks',
        'call_recordings', 'edge_function', 'agents'
    ];
    v_antes INTEGER;
BEGIN
    SELECT count(*) INTO v_antes
    FROM public.audit_logs
    WHERE resource_type IS NOT NULL
      AND resource_type <> ALL (v_validos);

    IF v_antes > 0 THEN
        RAISE NOTICE 'audit_logs: % linhas com resource_type fora do vocabulario -> system', v_antes;
        UPDATE public.audit_logs
           SET resource_type = 'system'
         WHERE resource_type IS NOT NULL
           AND resource_type <> ALL (v_validos);
    END IF;

    -- A recriacao da constraint NAO acontece aqui: `DELETE FROM pg_constraint`
    -- corrompia o catalogo do cluster (ver bloco no fim do arquivo). A
    -- normalizacao acima basta; o CHECK e recriado por `ALTER TABLE` no fim.
    NULL;
END
$$;

CREATE OR REPLACE FUNCTION public.log_critical_rls_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
    v_user_id UUID;
    v_resource_type TEXT;
BEGIN
    v_user_id := auth.uid();

    -- Traducao tabela -> vocabulario do CHECK. Nome fora do mapa vira
    -- 'system'; a tabela real fica em details.table.
    v_resource_type := CASE TG_TABLE_NAME
        WHEN 'user_profiles'   THEN 'user_profiles'
        WHEN 'voip_trunks'     THEN 'voip_trunks'
        WHEN 'call_recordings' THEN 'call_recordings'
        WHEN 'agents'          THEN 'agent'
        WHEN 'contacts'        THEN 'contacts'
        WHEN 'conversations'   THEN 'call_session'
        WHEN 'call_sessions'   THEN 'call_session'
        WHEN 'call_analyses'   THEN 'call_analysis'
        WHEN 'call_transcriptions' THEN 'call_transcription'
        ELSE 'system'
    END;

    INSERT INTO public.audit_logs (
        user_id,
        action,
        resource_type,
        resource_id,
        details,
        ip_address
    ) VALUES (
        v_user_id,
        TG_OP || '_SENSITIVE',
        v_resource_type,
        CASE
            WHEN TG_OP = 'DELETE' THEN OLD.id::text
            ELSE NEW.id::text
        END,
        jsonb_build_object(
            'operation', TG_OP,
            'table', TG_TABLE_NAME,
            'old_data', CASE WHEN TG_OP = 'DELETE' OR TG_OP = 'UPDATE' THEN to_jsonb(OLD) ELSE NULL END,
            'new_data', CASE WHEN TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN to_jsonb(NEW) ELSE NULL END,
            'context', 'Database Trigger'
        ),
        inet_client_addr()::text
    );

    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$function$;

-- `process_audit_log` (instalada em `agents` e `contacts`) tem o mesmo defeito:
-- grava `TG_TABLE_NAME` como `resource_type`. Em producao ela nunca estourou
-- porque `agents`/`contacts` estao na lista do CHECK — mas escrever numa tabela
-- fora da lista derruba a gravacao do usuario junto com o log.
--
-- Os dois plurais ja estao na lista do CHECK, entao o corpo abaixo e o mesmo de
-- `20260522152441`, so com a traducao explicita e um fallback seguro.
CREATE OR REPLACE FUNCTION public.process_audit_log()
RETURNS TRIGGER AS $$
DECLARE
    v_user_id UUID;
    v_resource_type TEXT;
    v_details JSONB;
BEGIN
    BEGIN
        v_user_id := auth.uid();
    EXCEPTION WHEN OTHERS THEN
        v_user_id := NULL;
    END;

    IF (TG_OP = 'DELETE') THEN
        v_details := jsonb_build_object('old_data', row_to_json(OLD));
    ELSIF (TG_OP = 'UPDATE') THEN
        v_details := jsonb_build_object(
            'old_data', row_to_json(OLD),
            'new_data', row_to_json(NEW)
        );
    ELSE
        v_details := jsonb_build_object('new_data', row_to_json(NEW));
    END IF;

    v_resource_type := CASE TG_TABLE_NAME
        WHEN 'agents'   THEN 'agents'
        WHEN 'contacts' THEN 'contacts'
        ELSE 'system'
    END;

    INSERT INTO public.audit_logs (
        user_id,
        action,
        resource_type,
        resource_id,
        details,
        created_at
    ) VALUES (
        v_user_id,
        TG_OP,
        v_resource_type,
        CASE
            WHEN TG_OP = 'DELETE' THEN OLD.id::text
            ELSE NEW.id::text
        END,
        v_details,
        NOW()
    );

    IF (TG_OP = 'DELETE') THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;


-- ---------------------------------------------------------------------------
-- O `DELETE FROM pg_constraint` que existia nesta etapa deixava o catalogo do
-- cluster em estado que o postgres nao consegue reler: a constraint removida
-- fica pendente no CommandCounter do sistema e as proximas transacoes do banco
-- falham em `RelationBuildTupleDesc` ->
--    ERROR: 1 pg_constraint record(s) missing for relation "audit_logs"
-- Medido em banco virgem criado por `scripts/ci/apply-migrations.sh`: apos
-- essa etapa, QUALQUER insert/update em `public.audit_logs` (inclusive pelo
-- trigger de `contacts`) passava a estourar, e nem reiniciar o cluster
-- limpava. `ALTER TABLE ... DROP CONSTRAINT` (caminho suportado) nao deixa
-- esse residuo; por isso a recriacao abaixo usa o caminho normal.
--
-- Nesta etapa nada e removido: `20261204220000` recria o CHECK pelo caminho
-- suportado, com o vocabulario do repositorio (inclui 'agents', que o processo
-- de auditoria grava a partir da tabela agents).
-- ---------------------------------------------------------------------------
ALTER TABLE public.audit_logs
    DROP CONSTRAINT IF EXISTS audit_logs_resource_type_check;

ALTER TABLE public.audit_logs
    ADD CONSTRAINT audit_logs_resource_type_check
    CHECK (resource_type = ANY (ARRAY[
        'contact', 'contact_interaction', 'call_session',
        'call_transcription', 'call_recording', 'call_analysis',
        'call_summary', 'agent', 'user_profile',
        'coaching_recommendation', 'scheduled_callback',
        'dialer_campaign', 'dialer_queue', 'api_endpoint',
        'authentication', 'consent_record', 'extension_bulk',
        'password_reset_request', 'system_maintenance', 'webhook',
        'voip_trunk', 'integration', 'user_roles', 'system',
        'contacts', 'user_profiles', 'voip_trunks', 'call_recordings',
        'edge_function', 'agents'
    ])) NOT VALID;

ALTER TABLE public.audit_logs
    VALIDATE CONSTRAINT audit_logs_resource_type_check;
