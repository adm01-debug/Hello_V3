import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactElement } from 'react';

/**
 * E527: exclusoes que ainda apagavam com um toque. Cada caso clica no botao,
 * cancela (nada e chamado) e so depois confirma (chamada unica).
 */

const spies = vi.hoisted(() => ({
  trunk: vi.fn(),
  syncClear: vi.fn(),
  member: vi.fn(),
  preset: vi.fn(),
  queue: vi.fn(),
  history: vi.fn(),
  photo: vi.fn(async () => false),
  voice: vi.fn(),
  revoke: vi.fn(async () => undefined),
  revokeAll: vi.fn(async () => undefined),
  role: vi.fn(),
  dialer: vi.fn(),
  flowUpdate: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() }),
}));
vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: () => undefined }));

vi.mock('@/hooks/useVoipTrunks', () => ({
  useTrunkAssignments: () => ({
    data: [{ id: 'as-1', agent_id: 'ag-1', trunk_id: 't-1', is_primary: false }],
    isLoading: false,
  }),
  useVoipTrunks: () => ({ data: [] }),
  useSaveAssignment: () => ({ mutate: vi.fn(), isPending: false }),
  useDeleteAssignment: () => ({ mutate: spies.trunk, isPending: false }),
}));

vi.mock('@/integrations/supabase/client', () => {
  const fluxo = {
    id: 'f-1', name: 'Fluxo', description: null, is_active: false, created_at: '2026-12-01T00:00:00Z',
    flow_data: {
      nodes: [
        { id: 'n1', type: 'greeting', label: 'Saudar', config: {} },
        { id: 'n2', type: 'queue', label: 'Fila', config: {} },
      ],
      edges: [{ id: 'e1', from: 'n1', to: 'n2' }],
    },
  };
  return {
    supabase: {
      from: (tabela: string) => ({
        select: () => ({ order: async () => ({ data: tabela === 'call_flows' ? [fluxo] : [], error: null }) }),
        update: (dados: unknown) => ({
          eq: async () => {
            spies.flowUpdate(dados);
            return { error: null };
          },
        }),
      }),
    },
  };
});

vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'u-1' } }) }));
vi.mock('@/hooks/useSyncHistory', () => ({
  useSyncHistory: () => ({ entries: [{ at: 1, subject: 'Voz', detail: 'x' }], clear: spies.syncClear }),
}));
vi.mock('@/lib/sync-history', () => ({
  filterSyncEntries: (e: unknown[]) => e,
  formatSyncEntry: () => 'entrada',
  listSyncSubjects: () => [],
}));
vi.mock('@/hooks/useProfile', () => ({
  useProfile: () => ({
    profile: { full_name: 'Ana', avatar_url: 'a.png', email: 'ana@promo.test' },
    isLoading: false,
    updateProfile: { mutate: vi.fn(), isPending: false },
  }),
}));
vi.mock('@/hooks/useAvatar', () => ({
  AVATAR_ACCEPT: 'image/*',
  useAvatar: () => ({ signedUrl: null, uploading: false, uploadAvatar: vi.fn(), removeAvatar: spies.photo }),
}));
vi.mock('@/hooks/useVoiceCommand', () => ({
  useVoiceCommand: () => ({
    isListening: false, isProcessing: false, lastCommand: null, startListening: vi.fn(), stopListening: vi.fn(),
  }),
}));
vi.mock('@/hooks/useVoicePreferences', () => ({
  useVoicePreferences: () => ({
    ttsEnabled: false, ttsRate: 1, ttsVoice: '', voices: [],
    history: [{ command: 'abrir fila', at: 1 }],
    toggleTts: vi.fn(), cycleRate: vi.fn(), cycleVoice: vi.fn(), recordCommand: vi.fn(),
    clearHistory: spies.voice,
  }),
}));
vi.mock('@/hooks/useSessionManager', () => ({
  useSessionManager: () => ({
    sessions: [
      {
        id: 's-2', device_info: { browser: 'Firefox', os: 'Linux', device: 'desktop' },
        location: { city: 'Santos', country: 'Brasil' }, ip_address: '192.0.2.1',
        last_activity_at: '2026-12-01T00:00:00Z',
      },
    ],
    currentSessionId: 's-1',
    isLoading: false,
    timeUntilExpiry: null,
    revokeSession: spies.revoke,
    revokeAllOtherSessions: spies.revokeAll,
    sessionDurationHours: 24,
  }),
}));
vi.mock('@/hooks/useReauth', () => ({
  useReauth: () => ({ withReauth: async (_acao: string, fn: () => Promise<void>) => fn() }),
}));
vi.mock('@/hooks/usePredictiveDialer', () => ({
  usePredictiveDialer: () => ({
    campaigns: [{
      id: 'c1', name: 'Campanha', description: null, status: 'active', total_contacts: 1,
      completed_contacts: 0, successful_contacts: 0, created_at: '2026-12-01T00:00:00Z',
    }],
    queue: [{ id: 'q1', name: 'Maria', phone: '+5511999990001', status: 'pending', attempts: 0 }],
    isDialing: false, currentCall: null, isLoading: false,
    fetchCampaigns: vi.fn(), fetchQueue: vi.fn(), startCampaign: vi.fn(), pauseCampaign: vi.fn(),
    completeCall: vi.fn(), deleteCampaign: vi.fn(), removeFromQueue: spies.dialer,
    setPriority: vi.fn(), setActiveCampaign: vi.fn(), endActiveCall: vi.fn(),
  }),
}));
vi.mock('@/hooks/useDNCCompliance', () => ({ useDNCCompliance: () => ({ preDialCheck: vi.fn() }) }));
vi.mock('@/components/dialer/CreateCampaignDialog', () => ({ CreateCampaignDialog: () => null }));
vi.mock('@/components/dialer/DialerControlPanel', () => ({ DialerControlPanel: () => null }));
vi.mock('@/components/dialer/AddContactsDialog', () => ({ AddContactsDialog: () => null }));

