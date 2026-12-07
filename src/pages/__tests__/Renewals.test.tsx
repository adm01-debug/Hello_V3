import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useRenewals } from '@/hooks/useRenewals';
import { useAuth } from '@/hooks/useAuth';
import { useAccounts } from '@/hooks/useAccounts';
import Renewals from '../Renewals';

vi.mock('@/hooks/useRenewals', () => ({ useRenewals: vi.fn() }));
vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: vi.fn() }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: vi.fn() }));
vi.mock('@/hooks/useAccounts', () => ({ useAccounts: vi.fn() }));

const renew = {
  id: 'r1',
  account_id: 'a1',
  renewal_type: 'renewal',
  current_value: 1000,
  proposed_value: 2000,
  probability: 60,
  status: 'open',
  due_date: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
  closed_at: null,
  owner_agent_name: 'Ana',
  notes: null,
  loss_reason: null,
  metadata: {},
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
};

const base = {
  loading: false,
  buckets: { d30: [] as unknown[], d60: [] as unknown[], d90: [] as unknown[] },
  totals: { pipeline_value: 0, weighted_value: 0, won_value: 0 },
  upsert: vi.fn(),
  refresh: vi.fn(),
};

let role = 'admin';

describe('Renewals', () => {
  beforeEach(() => {
    role = 'admin';
    vi.mocked(useAuth).mockReturnValue({
      hasRole: (roles: string[]) => roles.includes(role),
    } as unknown as ReturnType<typeof useAuth>);
    vi.mocked(useAccounts).mockReturnValue({
      accounts: [{ id: 'a1', name: 'Acme' }],
    } as unknown as ReturnType<typeof useAccounts>);
    vi.mocked(useRenewals).mockReturnValue({ ...base } as unknown as ReturnType<typeof useRenewals>);
  });

  it('admin ganha o caminho para criar renovacao', () => {
    render(<Renewals />);

    expect(screen.getByRole('button', { name: /Nova renovacao/i })).toBeInTheDocument();
  });

  it('agente nao ve botao de criar: a policy exige admin ou supervisor', () => {
    role = 'agent';
    render(<Renewals />);

    expect(screen.queryByRole('button', { name: /Nova renovacao/i })).not.toBeInTheDocument();
  });

  it('card mostra a conta e o caminho para editar', () => {
    vi.mocked(useRenewals).mockReturnValue({
      ...base,
      buckets: { d30: [renew], d60: [], d90: [] },
      totals: { pipeline_value: 2000, weighted_value: 1200, won_value: 0 },
    } as unknown as ReturnType<typeof useRenewals>);
    render(<Renewals />);

    expect(screen.getByText('Acme')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Editar a renovacao de Acme/i })).toBeInTheDocument();
  });

  it('sem permissao o card nao oferece edicao', () => {
    role = 'viewer';
    vi.mocked(useRenewals).mockReturnValue({
      ...base,
      buckets: { d30: [renew], d60: [], d90: [] },
    } as unknown as ReturnType<typeof useRenewals>);
    render(<Renewals />);

    expect(screen.queryByRole('button', { name: /Editar a renovacao/i })).not.toBeInTheDocument();
  });
});
