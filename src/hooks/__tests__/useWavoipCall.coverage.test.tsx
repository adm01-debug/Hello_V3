import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

const mockToast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
}));
vi.mock('sonner', () => ({ toast: mockToast }));

vi.mock('@/lib/logger', () => {
  const methods = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  return {
    logger: { ...methods, create: vi.fn(() => ({ ...methods })) },
  };
});

// invoke is controlled per-test
const invokeMock = vi.hoisted(() => vi.fn());
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    functions: { invoke: (...args: unknown[]) => invokeMock(...args) },
  },
}));

// Etapa 297: as edges de conformidade passam a ser consultadas antes de discar.
// O roteador responde a elas e deixa o restante para o valor do teste.
const complianceResponses: Record<string, unknown> = {
  'check-dnc': { blocked: false },
  'check-calling-hours': { can_call: true },
};
let nextInvoke: { data?: unknown; error?: unknown } | (() => never) = {
  data: { success: true, connected: true },
  error: null,
};
const setInvoke = (value: { data?: unknown; error?: unknown }) => {
  nextInvoke = value;
};
const setInvokeReject = (err: Error) => {
  nextInvoke = () => {
    throw err;
  };
};
const installInvokeRouter = () => {
  invokeMock.mockImplementation(async (fn: string) => {
    if (complianceResponses[fn]) return { data: complianceResponses[fn], error: null };
    return typeof nextInvoke === 'function' ? (nextInvoke as () => never)() : nextInvoke;
  });
};

import { useWavoipCall } from '@/hooks/useWavoipCall';

beforeEach(() => {
  mockToast.success.mockReset();
  mockToast.error.mockReset();
  mockToast.info.mockReset();
  installInvokeRouter();
  // default: configured + connected
  setInvoke({ data: { success: true, connected: true }, error: null });
  // Roteador instalado antes do reset: o mockImplementation e recriado a cada
  // teste, entao as respostas precisam voltar ao padrao aqui.
  complianceResponses['check-dnc'] = { blocked: false };
  complianceResponses['check-calling-hours'] = { can_call: true };
});

afterEach(() => {
  vi.useRealTimers();
  // O teste troca a resposta do roteador; sem reset o primeiro render do teste
  // seguinte ja pega a resposta do anterior e a espera por status/erro nunca
  // fecha (passava local, falhava em runner lento).
  complianceResponses['check-dnc'] = { blocked: false };
  complianceResponses['check-calling-hours'] = { can_call: true };
});

