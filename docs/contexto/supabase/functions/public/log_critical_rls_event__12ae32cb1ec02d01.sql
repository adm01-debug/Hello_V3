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
$function$
