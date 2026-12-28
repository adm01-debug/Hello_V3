import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useLoginLockout } from '../useLoginLockout';

type InvokeResult = { data: unknown; error: { message: string } | null };

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: vi.fn(), functions: { invoke: vi.fn() } },
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }));
vi.mock('@/lib/logger', () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
}));

import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';

const invoke = vi.mocked(supabase.functions.invoke);

describe('useLoginLockout', () => {
  beforeEach(() => vi.clearAllMocks());

  it('mostra a conta bloqueada e por quanto tempo', async () => {
    invoke.mockResolvedValueOnce({
      data: { locked: true, attempts: 5, remaining_seconds: 120, locked_until: '2026-06-14T12:00:00Z' },
      error: null,
    } as InvokeResult as never);
    const { result } = renderHook(() => useLoginLockout());
    await act(async () => { await result.current.checkLockout(' USER@EXAMPLE.COM '); });
    expect(result.current.lockoutStatus).toMatchObject({ locked: true, attempts: 5, remainingSeconds: 120 });
    expect(invoke).toHaveBeenCalledWith('login-attempt', { body: { email: 'user@example.com', action: 'check' } });
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it.each([
    ['erro da função', () => invoke.mockResolvedValueOnce({ data: null, error: { message: 'bad' } } as InvokeResult as never)],
    ['rede fora', () => invoke.mockRejectedValueOnce(new Error('network'))],
  ])('%s: a tela só deixa de avisar antes, e a situação anterior fica', async (_, falhar) => {
    falhar();
    const { result } = renderHook(() => useLoginLockout());
    await act(async () => { await result.current.checkLockout('a@b.com'); });
    expect(result.current.lockoutStatus).toBeNull();
    expect(logger.error).toHaveBeenCalled();
  });

  it('a tela não diz à função se a senha estava certa', () => {
    const { result } = renderHook(() => useLoginLockout());
    expect(Object.keys(result.current).filter((k) => /record|fail|success/i.test(k))).toEqual([]);
  });

  it('formatRemainingTime formats seconds and minutes', () => {
    const { result } = renderHook(() => useLoginLockout());
    expect(result.current.formatRemainingTime(30)).toBe('30 segundos');
    expect(result.current.formatRemainingTime(60)).toBe('1 minuto');
    expect(result.current.formatRemainingTime(125)).toBe('3 minutos');
  });
});
