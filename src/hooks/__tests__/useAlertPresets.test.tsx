import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAlertPresets } from '../useAlertPresets';
import type { AlertFilterPreset } from '@/lib/security-alerts-presets';

const mocks = vi.hoisted(() => ({
  loadPresets: vi.fn<() => AlertFilterPreset[]>(() => []),
  addPreset: vi.fn(),
  removePreset: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  prompt: vi.fn(),
}));

vi.mock('@/lib/security-alerts-presets', () => ({
  loadPresets: mocks.loadPresets,
  addPreset: mocks.addPreset,
  removePreset: mocks.removePreset,
}));

vi.mock('sonner', () => ({ toast: { success: mocks.success, error: mocks.error } }));

const preset = (over: Partial<AlertFilterPreset> = {}): AlertFilterPreset => ({
  id: 'p1',
  name: 'Meu preset',
  source: '__all__',
  q: '',
  createdAt: '2026-01-01T00:00:00.000Z',
  ...over,
});

describe('useAlertPresets', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.loadPresets.mockReturnValue([]);
    vi.stubGlobal('prompt', mocks.prompt);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('carrega os presets ja salvos na montagem', () => {
    mocks.loadPresets.mockReturnValue([preset()]);
    const { result } = renderHook(() =>
      useAlertPresets({ sourceFilter: '', searchTerm: '', onApply: vi.fn() }),
    );
    expect(result.current.presets).toHaveLength(1);
    expect(result.current.presets[0].name).toBe('Meu preset');
  });

  it('applyPreset entrega o preset ao chamador e avisa o usuario', () => {
    const onApply = vi.fn();
    const { result } = renderHook(() =>
      useAlertPresets({ sourceFilter: '', searchTerm: '', onApply }),
    );
    const p = preset({ name: 'VIP' });

    act(() => result.current.applyPreset(p));

    expect(onApply).toHaveBeenCalledWith(p);
    expect(mocks.success).toHaveBeenCalledWith('Preset "VIP" aplicado');
  });

  it('savePreset sem nome nao grava nada', () => {
    mocks.prompt.mockReturnValue(null);
    const { result } = renderHook(() =>
      useAlertPresets({ sourceFilter: 'call', searchTerm: 'abc', onApply: vi.fn() }),
    );

    act(() => result.current.savePreset());

    expect(mocks.addPreset).not.toHaveBeenCalled();
    expect(mocks.success).not.toHaveBeenCalled();
  });

  it('savePreset grava o filtro atual e recarrega a lista', () => {
    mocks.prompt.mockReturnValue('  Meu  ');
    mocks.addPreset.mockReturnValue(preset({ name: 'Meu' }));
    mocks.loadPresets
      .mockReturnValueOnce([])
      .mockReturnValue([preset({ name: 'Meu' })]);

    const { result } = renderHook(() =>
      useAlertPresets({ sourceFilter: 'call', searchTerm: 'abc', onApply: vi.fn() }),
    );

    act(() => result.current.savePreset());

    expect(mocks.addPreset).toHaveBeenCalledWith({ name: '  Meu  ', source: 'call', q: 'abc' });
    expect(result.current.presets).toHaveLength(1);
    expect(mocks.success).toHaveBeenCalledWith('Preset "Meu" salvo');
  });

  it('savePreset sem filtro de origem grava o marcador __all__', () => {
    mocks.prompt.mockReturnValue('Tudo');
    const { result } = renderHook(() =>
      useAlertPresets({ sourceFilter: '', searchTerm: '', onApply: vi.fn() }),
    );

    act(() => result.current.savePreset());

    expect(mocks.addPreset).toHaveBeenCalledWith({ name: 'Tudo', source: '__all__', q: '' });
  });

  it('erro ao salvar vira toast de erro e nao derruba a tela', () => {
    mocks.prompt.mockReturnValue('Mau');
    mocks.addPreset.mockImplementation(() => {
      throw new Error('Quota cheia');
    });
    const { result } = renderHook(() =>
      useAlertPresets({ sourceFilter: '', searchTerm: '', onApply: vi.fn() }),
    );

    act(() => result.current.savePreset());

    expect(mocks.error).toHaveBeenCalledWith('Quota cheia');
    expect(mocks.success).not.toHaveBeenCalled();
  });

  it('erro sem message cai no texto padrao', () => {
    mocks.prompt.mockReturnValue('Mau');
    mocks.addPreset.mockImplementation(() => {
      throw 'texto solto';
    });
    const { result } = renderHook(() =>
      useAlertPresets({ sourceFilter: '', searchTerm: '', onApply: vi.fn() }),
    );

    act(() => result.current.savePreset());

    expect(mocks.error).toHaveBeenCalledWith('Erro ao salvar preset');
  });

  it('removePreset apaga por id e recarrega', () => {
    const p = preset({ name: 'Some' });
    mocks.loadPresets.mockReturnValueOnce([p]).mockReturnValue([]);
    const { result } = renderHook(() =>
      useAlertPresets({ sourceFilter: '', searchTerm: '', onApply: vi.fn() }),
    );

    act(() => result.current.removePreset(p));

    expect(mocks.removePreset).toHaveBeenCalledWith('p1');
    expect(result.current.presets).toEqual([]);
    expect(mocks.success).toHaveBeenCalledWith('Preset "Some" removido');
  });
});