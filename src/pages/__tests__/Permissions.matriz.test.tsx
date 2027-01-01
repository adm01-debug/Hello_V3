import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const PERMISSOES = [
  { id: '3f1b6e0a-1c2d-4e5f-8a9b-0c1d2e3f4a5b', name: 'calls.view', description: 'Ver', module: 'calls', action: 'view' },
  { id: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d', name: 'users.edit', description: 'Editar', module: 'users', action: 'edit' },
];

// Banco falso no formato do supabase-js: cada operacao devolve as linhas afetadas,
// e `recusa` simula o banco aceitando a chamada sem gravar nada (RLS, filtro errado).
type Linha = { id: string; role: string; permission_id: string };
const fake = vi.hoisted(() => {
  const banco: Linha[] = [];
  const chamadas: { operacao: string; payload?: unknown; filtro?: unknown }[] = [];
  const estado = { recusa: false };
  return { banco, chamadas, estado };
});

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (tabela: string) => ({
      select: () => ({
        order: async () => ({ data: tabela === 'permissions' ? PERMISSOES : fake.banco, error: null }),
      }),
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

// Radix so dispara onCheckedChange quando o ponteiro "desce" no alvo; um clique
// sintetico sem isso nao marca nada. Este evento reproduz o clique real.
const clicarCaixa = (caixa: Element) => {
  fireEvent.pointerDown(caixa, { button: 0, ctrlKey: false, pointerType: 'mouse' });
  fireEvent.click(caixa);
};

const caixasDaLinha = async (nome: string) => {
  const linha = (await screen.findByText(nome)).closest('tr');
  if (!linha) throw new Error(`linha de ${nome} nao encontrada`);
  return Array.from(linha.querySelectorAll('button[role="checkbox"]'));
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

    const caixas = await caixasDaLinha('calls.view');
    clicarCaixa(caixas[1]);
    await waitFor(() => expect(caixas[1]).toHaveAttribute('aria-checked', 'true'));
    fireEvent.click(await screen.findByRole('button', { name: /Salvar Alterações/ }));

    await waitFor(() => expect(fake.chamadas.some((c) => c.operacao === 'insert')).toBe(true));
    const insert = fake.chamadas.find((c) => c.operacao === 'insert')!;
    expect(insert.payload).toHaveLength(1);
    const [gravada] = insert.payload as { role: string; permission_id: string }[];
    expect(gravada.role).toBe('supervisor');
    expect(gravada.permission_id).toBe('3f1b6e0a-1c2d-4e5f-8a9b-0c1d2e3f4a5b');
    expect(fake.banco).toHaveLength(1);
    expect(toasts.erro).not.toHaveBeenCalled();
    expect(toasts.sucesso).toHaveBeenCalled();
  });

  it('desmarca a permissao existente e remove exatamente a linha do banco', async () => {
    fake.banco.push({ id: 'linha-1', role: 'agent', permission_id: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d' });
    render(<Permissions />);

    const caixas = await caixasDaLinha('users.edit');
    clicarCaixa(caixas[2]);
    await waitFor(() => expect(caixas[2]).toHaveAttribute('aria-checked', 'false'));
    fireEvent.click(await screen.findByRole('button', { name: /Salvar Alterações/ }));

    await waitFor(() => expect(fake.chamadas.some((c) => c.operacao === 'delete')).toBe(true));
    expect(fake.chamadas.find((c) => c.operacao === 'delete')!.filtro).toEqual(['linha-1']);
    expect(fake.banco).toHaveLength(0);
  });

  it('gravacao recusada pelo banco vira erro na tela, nunca "salvo com sucesso"', async () => {
    fake.estado.recusa = true;
    render(<Permissions />);

    const caixas = await caixasDaLinha('calls.view');
    clicarCaixa(caixas[0]);
    fireEvent.click(await screen.findByRole('button', { name: /Salvar Alterações/ }));

    await waitFor(() => expect(toasts.erro).toHaveBeenCalled());
    expect(toasts.erro.mock.calls[0][0]).toBe('Erro ao salvar permissões');
    expect(String(toasts.erro.mock.calls[0][1]?.description ?? '')).toContain('o banco confirmou 0 de 1 linha(s)');
    expect(toasts.sucesso).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /Salvar Alterações \(1\)/ })).toBeInTheDocument();
  });

  it('marcar e desmarcar a mesma caixa nao oferece gravacao', async () => {
    render(<Permissions />);

    const caixas = await caixasDaLinha('calls.view');
    const supervisor = caixas[0];
    clicarCaixa(supervisor);
    clicarCaixa(supervisor);

    await waitFor(() => expect(supervisor).toHaveAttribute('aria-checked', 'false'));
    expect(screen.queryByRole('button', { name: /Salvar Alterações/ })).not.toBeInTheDocument();
    expect(fake.chamadas).toHaveLength(0);
  });
});
