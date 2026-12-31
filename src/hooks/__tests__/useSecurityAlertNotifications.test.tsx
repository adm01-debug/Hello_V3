import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { format } from 'date-fns';
import { useSecurityAlertNotifications } from '../useSecurityAlertNotifications';

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  gte: vi.fn(),
  order: vi.fn(),
  limit: vi.fn(),
  or: vi.fn(),
  update: vi.fn(),
  updateEq: vi.fn(),
  updateIn: vi.fn(),
  rpc: vi.fn(),
  channel: vi.fn(),
  removeChannel: vi.fn(),
  subscribe: vi.fn(),
  on: vi.fn(),
  invalidate: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: mocks.from,
    rpc: mocks.rpc,
    channel: mocks.channel,
    removeChannel: mocks.removeChannel,
  },
}));
vi.mock('sonner', () => ({ toast: { error: mocks.toastError, success: mocks.toastSuccess } }));
vi.mock('@/components/security-alerts/VirtualTimeline', () => ({}));
vi.mock('@/components/security-alerts/severity', () => ({
  normalizeSeverity: (v: unknown) => (v === 'critical' || v === 'warning' ? v : 'info'),
}));

const wrapper = () => {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0, refetchOnWindowFocus: false } },
  });
  qc.invalidateQueries = mocks.invalidate as any;
  return ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: qc }, children);
};

const row = (over: Record<string, unknown>) => ({
  id: 'n1',
  title: 'Alerta',
  message: 'msg',
  severity: 'warning',
  type: 'security',
  action_url: null,
  action_label: null,
  source_type: 'auth',
  is_read: false,
  read_at: null,
  created_at: '2026-12-01T10:00:00.000Z',
  metadata: {},
  ...over,
});

/** Fila de respostas do builder encadeado. */
let rows: any[] = [];
let pageError: any = null;

const mount = (props = { sourceFilter: '__all__', searchTerm: '' }) =>
  renderHook(() => useSecurityAlertNotifications(props), { wrapper: wrapper() });

