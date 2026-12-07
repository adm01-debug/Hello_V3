import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { usePersistedTagFilter } from '../usePersistedTagFilter';
import { ALL_TAGS_FILTER } from '@/lib/dialer-favorite-tags';

const mocks = vi.hoisted(() => {
  let realtimeHandler: ((payload: unknown) => void) | null = null;
  return {
    getUser: vi.fn(),
    maybeSingle: vi.fn(),
    updateEq: vi.fn(),
    update: vi.fn(),
    select: vi.fn(),
    eq: vi.fn(),
    from: vi.fn(),
    channel: vi.fn(),
    on: vi.fn(),
    subscribe: vi.fn(),
    removeChannel: vi.fn(),
    setRealtimeHandler: (fn: (p: unknown) => void) => {
      realtimeHandler = fn;
    },
    fireRealtime: (p: unknown) => realtimeHandler?.(p),
    hadChannel: () => realtimeHandler !== null,
    pushSyncEvent: vi.fn(),
    logWarn: vi.fn(),
  };
});

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: { getUser: mocks.getUser },
    from: mocks.from,
    channel: mocks.channel,
    removeChannel: mocks.removeChannel,
  },
}));

vi.mock('@/hooks/useSyncHistory', () => ({ pushSyncEvent: mocks.pushSyncEvent }));
vi.mock('@/lib/logger', () => ({
  logger: { create: () => ({ warn: mocks.logWarn, info: vi.fn(), error: vi.fn() }) },
}));

const KEY_ANON = 'dialer:tag-filter:anon';
const KEY_U1 = 'dialer:tag-filter:u1';

describe('usePersistedTagFilter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    // Builder do PostgREST para select/update
    const sel: Record<string, unknown> = {};
    sel.eq = vi.fn(() => sel);
    sel.maybeSingle = mocks.maybeSingle;
    mocks.select.mockReturnValue(sel);
    const upd: Record<string, unknown> = {};
    upd.eq = mocks.updateEq;
    mocks.update.mockReturnValue(upd);
    mocks.from.mockReturnValue({ select: mocks.select, update: mocks.update });
    const ch: Record<string, unknown> = {};
    ch.on = vi.fn((_e: string, _f: unknown, cb: (p: unknown) => void) => {
      mocks.setRealtimeHandler(cb);
      return ch;
    });
    ch.subscribe = vi.fn(() => ch);
    mocks.channel.mockReturnValue(ch);
    mocks.removeChannel.mockResolvedValue(undefined);
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    mocks.maybeSingle.mockResolvedValue({ data: null, error: null });
    mocks.updateEq.mockResolvedValue({ error: null });
  });

  it('comeca em "Todos" para nao esconder favoritos antes de saber o usuario', () => {
    const { result } = renderHook(() => usePersistedTagFilter());
    expect(result.current.filter).toBe(ALL_TAGS_FILTER);
  });

  it('sem login mantem o valor do escopo anonimo', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null } });
    window.localStorage.setItem(KEY_ANON, 'VIP');
    const { result } = renderHook(() => usePersistedTagFilter());
    await waitFor(() => expect(result.current.filter).toBe('VIP'));
  });

  it('hidrata do escopo do usuario quando logado', async () => {
    window.localStorage.setItem(KEY_U1, 'Lead quente');
    const { result } = renderHook(() => usePersistedTagFilter());
    await waitFor(() => expect(result.current.filter).toBe('Lead quente'));
  });

  it('o perfil (multi-dispositivo) vence o valor local', async () => {
    window.localStorage.setItem(KEY_U1, 'Local');
    mocks.maybeSingle.mockResolvedValue({ data: { dialer_tag_filter: 'Do perfil' }, error: null });
    const { result } = renderHook(() => usePersistedTagFilter());
    await waitFor(() => expect(result.current.filter).toBe('Do perfil'));
  });

  it('falha ao ler o perfil nao derruba o filtro local', async () => {
    window.localStorage.setItem(KEY_U1, 'Local');
    mocks.maybeSingle.mockResolvedValue({ data: null, error: new Error('timeout') });
    const { result } = renderHook(() => usePersistedTagFilter());
    await waitFor(() => expect(result.current.filter).toBe('Local'));
    expect(mocks.logWarn).toHaveBeenCalledWith(
      'Falha ao carregar filtro de etiquetas do perfil',
      expect.anything(),
    );
  });

  it('trocar o filtro grava local, replica no perfil e registra no historico', async () => {
    const { result } = renderHook(() => usePersistedTagFilter());
    await waitFor(() => expect(mocks.getUser).toHaveBeenCalled());

    act(() => result.current.setFilter('VIP'));

    expect(result.current.filter).toBe('VIP');
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ dialer_tag_filter: 'VIP' }),
    );
    expect(mocks.updateEq).toHaveBeenCalledWith('id', 'u1');
    await waitFor(() =>
      expect(mocks.pushSyncEvent).toHaveBeenCalledWith(
        'u1',
        expect.objectContaining({ subject: 'Filtro de etiquetas' }),
      ),
    );
  });

  it('troca em outra aba propaga e marca o dispositivo de origem', async () => {
    const { result } = renderHook(() => usePersistedTagFilter());
    await waitFor(() => expect(mocks.channel).toHaveBeenCalled());

    act(() =>
      mocks.fireRealtime({
        new: { dialer_tag_filter: 'De fora', dialer_filter_updated_by_device: 'Notebook do Joaquim' },
      }),
    );

    expect(result.current.filter).toBe('De fora');
    expect(result.current.remoteUpdatedAt).not.toBeNull();
  });

  it('eco da propria escrita nao conta como atualizacao remota', async () => {
    const { result } = renderHook(() => usePersistedTagFilter());
    await waitFor(() => expect(mocks.channel).toHaveBeenCalled());
    act(() => result.current.setFilter('VIP'));
    const antes = mocks.pushSyncEvent.mock.calls.length;

    act(() => mocks.fireRealtime({ new: { dialer_tag_filter: 'VIP' } }));

    expect(result.current.remoteUpdatedAt).toBeNull();
    expect(mocks.pushSyncEvent.mock.calls.length).toBe(antes);
  });

  it('acknowledgeRemoteUpdate limpa o aviso', async () => {
    const { result } = renderHook(() => usePersistedTagFilter());
    await waitFor(() => expect(mocks.channel).toHaveBeenCalled());
    act(() => mocks.fireRealtime({ new: { dialer_tag_filter: 'De fora', dialer_filter_updated_by_device: 'Outro PC' } }));
    await waitFor(() => expect(result.current.remoteUpdatedAt).not.toBeNull());

    act(() => result.current.acknowledgeRemoteUpdate());

    expect(result.current.remoteUpdatedAt).toBeNull();
    expect(result.current.remoteDevice).toBeNull();
  });

  it('desmontar remove o canal realtime', async () => {
    const { unmount } = renderHook(() => usePersistedTagFilter());
    await waitFor(() => expect(mocks.channel).toHaveBeenCalled());
    unmount();
    expect(mocks.removeChannel).toHaveBeenCalled();
  });
});