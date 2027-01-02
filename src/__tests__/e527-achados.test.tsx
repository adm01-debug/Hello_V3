import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { ReactElement, ReactNode } from 'react';

/** E527: um teste por achado critico/importante que ainda nao tinha o proprio. */

const m = vi.hoisted(() => ({
  canais: [] as string[],
  selects: [] as Array<[string, unknown]>,
  linhas: {} as Record<string, unknown[]>,
  falha: { data: undefined, isLoading: false, isFetching: false, refetch: () => undefined, error: new Error('fora') },
  voz: { lastCommand: null as null | { command: string } },
  virtual: vi.fn(),
  alertas: { erro: null as unknown, itens: [] as unknown[] },
}));

vi.mock('@/integrations/supabase/client', () => {
  const consulta = (tabela: string) => {
    const q: Record<string, unknown> = {};
    for (const nome of ['eq', 'order', 'limit', 'in', 'gte', 'lte', 'or', 'not', 'is', 'neq', 'range', 'single', 'maybeSingle']) q[nome] = () => q;
    q.select = (...args: unknown[]) => { m.selects.push([tabela, args[1]]); return q; };
    q.then = (ok: (v: unknown) => unknown) => Promise.resolve({ data: m.linhas[tabela] ?? [], error: null, count: 0 }).then(ok);
    return q;
  };
  const canal = { on: () => canal, subscribe: () => canal, unsubscribe: () => undefined };
  return {
    supabase: {
      from: consulta,
      rpc: async () => ({ data: [], error: null }),
      channel: (nome: string) => { m.canais.push(nome); return canal; },
      removeChannel: () => undefined,
      auth: { getUser: async () => ({ data: { user: null } }) },
    },
  };
});
vi.mock('sonner', () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() }) }));
vi.mock('@/contexts/SipContext', () => ({ useSipContext: () => ({ status: 'disconnected', isRegistered: false, isConfigured: false, error: null, makeCall: vi.fn(), hangUp: vi.fn(), connect: vi.fn() }) }));
vi.mock('@/contexts/CallContext', () => ({ useCallContext: () => ({ activeCalls: [], activeCallId: null, currentCall: null, isInCall: false, initiateCall: vi.fn(), updateCallStatus: vi.fn(), endCall: vi.fn() }) }));
vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: () => undefined }));
vi.mock('@/hooks/useFinancialImpact', () => ({ useFinancialImpact: () => m.falha }));
vi.mock('@/hooks/useAgentFinancialLeaderboard', () => ({ useAgentFinancialLeaderboard: () => m.falha }));
vi.mock('@/hooks/useDashboardData', () => ({ useAgentsListData: () => m.falha, useQueueStatsData: () => m.falha, useCallVolumeData: () => m.falha }));
vi.mock('@/hooks/useChurnRisk', () => ({ useChurnRisk: () => ({ signals: [], loading: false, error: 'fora', refresh: vi.fn(), resolve: vi.fn() }) }));
vi.mock('@/hooks/useBlockedAccessLogs', () => ({
  useBlockedAccessLogs: () => ({ logs: [], isLoading: false, loading: false, stats: null, filters: {}, setFilters: vi.fn(), fetchLogs: vi.fn(), erro: 'fora' }),
}));
vi.mock('@/hooks/useAlertHistory', () => ({
  useAlertHistory: () => ({ alerts: m.alertas.itens, filteredAlerts: m.alertas.itens, alertTypes: [], dailyStats: [], searchQuery: '', setSearchQuery: vi.fn(), severityFilter: 'all', setSeverityFilter: vi.fn(), typeFilter: 'all', setTypeFilter: vi.fn(), dateRange: { from: new Date('2026-12-01'), to: new Date('2026-12-31') }, setDateRange: vi.fn(), loading: false, isLoading: false, erro: m.alertas.erro, refetch: vi.fn(), fetchAlerts: vi.fn(), stats: { total: 0, calls: 0, contacts: 0, unread: 0, critical: 0, warning: 0, info: 0, read: 0, readRate: 0 } }),
}));
vi.mock('@/components/ui/VirtualList', () => ({ VirtualList: () => { m.virtual(); return null; } }));
vi.mock('@/hooks/useVoiceCommand', () => ({
  useVoiceCommand: () => ({ isListening: false, isProcessing: false, lastCommand: m.voz.lastCommand, startListening: vi.fn(), stopListening: vi.fn() }),
}));
vi.mock('@/hooks/useVoicePreferences', () => ({
  useVoicePreferences: () => ({ ttsEnabled: false, ttsRate: 1, ttsVoice: '', voices: [], history: [], toggleTts: vi.fn(), cycleRate: vi.fn(), cycleVoice: vi.fn(), recordCommand: vi.fn(), clearHistory: vi.fn() }),
}));

