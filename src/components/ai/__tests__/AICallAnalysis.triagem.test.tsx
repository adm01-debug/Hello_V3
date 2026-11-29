import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AICallAnalysis } from '../AICallAnalysis';

const state = vi.hoisted(() => ({ createCallback: vi.fn() }));

vi.mock('@/hooks/useScheduledCallbacks', () => ({
  useScheduledCallbacks: () => ({ createCallback: state.createCallback }),
}));

const analise = {
  summary: 'Cliente pediu prazo.',
  sentiment: 'neutral',
  sentimentScore: 0.1,
  keyTopics: ['prazo', 'entrega'],
  actionItems: ['Ligar de volta para confirmar o prazo'],
  customerSatisfaction: 6,
  agentPerformance: { clarity: 7, empathy: 8, resolution: 5 },
};

const analisar = async () => {
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Cliente: qual o prazo?' } });
  fireEvent.click(screen.getByRole('button', { name: /analisar/i }));
  await screen.findByText(analise.summary);
  fireEvent.mouseDown(screen.getByRole('tab', { name: /a\u00e7\u00f5es/i }), { button: 0 });
};

describe('AICallAnalysis — acoes de triagem (etapa 164)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.createCallback.mockResolvedValue({ id: 'cb1' });
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({
      ok: true,
      json: () => Promise.resolve(analise),
    })));
  });

  it('marcar como resolvido persiste o estado e desabilita o botao', async () => {
    render(<AICallAnalysis />);
    await analisar();
    fireEvent.click(screen.getByRole('button', { name: /marcar como resolvido/i }));
    await waitFor(() => expect(screen.getByRole('button', { name: /^resolvida$/i })).toBeDisabled());
    expect(state.createCallback).not.toHaveBeenCalled();
  });

  it('requer follow-up sem telefone nao cria retorno', async () => {
    render(<AICallAnalysis />);
    await analisar();
    fireEvent.click(await screen.findByRole('button', { name: /requer follow-up/i }));
    fireEvent.change(screen.getByLabelText(/nome do contato/i), { target: { value: 'Maria' } });
    fireEvent.click(screen.getByRole('button', { name: /agendar retorno/i }));
    await waitFor(() => expect(state.createCallback).not.toHaveBeenCalled());
  });

  it('requer follow-up cria o retorno agendado com os dados preenchidos', async () => {
    render(<AICallAnalysis />);
    await analisar();
    fireEvent.click(await screen.findByRole('button', { name: /requer follow-up/i }));
    fireEvent.change(screen.getByLabelText(/nome do contato/i), { target: { value: 'Maria' } });
    fireEvent.change(screen.getByLabelText(/telefone/i), { target: { value: '11999998888' } });
    fireEvent.click(screen.getByRole('button', { name: /agendar retorno/i }));
    await waitFor(() => expect(state.createCallback).toHaveBeenCalledTimes(1));
    const arg = state.createCallback.mock.calls[0][0];
    expect(arg.caller_name).toBe('Maria');
    expect(arg.caller_phone).toBe('11999998888');
    expect(Number.isNaN(new Date(arg.scheduled_at).getTime())).toBe(false);
    await waitFor(() => expect(screen.getByText(/retorno agendado/i)).toBeInTheDocument());
  });
});
