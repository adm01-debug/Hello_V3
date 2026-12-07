import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useSuccessPlans } from '@/hooks/useSuccessPlans';
import { useAuth } from '@/hooks/useAuth';
import { useAccounts } from '@/hooks/useAccounts';
import SuccessPlans from '../SuccessPlans';

vi.mock('@/hooks/useSuccessPlans', () => ({ useSuccessPlans: vi.fn() }));
vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: vi.fn() }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: vi.fn() }));
vi.mock('@/hooks/useAccounts', () => ({ useAccounts: vi.fn() }));

const plan = {
  id: 'pl1',
  account_id: 'a1',
  title: 'Onboarding',
  objective: 'Adocao',
  business_outcome: null,
  start_date: '2026-01-01',
  target_date: '2026-03-01',
  completed_at: null,
  status: 'active',
  progress_percent: 0,
  owner_agent_name: null,
  stakeholders: [],
  metadata: {},
};

const base = {
  plans: [] as unknown[],
  milestones: {} as Record<string, unknown[]>,
  loading: false,
  error: null as string | null,
  toggleMilestone: vi.fn(),
  createPlan: vi.fn(),
  createMilestone: vi.fn(),
  deletePlan: vi.fn(),
};

let role = 'admin';

describe('SuccessPlans', () => {
  beforeEach(() => {
    role = 'admin';
    vi.mocked(useAuth).mockReturnValue({
      hasRole: (roles: string[]) => roles.includes(role),
    } as unknown as ReturnType<typeof useAuth>);
    vi.mocked(useAccounts).mockReturnValue({
      accounts: [{ id: 'a1', name: 'Acme' }],
    } as unknown as ReturnType<typeof useAccounts>);
    vi.mocked(useSuccessPlans).mockReturnValue({ ...base } as unknown as ReturnType<typeof useSuccessPlans>);
  });

  it('shows the read error instead of "no success plan yet"', () => {
    vi.mocked(useSuccessPlans).mockReturnValue({ ...base, error: 'permission denied' } as unknown as ReturnType<typeof useSuccessPlans>);
    render(<SuccessPlans />);

    expect(screen.getByText(/lido|carregar os planos de sucesso/)).toBeInTheDocument();
    expect(screen.queryByText('Nenhum plano de sucesso ainda')).not.toBeInTheDocument();
  });

  it('shows the genuine empty state when the read succeeded', () => {
    render(<SuccessPlans />);

    expect(screen.getByText('Nenhum plano de sucesso ainda')).toBeInTheDocument();
    expect(screen.queryByText(/carregar os planos de sucesso/)).not.toBeInTheDocument();
  });

  it('admin ganha o caminho para criar plano: o estado vazio nao era beco sem saida', () => {
    render(<SuccessPlans />);

    expect(screen.getByRole('button', { name: /Novo plano/i })).toBeInTheDocument();
  });

  it('agente nao ve botao de criar plano: a policy exige admin ou supervisor', () => {
    role = 'agent';
    render(<SuccessPlans />);

    expect(screen.queryByRole('button', { name: /Novo plano/i })).not.toBeInTheDocument();
  });

  it('card mostra a conta e o caminho para adicionar marco', () => {
    vi.mocked(useSuccessPlans).mockReturnValue({
      ...base,
      plans: [plan],
      milestones: { pl1: [] },
    } as unknown as ReturnType<typeof useSuccessPlans>);
    render(<SuccessPlans />);

    expect(screen.getByText('Acme')).toBeInTheDocument();
    expect(screen.getByText('Nenhum marco neste plano ainda.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Adicionar marco/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Excluir o plano Onboarding/i })).toBeInTheDocument();
  });
});
