import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  useQueueSkillRequirements,
  clampProficiency,
  clampWeight,
} from '../useQueueSkillRequirements';

interface QueryResult { data: unknown; error: unknown }

let rows: QueryResult = {
  data: [
    { id: 'r1', queue_name: 'Suporte', skill_id: 's1', min_proficiency: 4, weight: 2 },
    { id: 'r2', queue_name: 'Suporte', skill_id: 's2', min_proficiency: 2, weight: 1 },
    { id: 'r3', queue_name: 'Vendas', skill_id: 's1', min_proficiency: 5, weight: 1.5 },
  ],
  error: null,
};
let upsertResult: QueryResult = { data: null, error: null };
let deleteResult: QueryResult = { data: null, error: null };
const upsertSpy = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        order: vi.fn(() => Promise.resolve(rows)),
      })),
      upsert: vi.fn((payload: unknown, options: unknown) => {
        upsertSpy(payload, options);
        return Promise.resolve(upsertResult);
      }),
      delete: vi.fn(() => ({
        eq: vi.fn(() => Promise.resolve(deleteResult)),
      })),
    })),
  },
}));
vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}));

const wrapper = ({ children }: { children: React.ReactNode }) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

describe('useQueueSkillRequirements', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    rows = {
      data: [
        { id: 'r1', queue_name: 'Suporte', skill_id: 's1', min_proficiency: 4, weight: 2 },
        { id: 'r2', queue_name: 'Suporte', skill_id: 's2', min_proficiency: 2, weight: 1 },
        { id: 'r3', queue_name: 'Vendas', skill_id: 's1', min_proficiency: 5, weight: 1.5 },
      ],
      error: null,
    };
    upsertResult = { data: null, error: null };
    deleteResult = { data: null, error: null };
  });

  it('agrupa requisitos por nome da fila', async () => {
    const { result } = renderHook(() => useQueueSkillRequirements(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.requirements).toHaveLength(3);
    expect(result.current.byQueueName.Suporte).toHaveLength(2);
    expect(result.current.byQueueName.Vendas).toHaveLength(1);
    expect(result.current.isError).toBe(false);
  });

  it('grava com onConflict queue_name,skill_id e normaliza os limites', async () => {
    const { result } = renderHook(() => useQueueSkillRequirements(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      result.current.upsertRequirement.mutate({
        queue_name: '  Suporte  ',
        skill_id: 's3',
        min_proficiency: 99,
        weight: 0.01,
      });
    });

    await waitFor(() => expect(upsertSpy).toHaveBeenCalled());
    expect(upsertSpy).toHaveBeenCalledWith(
      { queue_name: 'Suporte', skill_id: 's3', min_proficiency: 5, weight: 0.1 },
      { onConflict: 'queue_name,skill_id' },
    );
  });

  it('remove requisito por id', async () => {
    const { result } = renderHook(() => useQueueSkillRequirements(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await act(async () => {
      result.current.removeRequirement.mutate('r1');
    });
    await waitFor(() => expect(result.current.removeRequirement.isSuccess).toBe(true));
  });

  it('sinaliza erro de leitura sem quebrar a tela', async () => {
    rows = { data: null, error: new Error('boom') };
    const { result } = renderHook(() => useQueueSkillRequirements(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.requirements).toEqual([]);
  });

  it('clampProficiency e clampWeight respeitam os CHECK do banco', () => {
    expect(clampProficiency(0)).toBe(1);
    expect(clampProficiency(7)).toBe(5);
    expect(clampProficiency('3.6')).toBe(4);
    expect(clampProficiency('abc')).toBe(3);
    expect(clampWeight(0)).toBe(0.1);
    expect(clampWeight(50)).toBe(10);
    expect(clampWeight('2.34')).toBe(2.3);
    expect(clampWeight(undefined)).toBe(1);
  });
});