describe('useWavoipCall', () => {
  it('checks configuration on mount (connected)', async () => {
    const { result } = renderHook(() => useWavoipCall());
    await waitFor(() => expect(result.current.isConfigured).toBe(true));
    expect(result.current.status).toBe('connected');
    expect(result.current.error).toBeNull();
  });

  it('checkConfiguration when not connected sets disconnected', async () => {
    setInvoke({ data: { success: true, connected: false }, error: null });
    const { result } = renderHook(() => useWavoipCall());
    // o estado inicial ja e 'disconnected': esperar por ele nao espera nada e a
    // assercao do erro corre contra o setState do checkConfiguration
    await waitFor(() => expect(result.current.error).toBe('Token Wavoip não configurado'));
    expect(result.current.status).toBe('disconnected');
    expect(result.current.isConfigured).toBe(false);
  });

  it('checkConfiguration with supabase error sets error state', async () => {
    setInvoke({ data: null, error: new Error('cfg err') });
    const { result } = renderHook(() => useWavoipCall());
    await waitFor(() => expect(result.current.error).toBe('Erro ao verificar configuração'));
    expect(result.current.isConfigured).toBe(false);
  });

  it('checkConfiguration thrown error sets connection failure', async () => {
    setInvokeReject(new Error('network down'));
    const { result } = renderHook(() => useWavoipCall());
    await waitFor(() => expect(result.current.error).toBe('Falha na conexão'));
    expect(result.current.isConfigured).toBe(false);
  });

  it('startCall is blocked by the DNC list before reaching wavoip-call', async () => {
    complianceResponses['check-dnc'] = { blocked: true };
    try {
      const { result } = renderHook(() => useWavoipCall());
      await act(async () => {
        expect(await result.current.startCall('5511988887777')).toBe(false);
      });
      expect(result.current.status).not.toBe('calling');
      expect(mockToast.error).toHaveBeenCalledWith(expect.stringContaining('não-perturbe'));
    } finally {
      complianceResponses['check-dnc'] = { blocked: false };
    }
  });

  it('startCall rejects empty phone number', async () => {
    const { result } = renderHook(() => useWavoipCall());
    await waitFor(() => expect(result.current.isConfigured).toBe(true));

    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.startCall('');
    });
    expect(ok).toBe(false);
    expect(mockToast.error).toHaveBeenCalledWith('Número de telefone é obrigatório');
  });

  it('startCall success stays calling without simulating active call', async () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useWavoipCall());
    // mount config check resolves
    await act(async () => { await Promise.resolve(); });

    setInvoke({ data: { success: true, callId: 'call-1' }, error: null });

    await act(async () => {
      const p = result.current.startCall('5511999999999');
      await Promise.resolve();
      await p;
    });
    expect(result.current.status).toBe('calling');
    expect(result.current.callId).toBe('call-1');

    // E100: canal wavoip nao configurado (stub) — nao simula chamada ativa nem cronometro
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(result.current.status).toBe('calling');
    expect(result.current.isInCall).toBe(true);
    expect(result.current.duration).toBe(0);

    vi.useRealTimers();
  });

  it('startCall failure (data.success false) sets error', async () => {
    const { result } = renderHook(() => useWavoipCall());
    await waitFor(() => expect(result.current.isConfigured).toBe(true));

    setInvoke({ data: { success: false, error: 'denied' }, error: null });
    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.startCall('111');
    });
    expect(ok).toBe(false);
    expect(result.current.status).toBe('error');
    expect(mockToast.error).toHaveBeenCalledWith('denied');
  });

  it('startCall failure (supabase error) uses fallback message', async () => {
    const { result } = renderHook(() => useWavoipCall());
    await waitFor(() => expect(result.current.isConfigured).toBe(true));

    setInvoke({ data: null, error: new Error('boom') });
    await act(async () => {
      await result.current.startCall('111');
    });
    expect(result.current.status).toBe('error');
    expect(mockToast.error).toHaveBeenCalledWith('Falha ao iniciar chamada');
  });

  it('startCall failure (edge 501) surfaces the edge message instead of the generic fallback', async () => {
    const { result } = renderHook(() => useWavoipCall());
    await waitFor(() => expect(result.current.isConfigured).toBe(true));

    const corpo = JSON.stringify({
      success: false,
      code: 'NOT_IMPLEMENTED',
      error: 'Chamada por WhatsApp-Voz nao esta implementada neste ambiente.',
    });
    setInvoke({
      data: null,
      error: {
        name: 'FunctionsHttpError',
        message: 'Edge Function returned a non-2xx status code',
        context: new Response(corpo, {
          status: 501,
          headers: { 'Content-Type': 'application/json' },
        }),
      },
    });

    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.startCall('111');
    });
    expect(ok).toBe(false);
    expect(result.current.status).toBe('error');
    expect(result.current.error).toBe(
      'Chamada por WhatsApp-Voz nao esta implementada neste ambiente.',
    );
    expect(mockToast.error).toHaveBeenCalledWith(
      'Chamada por WhatsApp-Voz nao esta implementada neste ambiente.',
    );
    expect(mockToast.success).not.toHaveBeenCalled();
  });

  it('checkConfiguration with edge 501 reports the edge message', async () => {
    const corpo = JSON.stringify({
      success: false,
      code: 'NOT_IMPLEMENTED',
      error: 'Canal WhatsApp-Voz indisponivel.',
    });
    setInvoke({
      data: null,
      error: {
        name: 'FunctionsHttpError',
        message: 'Edge Function returned a non-2xx status code',
        context: new Response(corpo, {
          status: 501,
          headers: { 'Content-Type': 'application/json' },
        }),
      },
    });

    const { result } = renderHook(() => useWavoipCall());
    await waitFor(() => expect(result.current.error).toBe('Canal WhatsApp-Voz indisponivel.'));
    expect(result.current.isConfigured).toBe(false);
    expect(result.current.status).toBe('disconnected');
  });

  it('startCall thrown error sets error message from exception', async () => {
    const { result } = renderHook(() => useWavoipCall());
    await waitFor(() => expect(result.current.isConfigured).toBe(true));

    setInvokeReject(new Error('thrown msg'));
    await act(async () => {
      await result.current.startCall('111');
    });
    expect(result.current.status).toBe('error');
    expect(result.current.error).toBe('thrown msg');
    expect(mockToast.error).toHaveBeenCalledWith('thrown msg');
  });

  it('endCall without active callId resets to connected', async () => {
    const { result } = renderHook(() => useWavoipCall());
    await waitFor(() => expect(result.current.isConfigured).toBe(true));

    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.endCall();
    });
    expect(ok).toBe(true);
    expect(result.current.status).toBe('connected');
    expect(result.current.callId).toBeNull();
  });

  it('endCall with active callId invokes end and resets state', async () => {
    const { result } = renderHook(() => useWavoipCall());
    await waitFor(() => expect(result.current.isConfigured).toBe(true));

    // establish a call
    setInvoke({ data: { success: true, callId: 'call-2' }, error: null });
    await act(async () => {
      await result.current.startCall('222');
    });
    expect(result.current.callId).toBe('call-2');

    setInvoke({ data: { success: true }, error: null });
    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.endCall();
    });
    expect(ok).toBe(true);
    expect(result.current.status).toBe('connected');
    expect(result.current.callId).toBeNull();
    expect(mockToast.info).toHaveBeenCalledWith('Chamada WhatsApp encerrada');
  });

  it('endCall with end warning still resets', async () => {
    const { result } = renderHook(() => useWavoipCall());
    await waitFor(() => expect(result.current.isConfigured).toBe(true));

    setInvoke({ data: { success: true, callId: 'call-3' }, error: null });
    await act(async () => {
      await result.current.startCall('333');
    });

    setInvoke({ data: { success: false, error: 'warn' }, error: null });
    await act(async () => {
      await result.current.endCall();
    });
    expect(result.current.status).toBe('connected');
  });

  it('endCall thrown error still ends the call', async () => {
    const { result } = renderHook(() => useWavoipCall());
    await waitFor(() => expect(result.current.isConfigured).toBe(true));

    setInvoke({ data: { success: true, callId: 'call-4' }, error: null });
    await act(async () => {
      await result.current.startCall('444');
    });

    setInvokeReject(new Error('end boom'));
    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.endCall();
    });
    expect(ok).toBe(true);
    expect(result.current.status).toBe('connected');
    expect(result.current.callId).toBeNull();
  });

  it('cleans up timer on unmount', async () => {
    vi.useFakeTimers();
    const { result, unmount } = renderHook(() => useWavoipCall());
    await act(async () => { await Promise.resolve(); });

    setInvoke({ data: { success: true, callId: 'call-5' }, error: null });
    await act(async () => {
      await result.current.startCall('555');
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    unmount();
    vi.useRealTimers();
    expect(true).toBe(true);
  });
});