vi.mock('@/components/security-alerts/WebhookHistoryEntryRow', () => ({ WebhookHistoryEntryRow: () => null }));

const comQuery = (ui: ReactElement) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {ui}
  </QueryClientProvider>
);

const botao = (nome: string | RegExp) => screen.getByRole('button', { name: nome });
const abrirMenu = (nome: string | RegExp) => {
  const gatilho = botao(nome);
  gatilho.focus();
  fireEvent.keyDown(gatilho, { key: 'Enter' });
};

async function cancelaDepoisConfirma(
  abrir: () => void | Promise<void>,
  titulo: string,
  acao: string,
  spy: ReturnType<typeof vi.fn>,
) {
  await abrir();
  expect(await screen.findByText(titulo)).toBeTruthy();
  fireEvent.click(botao('Cancelar'));
  await waitFor(() => expect(screen.queryByText(titulo)).toBeNull());
  expect(spy).not.toHaveBeenCalled();

  await abrir();
  await screen.findByText(titulo);
  fireEvent.click(botao(acao));
  await waitFor(() => expect(spy).toHaveBeenCalledTimes(1));
}

beforeAll(() => {
  for (const nome of ['hasPointerCapture', 'setPointerCapture', 'releasePointerCapture', 'scrollIntoView']) {
    Object.defineProperty(Element.prototype, nome, { configurable: true, value: () => false });
  }
});

