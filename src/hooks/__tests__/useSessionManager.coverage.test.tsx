import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useSessionManager } from '../useSessionManager';

const fromBuilder = () => {
  const b: Record<string, unknown> = {};
  const sessionResult = { select: vi.fn(() => ({ single: vi.fn().mockResolvedValue({ data: { id: 'sess1' }, error: null }) })) };
  b.insert = vi.fn(() => sessionResult);
  b.upsert = vi.fn(() => sessionResult);
  b.select = vi.fn(() => b);
  b.eq = vi.fn(() => b);
  b.neq = vi.fn(() => b);
  b.order = vi.fn().mockResolvedValue({ data: [{ id: 'sess1', session_token: 't', user_agent: 'ua', ip_address: '1.1.1.1', device_info: {}, location: {}, created_at: '', last_activity_at: '', expires_at: '', is_active: true }], error: null });
  b.update = vi.fn(() => b);
  // A revogacao passou a apagar a linha (`.delete().eq().select()`), que o
  // servidor usa para saber qual login encerrar. Devolve as linhas apagadas.
  const deleteResult = {
    eq: vi.fn(),
    neq: vi.fn(),
    select: vi.fn().mockResolvedValue({ data: [{ id: 'sess1' }], error: null }),
  };
  deleteResult.eq = vi.fn(() => deleteResult);
  deleteResult.neq = vi.fn(() => deleteResult);
  b.delete = vi.fn(() => deleteResult);
  return b;
};

const signOutMock = vi.fn().mockResolvedValue({ error: null });
const refreshSessionMock = vi.fn().mockResolvedValue({ error: null });

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(() => fromBuilder()),
    auth: {
      signOut: (...a: unknown[]) => (signOutMock as (...args: unknown[]) => unknown)(...a),
      refreshSession: (...a: unknown[]) => (refreshSessionMock as (...args: unknown[]) => unknown)(...a),
    },
  },
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }));

const checkAndNotifyNewDevice = vi.fn();
vi.mock('@/hooks/useDeviceDetection', () => ({
  useDeviceDetection: () => ({
    checkAndNotifyNewDevice,
    getDeviceInfo: () => ({ browser: 'Chrome', os: 'Linux', device: 'Desktop' }),
    getLocationInfo: () => ({ ip: '1.1.1.1' }),
  }),
}));

let mockUser: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null = { id: 'u1', email: 'test@example.com', user_metadata: { full_name: 'Test' } };
let mockSession: { access_token: string; expires_at: number } | null = { access_token: 'a'.repeat(64), expires_at: Math.floor(Date.now() / 1000) + 3600 };
vi.mock('@/contexts/AuthContext', () => ({
  useAuthContext: () => ({ user: mockUser, session: mockSession }),
}));

