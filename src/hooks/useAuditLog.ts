import { logger } from '@/lib/logger';
const log = logger.create('AuditLog');
import { useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

type AuditAction = 
  | 'view' 
  | 'create' 
  | 'update' 
  | 'delete' 
  | 'export' 
  | 'download'
  | 'login'
  | 'logout';

type ResourceType = 
  | 'contact'
  | 'contact_interaction'
  | 'call_session'
  | 'call_transcription'
  | 'call_recording'
  | 'call_analysis'
  | 'call_summary'
  | 'agent'
  | 'user_profile'
  | 'coaching_recommendation'
  | 'scheduled_callback'
  | 'dialer_campaign'
  | 'dialer_queue';

export function useAuditLog() {
  const logEvent = useCallback(async (
    action: AuditAction,
    resourceType: ResourceType,
    resourceId?: string,
    details?: Record<string, Json>
  ): Promise<boolean> => {
    try {
      const { error } = await supabase.rpc('log_audit_event', {
        p_action: action,
        p_resource_type: resourceType,
        p_resource_id: resourceId ?? undefined,
        p_details: (details || {}) as Json
      });

      if (error) {
        log.error('Failed to log audit event:', { action, resourceType, resourceId, error });
        return false;
      }
      return true;
    } catch (err) {
      log.error('Error logging audit event:', { action, resourceType, resourceId, err });
      return false;
    }
  }, []);

  const logContactAccess = useCallback((contactId: string, contactName?: string) => {
    return logEvent('view', 'contact', contactId, { contact_name: contactName || null });
  }, [logEvent]);

  const logCallTranscriptionAccess = useCallback((sessionId: string) => {
    return logEvent('view', 'call_transcription', sessionId);
  }, [logEvent]);

  const logCallRecordingDownload = useCallback((recordingId: string, filePath?: string) => {
    return logEvent('download', 'call_recording', recordingId, { file_path: filePath || null });
  }, [logEvent]);

  /**
   * Escuta de gravação (não é download): fica em `audit_logs` com quem ouviu,
   * qual gravação e quando, para a decisão de 26/12/2026 — ouve-se, não se baixa.
   */
  const logCallRecordingListen = useCallback((recordingId: string, callSessionId?: string | null) => {
    return logEvent('view', 'call_recording', recordingId, {
      event: 'gravacao_escutada',
      call_session_id: callSessionId ?? null,
      listened_at: new Date().toISOString(),
    });
  }, [logEvent]);

  const logAgentProfileAccess = useCallback((agentId: string, agentName?: string) => {
    return logEvent('view', 'agent', agentId, { agent_name: agentName || null });
  }, [logEvent]);

  const logUserProfileAccess = useCallback((profileId: string) => {
    return logEvent('view', 'user_profile', profileId);
  }, [logEvent]);

  const logCallAnalysisAccess = useCallback((sessionId: string) => {
    return logEvent('view', 'call_analysis', sessionId);
  }, [logEvent]);

  const logCoachingAccess = useCallback((recommendationId: string, agentName?: string) => {
    return logEvent('view', 'coaching_recommendation', recommendationId, { agent_name: agentName || null });
  }, [logEvent]);

  const logDataExport = useCallback((resourceType: ResourceType, count: number) => {
    return logEvent('export', resourceType, undefined, { record_count: count });
  }, [logEvent]);

  return {
    logEvent,
    logContactAccess,
    logCallTranscriptionAccess,
    logCallRecordingDownload,
    logCallRecordingListen,
    logAgentProfileAccess,
    logUserProfileAccess,
    logCallAnalysisAccess,
    logCoachingAccess,
    logDataExport
  };
}
