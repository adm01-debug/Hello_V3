import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const mocks = vi.hoisted(() => ({
  invoke: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke: mocks.invoke } },
}));

vi.mock('sonner', () => ({ toast: { success: mocks.success, error: mocks.error } }));

import { useVirtualFaxOcr } from '../useVirtualFaxOcr';

const wrapper = ({ children }: { children: ReactNode }) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
};

describe('useVirtualFaxOcr', () => {
  beforeEach(() => vi.clearAllMocks());

  it('chama a edge com o id do fax e informa os caracteres extraidos', async () => {
    mocks.invoke.mockResolvedValue({ data: { fax_id: 'f1', chars: 420 }, error: null });

    const { result } = renderHook(() => useVirtualFaxOcr(), { wrapper });
    const out = await result.current.mutateAsync('f1');

    expect(mocks.invoke).toHaveBeenCalledWith('ocr-virtual-fax', { body: { fax_id: 'f1' } });
    expect(out).toEqual({ fax_id: 'f1', chars: 420 });
    await waitFor(() => expect(mocks.success).toHaveBeenCalledWith('OCR concluído: 420 caracteres'));
  });

  it('recusa o resultado quando a edge devolve erro', async () => {
    mocks.invoke.mockResolvedValue({ data: null, error: { message: 'fax nao encontrado' } });

    const { result } = renderHook(() => useVirtualFaxOcr(), { wrapper });

    await expect(result.current.mutateAsync('f2')).rejects.toBeTruthy();
    await waitFor(() => expect(mocks.error).toHaveBeenCalled());
    expect(mocks.error.mock.calls[0][0]).toBe('Falha no OCR');
    expect(mocks.success).not.toHaveBeenCalled();
  });

  it('invalida a lista de faxes para refletir o texto extraido', async () => {
    mocks.invoke.mockResolvedValue({ data: { fax_id: 'f3', chars: 1 }, error: null });
    const qc = new QueryClient();
    const invalidate = vi.spyOn(qc, 'invalidateQueries');

    const { result } = renderHook(() => useVirtualFaxOcr(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={qc}>{children}</QueryClientProvider>
      ),
    });
    await result.current.mutateAsync('f3');

    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['virtual-fax'] });
  });
});