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
        'cadences','voice_prints'
      ));
  END IF;
END $$;
