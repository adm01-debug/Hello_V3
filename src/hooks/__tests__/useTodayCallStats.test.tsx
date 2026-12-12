import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useTodayCallStats, formatarDuracao } from '../useTodayCallStats';

interface TableResult {
  data: unknown;
  error: unknown;
}
const listResults: Record<string, TableResult> = {};
const singleResults: Record<string, TableResult> = {};

function makeBuilder(table: string) {
  const listResult = (): TableResult => listResults[table] ?? { data: [], error: null };
  const singleResult = (): TableResult => {
    if (singleResults[table]) return singleResults[table];
    const r = listResult();
    return { data: Array.isArray(r.data) ? (r.data[0] ?? null) : r.data, error: r.error };
  };
  const builder: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'gte', 'order', 'limit']) builder[m] = vi.fn(() => builder);
  builder.maybeSingle = vi.fn(() => Promise.resolve(singleResult()));
  builder.single = vi.fn(() => Promise.resolve(singleResult()));
  builder.then = (resolve: (v: TableResult) => unknown) => resolve(listResult());
  return builder;
}

const builders: Record<string, Record<string, ReturnType<typeof vi.fn>>> = {};
const fromMock = vi.fn((table: string) => {
  const b = makeBuilder(table);
  builders[table] = b as Record<string, ReturnType<typeof vi.fn>>;
  return b;
});

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: (t: string) => fromMock(t) },
}));

vi.mock('@/lib/logger', () => {
  const shape = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  return { logger: { ...shape, create: () => shape } };
});

const authState = { profile: { id: 'u1', email: 'a@b.c', full_name: 'Ana', role: 'agent', agent_id: 'ag-1' } as
  | { id: string; email: string; full_name: string | null; role: string; agent_id: string | null }
  | null, loading: false };
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => authState }));

describe('useTodayCallStats', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    for (const k of Object.keys(listResults)) delete listResults[k];
    for (const k of Object.keys(singleResults)) delete singleResults[k];
    for (const k of Object.keys(builders)) delete builders[k];
    authState.profile = { id: 'u1', email: 'a@b.c', full_name: 'Ana', role: 'agent', agent_id: 'ag-1' };
    authState.loading = false;
  });

  it('conta total, atendidas e perdidas do dia e calcula a media das atendidas', async () => {
    singleResults.agents = { data: { name: 'Ana Souza' }, error: null };
    listResults.call_sessions = {
      data: [
        { status: 'completed', duration_seconds: 120 },
        { status: 'completed', duration_seconds: 60 },
        { status: 'missed', duration_seconds: 0 },
        { status: 'abandoned', duration_seconds: null },
        { status: 'failed', duration_seconds: null },
      ],
      error: null,
    };

    const { result } = renderHook(() => useTodayCallStats());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.hasAgent).toBe(true);
    expect(result.current.today).toBe(5);
    expect(result.current.answered).toBe(2);
    expect(result.current.missed).toBe(2);
    expect(result.current.avgDurationSeconds).toBe(90);
    expect(result.current.error).toBeNull();
    // Os filtros precisam ir para o banco: agente logado e inicio do dia.
    expect(builders.call_sessions.eq).toHaveBeenCalledWith('agent_name', 'Ana Souza');
    const [, inicio] = builders.call_sessions.gte.mock.calls[0] as [string, string];
    expect(builders.call_sessions.gte).toHaveBeenCalledWith('created_at', expect.any(String));
    const inicioMs = new Date(inicio).getTime();
    const hojeZero = new Date();
    hojeZero.setHours(0, 0, 0, 0);
    expect(inicioMs).toBe(hojeZero.getTime());
  });

  it('nao inventa numeros quando o usuario nao tem agente vinculado', async () => {
    authState.profile = { id: 'u1', email: 'a@b.c', full_name: 'Ana', role: 'admin', agent_id: null };

    const { result } = renderHook(() => useTodayCallStats());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.hasAgent).toBe(false);
    expect(result.current.today).toBe(0);
    expect(result.current.answered).toBe(0);
    expect(result.current.missed).toBe(0);
    expect(result.current.avgDurationSeconds).toBeNull();
    expect(fromMock).not.toHaveBeenCalled();
  });

  it('expoe erro e zera as metricas quando a leitura de call_sessions falha', async () => {
    singleResults.agents = { data: { name: 'Ana Souza' }, error: null };
    listResults.call_sessions = { data: null, error: { message: 'boom' } };

    const { result } = renderHook(() => useTodayCallStats());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.hasAgent).toBe(true);
    expect(result.current.today).toBe(0);
    expect(result.current.error).toMatch(/estat/i);
  });

  it('fica sem media quando nenhuma chamada atendida tem duracao medida', async () => {
    singleResults.agents = { data: { name: 'Ana Souza' }, error: null };
    listResults.call_sessions = {
      data: [{ status: 'completed', duration_seconds: null }],
      error: null,
    };

    const { result } = renderHook(() => useTodayCallStats());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.answered).toBe(1);
    expect(result.current.avgDurationSeconds).toBeNull();
  });
});

describe('formatarDuracao', () => {
  it('formata segundos, minutos e horas', () => {
    expect(formatarDuracao(null)).toBe('--');
    expect(formatarDuracao(0)).toBe('0:00');
    expect(formatarDuracao(225)).toBe('3:45');
    expect(formatarDuracao(3725)).toBe('1:02:05');
    expect(formatarDuracao(-5)).toBe('--');
  });
});
