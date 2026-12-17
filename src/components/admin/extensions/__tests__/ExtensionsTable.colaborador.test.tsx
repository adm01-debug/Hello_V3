import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const mocks = vi.hoisted(() => ({
  vincular: vi.fn(),
  mutate: vi.fn(),
  colaboradores: {
    data: [] as Array<{ origem_id: string; nome: string; cargo: string; status: string }>,
    isLoading: false,
    isError: false,
  },
}));

vi.mock('@/hooks/useColaboradores', () => ({
  useColaboradores: () => mocks.colaboradores,
  // O badge de cargo/departamento tem teste proprio em SeletorColaborador.badge.test.tsx;
  // aqui so interessa a coluna e o seletor.
  useColaborador: () => ({ colaborador: null, isLoading: false, isError: false }),
  useVincularColaborador: () => ({ mutate: mocks.mutate, isPending: false }),
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { ExtensionsTable } from '@/components/admin/extensions/ExtensionsTable';

const ext = (over: Record<string, unknown> = {}) => ({
  agent_id: 'a1',
  extension: '101',
  name: 'Ana',
  email: 'ana@corp.com',
  status: 'available',
  device_count: 1,
  primary_trunk_id: 't1',
  primary_trunk_name: 'Trunk A',
  primary_trunk_provider: 'Vivo',
  primary_trunk_health: 'healthy',
  health_score: 90,
  call_count_7d: 3,
  health_issues: [] as string[],
  colaborador_origem_id: null as string | null,
  colaborador_nome: null as string | null,
  ...over,
});

const props = (rows: ReturnType<typeof ext>[]) => ({
  rows: rows as never[],
  selectedIds: new Set<string>(),
  allFilteredSelected: false,
  someFilteredSelected: false,
  onToggleAll: vi.fn(),
  onToggleOne: vi.fn(),
  onSelect: vi.fn(),
});

const renderTable = (rows: ReturnType<typeof ext>[]) =>
  render(
    <MemoryRouter>
      <ExtensionsTable {...props(rows)} />
    </MemoryRouter>,
  );

describe('ExtensionsTable — vínculo com o colaborador do DP (etapa 269)', () => {
  beforeEach(() => {
    mocks.colaboradores.data = [
      { origem_id: 'o1', nome: 'Ana Lima', cargo: 'Analista', status: 'ativo' },
      { origem_id: 'o2', nome: 'Bruno Sá', cargo: 'Comprador', status: 'desligado' },
    ];
    mocks.colaboradores.isLoading = false;
    mocks.colaboradores.isError = false;
    mocks.mutate.mockClear();
  });

  it('mostra a coluna do colaborador antes de status, com seletor em cada ramal', async () => {
    renderTable([ext(), ext({ agent_id: 'a2', extension: '102', name: 'Bia' })]);

    const cabecalhos = screen.getAllByRole('columnheader').map((th) => th.textContent);
    expect(cabecalhos.indexOf('Colaborador (DP)')).toBeGreaterThanOrEqual(0);
    expect(cabecalhos.indexOf('Colaborador (DP)')).toBeLessThan(cabecalhos.indexOf('Status'));

    // lazy + Suspense: o seletor desce de forma assíncrona
    const seletores = await screen.findAllByLabelText('Colaborador do DP');
    expect(seletores).toHaveLength(2);
  });

  it('interagir com o seletor não abre o drawer da linha', async () => {
    const onSelect = vi.fn();
    render(
      <MemoryRouter>
        <ExtensionsTable {...{ ...props([ext()]), onSelect }} />
      </MemoryRouter>,
    );

    const seletor = (await screen.findAllByLabelText('Colaborador do DP'))[0];
    fireEvent.click(seletor);
    expect(onSelect).not.toHaveBeenCalled();

    // a linha em si continua abrindo o drawer
    fireEvent.click(screen.getByText('Ana'));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});
