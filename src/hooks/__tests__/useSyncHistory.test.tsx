import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSyncHistory, pushSyncEvent } from '../useSyncHistory';
import type { SyncHistoryEntry } from '@/lib/sync-history';

const mocks = vi.hoisted(() => ({
  loadSyncHistory: vi.fn((_u: string | null): any[] => []),
  clearSyncHistory: vi.fn((_u: string | null): any[] => []),
  recordSyncEvent: vi.fn((..._a: unknown[]) => undefined),
}));

vi.mock('@/lib/sync-history', () => ({
  loadSyncHistory: (u: string | null) => mocks.loadSyncHistory(u),
  clearSyncHistory: (u: string | null) => mocks.clearSyncHistory(u),
  recordSyncEvent: (...a: unknown[]) => mocks.recordSyncEvent(...a),
}));

const entry = (over: Partial<SyncHistoryEntry> = {}): SyncHistoryEntry => ({
  subject: 'Toque',
  detail: 'Classico',
  device: null,
  at: 1_700_000_000_000,
  ...over,
});

describe('useSyncHistory', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.clearAllMocks());

  it('carrega o historico do usuario na montagem', () => {
    mocks.loadSyncHistory.mockReturnValue([entry()]);
    const { result } = renderHook(() => useSyncHistory('u1'));

    expect(mocks.loadSyncHistory).toHaveBeenCalledWith('u1');
    expect(result.current.entries).toHaveLength(1);
    expect(result.current.entries[0].subject).toBe('Toque');
  });

  it('recarrega quando o usuario muda', () => {
    mocks.loadSyncHistory.mockImplementation((u: string | null) => (u === 'u2' ? [entry({ subject: 'Filtro' })] : []));
    const { result, rerender } = renderHook(({ uid }) => useSyncHistory(uid), {
      initialProps: { uid: 'u1' as string | null },
    });
    expect(result.current.entries).toHaveLength(0);

    rerender({ uid: 'u2' });

    expect(mocks.loadSyncHistory).toHaveBeenLastCalledWith('u2');
    expect(result.current.entries[0].subject).toBe('Filtro');
  });

  it('accepts usuario nulo (escopo anonimo)', () => {
    renderHook(() => useSyncHistory(null));
    expect(mocks.loadSyncHistory).toHaveBeenCalledWith(null);
  });

  it('pushSyncEvent grava e avisa os paineis abertos', () => {
    mocks.loadSyncHistory.mockReturnValueOnce([]).mockReturnValue([entry({ subject: 'Novo' })]);
    const { result } = renderHook(() => useSyncHistory('u1'));

    act(() => pushSyncEvent('u1', { subject: 'Novo', detail: 'x', device: 'Chrome' }));

    expect(mocks.recordSyncEvent).toHaveBeenCalledWith('u1', {
      subject: 'Novo',
      detail: 'x',
      device: 'Chrome',
    });
    expect(result.current.entries[0].subject).toBe('Novo');
  });

  it('limpar apaga o historico do proprio usuario e zera a lista', () => {
    mocks.loadSyncHistory.mockReturnValueOnce([entry()]).mockReturnValue([]);
    const { result } = renderHook(() => useSyncHistory('u1'));
    expect(result.current.entries).toHaveLength(1);

    act(() => result.current.clear());

    expect(mocks.clearSyncHistory).toHaveBeenCalledWith('u1');
    expect(result.current.entries).toEqual([]);
  });

  it('limpar num painel atualiza os demais paineis abertos', () => {
    mocks.loadSyncHistory.mockReturnValueOnce([entry()]).mockReturnValue([]);
    const { result } = renderHook(() => useSyncHistory('u1'));
    expect(result.current.entries).toHaveLength(1);

    act(() => result.current.clear());

    expect(mocks.loadSyncHistory).toHaveBeenLastCalledWith('u1');
    expect(result.current.entries).toEqual([]);
  });

  it('descarta a inscricao ao desmontar sem avisar paineis fechados', () => {
    mocks.loadSyncHistory.mockReturnValue([]);
    const { unmount } = renderHook(() => useSyncHistory('u1'));
    unmount();
    const callsAfter = mocks.loadSyncHistory.mock.calls.length;

    act(() => pushSyncEvent('u1', { subject: 'X', detail: 'y' }));

    expect(mocks.loadSyncHistory.mock.calls.length).toBe(callsAfter);
  });
});