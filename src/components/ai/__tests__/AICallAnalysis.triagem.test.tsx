import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';

const h = vi.hoisted(() => {
  const estado = {
    existente: null as null | { id: string; triage: string; follow_up_callback_id: string | null; updated_at: string },
    insert: vi.fn(),
    update: vi.fn(),
  };
  const from = vi.fn(() => ({
    select: () => ({
      eq: () => ({ maybeSingle: () => Promise.resolve({ data: estado.existente, error: null }) }),
    }),
    insert: (payload: Record<string, unknown>) => {
      estado.insert(payload);
      return { select: () => ({ single: () => Promise.resolve({ data: { id: 'tri-1', ...payload }, error: null }) }) };
    },
    update: (payload: Record<string, unknown>) => ({
      eq: () => ({ select: () => ({ single: () => {
        estado.update(payload);
        return Promise.resolve({ data: { id: 'tri-1', ...payload }, error: null });
      } }) }),
    }),
  }));
  return { estado, from };
});

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: h.from,
    auth: { getSession: async () => ({ data: { session: { access_token: 'token-do-usuario' } } }) },
  },
}));
vi.mock('sonner', () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() }) }));
vi.mock('@/hooks/useScheduledCallbacks', () => ({
  useScheduledCallbacks: () => ({ createCallback: vi.fn(async () => ({ id: 'cb-1' })) }),
}));

import { AICallAnalysis } from '../AICallAnalysis';

const ANALISE = {
  summary: 'Cliente pediu parcelamento e foi atendido.',
  sentiment: 'positive',
  sentimentScore: 0.8,
  keyTopics: ['fatura', 'parcelamento'],
  actionItems: [],
  customerSatisfaction: 9,
  agentPerformance: { clarity: 9, empathy: 9, resolution: 8 },
};

beforeEach(() => {
  cleanup();
  h.estado.existente = null;
  h.estado.insert.mockClear();
  h.estado.update.mockClear();
  h.from.mockClear();
  // SHA-256 de mentira: 32 bytes zerados -> hash de 64 zeros.
  vi.stubGlobal('crypto', { subtle: { digest: async () => new Uint8Array(32).buffer } });
  vi.stubGlobal('fetch', vi.fn(async () => ({
    ok: true,
    json: async () => ANALISE,
  })) as unknown as typeof fetch);
});

const analisar = async () => {
  fireEvent.change(screen.getByPlaceholderText(/Cole aqui a transcri/i), {
    target: { value: 'Agente: bom dia. Cliente: preciso parcelar minha fatura.' },
  });
  fireEvent.click(screen.getByRole('button', { name: /Analisar com IA/i }));
  await screen.findByText(ANALISE.summary);
  // Os botoes de triagem vivem na aba "Acoes", renderizada sob demanda.
  fireEvent.mouseDown(screen.getAllByRole('tab')[2]);
};

describe('AICallAnalysis - triagem persistida (etapa 164)', () => {
  it('grava a triagem em ai_call_triage ao marcar como resolvido', async () => {
    render(<AICallAnalysis />);
    await analisar();

    const botao = await screen.findByRole('button', { name: 'Marcar como resolvido' });
    fireEvent.click(botao);

    await waitFor(() => expect(h.estado.insert).toHaveBeenCalledTimes(1));
    const payload = h.estado.insert.mock.calls[0][0];
    expect(payload.triage).toBe('resolved');
    expect(payload.transcript_hash).toBe('0'.repeat(64));
    expect(payload.sentiment).toBe('positive');
    expect(payload.key_topics).toEqual(['fatura', 'parcelamento']);
    await screen.findByRole('button', { name: 'Resolvida' });
  });

  it('reanalisar a mesma transcricao devolve a triagem ja gravada', async () => {
    h.estado.existente = { id: 'tri-9', triage: 'resolved', follow_up_callback_id: null, updated_at: '2026-12-08T10:00:00Z' };
    render(<AICallAnalysis />);
    await analisar();

    const botao = await screen.findByRole('button', { name: 'Resolvida' });
    expect((botao as HTMLButtonElement).disabled).toBe(true);
    expect(h.estado.insert).not.toHaveBeenCalled();
  });
});
