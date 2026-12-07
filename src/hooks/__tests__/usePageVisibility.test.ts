import { describe, it, expect, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { usePageVisibility } from '../usePageVisibility';

const setVisibility = (state: DocumentVisibilityState) => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
};

describe('usePageVisibility', () => {
  afterEach(() => setVisibility('visible'));

  it('comeca visivel quando a aba esta visivel', () => {
    setVisibility('visible');
    const { result } = renderHook(() => usePageVisibility());
    expect(result.current).toBe(true);
  });

  it('comeca invisivel quando a aba ja esta escondida', () => {
    setVisibility('hidden');
    const { result } = renderHook(() => usePageVisibility());
    expect(result.current).toBe(false);
  });

  it('acompanha a troca de aba nos dois sentidos', () => {
    setVisibility('visible');
    const { result } = renderHook(() => usePageVisibility());

    act(() => {
      setVisibility('hidden');
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(result.current).toBe(false);

    act(() => {
      setVisibility('visible');
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(result.current).toBe(true);
  });

});