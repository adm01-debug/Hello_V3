-- O CHECK de `audit_logs.resource_type` existe em producao mas nunca nasceu em
-- nenhuma migration: `20251225185236` cria a tabela sem ele. Sem o CHECK, um
-- banco recriado do zero aceita qualquer texto — e e justamente ele que segura
-- `log_critical_rls_event`, que grava `TG_TABLE_NAME` (o nome da tabela) como
-- `resource_type`.
--
-- Os valores abaixo sao a lista EXATA medida em producao em 2026-12-05
-- (`pg_get_constraintdef` de `audit_logs_resource_type_check`, 29 itens) mais
-- os 3 que as funcoes DO PROPRIO REPOSITORIO gravam:
--   resource_type = 'cadences'           (funcao que registra o tick da cadencia)
--   resource_type = 'edge_function'      (ja existia)
--   resource_type = 'voice_prints'       (log_critical_rls_event em voice_prints)
--
-- Os plurais (`contacts`, `user_profiles`, `voip_trunks`, `call_recordings`)
-- sao todos nomes de tabela: o trigger grava o nome da tabela, nao um tipo
-- abstrato. Nao "corrija" para o singular — 107 linhas de `contacts` e 78 de
-- `user_profiles` em producao dependem do plural.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.audit_logs'::regclass
       AND conname = 'audit_logs_resource_type_check'
  ) THEN
    -- Normaliza antes de criar o CHECK: o banco pode ter linhas com tipos que
    -- nao estao na lista (escritas anteriores a ele, ou pela funcao do tick).
    UPDATE public.audit_logs
       SET resource_type = 'system'
     WHERE resource_type NOT IN (
       'contact','contact_interaction','call_session','call_transcription',
       'call_recording','call_analysis','call_summary','agent','user_profile',
       'coaching_recommendation','scheduled_callback','dialer_campaign',
       'dialer_queue','api_endpoint','authentication','consent_record',
       'extension_bulk','password_reset_request','system_maintenance','webhook',
       'voip_trunk','integration','user_roles','system','contacts',
       'user_profiles','voip_trunks','call_recordings','edge_function',
       'cadences','voice_prints'
     );

    ALTER TABLE public.audit_logs
      ADD CONSTRAINT audit_logs_resource_type_check
      CHECK (resource_type IN (
        'contact','contact_interaction','call_session','call_transcription',
        'call_recording','call_analysis','call_summary','agent','user_profile',
        'coaching_recommendation','scheduled_callback','dialer_campaign',
        'dialer_queue','api_endpoint','authentication','consent_record',
        'extension_bulk','password_reset_request','system_maintenance','webhook',
        'voip_trunk','integration','user_roles','system','contacts',
        'user_profiles','voip_trunks','call_recordings','edge_function',
        'cadences','voice_prints','agents'
      ));
  END IF;
END $$;

-- O trigger `log_critical_rls_event` grava `TG_TABLE_NAME` como
-- `resource_type`. Isso so nao quebra em producao porque as 3 tabelas onde ele
-- esta instalado hoje (call_recordings, user_profiles, voip_trunks) tem nome
-- plural, e os plurais estao na lista — por acidente, nao por desenho. Instalar
-- o trigger em qualquer outra tabela (o teste `cadence_tick_rls_test` faz isso
-- em `agents`) aborta o INSERT com `violates check constraint`.
--
-- A funcao passa a traduzir o nome da tabela para um tipo da lista. O nome
-- real continua no `details.table`, que e o que a investigacao usa.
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
