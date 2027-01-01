import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuthContext } from '@/contexts/AuthContext';
import { useDeviceDetection } from '@/hooks/useDeviceDetection';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';
import { fetchGeoInfo } from '@/lib/geo';

const SESSION_DURATION_HOURS = 24;
const REFRESH_THRESHOLD_MINUTES = 30;

interface ActiveSession {
  id: string;
  session_token: string;
  user_agent: string | null;
  ip_address: string | null;
  device_info: {
    browser?: string;
    os?: string;
    device?: string;
  } | null;
  location: {
    city?: string;
    country?: string;
    countryCode?: string;
  } | null;
  created_at: string;
  last_activity_at: string;
  expires_at: string;
  is_active: boolean;
  is_current?: boolean;
}

export function useSessionManager() {
  const { user, session } = useAuthContext();
  const { checkAndNotifyNewDevice } = useDeviceDetection();
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [hasCheckedDevice, setHasCheckedDevice] = useState(false);

  const getDeviceInfo = useCallback(() => {
    const ua = navigator.userAgent;
    const browser = ua.match(/(chrome|safari|firefox|opera|edge|msie|trident)/i)?.[1] || 'Unknown';
    const os = ua.match(/(windows|mac|linux|android|ios)/i)?.[1] || 'Unknown';
    const isMobile = /mobile|android|iphone|ipad/i.test(ua);
    
    return {
      browser: browser.charAt(0).toUpperCase() + browser.slice(1).toLowerCase(),
      os: os.charAt(0).toUpperCase() + os.slice(1).toLowerCase(),
      device: isMobile ? 'Mobile' : 'Desktop',
    };
  }, []);

  const createSession = useCallback(async () => {
    if (!user || !session) return null;

    try {
      // IP e localizacao pela edge (etapa 228), nunca por provedor externo no navegador
      const geo = await fetchGeoInfo();
      const ipInfo = {
        ip: geo.ip || 'unknown',
        city: geo.city || '',
        country: geo.country || '',
        countryCode: geo.countryCode || '',
      };

      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + SESSION_DURATION_HOURS);

      // O servidor identifica o aparelho pelo id da sessao do GoTrue, que e o
      // prefixo do refresh_token (`<id>.<hmac>`). Os 32 primeiros caracteres
      // do access_token sao iguais em todo login, e nao identificam nada.
      const chaveSessao = (session.refresh_token ?? '').split('.')[0];

      const { data, error } = await supabase
        .from('active_sessions')
        .upsert({
          user_id: user.id,
          session_token: chaveSessao,
          user_agent: navigator.userAgent,
          ip_address: ipInfo.ip,
          device_info: getDeviceInfo(),
          location: { city: ipInfo.city, country: ipInfo.country, countryCode: ipInfo.countryCode },
          expires_at: expiresAt.toISOString(),
          is_active: true,
        }, { onConflict: 'session_token' })
        .select()
        .single();

      if (error) throw error;

      setCurrentSessionId(data.id);
      return data;
    } catch (error) {
      logger.error('Error creating session:', error);
      return null;
    }
  }, [user, session, getDeviceInfo]);

  const loadSessions = useCallback(async () => {
    if (!user) return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('active_sessions')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .order('last_activity_at', { ascending: false });

      if (error) throw error;

      const sessionsWithCurrent = (data || []).map(s => ({
        ...s,
        device_info: s.device_info as ActiveSession['device_info'],
        location: s.location as ActiveSession['location'],
        is_current: s.id === currentSessionId,
        created_at: s.created_at ?? '',
        expires_at: s.expires_at ?? '',
      }));

      setSessions(sessionsWithCurrent as ActiveSession[]);
    } catch (error) {
      logger.error('Error loading sessions:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user, currentSessionId]);

  const updateActivity = useCallback(async () => {
    if (!currentSessionId) return;

    try {
      const { error } = await supabase
        .from('active_sessions')
        .update({ last_activity_at: new Date().toISOString() })
        .eq('id', currentSessionId);
      if (error) logger.warn('Falha ao atualizar atividade da sessão', error);
    } catch (error) {
      // Heartbeat: no pior caso a sessao parece inativa mais cedo e o agente reloga.
      // Nada foi perdido e avisar na tela seria ruido.
      logger.error('Error updating activity:', error);
    }
  }, [currentSessionId]);

  const revokeSession = useCallback(async (sessionId: string) => {
    try {
      // Apagar aqui encerra o login daquele aparelho no servidor (gatilho em
      // migration 20261230130000_sessao_revogada_de_verdade.sql).
      const { data, error } = await supabase
        .from('active_sessions')
        .delete()
        .eq('id', sessionId)
        .select('id');

      if (error) throw error;

      // A propria sessao sai pelo navegador: sem a linha guardada nao ha como
      // o servidor saber qual login encerrar (migration 20261230130000).
      if (sessionId === currentSessionId) {
        const { error: signOutError } = (await supabase.auth.signOut()) ?? {};
        if (signOutError) {
          logger.error('Falha ao encerrar a sessão no dispositivo', signOutError);
          toast.warning('Sessão encerrada no servidor, mas este navegador não confirmou a saída. Saia novamente para encerrar aqui.');
        } else {
          toast.success('Sessão encerrada');
        }
      } else if (!data || data.length === 0) {
        toast.error('Sessão não revogada', {
          description: 'Não foi possível identificar a sessão deste aparelho. Entre novamente nele e tente de novo.',
        });
      } else {
        // A revogacao derruba o refresh; o aparelho cai no proximo refresh
        // (no maximo 1 hora), nao no instante do clique.
        toast.success('Sessão revogada', { description: 'Aquele aparelho é desconectado em até 1 hora, quando o login dele for renovado.' });
        await loadSessions();
      }
    } catch (error: unknown) {
      toast.error('Erro ao revogar sessão', { description: (error instanceof Error ? error.message : String(error)) });
    }
  }, [currentSessionId, loadSessions]);

  const revokeAllOtherSessions = useCallback(async () => {
    if (!user || !currentSessionId) return;

    try {
      // AUT-5: a saida das outras sessoes vai primeiro pelo Auth
      // (`signOut({ scope: 'others' })`), que invalida os refresh tokens no
      // GoTrue e derruba o segundo navegador na hora. Antes so as linhas de
      // `active_sessions` eram apagadas, e o gatilho do banco derruba no proximo
      // refresh (ate 1 hora). Se o Auth falhar, seguimos pelo caminho antigo em
      // vez de deixar a sessao viva.
      const { error: authError } = (await supabase.auth.signOut({ scope: 'others' })) ?? {};
      if (authError) logger.warn('Auth nao encerrou as outras sessoes; caindo para active_sessions', authError);

      // So as linhas DESTE usuario saem (a coluna e `user_id`).
      const { data, error } = await supabase
        .from('active_sessions')
        .delete()
        .eq('user_id', user.id)
        .neq('id', currentSessionId)
        .select('id');

      if (error) throw error;

      const linhas = data?.length ?? 0;
      const peloAuth = !authError && linhas === 0;
      if (linhas === 0 && !peloAuth) {
        toast.info('Nenhum outro aparelho estava conectado');
      } else {
        const encerradas = peloAuth ? 1 : linhas;
        toast.success(`${encerradas} ${encerradas === 1 ? 'sessão encerrada' : 'sessões encerradas'}`, {
          description: authError
            ? 'Os outros aparelhos foram desconectados e caem no próximo acesso (até 1 hora).'
            : 'Os outros aparelhos foram desconectados.',
        });
      }
      await loadSessions();
    } catch (error: unknown) {
      toast.error('Erro ao revogar sessões', { description: (error instanceof Error ? error.message : String(error)) });
    }
  }, [user, currentSessionId, loadSessions]);

  const checkAndRefreshSession = useCallback(async () => {
    if (!session) return;

    const expiresAt = new Date(session.expires_at! * 1000);
    const now = new Date();
    const minutesUntilExpiry = (expiresAt.getTime() - now.getTime()) / 60000;

    if (minutesUntilExpiry <= REFRESH_THRESHOLD_MINUTES) {
      const result = await supabase.auth.refreshSession();
      const error = result?.error;
      if (error) {
        logger.error('Error refreshing session:', error);
        toast.error('Sua sessão expirou. Faça login novamente.');
      }
    }
  }, [session]);

  // Check for new device on login
  useEffect(() => {
    if (user && session && !hasCheckedDevice) {
      setHasCheckedDevice(true);
      checkAndNotifyNewDevice(
        user.id, 
        user.email || '', 
        user.user_metadata?.full_name
      );
    }
  }, [user, session, hasCheckedDevice, checkAndNotifyNewDevice]);

  // Initialize session on mount
  useEffect(() => {
    if (user && session && !currentSessionId) {
      createSession();
    }
  }, [user, session, currentSessionId, createSession]);

  // Load sessions when user changes
  useEffect(() => {
    if (user) {
      loadSessions();
    }
  }, [user, loadSessions]);

  // Update activity every 5 minutes
  useEffect(() => {
    if (!currentSessionId) return;

    const interval = setInterval(updateActivity, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [currentSessionId, updateActivity]);

  // Check session refresh every minute
  useEffect(() => {
    if (!session) return;

    const interval = setInterval(checkAndRefreshSession, 60 * 1000);
    return () => clearInterval(interval);
  }, [session, checkAndRefreshSession]);

  return {
    sessions,
    currentSessionId,
    isLoading,
    revokeSession,
    revokeAllOtherSessions,
    refreshSessions: loadSessions,
    sessionDurationHours: SESSION_DURATION_HOURS,
  };
}
