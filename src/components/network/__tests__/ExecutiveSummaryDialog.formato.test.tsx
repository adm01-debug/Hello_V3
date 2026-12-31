import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ExecutiveSummaryDialog } from '../ExecutiveSummaryDialog';
import type { ExecutiveNarrativeResult, NarrativeFormat, NarrativePeriod } from '@/hooks/useVoipExecutiveNarrative';

type Kids = { children?: React.ReactNode };
type Trig = Kids & { value?: string; onClick?: () => void; title?: string };

const hookCalls: Array<{ period: NarrativePeriod; format: NarrativeFormat; enabled: boolean }> = [];

const summaryMarkdown = '# Resumo\n\n**Aumento de 12%** nas chamadas atendidas.\n- Fila estavel';
const summaryPlain = 'Resumo\n\nAumento de 12% nas chamadas atendidas.\nFila estavel';

const dados = (format: NarrativeFormat): ExecutiveNarrativeResult => ({
  summary: format === 'plain' ? summaryPlain : summaryMarkdown,
  kpis: { mosAvg: 4.12, totalCalls: 30, totalAlerts: 7, criticalAlerts: 2, appliedActions: 5, effectivenessPct: 71 },
  topApplied: [{ category: 'codec', count: 3 }],
  pendingHints: [],
  generatedAt: '2026-12-13T10:00:00.000Z',
  period: 'week',
  format,
  requestId: 'r1',
});

vi.mock('@/hooks/useVoipExecutiveNarrative', () => ({
  useVoipExecutiveNarrative: (period: NarrativePeriod, format: NarrativeFormat = 'markdown', enabled = false) => {
    hookCalls.push({ period, format, enabled });
    return {
      data: dados(format),
      isLoading: false,
      isFetching: false,
      refetch: vi.fn(),
    };
  },
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }));
vi.mock('@/lib/logger', () => ({ logger: { create: () => ({ error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() }) } }));

vi.mock('@/components/ui/dialog', async () => {
  const React = await import('react');
  const Ctx = React.createContext<{ open: boolean; setOpen: (v: boolean) => void }>({ open: false, setOpen: () => {} });
  const wrap = (tag: string) => ({ children }: Kids) => React.createElement(tag, {}, children);
  return {
    Dialog: ({ open, onOpenChange, children }: Kids & { open?: boolean; onOpenChange?: (v: boolean) => void }) =>
      React.createElement(Ctx.Provider, { value: { open: Boolean(open), setOpen: onOpenChange ?? (() => {}) } }, children),
    DialogTrigger: ({ children }: Kids) => {
      const { setOpen } = React.useContext(Ctx);
      return React.cloneElement(children as React.ReactElement<Trig>, { onClick: () => setOpen(true) });
    },
    DialogContent: ({ children }: Kids) => {
      const { open } = React.useContext(Ctx);
      return open ? React.createElement('div', { role: 'dialog' }, children) : null;
    },
    DialogHeader: wrap('div'),
    DialogTitle: wrap('h2'),
    DialogDescription: wrap('p'),
  };
});

vi.mock('@/components/ui/tabs', async () => {
  const React = await import('react');
  const Ctx = React.createContext<{ value?: string; onChange?: (v: string) => void }>({});
  const wrap = (tag: string) => ({ children }: Kids) => React.createElement(tag, {}, children);
  return {
    Tabs: ({ value, onValueChange, children }: Kids & { value?: string; onValueChange?: (v: string) => void }) =>
      React.createElement(Ctx.Provider, { value: { value, onChange: onValueChange } }, children),
    TabsList: wrap('div'),
    TabsTrigger: ({ value, children, title }: Trig) => {
      const ctx = React.useContext(Ctx);
      return React.createElement('button', { type: 'button', title, onClick: () => ctx.onChange?.(value ?? '') }, children);
    },
    TabsContent: wrap('div'),
  };
});

vi.mock('@/components/ui/skeleton', () => ({ Skeleton: () => null }));

describe('ExecutiveSummaryDialog - seletor de formato (etapa 307) e E163 sem download', () => {
  beforeEach(() => { cleanup(); hookCalls.length = 0; });

  const abrir = () => {
    render(<ExecutiveSummaryDialog />);
    fireEvent.click(screen.getByText('Resumo Executivo'));
    expect(screen.getByRole('dialog')).toBeTruthy();
  };

  it('renderiza markdown como formatacao, nao como asteriscos', () => {
    abrir();
    const forte = screen.getByText('Aumento de 12%');
    expect(forte.tagName).toBe('STRONG');
    expect(screen.getByRole('dialog').textContent).not.toContain('**');
  });

  it('o seletor Texto puro pede o formato plain a edge e mostra o texto cru', () => {
    abrir();
    fireEvent.click(screen.getByTitle(/sem simbolos/));
    expect(hookCalls.some(c => c.format === 'plain')).toBe(true);
    const bloco = screen.getByRole('dialog').querySelector('p.whitespace-pre-wrap');
    expect(bloco?.textContent).toContain('Aumento de 12%');
    expect(bloco?.textContent).not.toContain('**');
    expect(bloco?.textContent).not.toContain('#');
  });

  // E163 (regra do dono): tela nao baixa arquivo. O botao de PDF saiu; o que fica e
  // ler na tela e copiar. Este teste guarda a regra para ela nao voltar sem ordem.
  it('nao oferece download: sem botao de PDF, sem jsPDF, so ler e copiar', async () => {
    const jspdf = await import('jspdf');
    jspdf.jsPDF.prototype.save = vi.fn();
    abrir();
    expect(screen.queryByText('PDF')).toBeNull();
    expect(screen.queryByText('CSV')).toBeNull();
    expect(screen.getByText('Copiar')).toBeTruthy();
    expect(jspdf.jsPDF.prototype.save).not.toHaveBeenCalled();
  });
});
