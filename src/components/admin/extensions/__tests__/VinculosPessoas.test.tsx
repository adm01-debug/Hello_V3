/**
 * Quem liga login, ramal e pessoa decide quem ouve gravação: a tela manda as três pontas juntas, respeita a
 * recusa do banco e pede confirmação quando o ramal já tem gravações.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const m = vi.hoisted(() => ({
  tabelas: {} as Record<string, { data: unknown; error: unknown }>,
  rpc: vi.fn(),
  sucesso: vi.fn(),
  erro: vi.fn(),
}));

vi.mock('sonner', () => ({ toast: { success: m.sucesso, error: m.erro } }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: m.rpc,
    from: (tabela: string) => ({
      select: () => ({
        order: () => Promise.resolve(m.tabelas[tabela]),
        maybeSingle: () => Promise.resolve(m.tabelas[tabela]),
      }),
    }),
  },
}));
// O seletor do Radix não abre no jsdom; aqui importa o valor escolhido.
vi.mock('@/components/ui/select', async () => {
  const React = await import('react');
  type P = { children?: React.ReactNode; value?: string; disabled?: boolean; onValueChange?: (v: string) => void; 'aria-label'?: string };
  const rotulo = (filhos: React.ReactNode): string | undefined => {
    let achado: string | undefined;
    React.Children.forEach(filhos, (f) => {
      if (React.isValidElement<P>(f) && f.props['aria-label']) achado = f.props['aria-label'];
    });
    return achado;
  };
  return {
    Select: ({ children, value, disabled, onValueChange }: P) => (
      <select aria-label={rotulo(children)} value={value} disabled={disabled} onChange={(e) => onValueChange?.(e.target.value)}>
        {children}
      </select>
    ),
    SelectTrigger: () => null,
    SelectValue: () => null,
    SelectContent: ({ children }: P) => <>{children}</>,
    SelectItem: ({ children, value, disabled }: P) => <option value={value} disabled={disabled}>{children}</option>,
  };
});

import { VinculosPessoas } from '@/components/admin/extensions/VinculosPessoas';
import { situacaoDoVinculo } from '@/hooks/useVinculosPessoas';

const pessoa = (origem_id: string, nome: string, status = 'ativo') => ({ origem_id, nome, cargo: 'Vendas', status });

beforeEach(() => {
  vi.clearAllMocks();
  m.rpc.mockResolvedValue({ error: null });
  m.tabelas = {
    user_profiles: { data: [
      { id: 'l1', email: 'ana@x.test', full_name: 'Ana', role: 'agent', agent_id: null, colaborador_origem_id: null },
      { id: 'l2', email: 'beto@x.test', full_name: 'Beto', role: 'agent', agent_id: 'r2', colaborador_origem_id: 'p2' },
    ], error: null },
    agents: { data: [
      { id: 'r1', name: 'Mesa 1', extension: '101', colaborador_origem_id: 'p1' },
      { id: 'r2', name: 'Mesa 2', extension: '102', colaborador_origem_id: 'p2' },
      { id: 'r3', name: 'Mesa 3', extension: '103', colaborador_origem_id: null },
    ], error: null },
    rh_colaboradores_espelho: { data: [pessoa('p1', 'Ana Lima'), pessoa('p2', 'Beto Reis'), pessoa('p3', 'Saiu Cedo', 'desligado')], error: null },
    rh_colaboradores_espelho_estado: { data: { sincronizado_em: new Date().toISOString(), ultimo_erro: null }, error: null },
  };
});

const montar = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <VinculosPessoas />
  </QueryClientProvider>,
);
const escolher = (rotulo: string, valor: string) => fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } });

describe('Pessoas: login, ramal e colaborador do DP', () => {
  it('mostra a situação de cada login e quantas pessoas vieram do DP', async () => {
    montar();
    expect(within((await screen.findByText('Ana')).closest('tr')!).getByText('Sem vínculo')).toBeInTheDocument();
    expect(within(screen.getByText('Beto').closest('tr')!).getByText('Completo')).toBeInTheDocument();
    expect(screen.getByText(/3 pessoas vieram do Departamento Pessoal/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Só pendentes \(1\)/ }));
    expect(screen.queryByText('Beto')).not.toBeInTheDocument();
  });

  it('o ramal traz a pessoa que já tinha, e as três pontas vão juntas ao banco', async () => {
    montar();
    await screen.findByText('Ana');
    expect(screen.getByRole('button', { name: 'Salvar Ana' })).toBeDisabled();
    escolher('Ramal de Ana', 'r1');
    fireEvent.click(screen.getByRole('button', { name: 'Salvar Ana' }));
    await waitFor(() => expect(m.sucesso).toHaveBeenCalled());
    expect(m.rpc.mock.calls).toEqual([
      ['vincular_login_ramal_pessoa', { p_login: 'l1', p_ramal: 'r1', p_pessoa: 'p1', p_confirmar: false }],
    ]);
  });

  it('não oferece ramal ou pessoa de outro login, nem quem foi desligado', async () => {
    montar();
    await screen.findByText('Ana');
    const opcao = (rotulo: string, texto: RegExp) => within(screen.getByLabelText(rotulo)).queryByText(texto) as HTMLOptionElement | null;
    expect(opcao('Ramal de Ana', /102/)?.disabled).toBe(true);
    expect(opcao('Pessoa do DP de Ana', /Beto Reis/)?.disabled).toBe(true);
    expect(opcao('Pessoa do DP de Ana', /Saiu Cedo/)).toBeNull();
  });

  it('ramal com gravações: só grava depois da confirmação', async () => {
    m.rpc.mockResolvedValueOnce({ error: { code: 'VG001', message: 'Este ramal ja tem 7 gravacao(oes)' } });
    montar();
    await screen.findByText('Ana');
    escolher('Ramal de Ana', 'r3');
    fireEvent.click(screen.getByRole('button', { name: 'Salvar Ana' }));
    expect(await screen.findByText(/passa a ouvir as gravações/)).toHaveTextContent('(7)');
    expect(m.rpc).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Ligar mesmo assim' }));
    await waitFor(() => expect(m.sucesso).toHaveBeenCalled());
    expect(m.rpc.mock.calls[1][1]).toEqual({ p_login: 'l1', p_ramal: 'r3', p_pessoa: null, p_confirmar: true });
  });

  it('recusa do banco aparece e a escolha não se perde', async () => {
    m.rpc.mockResolvedValue({ error: { code: '23505', message: 'Este ramal ja esta ligado a outro login' } });
    montar();
    await screen.findByText('Ana');
    escolher('Ramal de Ana', 'r3');
    fireEvent.click(screen.getByRole('button', { name: 'Salvar Ana' }));
    await waitFor(() => expect(m.erro).toHaveBeenCalledWith('O vínculo não foi salvo', { description: 'Este ramal já está ligado a outro login.' }));
    expect(screen.getByLabelText('Ramal de Ana')).toHaveValue('r3');
  });

  it('falha de leitura vira erro com nova tentativa, não lista vazia', async () => {
    m.tabelas.agents = { data: null, error: { message: 'x' } };
    montar();
    expect(await screen.findByText('Não foi possível carregar as pessoas')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
  });

  it('situações: pessoa vinda só do ramal conta; desligado e fora do DP aparecem', () => {
    const ramais = [{ id: 'r1', nome: 'x', numero: '1', pessoaId: 'p1' }];
    const pessoas = [pessoa('p1', 'a'), pessoa('p3', 'c', 'desligado')];
    const s = (ramalId: string | null, pessoaId: string | null) => situacaoDoVinculo({ ramalId, pessoaId }, ramais, pessoas);
    expect([s('r1', null), s(null, 'p1'), s('r9', null), s(null, null), s('r1', 'p3'), s('r1', 'p7')])
      .toEqual(['completo', 'falta_ramal', 'falta_pessoa', 'sem_vinculo', 'desligado', 'fora_do_dp']);
  });
});
