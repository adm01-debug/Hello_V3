import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useDeviceDetection } from '../useDeviceDetection';

interface Res { data: unknown; error: unknown }
let sessionsRes: Res = { data: [], error: null };
const invoke = vi.fn().mockResolvedValue({ error: null });

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({ eq: vi.fn(() => Promise.resolve(sessionsRes)) })),
    })),
    functions: { invoke: (...a: unknown[]) => invoke(...a) },
  },
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }));

describe('useDeviceDetection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionsRes = { data: [], error: null };
    invoke.mockResolvedValue({ data: { ip: '1.2.3.4', country: 'BR', countryName: 'Brasil' }, error: null });
  });

  it('returns device info helpers', () => {
    const { result } = renderHook(() => useDeviceDetection());
    const info = result.current.getDeviceInfo();
    expect(info.browser).toBeDefined();
    expect(info.os).toBeDefined();
    expect(info.device).toBeDefined();
  });

  it('detects new device when existing sessions and new IP', async () => {
    sessionsRes = { data: [{ ip_address: '9.9.9.9', device_info: { browser: 'X', os: 'Y', device: 'Desktop' } }], error: null };
    const { result } = renderHook(() => useDeviceDetection());
    let out: { isNewDevice: boolean } | undefined;
    await act(async () => { out = await result.current.checkAndNotifyNewDevice('u1', 'e@x.com', 'Name'); });
    expect(out?.isNewDevice).toBe(true);
    expect(invoke).toHaveBeenCalledWith('notify-new-device', expect.anything());
  });

  it('no notification when no existing sessions', async () => {
    sessionsRes = { data: [], error: null };
    const { result } = renderHook(() => useDeviceDetection());
    await act(async () => { await result.current.checkAndNotifyNewDevice('u1', 'e@x.com'); });
    // `validate-geo` e chamado para obter o IP (etapa 228); o aviso de novo
    // dispositivo e que nao pode disparar.
    expect(invoke).not.toHaveBeenCalledWith('notify-new-device', expect.anything());
  });

  it('handles supabase query error', async () => {
    sessionsRes = { data: null, error: new Error('db') };
    const { result } = renderHook(() => useDeviceDetection());
    let out: { isNewDevice: boolean } | undefined;
    await act(async () => { out = await result.current.checkAndNotifyNewDevice('u1', 'e@x.com'); });
    expect(out?.isNewDevice).toBe(false);
  });

  it('handles location fetch failure', async () => {
    invoke.mockRejectedValueOnce(new Error('net'));
    const { result } = renderHook(() => useDeviceDetection());
    const loc = await result.current.getLocationInfo();
    expect(loc.ip).toBe('Unknown');
  });

  it('handles notify invoke error branch', async () => {
    invoke.mockResolvedValueOnce({ error: new Error('notify') });
    sessionsRes = { data: [{ ip_address: '9.9.9.9', device_info: null }], error: null };
    const { result } = renderHook(() => useDeviceDetection());
    await act(async () => { await result.current.checkAndNotifyNewDevice('u1', 'e@x.com'); });
    expect(invoke).toHaveBeenCalled();
  });
});