describe('useSecurityAlertNotifications', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    rows = [];
    pageError = null;
    const b: Record<string, any> = {};
    b.eq = vi.fn(() => b);
    b.gte = vi.fn(() => b);
    b.order = vi.fn(() => b);
    b.limit = vi.fn(() => b);
    b.or = vi.fn(() => b);
    b.then = (res: any, rej: any) =>
      Promise.resolve(pageError ? { data: null, error: pageError } : { data: rows, error: null }).then(res, rej);
    mocks.select.mockReturnValue(b);
    const upd: Record<string, any> = {};
    upd.eq = mocks.updateEq;
    upd.in = mocks.updateIn;
    mocks.update.mockReturnValue(upd);
    mocks.from.mockReturnValue({ select: mocks.select, update: mocks.update });
    mocks.updateEq.mockResolvedValue({ error: null });
    mocks.updateIn.mockResolvedValue({ error: null });
    mocks.rpc.mockResolvedValue({ data: [{ source_type: 'auth' }, { source_type: 'voip' }], error: null });
    const ch: Record<string, unknown> = {};
    ch.on = vi.fn(() => ch);
    ch.subscribe = vi.fn(() => ch);
    mocks.channel.mockReturnValue(ch);
    mocks.removeChannel.mockResolvedValue('ok');
  });

  it('carrega a primeira pagina e expoe os alertas', async () => {
    rows = [row({}), row({ id: 'n2', severity: 'critical' })];
    const { result } = mount();
    await waitFor(() => expect(result.current.allData).toHaveLength(2));
    expect(mocks.select).toHaveBeenCalledWith(expect.stringContaining('id, title, message'));
  });

  it('sempre filtra categoria security e janela de 30 dias', async () => {
    const { result } = mount();
    await waitFor(() => expect(result.current.allData).toBeDefined());
    const q = mocks.select.mock.results[0].value;
    expect(q.eq).toHaveBeenCalledWith('category', 'security');
    expect(q.gte).toHaveBeenCalledWith('created_at', expect.any(String));
    expect(result.current.sinceIso).toBe(q.gte.mock.calls[0][1]);
  });

  it('filtro de origem vira eq em source_type', async () => {
    mount({ sourceFilter: 'voip', searchTerm: '' });
    await waitFor(() => expect(mocks.select).toHaveBeenCalled());
    const q = mocks.select.mock.results[0].value;
    await waitFor(() => expect(q.eq).toHaveBeenCalledWith('source_type', 'voip'));
  });

  it('filtro "todas" nao restringe origem', async () => {
    mount({ sourceFilter: '__all__', searchTerm: '' });
    await waitFor(() => expect(mocks.select).toHaveBeenCalled());
    const q = mocks.select.mock.results[0].value;
    await waitFor(() => expect(q.eq).toHaveBeenCalled());
    expect(q.eq.mock.calls.some((c: any[]) => c[0] === 'source_type')).toBe(false);
  });

  it('busca escapa curingas e filtra titulo ou mensagem', async () => {
    mount({ sourceFilter: '__all__', searchTerm: '  falha_50%  ' });
    await waitFor(() => expect(mocks.select).toHaveBeenCalled());
    const q = mocks.select.mock.results[0].value;
    await waitFor(() => expect(q.or).toHaveBeenCalled());
    expect(q.or).toHaveBeenCalledWith(expect.stringContaining('source_type.ilike.'));
    const [clause] = q.or.mock.calls.find((c: any[]) => String(c[0]).includes('ilike'))!;
    expect(clause).toContain('falha_50\\%');
    // `_` nao e escapado pelo hook: continua curinga de 1 caractere no ilike.
    expect(clause).not.toContain('falha\\_50');
  });

  it('agrupa por dia com os criticos primeiro', async () => {
    rows = [
      row({ id: 'n1', severity: 'info' }),
      row({ id: 'n2', severity: 'critical' }),
      row({ id: 'n3', severity: 'warning' }),
    ];
    const { result } = mount();
    await waitFor(() => expect(result.current.allData).toHaveLength(3));

    const days = result.current.days;
    expect(days).toHaveLength(1);
    expect(result.current.grouped[days[0]].map(n => n.id)).toEqual(['n2', 'n3', 'n1']);
  });

  it('grafico cobre exatamente os 30 dias', async () => {
    const { result } = mount();
    await waitFor(() => expect(result.current.chartData.length).toBe(30));
    // A hook formata os dias em horario local (date-fns format), entao comparar
    // com toISOString() (UTC) quebra depois das 21h em BRT, quando o dia UTC
    // ja virou e o local nao. Compara no mesmo fuso que a hook usa.
    expect(result.current.chartData.at(-1)!.day).toBe(format(new Date(), "yyyy-MM-dd"));
  });

  it('origens do filtro vem da funcao do banco', async () => {
    const { result } = mount();
    await waitFor(() => expect(result.current.availableSources).toEqual(['auth', 'voip']));
    expect(mocks.rpc).toHaveBeenCalledWith('security_alert_sources', { p_since: expect.any(String) });
  });

  it('marcar como lida grava e recarrega', async () => {
    rows = [row({})];
    const { result } = mount();
    await waitFor(() => expect(result.current.allData).toHaveLength(1));

    await act(async () => {
      await result.current.markRead('n1');
    });

    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ is_read: true, read_at: expect.any(String) }));
    expect(mocks.updateEq).toHaveBeenCalledWith('id', 'n1');
    expect(mocks.toastSuccess).toHaveBeenCalledWith('Alerta marcado como lido');
  });

  it('falha ao marcar como lida avisa', async () => {
    mocks.updateEq.mockResolvedValue({ error: new Error('x') });
    const { result } = mount();
    await waitFor(() => expect(result.current.alerts.isSuccess).toBe(true));

    await act(async () => {
      await result.current.markRead('n1');
    });

    expect(mocks.toastError).toHaveBeenCalledWith('Falha ao marcar como lida');
  });

  it('marcar todos sem ids nao chama o banco', async () => {
    const { result } = mount();
    await waitFor(() => expect(result.current.alerts.isSuccess).toBe(true));

    await act(async () => {
      await result.current.markAllRead([]);
    });

    expect(mocks.update).not.toHaveBeenCalled();
  });

  it('marcar todos resume a quantidade', async () => {
    const { result } = mount();
    await waitFor(() => expect(result.current.alerts.isSuccess).toBe(true));

    await act(async () => {
      await result.current.markAllRead(['a', 'b', 'c']);
    });

    expect(mocks.updateIn).toHaveBeenCalledWith('id', ['a', 'b', 'c']);
    expect(mocks.toastSuccess).toHaveBeenCalledWith('3 alertas marcados como lidos');
  });

  it('resolver arquiva o alerta', async () => {
    const { result } = mount();
    await waitFor(() => expect(result.current.alerts.isSuccess).toBe(true));

    await act(async () => {
      await result.current.markResolved('n9');
    });

    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ is_read: true, is_archived: true }),
    );
    expect(mocks.toastSuccess).toHaveBeenCalledWith('Alerta resolvido e arquivado');
  });

  it('falha ao resolver avisa', async () => {
    mocks.updateEq.mockResolvedValue({ error: new Error('x') });
    const { result } = mount();
    await waitFor(() => expect(result.current.alerts.isSuccess).toBe(true));

    await act(async () => {
      await result.current.markResolved('n9');
    });

    expect(mocks.toastError).toHaveBeenCalledWith('Falha ao marcar como resolvido');
  });

  it('realtime escuta apenas a categoria security e invalida a lista', async () => {
    mount();
    await waitFor(() => expect(mocks.channel).toHaveBeenCalledWith(expect.stringMatching(/^admin-security-alerts-/)));
    const ch = mocks.channel.mock.results[0].value;
    const cfg = ch.on.mock.calls[0][1];
    expect(cfg).toMatchObject({ table: 'notifications', filter: 'category=eq.security' });
    ch.on.mock.calls[0][2]();
    expect(mocks.invalidate).toHaveBeenCalledWith({ queryKey: ['admin-security-alerts-30d'] });
  });

  it('erro na pagina propaga para o estado da consulta', async () => {
    pageError = new Error('boom');
    const { result } = mount();
    await waitFor(() => expect(result.current.alerts.isError).toBe(true));
    expect(result.current.allData).toEqual([]);
  });

  it('sentinelRef existe e pode ser ligado ao DOM', async () => {
    const { result } = mount();
    expect(result.current.sentinelRef.current).toBeNull();
  });
});