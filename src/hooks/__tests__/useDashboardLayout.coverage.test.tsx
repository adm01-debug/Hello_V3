import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

const fromMock = vi.fn();
let mockUser: { id: string } | null = null;

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: (...args: unknown[]) => fromMock(...args) },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuthContext: () => ({ user: mockUser }),
}));

vi.mock('@/lib/logger', () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() },
}));

import { useDashboardLayout } from '@/hooks/useDashboardLayout';

const STORAGE_KEY = 'voip-dashboard-layout';

describe('useDashboardLayout', () => {
  beforeEach(() => {
    localStorage.clear();
    fromMock.mockReset();
    mockUser = null;
  });

  it('initializes with default layout when nothing stored', () => {
    const { result } = renderHook(() => useDashboardLayout());
    expect(result.current.layout.length).toBe(8);
    expect(result.current.layout.every((w) => w.visible)).toBe(true);
    expect(result.current.isEditing).toBe(false);
  });

  it('initializes from stored layout', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([{ id: 'stats', visible: false }]),
    );
    const { result } = renderHook(() => useDashboardLayout());
    expect(result.current.layout).toEqual([{ id: 'stats', visible: false }]);
  });

  it('saves a new layout and persists to localStorage', () => {
    const { result } = renderHook(() => useDashboardLayout());
    const newLayout = [{ id: 'stats' as const, visible: false }];
    act(() => {
      result.current.saveLayout(newLayout);
    });
    expect(result.current.layout).toEqual(newLayout);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual(newLayout);
  });

  it('toggles a widget visibility', () => {
    const { result } = renderHook(() => useDashboardLayout());
    act(() => {
      result.current.toggleWidget('stats');
    });
    const stats = result.current.layout.find((w) => w.id === 'stats');
    expect(stats?.visible).toBe(false);
    act(() => {
      result.current.toggleWidget('stats');
    });
    expect(result.current.layout.find((w) => w.id === 'stats')?.visible).toBe(true);
  });

  it('resets layout to default', () => {
    const { result } = renderHook(() => useDashboardLayout());
    act(() => {
      result.current.saveLayout([{ id: 'stats' as const, visible: false }]);
    });
    act(() => {
      result.current.resetLayout();
    });
    expect(result.current.layout.length).toBe(8);
    expect(result.current.layout.every((w) => w.visible)).toBe(true);
  });

  it('updates isEditing', () => {
    const { result } = renderHook(() => useDashboardLayout());
    act(() => {
      result.current.setIsEditing(true);
    });
    expect(result.current.isEditing).toBe(true);
  });

  it('sem usuario logado nao chama o Supabase', () => {
    renderHook(() => useDashboardLayout());
    expect(fromMock).not.toHaveBeenCalled();
  });

  it('com usuario logado, sincroniza o layout salvo no banco por cima do localStorage', async () => {
    mockUser = { id: 'user-1' };
    const remoteLayout = [{ id: 'stats' as const, visible: false }];
    fromMock.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          maybeSingle: vi.fn().mockResolvedValue({ data: { dashboard_layout: remoteLayout }, error: null }),
        }),
      }),
    });
    const { result } = renderHook(() => useDashboardLayout());
    await waitFor(() => expect(result.current.layout).toEqual(remoteLayout));
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual(remoteLayout);
  });

  it('com usuario logado, saveLayout grava no banco (upsert por user_id)', async () => {
    mockUser = { id: 'user-1' };
    const upsertMock = vi.fn().mockResolvedValue({ error: null });
    fromMock.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({ maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }) }),
      }),
      upsert: upsertMock,
    });
    const { result } = renderHook(() => useDashboardLayout());
    const newLayout = [{ id: 'stats' as const, visible: false }];
    act(() => {
      result.current.saveLayout(newLayout);
    });
    await waitFor(() =>
      expect(upsertMock).toHaveBeenCalledWith(
        { user_id: 'user-1', dashboard_layout: newLayout },
        { onConflict: 'user_id' },
      ),
    );
  });
});
