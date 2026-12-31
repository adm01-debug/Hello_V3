import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';

const mocks = vi.hoisted(() => ({
  completeCallback: vi.fn(),
  callback: {
    id: 'cb-1',
    contact_id: null,
    caller_name: "Maria D'Ávila",
    caller_phone: '+5511999990001',
    scheduled_at: new Date(Date.now() + 3600_000).toISOString(),
    notes: null,
    status: 'pending',
    priority: 'normal',
    assigned_agent: null,
    created_by: null,
    completed_at: null,
    created_at: '2026-11-25T10:00:00.000Z',
    updated_at: '2026-11-25T10:00:00.000Z',
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuthContext: () => ({ profile: { id: 'u-1', email: 'ana@promo.test', full_name: 'Ana Souza', role: 'agent', agent_id: null } }),
}));

vi.mock('sonner', () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() }),
}));

vi.mock('@/hooks/useScheduledCallbacks', () => ({
  useScheduledCallbacks: () => ({
    callbacks: [mocks.callback],
    isLoading: false,
    upcomingCount: 0,
    fetchCallbacks: vi.fn(),
    fetchUpcomingCount: vi.fn(),
    completeCallback: mocks.completeCallback,
    cancelCallback: vi.fn(),
    deleteCallback: vi.fn(),
  }),
}));

import { ScheduledCallbacksList } from '../ScheduledCallbacksList';

const LocationProbe = () => {
  const location = useLocation();
  return (
    <div data-testid="rota">
      {location.pathname + location.search}
      <span data-testid="estado">{JSON.stringify(location.state ?? null)}</span>
    </div>
  );
};

const renderList = () =>
  render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <ScheduledCallbacksList />
      <LocationProbe />
    </MemoryRouter>,
  );

const rotaAtual = () => screen.getByTestId('rota').textContent ?? '';
const params = () => {
  const caminho = screen.getByTestId('rota').firstChild?.textContent ?? '';
  return new URLSearchParams((caminho.split('?')[1] ?? '').split(String.fromCharCode(123))[0]);
};

describe('ScheduledCallbacksList - Ligar agora', () => {
  beforeEach(() => vi.clearAllMocks());

  it('manda o retorno para o discador com numero, nome e discagem automatica', async () => {
    renderList();
    fireEvent.click(await screen.findByLabelText("Ligar agora para Maria D'Ávila"));

    await waitFor(() => expect(params().get('number')).toBe('+5511999990001'));
    expect(params().get('nome')).toBe("Maria D'Ávila");
    // Achado 52: a discagem automatica vai no state, nunca na URL.
    expect(params().get('auto')).toBeNull();
    expect(rotaAtual().startsWith('/?')).toBe(true);
    expect(screen.getByTestId('estado').textContent).toBe('{"autoDial":true}');
  });
});