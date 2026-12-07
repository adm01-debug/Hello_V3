import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useWebhookHistory } from '../useWebhookHistory';
import type { WebhookHistoryEntry } from '@/lib/security-alerts-webhook-history';

const mocks = vi.hoisted(() => ({
  load: vi.fn((): any[] => []),
  append: vi.fn(),
  clearStore: vi.fn(),
  csv: vi.fn(() => 'hist.csv'),
  ndjson: vi.fn(() => 'hist.ndjson'),
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock('@/lib/security-alerts-webhook-history', () => ({
  loadWebhookHistory: mocks.load,
  appendWebhookHistory: mocks.append,
  clearWebhookHistory: mocks.clearStore,
  downloadWebhookHistoryCSV: mocks.csv,
  downloadWebhookHistoryNDJSON: mocks.ndjson,
}));

vi.mock('sonner', () => ({ toast: { success: mocks.success, error: mocks.error } }));

const row = (over: Partial<WebhookHistoryEntry> = {}): WebhookHistoryEntry =>
  ({ id: 'h1', at: '2026-01-01T00:00:00.000Z', ok: true, ...over }) as WebhookHistoryEntry;

describe('useWebhookHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.load.mockReturnValue([]);
  });

  it('carrega o historico persistido na montagem', () => {
    mocks.load.mockReturnValue([row()]);
    const { result } = renderHook(() => useWebhookHistory());
    expect(result.current.history).toHaveLength(1);
  });

  it('refreshKey positivo recarrega o historico', () => {
    const { rerender } = renderHook(({ k }) => useWebhookHistory(k), { initialProps: { k: 0 } });
    mocks.load.mockReturnValue([row({ id: 'h2' })]);

    rerender({ k: 1 });

    expect(mocks.load).toHaveBeenCalledTimes(2);
  });

  it('refreshKey 0 nao recarrega', () => {
    renderHook(() => useWebhookHistory(0));
    expect(mocks.load).toHaveBeenCalledTimes(1);
  });

  it('record acrescenta no store e atualiza a lista', () => {
    mocks.load.mockReturnValueOnce([]).mockReturnValue([row()]);
    const { result } = renderHook(() => useWebhookHistory());

    act(() => result.current.record({ ok: true } as never));

    expect(mocks.append).toHaveBeenCalledWith({ ok: true });
    expect(result.current.history).toHaveLength(1);
  });

  it('clear esvazia o store e a lista', () => {
    mocks.load.mockReturnValue([row()]);
    const { result } = renderHook(() => useWebhookHistory());

    act(() => result.current.clear());

    expect(mocks.clearStore).toHaveBeenCalled();
    expect(result.current.history).toEqual([]);
    expect(mocks.success).toHaveBeenCalledWith('Histórico limpo');
  });

  it('exportar CSV vazio recusa e avisa', () => {
    const { result } = renderHook(() => useWebhookHistory());

    act(() => result.current.exportCsv());

    expect(mocks.csv).not.toHaveBeenCalled();
    expect(mocks.error).toHaveBeenCalledWith('Sem histórico para exportar');
  });

  it('exportar CSV com dados gera arquivo e informa o nome', () => {
    mocks.load.mockReturnValue([row()]);
    const { result } = renderHook(() => useWebhookHistory());

    act(() => result.current.exportCsv());

    expect(mocks.csv).toHaveBeenCalledTimes(1);
    expect(mocks.success).toHaveBeenCalledWith('Histórico exportado (1) — hist.csv');
  });

  it('exportar NDJSON vazio recusa; com dados gera arquivo', () => {
    mocks.load.mockReturnValue([]);
    const { result } = renderHook(() => useWebhookHistory());
    act(() => result.current.exportNdjson());
    expect(mocks.ndjson).not.toHaveBeenCalled();
    expect(mocks.error).toHaveBeenCalledWith('Sem histórico para exportar');

    mocks.load.mockReturnValue([row(), row({ id: 'h2' })]);
    const second = renderHook(() => useWebhookHistory());
    act(() => second.result.current.exportNdjson());
    expect(mocks.success).toHaveBeenCalledWith('Histórico NDJSON exportado (2) — hist.ndjson');
  });
});