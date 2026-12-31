import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';

vi.mock('../SeletorColaborador', () => ({ default: () => null }));
vi.mock('../ExtensionAuditTimeline', () => ({ ExtensionAuditTimeline: () => null }));

import { ExtensionsTable } from '../ExtensionsTable';
import { ExtensionDetailsDrawer } from '../ExtensionDetailsDrawer';

const ramal = {
  agent_id: 'a1', extension: '101', name: 'Ana', email: 'ana@corp.com', status: 'available', device_count: 1,
  primary_trunk_id: 't1', primary_trunk_name: 'Trunk A', primary_trunk_provider: 'Vivo', primary_trunk_health: 'healthy',
  health_score: 90, health_issues: [], call_count_7d: 3, avg_duration_seconds: 60, last_call_at: null,
  colaborador_origem_id: null, colaborador_nome: null,
} as never;

const Onde = () => { const l = useLocation(); return <output>{l.pathname + l.search}</output>; };

describe('atalho "Ligar a uma pessoa"', () => {
  it('no menu do ramal leva a aba Pessoas e mantem Editar agente', async () => {
    render(
      <MemoryRouter>
        <ExtensionsTable rows={[ramal]} selectedIds={new Set()} allFilteredSelected={false} someFilteredSelected={false}
          onToggleAll={vi.fn()} onToggleOne={vi.fn()} onSelect={vi.fn()} />
        <Onde />
      </MemoryRouter>,
    );
    fireEvent.keyDown(screen.getByRole('button', { name: 'Mais opções do ramal' }), { key: 'Enter' });
    expect(await screen.findByText('Editar agente')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Ligar a uma pessoa'));
    expect(screen.getByText('/admin/extensions?tab=pessoas')).toBeInTheDocument();
  });

  it('no detalhe do ramal fecha o painel e leva a aba Pessoas', () => {
    const onOpenChange = vi.fn();
    render(<MemoryRouter><ExtensionDetailsDrawer extension={ramal} open onOpenChange={onOpenChange} /><Onde /></MemoryRouter>);
    expect(screen.getByText('Editar perfil do agente')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Ligar a uma pessoa'));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByText('/admin/extensions?tab=pessoas')).toBeInTheDocument();
  });
});
