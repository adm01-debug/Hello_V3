/** Arquivar no lugar de apagar: motivo obrigatório, recusa do banco visível, lista com autor e volta. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const { rpc, sucesso, erro } = vi.hoisted(() => ({ rpc: vi.fn(), sucesso: vi.fn(), erro: vi.fn() }));
vi.mock('sonner', () => ({ toast: { success: sucesso, error: erro } }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }));

import { LigacoesArquivadas } from '../LigacoesArquivadas';
import { MotivoDoArquivo } from '../MotivoDoArquivo';

(globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
const dentro = (ui: React.ReactElement) => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>,
);
const linha = {
  ligacao_id: 's1', cliente_nome: 'Cliente', telefone: null, atendente_nome: 'Ana', iniciada_em: '2026-12-01T10:00:00Z',
  duracao_segundos: 0, arquivada_em: '2026-12-02T10:00:00Z', arquivada_por_nome: 'Gil', motivo: 'ligação de teste',
};

beforeEach(() => { vi.clearAllMocks(); rpc.mockResolvedValue({ data: null, error: null }); });

describe('arquivar ligação', () => {
  it('só libera com motivo de verdade, e manda sem espaços nas pontas', async () => {
    const feito = vi.fn();
    dentro(<MotivoDoArquivo ligacaoId="s1" arquivar onFeito={feito} onCancelar={vi.fn()} />);
    const botao = screen.getByRole('button', { name: 'Arquivar ligação' });
    const campo = screen.getByLabelText('Por que arquivar?');
    fireEvent.change(campo, { target: { value: '   ab     ' } });
    expect(botao).toBeDisabled();
    fireEvent.change(campo, { target: { value: '  ligação de teste ' } });
    fireEvent.click(botao);
    await waitFor(() => expect(feito).toHaveBeenCalledTimes(1));
    expect(rpc.mock.calls).toEqual([['ligacao_arquivar', { p_ligacao: 's1', p_motivo: 'ligação de teste' }]]);
  });

  it('recusa do banco aparece, e nada é dado como feito', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: '42501', message: 'x' } });
    const feito = vi.fn();
    dentro(<MotivoDoArquivo ligacaoId="s1" arquivar onFeito={feito} onCancelar={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Por que arquivar?'), { target: { value: 'ligação de teste' } });
    fireEvent.click(screen.getByRole('button', { name: 'Arquivar ligação' }));
    await waitFor(() => expect(erro).toHaveBeenCalledWith('A ligação não foi arquivada', { description: 'Só o gestor da equipe ou um administrador pode fazer isto.' }));
    expect(feito).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Por que arquivar?')).toHaveValue('ligação de teste');
  });
});

describe('ligações arquivadas', () => {
  it('fechada não consulta; aberta mostra motivo e autor, e reabre com motivo', async () => {
    rpc.mockImplementation((f: string) => Promise.resolve({ data: f === 'ligacoes_arquivadas' ? [linha] : null, error: null }));
    const reaberta = vi.fn();
    const fechada = dentro(<LigacoesArquivadas aberto={false} onFechar={vi.fn()} onReaberta={reaberta} />);
    expect(rpc).not.toHaveBeenCalled();
    fechada.unmount();
    dentro(<LigacoesArquivadas aberto onFechar={vi.fn()} onReaberta={reaberta} />);
    expect(await screen.findByText('ligação de teste')).toBeInTheDocument();
    expect(screen.getByText(/Arquivada por Gil/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reabrir' }));
    fireEvent.change(screen.getByLabelText('Por que reabrir?'), { target: { value: 'arquivada por engano' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reabrir ligação' }));
    await waitFor(() => expect(reaberta).toHaveBeenCalledTimes(1));
    expect(rpc).toHaveBeenCalledWith('ligacao_reabrir', { p_ligacao: 's1', p_motivo: 'arquivada por engano' });
  });

  it('falha de leitura não vira lista vazia', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'x' } });
    dentro(<LigacoesArquivadas aberto onFechar={vi.fn()} onReaberta={vi.fn()} />);
    expect(await screen.findByText('Não foi possível carregar as arquivadas')).toBeInTheDocument();
    expect(screen.queryByText('Nenhuma ligação arquivada')).not.toBeInTheDocument();
  });
});
