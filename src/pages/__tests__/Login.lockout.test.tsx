import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';

type Entrada = { data: { user: { id: string } | null }; error: Error | null };
const signIn = vi.fn(async (): Promise<Entrada> => ({ data: { user: { id: 'u1' } }, error: null }));
const signOut = vi.fn(async () => undefined);
const invoke = vi.fn();
const toastError = vi.fn();
const aalMock = vi.fn(async (): Promise<{ data: { currentLevel: string | null; nextLevel: string | null }; error: null }> => ({ data: { currentLevel: 'aal1', nextLevel: 'aal1' }, error: null }));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: (...a: unknown[]) => toastError(...a), info: vi.fn(), warning: vi.fn() } }));
vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: vi.fn() }));
vi.mock('@/contexts/AuthContext', () => ({
  useAuthContext: () => ({ signIn, signOut, isAuthenticated: false, loading: false }),
}));
vi.mock('@/hooks/useIPValidation', () => ({ useIPValidation: () => ({ validateIP: vi.fn(async () => ({ allowed: true })) }) }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: vi.fn(), auth: { mfa: { getAuthenticatorAssuranceLevel: (...a: unknown[]) => aalMock(...a) } }, functions: { invoke: (...a: unknown[]) => invoke(...a) } },
}));
vi.mock('@/components/auth/PasskeyLogin', () => ({ PasskeyLogin: () => null }));
vi.mock('@/components/auth/LoginBranding', () => ({ LoginBranding: () => null }));
vi.mock('@/lib/webauthn/webauthn-utils', () => ({ isWebAuthnSupported: () => false }));
vi.mock('@/integrations/lovable/index', () => ({ lovable: { auth: { signInWithOAuth: vi.fn() } } }));

import Login from '@/pages/Login';
import { LoginRecusado } from '@/lib/entrar';

function RotaAtual() {
  const local = useLocation();
  return <span data-testid="rota-atual">{local.pathname}</span>;
}

async function renderLogin(from = '/inicio') {
  await act(async () => {
    render(<MemoryRouter initialEntries={[from]}><Login /><RotaAtual /></MemoryRouter>);
  });
}

async function submit(email: string, password: string) {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('Senha'), { target: { value: password } });
  fireEvent.submit(screen.getByLabelText('Email').closest('form')!);
}

describe('Login — a função decide, a tela mostra', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', vi.fn(async () => ({ json: async () => ({ ip: '203.0.113.9', country_name: 'Brasil', city: 'São Paulo', country_code: 'BR' }) })) as unknown as typeof fetch);
  });

  const recusar = (error: Error) => signIn.mockResolvedValueOnce({ data: { user: null }, error });
  const ultimoAviso = () => toastError.mock.calls.at(-1) as [string, { description: string }];

  it('quem decide é a função: a tela tenta entrar mesmo sem conseguir ler o bloqueio antes', async () => {
    invoke.mockResolvedValue({ data: null, error: { message: 'edge unavailable' } });
    recusar(new LoginRecusado('O login está indisponível agora. Tente novamente em instantes.', 'AUTH_UNAVAILABLE', null));

    await renderLogin();
    await submit('agente@teste.com', 'senha123');

    await waitFor(() => expect(ultimoAviso()).toEqual(['Erro ao fazer login', { description: 'O login está indisponível agora. Tente novamente em instantes.' }]));
  });

  it('senha errada: diz quantas tentativas faltam, e não avisa a função do resultado', async () => {
    invoke.mockResolvedValue({ data: { locked: false, attempts: 0 }, error: null });
    recusar(new LoginRecusado('Email ou senha incorretos', 'INVALID_CREDENTIALS', { locked: false, attempts: 4, remainingAttempts: 1 }));

    await renderLogin();
    await submit('agente@teste.com', 'errada');

    await waitFor(() => expect(ultimoAviso()).toEqual(['Erro ao fazer login', { description: 'Email ou senha incorretos. 1 tentativa restante.' }]));
    const acoes = invoke.mock.calls.filter((c) => c[0] === 'login-attempt').map((c) => (c[1] as { body: { action: string } }).body.action);
    expect(acoes.every((a) => a === 'check')).toBe(true);
  });

  it('conta bloqueada: mostra o tempo e trava o botão', async () => {
    invoke.mockResolvedValue({ data: { locked: false, attempts: 0 }, error: null });
    recusar(new LoginRecusado('Conta temporariamente bloqueada', 'ACCOUNT_LOCKED', { locked: true, attempts: 6, remainingSeconds: 120 }));

    await renderLogin();
    await submit('agente@teste.com', 'senha123');

    await waitFor(() => expect(screen.getByText('Conta Bloqueada')).toBeInTheDocument());
    expect(ultimoAviso()[1].description).toContain('2 minutos');
    expect(screen.getByRole('button', { name: /Entrar$/ })).toBeDisabled();
  });

  it('senha certa: entra', async () => {
    invoke.mockResolvedValue({ data: { locked: false, attempts: 0 }, error: null });

    await renderLogin();
    await submit('agente@teste.com', 'senha123');

    await waitFor(() => expect(signIn).toHaveBeenCalledWith('agente@teste.com', 'senha123'));
    expect(toastError).not.toHaveBeenCalled();
  });

  it('conta com 2o fator: a senha certa nao abre o sistema, manda para a tela do codigo', async () => {
    invoke.mockResolvedValue({ data: { locked: false, attempts: 0 }, error: null });
    aalMock.mockResolvedValueOnce({ data: { currentLevel: 'aal1', nextLevel: 'aal2' }, error: null });

    await renderLogin();
    await submit('agente@teste.com', 'senha123');

    await waitFor(() => expect(screen.getByTestId('rota-atual')).toHaveTextContent('/two-factor-auth'));
    expect(toastError).not.toHaveBeenCalled();
  });

  it('depois do codigo confirmado (aal2) entra normalmente', async () => {
    invoke.mockResolvedValue({ data: { locked: false, attempts: 0 }, error: null });
    aalMock.mockResolvedValueOnce({ data: { currentLevel: 'aal2', nextLevel: 'aal2' }, error: null });

    await renderLogin();
    await submit('agente@teste.com', 'senha123');

    await waitFor(() => expect(screen.getByTestId('rota-atual')).toHaveTextContent('/inicio'));
  });
});