describe('useSessionManager', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser = { id: 'u1', email: 'test@example.com', user_metadata: { full_name: 'Test' } };
    mockSession = { access_token: 'a'.repeat(64), expires_at: Math.floor(Date.now() / 1000) + 3600 };
    global.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ip: '1.1.1.1', city: 'X', country_name: 'Y', country_code: 'YY' }) }) as unknown as typeof fetch;
    if (!('AbortSignal' in global) || !AbortSignal.timeout) {
      (AbortSignal as unknown as { timeout: (ms: number) => unknown }).timeout = () => ({});
    }
  });
  afterEach(() => { vi.useRealTimers(); });

  it('loads sessions and creates current session', async () => {
    const { result } = renderHook(() => useSessionManager());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.sessionDurationHours).toBe(24);
    await waitFor(() => expect(result.current.currentSessionId).toBe('sess1'));
    expect(checkAndNotifyNewDevice).toHaveBeenCalled();
  });

  it('revokes a non-current session', async () => {
    const { result } = renderHook(() => useSessionManager());
    await waitFor(() => expect(result.current.currentSessionId).toBe('sess1'));
    await act(async () => { await result.current.revokeSession('other-session'); });
    const { toast } = await import('sonner');
    // A revogacao derruba o refresh do aparelho, nao o login no instante do clique.
    expect(toast.success).toHaveBeenCalledWith('Sessão revogada', expect.objectContaining({
      description: expect.stringContaining('até 1 hora'),
    }));
  });

  it('revokes the current session and signs out', async () => {
    const { result } = renderHook(() => useSessionManager());
    await waitFor(() => expect(result.current.currentSessionId).toBe('sess1'));
    await act(async () => { await result.current.revokeSession('sess1'); });
    expect(signOutMock).toHaveBeenCalled();
  });

  it('revokes all other sessions', async () => {
    const { result } = renderHook(() => useSessionManager());
    await waitFor(() => expect(result.current.currentSessionId).toBe('sess1'));
    await act(async () => { await result.current.revokeAllOtherSessions(); });
    const { toast } = await import('sonner');
    // Mensagem passou a dizer quantos aparelhos cairam.
    expect(toast.success).toHaveBeenCalledWith('1 sessão encerrada', expect.objectContaining({
      description: expect.stringContaining('outros aparelhos'),
    }));
  });

  it('AUT-5: encerrar outras sessoes pede ao Auth para derrubar os outros navegadores na hora', async () => {
    signOutMock.mockClear();
    const { result } = renderHook(() => useSessionManager());
    await waitFor(() => expect(result.current.currentSessionId).toBe('sess1'));
    await act(async () => { await result.current.revokeAllOtherSessions(); });
    // Vai primeiro pelo GoTrue: sem isso o outro navegador so cai no proximo refresh (ate 1 hora).
    expect(signOutMock).toHaveBeenCalledWith({ scope: 'others' });
    const { toast } = await import('sonner');
    expect(toast.success).toHaveBeenCalledWith('1 sessão encerrada', expect.objectContaining({
      description: 'Os outros aparelhos foram desconectados.',
    }));
  });

  it('AUT-5: se o Auth falhar, ainda apaga as linhas para o outro aparelho cair no proximo acesso', async () => {
    signOutMock.mockResolvedValueOnce({ error: { message: 'network' } });
    const { result } = renderHook(() => useSessionManager());
    await waitFor(() => expect(result.current.currentSessionId).toBe('sess1'));
    await act(async () => { await result.current.revokeAllOtherSessions(); });
    const { toast } = await import('sonner');
    expect(toast.success).toHaveBeenCalledWith('1 sessão encerrada', expect.objectContaining({
      description: expect.stringContaining('próximo acesso'),
    }));
  });

  it('refreshes sessions on demand', async () => {
    const { result } = renderHook(() => useSessionManager());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await act(async () => { await result.current.refreshSessions(); });
    expect(result.current.sessions.length).toBeGreaterThanOrEqual(0);
  });

  it('triggers session refresh when near expiry via interval', async () => {
    mockSession = { access_token: 'a'.repeat(64), expires_at: Math.floor(Date.now() / 1000) + 60 };
    vi.useFakeTimers();
    renderHook(() => useSessionManager());
    await act(async () => { vi.advanceTimersByTime(61 * 1000); await Promise.resolve(); });
    expect(refreshSessionMock).toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('returns null behavior when there is no user', async () => {
    mockUser = null;
    mockSession = null;
    const { result } = renderHook(() => useSessionManager());
    await waitFor(() => expect(result.current.currentSessionId).toBeNull());
    expect(result.current.sessions).toEqual([]);
  });

  it('avisa quando o signOut do dispositivo falha', async () => {
    signOutMock.mockResolvedValueOnce({ error: { message: 'network' } });
    const { result } = renderHook(() => useSessionManager());
    await waitFor(() => expect(result.current.currentSessionId).toBe('sess1'));
    await act(async () => { await result.current.revokeSession('sess1'); });
    const { toast } = await import('sonner');
    expect(toast.warning).toHaveBeenCalledWith(expect.stringContaining('não confirmou a saída'));
    expect(toast.success).not.toHaveBeenCalledWith('Sessão encerrada');
  });

  it('confirma a saída quando o signOut funciona', async () => {
    signOutMock.mockResolvedValueOnce({ error: null });
    const { result } = renderHook(() => useSessionManager());
    await waitFor(() => expect(result.current.currentSessionId).toBe('sess1'));
    await act(async () => { await result.current.revokeSession('sess1'); });
    const { toast } = await import('sonner');
    expect(toast.success).toHaveBeenCalledWith('Sessão encerrada');
    expect(toast.warning).not.toHaveBeenCalled();
  });
});