describe('E527: exclusao de um toque passa a pedir confirmacao', () => {
  beforeEach(() => {
    Object.values(spies).forEach((s) => s.mockClear());
    localStorage.clear();
  });

  it('participante do grupo de toque', async () => {
    const { RingGroupCard } = await import('@/components/ringgroups/RingGroupCard');
    render(
      <RingGroupCard
        group={{ id: 'g1', name: 'Vendas', strategy: 'ring_all', is_active: true, ring_timeout_seconds: 20 } as never}
        members={[{ id: 'm1', group_id: 'g1', agent_id: 'ag-1', position: 0, is_active: true } as never]}
        agents={[{ id: 'ag-1', name: 'Ana', extension: '100' } as never]}
        forwardLabel={null}
        canManage
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onToggleActive={vi.fn()}
        onAddMember={vi.fn()}
        onUpdateMember={vi.fn()}
        onRemoveMember={spies.member}
      />,
    );
    await cancelaDepoisConfirma(() => { fireEvent.click(botao('Remover participante')); }, 'Remover participante?', 'Remover', spies.member);
  });

  it.each([
    ['uma sessao', () => botao('Encerrar sessão'), 'Encerrar esta sessão?', 'Encerrar sessão', spies.revoke],
    ['todas as sessoes', () => botao(/Encerrar Todas/), 'Encerrar todas as outras sessões?', 'Encerrar todas', spies.revokeAll],
  ] as const)('encerrar %s', async (_n, gatilho, titulo, acao, spy) => {
    const { default: Tela } = await import('@/pages/SessionManagement');
    render(comQuery(<Tela />));
    await cancelaDepoisConfirma(() => { fireEvent.click(gatilho()); }, titulo, acao, spy);
  });

  it('papel do usuario', async () => {
    const { RolesTable } = await import('@/pages/roles/RolesTable');
    render(
      <RolesTable
        roles={[{ id: 'r1', role: 'agent', user_name: 'Ana', is_active: true } as never]}
        onToggle={vi.fn()}
        onRemove={spies.role}
      />,
    );
    await cancelaDepoisConfirma(() => { fireEvent.click(botao('Excluir este papel')); }, 'Excluir este papel?', 'Excluir', spies.role);
  });

  it('contato da fila do discador', async () => {
    const { PredictiveDialerPanel } = await import('@/components/dialer/PredictiveDialerPanel');
    render(<PredictiveDialerPanel />);
    fireEvent.click(screen.getByText('Campanha'));
    await cancelaDepoisConfirma(
      async () => {
        abrirMenu('Mais opções da campanha');
        fireEvent.click(await screen.findByRole('menuitem', { name: 'Remover' }));
      },
      'Remover o contato da fila?', 'Remover', spies.dialer,
    );
    expect(spies.dialer).toHaveBeenCalledWith('q1');
  });

  it.each([
    ['bloco', 'Excluir este bloco', 'Excluir este bloco?'],
    ['conexao', 'Excluir esta conexão', 'Excluir esta conexão?'],
  ])('%s do desenho de fluxo', async (_n, rotulo, titulo) => {
    const { default: Tela } = await import('@/pages/CallFlowDesigner');
    render(comQuery(<Tela />));
    fireEvent.click(await screen.findByText('Fluxo'));
    await screen.findAllByRole('button', { name: rotulo });
    await cancelaDepoisConfirma(
      () => { fireEvent.click(screen.getAllByRole('button', { name: rotulo })[0]); },
      titulo, 'Excluir', spies.flowUpdate,
    );
  });

  it('atribuicao de ramal ao tronco', async () => {
    const { TrunkAssignmentsTab } = await import('@/components/admin/voip/TrunkAssignmentsTab');
    render(comQuery(<TrunkAssignmentsTab />));
    await cancelaDepoisConfirma(() => { fireEvent.click(botao('Remover a atribuição deste ramal')); }, 'Remover a atribuição deste ramal?', 'Remover', spies.trunk);
    expect(spies.trunk).toHaveBeenCalledWith('as-1');
  });

  it('perfil de som salvo', async () => {
    const config = {
      warningFrequency: 1, warningPattern: 'single', warningVolume: 0.1,
      criticalFrequency: 2, criticalPattern: 'urgent', criticalVolume: 0.2,
    };
    localStorage.setItem('supervisor-sound-profiles', JSON.stringify([{ id: 'custom-1', name: 'Meu', config }]));
    const guardados = () => JSON.parse(localStorage.getItem('supervisor-sound-profiles') ?? '[]') as unknown[];
    const { SoundProfileManager } = await import('@/components/supervisor/SoundProfileManager');
    render(<SoundProfileManager currentConfig={config as never} onApplyProfile={vi.fn()} />);
    fireEvent.click(botao('Escolher o perfil de som'));
    fireEvent.click(botao('Excluir o perfil Meu'));
    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByText('Excluir o perfil Meu?')).toBeNull());
    expect(guardados()).toHaveLength(1);
    fireEvent.click(botao('Excluir o perfil Meu'));
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir' }));
    await waitFor(() => expect(guardados()).toHaveLength(0));
  });

  it('preset de filtro dos alertas de seguranca', async () => {
    const { PresetsMenu } = await import('@/components/security-alerts/PresetsMenu');
    const preset = { id: 'p1', name: 'Graves', source: 'all', q: '' };
    render(
      <PresetsMenu presets={[preset as never]} allSourcesToken="all" onApply={vi.fn()} onRemove={spies.preset} onSave={vi.fn()} />,
    );
    await cancelaDepoisConfirma(
      async () => {
        abrirMenu(/Presets/);
        fireEvent.click(await screen.findByRole('button', { name: 'Remover este preset' }));
      },
      'Remover este preset?', 'Remover', spies.preset,
    );
    expect(spies.preset).toHaveBeenCalledWith(preset);
  });

  it.each([
    ['fila de reenvio', /Limpar fila/, 'Limpar a fila de reenvio?', 'Limpar fila', 'queue'],
    ['historico', /^Limpar$/, 'Limpar o histórico do webhook?', 'Limpar histórico', 'history'],
  ] as const)('webhook: %s', async (_n, gatilho, titulo, acao, chave) => {
    const { WebhookConfigDialog } = await import('@/components/security-alerts/WebhookConfigDialog');
    render(
      <WebhookConfigDialog
        open onOpenChange={vi.fn()} webhookUrl="" webhookSecret="" webhookDraft="" setWebhookDraft={vi.fn()}
        webhookSecretDraft="" setWebhookSecretDraft={vi.fn()} webhookMaxAttemptsDraft={3}
        setWebhookMaxAttemptsDraft={vi.fn()} webhookBaseDelayDraft={1000} setWebhookBaseDelayDraft={vi.fn()}
        webhookMaxDelayDraft={5000} setWebhookMaxDelayDraft={vi.fn()}
        webhookValidation={{ errors: {}, warnings: {}, normalizedUrl: '' } as never}
        webhookHistory={[{ id: 'h1' } as never]}
        webhookPendingCount={2} isTestingWebhook={false} isFlushingQueue={false}
        onSave={vi.fn()} onTest={vi.fn()} onFlushQueue={vi.fn()}
        onClearQueue={spies.queue} onClearHistory={spies.history}
      />,
    );
    await cancelaDepoisConfirmaNoDialogo(gatilho, titulo, acao, spies[chave]);
  });

  async function cancelaDepoisConfirmaNoDialogo(gatilho: RegExp, titulo: string, acao: string, spy: ReturnType<typeof vi.fn>) {
    fireEvent.click(botao(gatilho));
    expect(await screen.findByText(titulo)).toBeTruthy();
    const alerta = () => within(screen.getByRole('alertdialog'));
    fireEvent.click(alerta().getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByText(titulo)).toBeNull());
    expect(spy).not.toHaveBeenCalled();
    fireEvent.click(botao(gatilho));
    await screen.findByText(titulo);
    fireEvent.click(alerta().getByRole('button', { name: acao }));
    await waitFor(() => expect(spy).toHaveBeenCalledTimes(1));
  }

  it('foto de perfil', async () => {
    const { ProfileSettings } = await import('@/components/settings/ProfileSettings');
    render(<ProfileSettings />);
    await cancelaDepoisConfirma(() => { fireEvent.click(botao('Remover')); }, 'Remover a foto de perfil?', 'Remover', spies.photo);
  });

  it('historico de sincronizacoes', async () => {
    const { SyncHistoryPanel } = await import('@/components/dialer/phone/SyncHistoryPanel');
    render(<SyncHistoryPanel />);
    await cancelaDepoisConfirma(
      () => { fireEvent.click(botao('Limpar histórico de sincronizações')); },
      'Limpar o histórico de sincronizações?', 'Limpar histórico', spies.syncClear,
    );
  });

  it('historico do assistente de voz', async () => {
    const { VoiceAssistantDialog } = await import('@/components/voice/VoiceAssistantDialog');
    render(<VoiceAssistantDialog open onOpenChange={vi.fn()} onIntent={vi.fn()} />);
    await cancelaDepoisConfirma(
      async () => { fireEvent.click(await screen.findByRole('button', { name: 'Limpar histórico de comandos' })); },
      'Apagar o histórico?', 'Apagar', spies.voice,
    );
  });
});