const tela = (ui: ReactElement) => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter>{ui}</MemoryRouter>
  </QueryClientProvider>,
);
const envolve = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}><MemoryRouter>{children}</MemoryRouter></QueryClientProvider>
);
const ler = (arquivo: string) => readFileSync(arquivo, 'utf8');
const fontes = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
  if (d.name === '__tests__') return [];
  const p = join(dir, d.name);
  return d.isDirectory() ? fontes(p) : /\.tsx?$/.test(d.name) && !d.name.includes('.test.') ? [p] : [];
});

beforeEach(() => {
  m.canais.length = 0;
  m.selects.length = 0;
  m.linhas = {};
  m.voz.lastCommand = null;
});

describe('canal realtime com nome por instancia (achados 2, 3 e 4)', () => {
  it.each([
    ['2 alertas', async () => (await import('@/hooks/useAlerts')).useAlerts, 'alerts_page_calls-'],
    ['3 discador', async () => (await import('@/hooks/usePredictiveDialer')).usePredictiveDialer, ''],
    ['4 retornos', async () => (await import('@/hooks/useScheduledCallbacks')).useScheduledCallbacks, ''],
  ] as const)('%s: duas instancias nao dividem o canal', async (_n, carregar, prefixo) => {
    const hook = (await carregar()) as () => unknown;
    renderHook(() => { hook(); hook(); }, { wrapper: envolve });
    const canais = m.canais.filter((c) => c.startsWith(prefixo));
    expect(canais.length).toBeGreaterThanOrEqual(2);
    expect(new Set(canais).size).toBe(canais.length);
  });

  it('26: o sino conta no banco sem baixar as tabelas', async () => {
    const { useAlertasDoPainel } = await import('@/hooks/useAlerts');
    renderHook(() => useAlertasDoPainel(true), { wrapper: envolve });
    await vi.waitFor(() => expect(m.selects.filter(([t]) => t.endsWith('_alerts')).length).toBeGreaterThanOrEqual(2));
    for (const [, opcoes] of m.selects.filter(([t]) => t.endsWith('_alerts'))) {
      expect(opcoes).toEqual({ count: 'exact', head: true });
    }
  });
});

describe('falha de leitura nao vira zero nem lista vazia', () => {
  it.each([
    ['7 impacto financeiro', async () => (await import('@/pages/FinancialImpact')).default, /R\$\s*0,00/],
    ['8 bloqueios de acesso', async () => (await import('@/pages/BlockedAccessLogs')).default, /Nenhum bloqueio/i],
    ['19 fila de atendimento', async () => (await import('@/components/dashboard/QueueStatus')).QueueStatus, /Nenhuma fila/i],
    ['20 volume de chamadas', async () => (await import('@/components/dashboard/CallVolumeChart')).CallVolumeChart, /N[aã]o h[aá] chamadas/i],
    ['21 lista de agentes', async () => (await import('@/components/dashboard/AgentsList')).AgentsList, /Não há agentes cadastrados/],
    ['23 ranking financeiro', async () => (await import('@/components/financial/AgentFinancialLeaderboard')).AgentFinancialLeaderboard, /Sem dados no per/i],
    ['24 risco de churn', async () => (await import('@/components/accounts/ChurnSignalsPanel')).ChurnSignalsPanel, /Nenhum sinal de churn ativo/i],
  ] as const)('achado %s', async (_n, carregar, afirmacaoFalsa) => {
    const Tela = (await carregar()) as () => ReactElement;
    const { container } = tela(<Tela />);
    expect(container.textContent).toMatch(/n[aã]o foi poss[ií]vel|falhou/i);
    expect(container.textContent).not.toMatch(afirmacaoFalsa);
  });

  it('achado 30: historico de alertas mostra o erro e usa lista virtualizada', async () => {
    const { default: AlertHistory } = await import('@/pages/AlertHistory');
    m.alertas = { erro: 'fora', itens: [] };
    const falha = tela(<AlertHistory />);
    expect(falha.container.textContent).toMatch(/n[aã]o foi poss[ií]vel|erro/i);
    falha.unmount();
    m.alertas = { erro: null, itens: [{ id: 'a1', type: 'call', severity: 'info', title: 't', message: 'm', created_at: '2026-12-01T00:00:00Z', is_read: false }] };
    tela(<AlertHistory />);
    expect(m.virtual).toHaveBeenCalled();
  });
});

