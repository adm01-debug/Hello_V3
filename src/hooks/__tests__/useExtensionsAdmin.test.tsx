import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useExtensionsAdmin } from '../useExtensionsAdmin';

const raw = vi.hoisted(() => ({
  data: [] as any[],
  isLoading: false,
}));

const mocks = vi.hoisted(() => ({
  invalidate: vi.fn(),
  update: vi.fn(),
  in: vi.fn(),
  logBulk: vi.fn(),
  exportToCSV: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  toastWarning: vi.fn(),
  logError: vi.fn(),
}));

vi.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({ invalidateQueries: mocks.invalidate }) }));
vi.mock('sonner', () => ({ toast: { success: mocks.toastSuccess, error: mocks.toastError, warning: mocks.toastWarning } }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: () => ({ update: mocks.update }) },
}));
vi.mock('@/lib/export', () => ({ exportToCSV: mocks.exportToCSV }));
vi.mock('@/hooks/useExtensionsOverview', () => ({ useExtensionsOverview: () => raw }));
vi.mock('@/hooks/useExtensionAudit', () => ({ useExtensionAudit: () => ({ logBulk: mocks.logBulk }) }));
vi.mock('@/lib/logger', () => ({
  logger: {
    error: mocks.logError,
    warn: vi.fn(),
    create: () => ({ error: mocks.logError, warn: vi.fn(), info: vi.fn() }),
  },
}));

const ext = (over: Record<string, unknown>) => ({
  agent_id: 'a1',
  extension: '101',
  name: 'Ana',
  email: 'ana@corp.com',
  status: 'available',
  device_count: 1,
  primary_trunk_id: 't1',
  primary_trunk_name: 'Trunk A',
  primary_trunk_provider: 'Vivo',
  primary_trunk_health: 'healthy',
  health_score: 90,
  call_count_7d: 3,
  last_call_at: '2026-01-01',
  health_issues: [],
  ...over,
});

const BASE = [
  ext({}),
  ext({ agent_id: 'a2', extension: '102', name: 'Bruno', status: 'offline', primary_trunk_id: null, primary_trunk_name: null, primary_trunk_provider: null, primary_trunk_health: null, health_score: 40, email: null }),
  ext({ agent_id: 'a3', extension: '103', name: 'Carla', email: 'carla@corp.com', status: 'busy', health_score: 65, health_issues: ['Sem registro'] }),
];

