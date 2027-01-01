import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';

// Banco falso no formato do supabase-js: cada operacao devolve as linhas afetadas,
// e `recusa` simula o banco aceitando a chamada sem gravar nada (RLS, filtro errado).
type Linha = { id: string; role: string; permission_id: string };
type Permissao = { id: string; name: string; description: string; module: string; action: string };
const fake = vi.hoisted(() => {
  const banco: Linha[] = [];
  const chamadas: { operacao: string; payload?: unknown; filtro?: unknown }[] = [];
  const estado = { recusa: false };
  // A pagina carrega as permissoes durante o render, entao a tabela precisa estar
  // pronta antes do teste: o cenario apenas escolhe o que esta vinculado.
  const permissoes: Permissao[] = [
    { id: '3f1b6e0a-1c2d-4e5f-8a9b-0c1d2e3f4a5b', name: 'calls.view', description: 'Ver', module: 'calls', action: 'view' },
    { id: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d', name: 'users.edit', description: 'Editar', module: 'users', action: 'edit' },
  ];
  return { banco, chamadas, estado, permissoes };
});

// A ordem dos vi.mock importa: o modulo do cliente e substituido antes de a
// pagina ser carregada, entao o codigo sob teste nao fala com a rede.
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => ({
      select: () => {
        const resposta = Promise.resolve({
          data: tabela === 'permissions' ? fake.permissoes : fake.banco,
          error: null,
        });
        return { order: () => resposta, then: resposta.then.bind(resposta) };
      },
      insert: (linhas: Omit<Linha, 'id'>[]) => {
        const gravadas = fake.estado.recusa
          ? []
          : linhas.map((l, i) => ({ ...l, id: `novo-${fake.banco.length + i}` }));
        if (!fake.estado.recusa) fake.banco.push(...gravadas);
        fake.chamadas.push({ operacao: 'insert', payload: linhas });
        return { select: async () => ({ data: fake.estado.recusa ? null : gravadas, error: null }) };
      },
      delete: () => ({
        in: (_campo: string, ids: string[]) => {
          const achadas = fake.banco.filter((l) => ids.includes(l.id));
          if (!fake.estado.recusa) achadas.forEach((l) => fake.banco.splice(fake.banco.indexOf(l), 1));
          fake.chamadas.push({ operacao: 'delete', filtro: ids });
          return { select: async () => ({ data: fake.estado.recusa ? [] : achadas, error: null }) };
        },
      }),
    }),
  },
}));
vi.mock('@/components/layout/NeonPageHeader', () => ({
  NeonPageHeader: ({ title, actions }: { title: string; actions?: React.ReactNode }) => (
    <header>
      <h1>{title}</h1>
      {actions}
    </header>
  ),
}));
vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: vi.fn() }));
vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn() } }));
const toasts = vi.hoisted(() => ({ sucesso: vi.fn(), erro: vi.fn() }));
vi.mock('sonner', () => ({
  toast: Object.assign((...a: unknown[]) => toasts.sucesso(...a), {
    success: (...a: unknown[]) => toasts.sucesso(...a),
    error: (...a: unknown[]) => toasts.erro(...a),
  }),
}));

import Permissions from '../Permissions';

const salvar = () => screen.findByRole('button', { name: /Salvar Alterações/ });

/** Cada caixa e um item da linha, na ordem admin | supervisor | agent. O clique
 *  vai para o item pai, que e quem responde ao usuario no navegador. */
const clicar = (nome: string, papel: 0 | 1 | 2) => {
  const linha = screen.getByText(nome).closest('tr')!;
  const caixa = linha.querySelectorAll('button[role="checkbox"]')[papel];
  fireEvent.click(caixa);
  // Radix so re-renderiza a caixa num ciclo depois do clique; sem esse ciclo o
  // estado seguinte da tela nao chega ao DOM.
  act(() => {});
};

describe('Matriz de permissoes (AUTZ-4 da E196)', () => {
  beforeEach(() => {
    fake.banco.length = 0;
    fake.chamadas.length = 0;
    fake.estado.recusa = false;
    toasts.erro.mockClear();
    toasts.sucesso.mockClear();
  });

  it('grava o id inteiro da permissao ao conceder, inclusive com hifens', async () => {
    render(<Permissions />);
    await screen.findByText('calls.view');

    clicar('calls.view', 1);
    fireEvent.click(await salvar());

    await waitFor(() => expect(fake.chamadas.some((c) => c.operacao === 'insert')).toBe(true));
    const [gravada] = fake.chamadas.find((c) => c.operacao === 'insert')!.payload as Linha[];
    expect(gravada.role).toBe('supervisor');
    expect(gravada.permission_id).toBe('3f1b6e0a-1c2d-4e5f-8a9b-0c1d2e3f4a5b');
    expect(fake.banco).toHaveLength(1);
    expect(toasts.erro).not.toHaveBeenCalled();
  });

  it('desmarca a permissao existente e remove exatamente a linha do banco', async () => {
    fake.banco.push({ id: 'linha-1', role: 'agent', permission_id: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d' });
    render(<Permissions />);
    await screen.findByText('users.edit');

    clicar('users.edit', 2);
    fireEvent.click(await salvar());

    await waitFor(() => expect(fake.chamadas.some((c) => c.operacao === 'delete')).toBe(true));
    expect(fake.chamadas.find((c) => c.operacao === 'delete')!.filtro).toEqual(['linha-1']);
    expect(fake.banco).toHaveLength(0);
  });

  it('gravacao recusada pelo banco vira erro na tela, nunca "salvo com sucesso"', async () => {
    fake.estado.recusa = true;
    render(<Permissions />);
    await screen.findByText('calls.view');

    clicar('calls.view', 1);
    fireEvent.click(await salvar());

    await waitFor(() => expect(toasts.erro).toHaveBeenCalled());
    expect(toasts.erro.mock.calls[0][0]).toBe('Erro ao salvar permissões');
    expect(String(toasts.erro.mock.calls[0][1]?.description ?? '')).toContain('o banco confirmou 0 de 1 linha(s)');
    expect(toasts.sucesso).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /Salvar Alterações \(1\)/ })).toBeInTheDocument();
  });

  it('marcar e desmarcar a mesma caixa nao oferece gravacao', async () => {
    render(<Permissions />);
    await screen.findByText('calls.view');

    clicar('calls.view', 1);
    await salvar();
    clicar('calls.view', 1);

    await waitFor(() => expect(screen.queryByRole('button', { name: /Salvar Alterações/ })).not.toBeInTheDocument());
    expect(fake.chamadas).toHaveLength(0);
  });
});
