/** O texto da ligação antiga abre pela porta do banco, e quem não pode ler recebe o motivo. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const { rpc, erro } = vi.hoisted(() => ({ rpc: vi.fn(), erro: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }));
vi.mock('sonner', () => ({ toast: { error: erro } }));

import { TextoAntigo, useLigacoesComTexto } from '../TextoAntigo';
import type { Recording } from '@/hooks/useRecordings';

const ligacao = (n: number, origem = 'bitrix') => ({
  id: `r${n}`, ligacao_id: `s${n}`, gravacao_id: null, tem_audio: false, audio_arquivado: true, telefone: null, cliente_nome: null,
  atendente_nome: null, iniciada_em: '2025-03-01T10:00:00Z', duracao_segundos: 60, direcao: 'inbound', status: 'completed', origem,
}) as Recording;
const dentro = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
beforeEach(() => vi.clearAllMocks());

describe('TextoAntigo', () => {
  it('abre as falas, sem oferecer a análise paga', async () => {
    rpc.mockResolvedValue({ data: [{ speaker: 'speaker_0', text: 'Bom dia fictício', start_time: 0, end_time: 1 }], error: null });
    render(<TextoAntigo recording={ligacao(1)} quando="01/03/2025" />);
    fireEvent.click(screen.getByRole('button', { name: 'Ler a transcrição de 01/03/2025' }));
    expect(await screen.findByText('Bom dia fictício')).toBeInTheDocument();
    expect(rpc).toHaveBeenCalledWith('transcricao_antiga', { p_ligacao: 's1' });
    expect(screen.queryByText(/Analisar Sentimento/)).not.toBeInTheDocument();
  });

  it.each([['42501', 'Seu acesso não inclui esta ligação'], ['XX000', 'Não foi possível abrir o texto. Tente de novo.']])('recusa %s: diz por quê', async (code, mensagem) => {
    rpc.mockResolvedValue({ data: null, error: { code, message: 'x' } });
    render(<TextoAntigo recording={ligacao(1)} quando="hoje" />);
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(erro).toHaveBeenCalledWith(mensagem));
  });
});

describe('useLigacoesComTexto', () => {
  it('pergunta só pelas antigas', async () => {
    rpc.mockResolvedValue({ data: ['s1'], error: null });
    const { result } = renderHook(() => useLigacoesComTexto([ligacao(1), ligacao(2, 'hello')]), { wrapper: dentro });
    await waitFor(() => expect([...result.current]).toEqual(['s1']));
    expect(rpc).toHaveBeenCalledWith('ligacoes_com_texto', { p_ligacoes: ['s1'] });
  });

  it('banco sem a função: a lista segue sem o botão', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: 'PGRST202', message: 'x' } });
    const { result } = renderHook(() => useLigacoesComTexto([ligacao(1)]), { wrapper: dentro });
    await waitFor(() => expect(rpc).toHaveBeenCalled());
    expect(result.current.size).toBe(0);
  });
});
