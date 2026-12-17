/**
 * O botão "Criar Testes" não pode existir em produção.
 *
 * `useAlerts.createTestAlerts` (`src/hooks/useAlerts.ts:241`) insere `call_sessions` e
 * `call_alerts` fictícios na mesma base da produção, sem coluna que separe o fabricado
 * do real depois. Papel de admin/supervisor não resolve isso. O botão gêmeo em
 * `src/pages/AgentRanking.tsx:47` já estava atrás de `import.meta.env.DEV`.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const mocks = vi.hoisted(() => ({ papeis: ['admin'] as string[] }));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    hasRole: (papeis: string[]) => papeis.some((p) => mocks.papeis.includes(p)),
  }),
}));

import { CallAlertsList } from '@/components/alerts/CallAlertsList';

const alerts = () =>
  ({
    filteredCallAlerts: [],
    selectedCallAlerts: new Set<string>(),
    isLoading: false,
    callUnreadCount: 0,
    createTestAlerts: vi.fn(),
    batchMarkCallAlertsAsRead: vi.fn(),
    markAllCallAlertsAsRead: vi.fn(),
    toggleCallAlertSelection: vi.fn(),
    selectAllCallAlerts: vi.fn(),
    markCallAlertAsRead: vi.fn(),
  }) as never;

describe('CallAlertsList — botão que grava dados fictícios', () => {
  const devOriginal = import.meta.env.DEV;

  beforeEach(() => {
    mocks.papeis = ['admin'];
  });

  afterEach(() => {
    vi.stubEnv('DEV', devOriginal);
    vi.unstubAllEnvs();
  });

  it('esconde o botão em build de produção, mesmo para admin', () => {
    vi.stubEnv('DEV', false);
    render(<CallAlertsList alerts={alerts()} />);

    expect(screen.queryByRole('button', { name: /Criar Testes/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/Use o botão "Criar Testes"/)).not.toBeInTheDocument();
  });

  it('mantém o botão em desenvolvimento para admin', () => {
    vi.stubEnv('DEV', true);
    render(<CallAlertsList alerts={alerts()} />);

    expect(screen.getByRole('button', { name: /Criar Testes/ })).toBeInTheDocument();
  });

  it('esconde o botão em desenvolvimento para quem não é admin nem supervisor', () => {
    vi.stubEnv('DEV', true);
    mocks.papeis = ['agent'];
    render(<CallAlertsList alerts={alerts()} />);

    expect(screen.queryByRole('button', { name: /Criar Testes/ })).not.toBeInTheDocument();
  });

  it('mostra o estado vazio em produção sem citar o botão', () => {
    vi.stubEnv('DEV', false);
    render(<CallAlertsList alerts={alerts()} />);

    expect(screen.getByText('Nenhum alerta de chamada encontrado')).toBeInTheDocument();
  });
});
