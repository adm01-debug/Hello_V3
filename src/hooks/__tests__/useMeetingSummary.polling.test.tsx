import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useMeetingSummary } from '../useMeetingSummary';

// `meeting_summaries` saiu da publicacao `supabase_realtime` (migration
// 20260418123303, vazamento cross-agent), entao o canal postgres_changes deste hook
// nunca disparava: depois de "Gerar resumo" o status 'generating' ficava na tela para
// sempre ate o usuario recarregar. Aqui se prova que a leitura e repetida enquanto o
// resumo ainda esta sendo gerado e que ela para quando ele conclui.
const { select, channel } = vi.hoisted(() => ({ select: vi.fn(), channel: vi.fn() }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: (...a: unknown[]) => { select(...a); return {
        eq: vi.fn(() => ({ maybeSingle: () => Promise.resolve(select()) })),
        update: vi.fn(() => ({ eq: vi.fn() })),
      }; },
    })),
    functions: { invoke: vi.fn().mockResolvedValue({ data: {}, error: null }) },
    channel,
    removeChannel: vi.fn(),
  },
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }));

const wrapper = ({ children }: { children: React.ReactNode }) => {
  const c = new QueryClient({
    defaultOptions: { queries: { retry: false, refetchIntervalInBackground: true } },
  });
  return <QueryClientProvider client={c}>{children}</QueryClientProvider>;
};

const linha = (status: string) => ({
  id: 'm1', call_session_id: 'cs1', status, key_points: [], action_items: [],
  decisions: [], next_steps: [], participants_sentiment: [], topics_discussed: [],
  shared_with: [], follow_up_required: false, edited: false,
});

describe('useMeetingSummary - acompanhamento da geracao', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  it('relê enquanto o resumo esta em generating parando em completed', async () => {
    let status = 'generating';
    select.mockImplementation(() => ({ data: linha(status), error: null }));

    const { result } = renderHook(() => useMeetingSummary('cs1'), { wrapper });

    await waitFor(() => expect(result.current.summary?.status).toBe('generating'));
    const leiturasIniciais = select.mock.calls.length;

    // Com o canal morto nada mais era lido; com a releitura o hook volta ao banco.
    await waitFor(() => expect(select.mock.calls.length).toBeGreaterThan(leiturasIniciais), {
      timeout: 8_000,
    });

    status = 'completed';
    await waitFor(() => expect(result.current.summary?.status).toBe('completed'), { timeout: 8_000 });
    const aposConcluir = select.mock.calls.length;
    await new Promise((r) => setTimeout(r, 1_500));
    expect(select.mock.calls.length).toBe(aposConcluir);
  }, 20_000);

  it('nao fica batendo no banco quando o resumo ja esta concluido', async () => {
    select.mockImplementation(() => ({ data: linha('completed'), error: null }));

    const { result } = renderHook(() => useMeetingSummary('cs1'), { wrapper });
    await waitFor(() => expect(result.current.summary?.status).toBe('completed'));

    const leituras = select.mock.calls.length;
    await new Promise((r) => setTimeout(r, 1_500));
    expect(select.mock.calls.length).toBe(leituras);
  }, 20_000);
});
