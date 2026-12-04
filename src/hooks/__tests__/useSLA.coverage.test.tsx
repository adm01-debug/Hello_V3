import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  useSlaPolicies,
  useSlaCompliance,
  useUpsertSlaPolicy,
  useEnforceSla,
} from '../useSLA';

const policyRows = [
  {
    id: 'p1',
    name: 'High',
    description: null,
    channel: 'whatsapp',
    priority: 'high',
    first_response_minutes: 15,
    resolution_minutes: 120,
    business_hours_only: false,
    is_active: true,
    applies_to_tags: null,
    created_at: '',
    updated_at: '',
  },
];

// Etapa 112: so conta conversa que tinha prazo e ja venceu. O prazo no passado
// e implicito nos dados do teste.
const PRAZO_VENCIDO = new Date(Date.now() - 60 * 60 * 1000).toISOString();

const breachRows = [
  { id: 'c1', sla_breached: true, status: 'open', channel: 'whatsapp', created_at: '2026-06-10', sla_resolution_due_at: PRAZO_VENCIDO },
  { id: 'c3', sla_breached: true, status: 'closed', channel: null, created_at: '2026-06-12', sla_resolution_due_at: PRAZO_VENCIDO },
];

const complianceRows = [
  { channel: 'whatsapp', total: 2, breached: 1, compliance_pct: 50 },
  { channel: 'unknown', total: 1, breached: 0, compliance_pct: 100 },
];

const state = {
  complianceRows: complianceRows as unknown,
  policiesError: null as unknown,
  conversationsError: null as unknown,
  upsertError: null as unknown,
  invokeError: null as unknown,
};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn((_table: string) => {
      const builder: Record<string, unknown> = {};
      builder.select = vi.fn().mockReturnValue(builder);
      builder.eq = vi.fn().mockReturnValue(builder);
      builder.gte = vi.fn().mockReturnValue(builder);
      builder.range = vi.fn().mockResolvedValue({
        data: breachRows,
        error: state.conversationsError,
      });
      // `conversations` responde pelas ocorrencias (etapa 238); as demais tabelas
      // sao politicas de SLA.
      builder.limit = vi.fn().mockResolvedValue(
        _table === 'conversations'
          ? { data: breachRows, error: state.conversationsError }
          : { data: policyRows, error: state.policiesError },
      );
      builder.order = vi.fn((...args: unknown[]) => {
        const campo = String(args[0] ?? '');
        if (campo === 'priority') {
          return Promise.resolve({ data: policyRows, error: state.policiesError });
        }
        return builder;
      });
      builder.upsert = vi.fn().mockReturnValue(builder);
      builder.single = vi.fn().mockResolvedValue({
        data: policyRows[0],
        error: state.upsertError,
      });
      return builder;
    }),
    // Etapa 238: a conformidade passou a ser agregada no banco (GROUP BY por canal).
    rpc: vi.fn((fn: string) => {
      if (fn === 'get_sla_compliance') {
        return Promise.resolve({
          data: state.complianceRows,
          error: state.conversationsError,
        });
      }
      return Promise.resolve({ data: null, error: null });
    }),
    functions: {
      invoke: vi.fn(() =>
        Promise.resolve({
          data: { evaluated: 5, breached: 2 },
          error: state.invokeError,
        }),
      ),
    },
  },
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/lib/logger', () => {
  const mk = () => ({ debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() });
  return { logger: { create: vi.fn(mk), ...mk() } };
});
vi.mock('@/lib/tracing', () => ({
  traceHeaders: () => ({ 'x-request-id': 't1' }),
  withTrace: (_op: string, fn: () => unknown) => fn(),
}));

function wrapper({ children }: { children: React.ReactNode }) {
  const c = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={c}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  state.complianceRows = complianceRows;
  state.policiesError = null;
  state.conversationsError = null;
  state.upsertError = null;
  state.invokeError = null;
});

describe('useSLA', () => {
  it('useSlaPolicies loads policies', async () => {
    const { result } = renderHook(() => useSlaPolicies(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.length).toBe(1);
  });

  it('useSlaPolicies surfaces error', async () => {
    state.policiesError = new Error('boom');
    const { result } = renderHook(() => useSlaPolicies(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it('useSlaCompliance computes compliance', async () => {
    const { result } = renderHook(() => useSlaCompliance(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.total).toBe(3);
    expect(result.current.data?.breached).toBe(1);
    expect(result.current.data?.byChannel.whatsapp.total).toBe(2);
    expect(result.current.data?.byChannel.unknown.total).toBe(1);
    expect(result.current.data?.breaches.map((b) => b.id)).toEqual(['c1', 'c3']);
    expect(result.current.data?.naoAvaliadas).toBe(0);
  });

  it('useSlaCompliance error path', async () => {
    state.conversationsError = new Error('bad');
    const { result } = renderHook(() => useSlaCompliance(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it('useUpsertSlaPolicy success', async () => {
    const { result } = renderHook(() => useUpsertSlaPolicy(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ name: 'New' });
    });
    const { toast } = await import('sonner');
    expect(toast.success).toHaveBeenCalled();
  });

  it('useUpsertSlaPolicy error', async () => {
    state.upsertError = new Error('fail');
    const { result } = renderHook(() => useUpsertSlaPolicy(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync({ name: 'X' })).rejects.toBeTruthy();
    });
    const { toast } = await import('sonner');
    expect(toast.error).toHaveBeenCalled();
  });

  it('useEnforceSla success', async () => {
    const { result } = renderHook(() => useEnforceSla(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync();
    });
    const { toast } = await import('sonner');
    expect(toast.success).toHaveBeenCalled();
  });

  it('useEnforceSla error', async () => {
    state.invokeError = new Error('invoke fail');
    const { result } = renderHook(() => useEnforceSla(), { wrapper });
    await act(async () => {
      await expect(result.current.mutateAsync()).rejects.toBeTruthy();
    });
    const { toast } = await import('sonner');
    expect(toast.error).toHaveBeenCalled();
  });
});
