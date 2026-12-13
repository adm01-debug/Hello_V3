import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Scheduling from '../Scheduling';

const createMock = vi.fn();

type Kids = { children?: React.ReactNode };
type TriggerProps = Kids & { onClick?: () => void };

vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: vi.fn() }));
vi.mock('@/components/scheduling/AdherencePanel', () => ({ AdherencePanel: () => null }));
vi.mock('@/hooks/useShifts', () => ({
  useShifts: () => ({ shifts: [], templates: [], isLoading: false, createShift: vi.fn(), updateShift: vi.fn(), deleteShift: vi.fn() }),
}));
vi.mock('@/hooks/useTimeOff', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/hooks/useTimeOff')>();
  return {
    ...actual,
    useTimeOff: () => ({ requests: [], isLoading: false, create: createMock, review: vi.fn() }),
  };
});
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock('@/components/ui/tabs', async () => {
  const React = await import('react');
  const wrap = (tag: string) => ({ children }: Kids) => React.createElement(tag, {}, children);
  return { Tabs: wrap('div'), TabsList: wrap('div'), TabsTrigger: wrap('div'), TabsContent: wrap('div') };
});
vi.mock('@/components/ui/select', async () => {
  const React = await import('react');
  const wrap = (tag: string) => ({ children }: Kids) => React.createElement(tag, {}, children);
  return { Select: wrap('div'), SelectTrigger: wrap('div'), SelectValue: () => null, SelectContent: wrap('div'), SelectItem: wrap('div') };
});
vi.mock('@/components/ui/dialog', async () => {
  const React = await import('react');
  const Ctx = React.createContext<{ open: boolean; setOpen: (v: boolean) => void }>({ open: false, setOpen: () => {} });
  return {
    Dialog: ({ open, onOpenChange, children }: Kids & { open?: boolean; onOpenChange?: (v: boolean) => void }) => React.createElement(Ctx.Provider, { value: { open: Boolean(open), setOpen: onOpenChange ?? (() => {}) } }, children),
    DialogTrigger: ({ children }: TriggerProps) => {
      const { setOpen } = React.useContext(Ctx);
      return React.cloneElement(children as React.ReactElement<TriggerProps>, { onClick: () => setOpen(true) });
    },
    DialogContent: ({ children }: Kids) => {
      const { open } = React.useContext(Ctx);
      return open ? React.createElement('div', { 'data-testid': 'dialog' }, children) : null;
    },
    DialogHeader: ({ children }: Kids) => React.createElement('div', {}, children),
    DialogTitle: ({ children }: Kids) => React.createElement('div', {}, children),
    DialogFooter: ({ children }: Kids) => React.createElement('div', {}, children),
    DialogClose: ({ children }: Kids) => React.createElement('div', {}, children),
  };
});

function abrirFormulario() {
  render(<Scheduling />);
  fireEvent.click(screen.getByRole('button', { name: /Solicitar Folga/ }));
  expect(screen.getByTestId('dialog')).toBeInTheDocument();
}

function preencher(agente: string, inicio: string, fim: string, motivo: string) {
  fireEvent.change(screen.getAllByRole('textbox')[0], { target: { value: agente } });
  const datas = document.querySelectorAll('input[type="date"]') as NodeListOf<HTMLInputElement>;
  fireEvent.change(datas[datas.length - 2], { target: { value: inicio } });
  fireEvent.change(datas[datas.length - 1], { target: { value: fim } });
  fireEvent.change(screen.getAllByRole('textbox')[1], { target: { value: motivo } });
}

describe('Scheduling - solicitar folga', () => {
  beforeEach(() => { createMock.mockClear(); });

  it('abre o formulario pelo botao', () => {
    abrirFormulario();
    expect(screen.getByRole('button', { name: /Enviar solicita/ })).toBeInTheDocument();
  });

  it('nao envia sem agente', () => {
    abrirFormulario();
    fireEvent.click(screen.getByRole('button', { name: /Enviar solicita/ }));
    expect(createMock).not.toHaveBeenCalled();
  });

  it('envia periodo e motivo para o hook', () => {
    abrirFormulario();
    preencher('Ana', '2026-01-10', '2026-01-12', 'Viagem');
    fireEvent.click(screen.getByRole('button', { name: /Enviar solicita/ }));
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(createMock.mock.calls[0][0]).toEqual({
      agent_name: 'Ana', start_date: '2026-01-10', end_date: '2026-01-12', request_type: 'vacation', reason: 'Viagem',
    });
  });

  it('motivo vazio vira null', () => {
    abrirFormulario();
    preencher('Ana', '2026-01-10', '2026-01-12', '');
    fireEvent.click(screen.getByRole('button', { name: /Enviar solicita/ }));
    expect(createMock.mock.calls[0][0].reason).toBeNull();
  });

  it('estado vazio explica o vazio e oferece a acao de solicitar', () => {
    render(<Scheduling />);
    expect(screen.getByText(/Nenhuma solicita/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Solicitar folga para um agente/ }));
    expect(screen.getByTestId('dialog')).toBeInTheDocument();
  });
});