describe('useExtensionsAdmin', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    raw.data = BASE;
    raw.isLoading = false;
    const builder: Record<string, unknown> = {};
    builder.in = mocks.in;
    mocks.update.mockReturnValue(builder);
    mocks.in.mockResolvedValue({ error: null });
  });

  it('sem filtro devolve todos os ramais', () => {
    const { result } = renderHook(() => useExtensionsAdmin());
    expect(result.current.filtered).toHaveLength(3);
  });

  it('repassa o estado de carregamento', () => {
    raw.isLoading = true;
    const { result } = renderHook(() => useExtensionsAdmin());
    expect(result.current.isLoading).toBe(true);
  });

  it('estatisticas separam online, sem trunk e media de saude', () => {
    const { result } = renderHook(() => useExtensionsAdmin());
    expect(result.current.stats).toEqual({ total: 3, online: 2, noTrunk: 1, avgScore: 65 });
  });

  it('media de saude e zero quando nao ha ramal', () => {
    raw.data = [];
    const { result } = renderHook(() => useExtensionsAdmin());
    expect(result.current.stats.avgScore).toBe(0);
  });

  it('busca casa nome, ramal e email sem diferenciar caixa', () => {
    const { result } = renderHook(() => useExtensionsAdmin());
    act(() => result.current.setSearch('BRUNO'));
    expect(result.current.filtered.map(e => e.agent_id)).toEqual(['a2']);

    act(() => result.current.setSearch('103'));
    expect(result.current.filtered.map(e => e.agent_id)).toEqual(['a3']);

    act(() => result.current.setSearch('ANA@CORP'));
    expect(result.current.filtered.map(e => e.agent_id)).toEqual(['a1']);
  });

  it('filtra por status', () => {
    const { result } = renderHook(() => useExtensionsAdmin());
    act(() => result.current.setStatusFilter('offline'));
    expect(result.current.filtered.map(e => e.agent_id)).toEqual(['a2']);
  });

  it('filtra por presenca de trunk nos dois sentidos', () => {
    const { result } = renderHook(() => useExtensionsAdmin());
    act(() => result.current.setTrunkFilter('with'));
    expect(result.current.filtered.map(e => e.agent_id)).toEqual(['a1', 'a3']);

    act(() => result.current.setTrunkFilter('without'));
    expect(result.current.filtered.map(e => e.agent_id)).toEqual(['a2']);
  });

  it('faixas de saude separam saudavel, atencao e critico', () => {
    const { result } = renderHook(() => useExtensionsAdmin());

    act(() => result.current.setHealthFilter('healthy'));
    expect(result.current.filtered.map(e => e.agent_id)).toEqual(['a1']);

    act(() => result.current.setHealthFilter('warning'));
    expect(result.current.filtered.map(e => e.agent_id)).toEqual(['a3']);

    act(() => result.current.setHealthFilter('critical'));
    expect(result.current.filtered.map(e => e.agent_id)).toEqual(['a2']);
  });

  it('selecao em massa marca e desmarca apenas o filtrado', () => {
    const { result } = renderHook(() => useExtensionsAdmin());
    act(() => result.current.setStatusFilter('offline'));
    expect(result.current.allFilteredSelected).toBe(false);

    act(() => result.current.toggleAll());
    expect(result.current.allFilteredSelected).toBe(true);
    expect([...result.current.selectedIds]).toEqual(['a2']);

    act(() => result.current.toggleAll());
    expect(result.current.allFilteredSelected).toBe(false);
    expect(result.current.selectedIds.size).toBe(0);
  });

  it('selecao individual alterna e marca parcial', () => {
    const { result } = renderHook(() => useExtensionsAdmin());

    act(() => result.current.toggleOne('a1'));
    expect(result.current.someFilteredSelected).toBe(true);
    expect(result.current.allFilteredSelected).toBe(false);

    act(() => result.current.toggleOne('a1'));
    expect(result.current.someFilteredSelected).toBe(false);
  });

  it('forcar offline sem selecao nao chama o banco', async () => {
    const { result } = renderHook(() => useExtensionsAdmin());
    await act(async () => {
      await result.current.handleBulkOffline();
    });
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it('forcar offline grava status, audita e recarrega a lista', async () => {
    const { result } = renderHook(() => useExtensionsAdmin());
    act(() => result.current.toggleOne('a1'));
    act(() => result.current.toggleOne('a2'));

    await act(async () => {
      await result.current.handleBulkOffline();
    });

    expect(mocks.update).toHaveBeenCalledWith({ status: 'offline' });
    expect(mocks.in).toHaveBeenCalledWith('id', ['a1', 'a2']);
    expect(mocks.toastSuccess).toHaveBeenCalledWith('2 ramais marcados como offline');
    expect(mocks.logBulk).toHaveBeenCalledWith({ action: 'bulk_force_offline', agentIds: ['a1', 'a2'] });
    expect(mocks.invalidate).toHaveBeenCalledWith({ queryKey: ['extensions-overview'] });
    expect(result.current.selectedIds.size).toBe(0);
    expect(result.current.bulkOffline).toBe(false);
  });

  it('mensagem de sucesso no singular para um ramal', async () => {
    const { result } = renderHook(() => useExtensionsAdmin());
    act(() => result.current.toggleOne('a1'));

    await act(async () => {
      await result.current.handleBulkOffline();
    });

    expect(mocks.toastSuccess).toHaveBeenCalledWith('1 ramal marcados como offline');
  });

  it('falha do banco avisa com a descricao e nao limpa a selecao', async () => {
    mocks.in.mockResolvedValue({ error: new Error('permissao negada') });
    const { result } = renderHook(() => useExtensionsAdmin());
    act(() => result.current.toggleOne('a1'));

    await act(async () => {
      await result.current.handleBulkOffline();
    });

    expect(mocks.logError).toHaveBeenCalledWith('bulk-offline', expect.any(Error));
    expect(mocks.toastError).toHaveBeenCalledWith('Falha ao atualizar status', { description: 'permissao negada' });
    expect(result.current.selectedIds.size).toBe(1);
  });

  it('exportar sem linha avisa e nao gera arquivo', () => {
    raw.data = [];
    const { result } = renderHook(() => useExtensionsAdmin());
    act(() => result.current.handleExportCsv());
    expect(mocks.toastWarning).toHaveBeenCalledWith('Nada para exportar');
    expect(mocks.exportToCSV).not.toHaveBeenCalled();
  });

  it('exportar usa a selecao quando existe', () => {
    const { result } = renderHook(() => useExtensionsAdmin());
    act(() => result.current.toggleOne('a3'));
    act(() => result.current.handleExportCsv());

    expect(mocks.exportToCSV).toHaveBeenCalledTimes(1);
    const [rows, , file] = mocks.exportToCSV.mock.calls[0];
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ ramal: '103', nome: 'Carla', problemas: 'Sem registro' });
    expect(file).toMatch(/^ramais-\d{4}-\d{2}-\d{2}$/);
    expect(mocks.logBulk).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'bulk_export_csv', details: { source: 'selection' } }),
    );
  });

  it('exportar sem selecao usa toda a lista filtrada', () => {
    const { result } = renderHook(() => useExtensionsAdmin());
    act(() => result.current.setStatusFilter('offline'));
    act(() => result.current.handleExportCsv());

    const [rows, ,] = mocks.exportToCSV.mock.calls[0];
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ ramal: '102', trunk: '', provedor: '', saude_trunk: '' });
    expect(mocks.logBulk).toHaveBeenCalledWith(
      expect.objectContaining({ details: { source: 'filtered' } }),
    );
    expect(mocks.toastSuccess).toHaveBeenCalledWith('Exportados 1 ramais');
  });

  it('clearSelection esvazia a selecao', () => {
    const { result } = renderHook(() => useExtensionsAdmin());
    act(() => result.current.toggleOne('a1'));
    act(() => result.current.clearSelection());
    expect(result.current.selectedIds.size).toBe(0);
  });
});