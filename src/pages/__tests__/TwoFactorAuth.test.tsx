import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';

const aal = vi.fn(async () => ({ data: { currentLevel: 'aal1' as string | null, nextLevel: 'aal1' as string | null } }));
const verify = vi.fn(async () => ({ error: null as Error | null }));
const challenge = vi.fn(async () => ({ data: { id: 'ch1' }, error: null }));
const mfaSettings = vi.hoisted(() => ({ value: {
  factors: [{ id: 'f-totp', factor_type: 'totp', status: 'verified', friendly_name: 'App' }],
  settings: null,
  isLoading: false,
  enrolling: false,
  hasActiveMFA: true,
  hasTOTP: true,
  hasPhone: false,
  enrollTOTP: vi.fn(),
  enrollPhone: vi.fn(),
  verifyFactor: vi.fn(async (): Promise<boolean | Error> => true),
  unenrollFactor: vi.fn(),
  generateBackupCodes: vi.fn(),
  saveSettings: vi.fn(),
} }));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: vi.fn() }));
vi.mock('@/hooks/useMFA', () => ({ useMFA: () => mfaSettings.value }));
vi.mock('@/hooks/useReauth', () => ({ useReauth: () => ({ withReauth: (f: () => unknown) => f() }) }));
vi.mock('@/components/layout/NeonPageHeader', () => ({ NeonPageHeader: () => null }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { auth: { mfa: { getAuthenticatorAssuranceLevel: () => aal(), verify: () => verify(), challenge: () => challenge(), unenroll: vi.fn() } } },
}));

import TwoFactorAuth from '@/pages/TwoFactorAuth';

function RotaAtual() {
  return <span data-testid="rota-atual">{useLocation().pathname}</span>;
}

async function renderizar() {
  await act(async () => {
    render(<MemoryRouter initialEntries={['/two-factor-auth']}><TwoFactorAuth /><RotaAtual /></MemoryRouter>);
  });
}

describe('Autenticacao em duas etapas', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('quem ja tem o fator e veio do login precisa digitar o codigo para entrar', async () => {
    aal.mockResolvedValue({ data: { currentLevel: 'aal1', nextLevel: 'aal2' }, error: null } as never);
    mfaSettings.value.verifyFactor.mockResolvedValue(true as never);

    await renderizar();
    expect(await screen.findByText('Confirme o seu código')).toBeInTheDocument();

    // apos o codigo certo, o nivel sobe e a tela entra no sistema
    aal.mockResolvedValue({ data: { currentLevel: 'aal2', nextLevel: 'aal2' }, error: null } as never);
    fireEvent.change(screen.getByLabelText('Código de Verificação'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: /Entrar/ }));

    await waitFor(() => expect(mfaSettings.value.verifyFactor).toHaveBeenCalledWith('f-totp', '123456'));
    await waitFor(() => expect(screen.getByTestId('rota-atual')).toHaveTextContent('/inicio'));
  });

  it('codigo errado nao abre o sistema', async () => {
    aal.mockResolvedValue({ data: { currentLevel: 'aal1', nextLevel: 'aal2' }, error: null } as never);
    mfaSettings.value.verifyFactor.mockResolvedValue(new Error('Código inválido') as never);

    await renderizar();
    fireEvent.change(await screen.findByLabelText('Código de Verificação'), { target: { value: '000000' } });
    fireEvent.click(screen.getByRole('button', { name: /Entrar/ }));

    await waitFor(() => expect(mfaSettings.value.verifyFactor).toHaveBeenCalled());
    expect(screen.getByTestId('rota-atual')).toHaveTextContent('/two-factor-auth');
  });

  it('quem nao tem 2o fator ve a tela normal, sem pedir codigo', async () => {
    await renderizar();
    expect(screen.queryByText('Confirme o seu código')).not.toBeInTheDocument();
    expect(await screen.findByText('Aplicativo Autenticador (TOTP)')).toBeInTheDocument();
  });
});