describe('teclado, foco e voz', () => {
  it('achado 6: o mesmo comando de voz executa uma vez, mesmo com novo render', async () => {
    const { VoiceAssistantDialog } = await import('@/components/voice/VoiceAssistantDialog');
    const onIntent = vi.fn();
    m.voz.lastCommand = { command: 'abrir o historico' };
    const { rerender } = render(<VoiceAssistantDialog open onOpenChange={vi.fn()} onIntent={(i) => onIntent(i)} />);
    rerender(<VoiceAssistantDialog open onOpenChange={vi.fn()} onIntent={(i) => onIntent(i)} />);
    rerender(<VoiceAssistantDialog open onOpenChange={vi.fn()} onIntent={(i) => onIntent(i)} />);
    expect(onIntent).toHaveBeenCalledTimes(1);
  });

  it('achado 15: o cartao de correio de voz entra no teclado', async () => {
    m.linhas.voicemail_messages = [{ id: 'v1', caller_number: '+5511999990001', caller_name: 'Maria', status: 'new', duration_seconds: 10, created_at: '2026-12-01T00:00:00Z' }];
    const { default: Voicemail } = await import('@/pages/Voicemail');
    const { container } = tela(<Voicemail />);
    await vi.waitFor(() => expect(container.querySelector('[role="button"][tabindex="0"]')).not.toBeNull());
  });

  it('achado 17: a celebracao e um dialogo e fecha com Escape', async () => {
    const { AchievementCelebration } = await import('@/components/gamification/AchievementCelebration');
    const onClose = vi.fn();
    render(<AchievementCelebration badge={{ id: 'b', name: 'Primeira', description: 'd', icon: 'star', rarity: 'gold', category: 'calls' } as never} agentName="Ana" onClose={onClose} />);
    const dialogo = screen.getByRole('dialog');
    fireEvent.keyDown(dialogo, { key: 'Escape' });
    await vi.waitFor(() => expect(onClose).toHaveBeenCalled());
  });
});

describe('regras conferidas no codigo (o jsdom nao mede layout nem pacote)', () => {
  it('achado 1: nenhum Label solto, sem htmlFor, logo antes de um Input ou Textarea', () => {
    const solto = /<Label(?![^>]*htmlFor)[^>]*>(?:(?!<\/?Label)[\s\S]){0,120}?<\/Label>\s*<(?:Input|Textarea)\b/g;
    expect(fontes('src').flatMap((f) => (ler(f).match(solto) ?? []).map((t) => `${f}: ${t.slice(0, 60)}`))).toEqual([]);
  });

  it('achado 11: todo Switch tem nome ou id ligado a um rotulo', () => {
    const semNome = fontes('src').flatMap((f) => (ler(f).match(/<Switch\b(?:=>|[^>])*>/g) ?? [])
      .filter((tag) => !/\b(id|aria-label|aria-labelledby)=|\{\.\.\./.test(tag)).map((tag) => `${f}: ${tag.slice(0, 60)}`));
    expect(semNome).toEqual([]);
  });

  it('achado 29: jspdf so entra sob demanda', () => {
    expect(fontes('src').filter((f) => /^import (?!type)[^;]*from ['"]jspdf/m.test(ler(f)))).toEqual([]);
  });

  it('achado 31: as edges de IA nao recebem a chave publica no lugar do usuario', () => {
    for (const f of ['src/components/ai/AICallAnalysis.tsx', 'src/components/calls/live-transcription/useLiveTranscription.ts']) {
      expect(ler(f)).not.toMatch(/Bearer \$\{[^}]*PUBLISHABLE/);
    }
  });

  it('achados 33 e 38: barra de chamada quebra linha e a analise ao vivo cabe na tela', () => {
    expect(ler('src/components/calls/ActiveCallBar.tsx')).toContain('flex flex-wrap items-center justify-end gap-2');
    expect(ler('src/components/ai/LiveCallAnalysis.tsx')).toContain("'w-[420px] max-w-[calc(100vw-2rem)]'");
  });
});
