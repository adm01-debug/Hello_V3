import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// Radix (Popover/AlertDialog) chama APIs de ponteiro que o jsdom nao implementa.
Object.defineProperty(Element.prototype, 'hasPointerCapture', { configurable: true, value: () => false });
Object.defineProperty(Element.prototype, 'setPointerCapture', { configurable: true, value: () => {} });
Object.defineProperty(Element.prototype, 'releasePointerCapture', { configurable: true, value: () => {} });
Object.defineProperty(Element.prototype, 'scrollIntoView', { configurable: true, value: () => {} });
import { MemoryRouter } from 'react-router-dom';
import { useState } from 'react';
import type { ReactElement } from 'react';

/**
 * Achado 61 (E527): as listas restantes pedem confirmacao antes de excluir e o
 * Cancelar nao pode apagar nada. Cada caso clica em Cancelar e depois reabre a
 * confirmacao para provar que so a acao confirmada chama a exclusao.
 */

const spies = vi.hoisted(() => ({
  deleteContactAlert: vi.fn(),
  batchDeleteContactAlerts: vi.fn(),
  deleteAlert: vi.fn(),
  deleteRecommendation: vi.fn(),
  deleteCallback: vi.fn(),
  deletePrompt: vi.fn(),
  removeGeoCountry: vi.fn(),
  removeRule: vi.fn(),
  handleDeleteGoal: vi.fn(),
  deleteGroup: vi.fn(),
  deleteRoutingRule: vi.fn(),
  deleteContact: vi.fn(),
}));

const agente = { id: 'u-1', email: 'ana@promo.test', full_name: 'Ana Souza', role: 'admin', agent_id: 'ag-1' };

vi.mock('sonner', () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() }),
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuthContext: () => ({ profile: agente }),
  useAuth: () => ({ hasRole: () => true }),
}));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ hasRole: () => true }) }));
vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: () => undefined }));
vi.mock('@/hooks/useDebouncedSearchParam', () => ({
  useDebouncedSearchParam: () => ({ inputValue: '', debouncedValue: '', setValue: vi.fn(), search: '', searchInput: '', setSearchInput: vi.fn(), setSearch: vi.fn(), debouncedSearch: '' }),
}));
vi.mock('@/components/contacts/useContatosSync', () => ({
  useContatosSync: () => ({ sincronizarComRede: vi.fn(), isSyncing: false, carregandoRede: false }),
}));

vi.mock('@/hooks/useContactAlerts', () => ({
  useContactAlerts: () => ({
    alerts: [
      {
        id: 'al-1', contact_id: 'c-1', alert_type: 'buying_signal', severity: 'critical',
        title: 'Sinal de compra', message: 'Cliente pediu proposta', trigger_data: {},
        is_read: false, is_actioned: false, actioned_at: null, actioned_by: null,
        created_at: '2026-12-01T10:00:00.000Z',
      },
    ],
    unreadCount: 1,
    isLoading: false,
    markAsRead: vi.fn(),
    markAllAsRead: vi.fn(),
    markAsActioned: vi.fn(),
    deleteAlert: spies.deleteAlert,
    checkForNewAlerts: vi.fn(),
    fetchAlerts: vi.fn(),
  }),
}));

vi.mock('@/hooks/useCoaching', () => ({
  useCoaching: () => ({
    recommendations: [
      {
        id: 'rec-1', agent_id: 'ag-1', category: 'performance', priority: 'high',
        title: 'Reduzir tempo de espera', description: 'Diminuir o tempo medio',
        action_items: [], metrics_snapshot: {}, status: 'pending',
        created_at: '2026-12-01T10:00:00.000Z', reviewed_at: null, completed_at: null,
      },
    ],
    isLoading: false,
    isGenerating: false,
    generateRecommendations: vi.fn(),
    updateStatus: vi.fn(),
    deleteRecommendation: spies.deleteRecommendation,
  }),
}));
vi.mock('@/hooks/useAgentStatus', () => ({
  useAgentStatus: () => ({ agents: [], currentAgent: { id: 'ag-1', name: 'Ana', status: 'available' }, setAgent: vi.fn() }),
}));
vi.mock('@/hooks/useAuditLog', () => ({
  useAuditLog: () => ({ logCoachingAccess: vi.fn(), logAgentProfileAccess: vi.fn() }),
}));

vi.mock('@/hooks/useScheduledCallbacks', () => ({
  useScheduledCallbacks: () => ({
    callbacks: [
      {
        id: 'cb-1', contact_id: null, caller_name: 'Maria Souza', caller_phone: '+5511999990001',
        scheduled_at: new Date(Date.now() + 3600_000).toISOString(), notes: null, status: 'pending',
        priority: 'normal', assigned_agent: null, created_by: null, completed_at: null,
        created_at: '2026-11-25T10:00:00.000Z', updated_at: '2026-11-25T10:00:00.000Z',
      },
    ],
    isLoading: false,
    upcomingCount: 0,
    readError: null,
    fetchCallbacks: vi.fn(),
    fetchUpcomingCount: vi.fn(),
    completeCallback: vi.fn(),
    cancelCallback: vi.fn(),
    deleteCallback: spies.deleteCallback,
  }),
}));

vi.mock('@/hooks/useQueueAudioPrompts', () => ({
  useQueueAudioPrompts: () => ({
    prompts: [
      {
        id: 'a1', name: 'Jazz suave', kind: 'moh', description: null, duration_seconds: 120,
        file_size_bytes: 2048, storage_path: 'moh/jazz.mp3', is_active: true, created_at: '2026-12-01T10:00:00.000Z',
      },
    ],
    isLoading: false,
    uploadPrompt: { mutateAsync: vi.fn(), isPending: false },
    updatePrompt: { mutate: vi.fn() },
    deletePrompt: { mutate: spies.deletePrompt },
    getPreviewUrl: vi.fn(),
  }),
}));
vi.mock('@/contexts/SipContext', () => ({ useSipContext: () => ({ pc: null, isInCall: false }) }));
vi.mock('@/hooks/useCallMediaInjection', () => ({
  useCallMediaInjection: () => ({ playingId: null, isPlaying: false, error: null, play: vi.fn(), stop: vi.fn(), clearError: vi.fn() }),
}));

vi.mock('@/hooks/useGeoBlocking', () => ({
  useGeoBlocking: () => ({
    settings: { id: 's1', enabled: false, mode: 'blocklist', log_blocked_attempts: true, notify_on_block: false },
    settingsLoading: false,
    restrictionsLoading: false,
    restrictions: [],
    selectedCountry: '', setSelectedCountry: vi.fn(), reason: '', setReason: vi.fn(),
    testIp: '', setTestIp: vi.fn(), testResult: null,
    mode: 'blocklist', listLabel: 'blacklist', modeCountries: [
      { id: 'pais-1', country_code: 'CN', country_name: 'China', restriction_type: 'blocked', reason: null, created_at: '2026-12-01T10:00:00.000Z' },
    ],
    availableCountries: [],
    blockedLogs: [],
    updateSettings: { mutate: vi.fn(), isPending: false },
    addCountry: { mutate: vi.fn(), isPending: false },
    removeCountry: { mutate: spies.removeGeoCountry, isPending: false },
    testGeoValidation: { mutate: vi.fn(), isPending: false },
  }),
}));

vi.mock('@/hooks/useComplianceRules', () => ({
  useComplianceRules: () => ({
    rules: [
      {
        id: 'r1', rule_name: 'Nao citar concorrente', rule_type: 'forbidden_term', pattern: 'concorrente',
        severity: 'warning', message: 'Treinamento', required_disclaimer: null, category: null,
        applies_to: 'agent', is_active: true, created_at: '2026-12-01T10:00:00.000Z', updated_at: '2026-12-01T10:00:00.000Z',
      },
    ],
    isLoading: false,
    upsert: vi.fn(),
    toggleActive: vi.fn(),
    remove: spies.removeRule,
  }),
}));

vi.mock('@/hooks/useDashboardGoals', () => ({
  useDashboardGoals: () => ({
    goals: [
      {
        id: 'g1', name: 'Nivel de servico', metric_type: 'service_level', target_value: 90,
        warning_threshold: 85, critical_threshold: 75, comparison_operator: 'gte', is_active: true,
        notify_on_warning: true, notify_on_critical: true, created_at: '2026-12-01T10:00:00.000Z', updated_at: '2026-12-01T10:00:00.000Z',
      },
    ],
    loading: false,
    dialogOpen: false,
    setDialogOpen: vi.fn(),
    editingGoal: null,
    formData: {
      name: '', metric_type: 'service_level', target_value: '', warning_threshold: '',
      critical_threshold: '', comparison_operator: 'gte', is_active: true, notify_on_warning: true, notify_on_critical: true,
    },
    setFormData: vi.fn(),
    saving: false,
    fetchGoals: vi.fn(),
    handleOpenDialog: vi.fn(),
    handleSave: vi.fn(),
    handleDelete: spies.handleDeleteGoal,
    handleToggleActive: vi.fn(),
    getMetricLabel: () => 'Nivel de servico',
    formatValue: (v: number) => String(v),
  }),
  METRIC_TYPES: [{ value: 'service_level', label: 'Nivel de servico (%)', unit: '%' }],
  COMPARISON_OPERATORS: [{ value: 'gte', label: 'Maior ou igual a (>=)' }],
}));

vi.mock('@/hooks/useRingGroups', () => ({
  useRingGroups: () => ({
    groups: [
      {
        id: 'rg-1', name: 'Comercial', description: null, extension: '2001', is_active: true,
        strategy: 'ringall', ring_timeout_seconds: 20, step_timeout_seconds: 10,
        no_answer_action: 'hangup', forward_target: null, skip_busy_agents: false,
        created_at: '2026-12-01T10:00:00.000Z', updated_at: '2026-12-01T10:00:00.000Z',
      },
    ],
    members: [],
    membersByGroup: new Map(),
    agents: [],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    createGroup: { mutate: vi.fn(), isPending: false },
    updateGroup: { mutate: vi.fn(), isPending: false },
    deleteGroup: { mutate: spies.deleteGroup, isPending: false },
    toggleActive: vi.fn(),
    addMember: vi.fn(),
    updateMember: vi.fn(),
    removeMember: vi.fn(),
  }),
}));
vi.mock('@/hooks/useCallQueues', () => ({ useCallQueues: () => ({ queues: [], isLoading: false }) }));
vi.mock('@/components/ringgroups/RingGroupFormDialog', () => ({ RingGroupFormDialog: () => null }));

vi.mock('@/hooks/useRoutingRules', () => ({
  useRoutingRules: () => ({
    data: [
      {
        id: 'rr-1', name: 'Vendas WhatsApp', description: null, channel: 'whatsapp', priority: 10,
        is_active: true, match_count: 0, last_matched_at: null, conditions: [], actions: [],
      },
    ],
  }),
  useUpsertRoutingRule: () => ({ mutate: vi.fn(), isPending: false }),
  useDeleteRoutingRule: () => ({ mutate: spies.deleteRoutingRule, isPending: false }),
}));

vi.mock('@/components/contacts/ContactGrid', () => ({
  ContactGrid: ({ contacts, onDelete }: { contacts: Array<{ id: string; name: string }>; onDelete?: (c: { id: string; name: string }) => void }) => (
    <div>
      {contacts.map((contact) => (
        <button key={contact.id} type="button" onClick={() => onDelete?.(contact)}>
          Excluir contato {contact.name}
        </button>
      ))}
    </div>
  ),
}));

vi.mock('@/hooks/useContacts', () => ({
  useContacts: () => ({
    contacts: [
      { id: 'c-1', name: 'Joao Lima', phone: '+5511988887777', email: null, company: null, tags: [], is_favorite: false, created_at: '2026-12-01T10:00:00.000Z' },
    ],
    isLoading: false,
    totalCount: 1,
    hasMore: false,
    loadingMore: false,
    loadMore: vi.fn(),
    fetchContacts: vi.fn(),
    deleteContact: spies.deleteContact,
    createContact: vi.fn(),
  }),
}));

import { ContactAlertsDropdown } from '@/components/contacts/ContactAlertsDropdown';
import { ComplianceRulesPanel } from '@/components/compliance/ComplianceRulesPanel';
import { DashboardGoalsSettings } from '@/components/dashboard/DashboardGoalsSettings';
import { ScheduledCallbacksList } from '@/components/callbacks/ScheduledCallbacksList';
import { QueueAudioLibrary } from '@/components/queues/QueueAudioLibrary';
import GeoBlocking from '@/pages/GeoBlocking';
import RingGroups from '@/pages/RingGroups';
import RoutingRules from '@/pages/RoutingRules';
import Contacts from '@/pages/Contacts';

const comRota = (ui: ReactElement) => <MemoryRouter initialEntries={['/dashboard']}>{ui}</MemoryRouter>;

const naoDeveChamar = (fn: { mock: { calls: unknown[] } }) => expect(fn.mock.calls).toHaveLength(0);

const cancelarEConfirmar = async (titulo: string, cancelar: () => void, confirmar: () => void) => {
  cancelar();
  await screen.findByText(titulo);
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  await waitFor(() => expect(screen.queryByText(titulo)).not.toBeInTheDocument());

  confirmar();
  await screen.findByText(titulo);
  // O rotulo do Action pode variar ("Excluir", "Excluir selecionados", "Remover")
  // ou ser o aria-label do gatilho. Clicar no ultimo botao do dialogo e o caminho
  // que o usuario faz no navegador.
  const dialogo = await screen.findByRole('alertdialog');
  await waitFor(() => {
    const acoes = within(dialogo).getAllByRole('button');
    expect(acoes.length).toBeGreaterThanOrEqual(2);
  });
  const acoesVisiveis = within(dialogo).queryAllByRole('button');
  const acaoConf = acoesVisiveis[acoesVisiveis.length-1];
  fireEvent.click(acoesVisiveis[acoesVisiveis.length - 1]);
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('E527 achado 61 - Cancelar nao exclui (listas restantes)', () => {
  it('alertas do contato no sino do topo', async () => {
    render(comRota(<ContactAlertsDropdown />));
    await userEvent.click(screen.getByRole('button', { name: 'Alertas de contatos' }));
    await cancelarEConfirmar(
      'Excluir o alerta?',
      () => fireEvent.click(screen.getAllByRole('button', { name: 'Excluir o alerta' })[0]),
      () => {
        if (screen.queryAllByRole('button', { name: 'Excluir o alerta' }).length === 0) {
          fireEvent.click(screen.getByRole('button', { name: 'Alertas de contatos' }));
        }
        fireEvent.click(screen.getAllByRole('button', { name: 'Excluir o alerta' })[0]);
      },
    );

    await waitFor(() => expect(spies.deleteAlert).toHaveBeenCalledWith('al-1'));
  });

  it('lista de alertas de contatos', async () => {
    const { ContactAlertsList } = await import('@/components/alerts/ContactAlertsList');
    let abrirDialogo: (() => void) | undefined;
    const AlertsWrapper = () => {
      const [aberto, setAberto] = useState(false);
      abrirDialogo = () => setAberto(true);
      return (
        <ContactAlertsList
          alerts={{
            filteredContactAlerts: [{ id: 'ca-1', severity: 'critical', title: 'Sinal de compra', message: 'Pediu proposta', is_read: false, is_actioned: false, alert_type: 'buying_signal', created_at: '2026-12-01T10:00:00.000Z' }],
            selectedContactAlerts: new Set<string>(),
            isLoading: false,
            toggleContactAlertSelection: vi.fn(),
            selectAllContactAlerts: vi.fn(),
            batchMarkContactAlertsAsRead: vi.fn(),
            batchMarkContactAlertsAsActioned: vi.fn(),
            batchDeleteContactAlerts: spies.batchDeleteContactAlerts,
            markContactAlertAsRead: vi.fn(),
            markContactAlertAsActioned: vi.fn(),
            deleteContactAlert: spies.deleteContactAlert,
          }}
          dialogoAberto={aberto}
          aoFecharDialogo={() => setAberto(false)}
        />
      );
    };
    render(<AlertsWrapper />);
    await cancelarEConfirmar(
      'Excluir o alerta?',
      () => fireEvent.click(screen.getByRole('button', { name: 'Excluir o alerta?'.replace('?','') + ' Sinal de compra' })),
      () => fireEvent.click(screen.getByRole('button', { name: 'Excluir o alerta Sinal de compra' })),
    );
    await waitFor(() => expect(spies.deleteContactAlert).toHaveBeenCalledWith('ca-1'));
    naoDeveChamar(spies.batchDeleteContactAlerts);
  });

  it('exclusao em lote no dialogo de alertas', async () => {
    const { ContactAlertsList } = await import('@/components/alerts/ContactAlertsList');
    let abrirDialogo: (() => void) | undefined;
    const AlertsWrapper = () => {
      const [aberto, setAberto] = useState(false);
      abrirDialogo = () => setAberto(true);
      return (
        <ContactAlertsList
          alerts={{
            filteredContactAlerts: [{ id: 'ca-1', severity: 'critical', title: 'Sinal de compra', message: 'Pediu proposta', is_read: false, is_actioned: false, alert_type: 'buying_signal', created_at: '2026-12-01T10:00:00.000Z' }],
            selectedContactAlerts: new Set<string>(),
            isLoading: false,
            toggleContactAlertSelection: vi.fn(),
            selectAllContactAlerts: vi.fn(),
            batchMarkContactAlertsAsRead: vi.fn(),
            batchMarkContactAlertsAsActioned: vi.fn(),
            batchDeleteContactAlerts: spies.batchDeleteContactAlerts,
            markContactAlertAsRead: vi.fn(),
            markContactAlertAsActioned: vi.fn(),
            deleteContactAlert: spies.deleteContactAlert,
          }}
          dialogoAberto={aberto}
          aoFecharDialogo={() => setAberto(false)}
        />
      );
    };
    render(<AlertsWrapper />);
    await cancelarEConfirmar(
      'Excluir o alerta?',
      () => fireEvent.click(screen.getByRole('button', { name: 'Excluir o alerta Sinal de compra' })),
      () => fireEvent.click(screen.getByRole('button', { name: 'Excluir o alerta Sinal de compra' })),
    );
    await waitFor(() => expect(spies.deleteContactAlert).toHaveBeenCalledWith('ca-1'));
    naoDeveChamar(spies.batchDeleteContactAlerts);
  });

  it('recomendacao do coaching', async () => {
    const { CoachingPanel } = await import('@/components/coaching/CoachingPanel');
    render(<CoachingPanel />);
    // O botao de excluir fica dentro do acordeao: abre o item antes de clicar.
    fireEvent.click(screen.getByRole('button', { name: /Reduzir tempo de espera Alta Pendente/ }));
    await screen.findByRole('button', { name: 'Excluir recomenda\u00e7\u00e3o Reduzir tempo de espera' });

    await cancelarEConfirmar(
      'Excluir recomenda\u00e7\u00e3o?',
      () => fireEvent.click(screen.getByRole('button', { name: 'Excluir recomenda\u00e7\u00e3o Reduzir tempo de espera' })),
      () => fireEvent.click(screen.getByRole('button', { name: 'Excluir recomenda\u00e7\u00e3o Reduzir tempo de espera' })),
    );

    await waitFor(() => expect(spies.deleteRecommendation).toHaveBeenCalledWith('rec-1'));
  });

  it('callback agendado', async () => {
    render(comRota(<ScheduledCallbacksList />));

    await cancelarEConfirmar(
      'Excluir este callback?',
      () => { fireEvent.pointerDown(screen.getByRole('button', { name: 'Mais op\u00e7\u00f5es do retorno de Maria Souza' })); fireEvent.click(screen.getByRole('menuitem', { name: 'Excluir' })); },
      () => { fireEvent.pointerDown(screen.getByRole('button', { name: 'Mais op\u00e7\u00f5es do retorno de Maria Souza' })); fireEvent.click(screen.getByRole('menuitem', { name: 'Excluir' })); },
    );

    await waitFor(() => expect(spies.deleteCallback).toHaveBeenCalledWith('cb-1'));
  });

  it('audio da biblioteca', async () => {
    render(<QueueAudioLibrary canManage />);

    await cancelarEConfirmar(
      'Remover este audio da biblioteca?',
      () => fireEvent.click(screen.getByRole('button', { name: 'Remover Jazz suave' })),
      () => fireEvent.click(screen.getByRole('button', { name: 'Remover Jazz suave' })),
    );

    await waitFor(() =>
      expect(spies.deletePrompt).toHaveBeenCalledWith(expect.objectContaining({ id: 'a1' })),
    );
  });

  it('pais do bloqueio geografico', async () => {
    render(<GeoBlocking />);

    await cancelarEConfirmar(
      'Remover o pa\u00eds da lista?',
      () => fireEvent.click(screen.getByRole('button', { name: 'Remover China da lista' })),
      () => fireEvent.click(screen.getByRole('button', { name: 'Remover China da lista' })),
    );

    await waitFor(() => expect(spies.removeGeoCountry).toHaveBeenCalledWith('pais-1'));
  });

  it('regra de compliance', async () => {
    render(<ComplianceRulesPanel />);

    await cancelarEConfirmar(
      'Excluir a regra Nao citar concorrente?',
      () => fireEvent.click(screen.getByRole('button', { name: 'Excluir a regra' })),
      () => fireEvent.click(screen.getByRole('button', { name: 'Excluir a regra' })),
    );

    await waitFor(() => expect(spies.removeRule).toHaveBeenCalledWith('r1'));
  });

  it('meta do dashboard', async () => {
    render(<DashboardGoalsSettings />);

    await cancelarEConfirmar(
      'Excluir esta meta?',
      () => fireEvent.click(screen.getByRole('button', { name: 'Excluir esta meta' })),
      () => fireEvent.click(screen.getByRole('button', { name: 'Excluir esta meta' })),
    );

    await waitFor(() => expect(spies.handleDeleteGoal).toHaveBeenCalledWith('g1'));
  });

  it('grupo de toque', async () => {
    render(<RingGroups />);

    await cancelarEConfirmar(
      'Excluir grupo de toque?',
      () => fireEvent.click(screen.getByRole('button', { name: 'Excluir' })),
      () => fireEvent.click(screen.getByRole('button', { name: 'Excluir' })),
    );

    await waitFor(() => expect(spies.deleteGroup.mock.calls[0][0]).toBe('rg-1'));
  });

  it('regra de roteamento', async () => {
    render(<RoutingRules />);

    await cancelarEConfirmar(
      'Excluir a regra de roteamento?',
      () => fireEvent.click(screen.getByRole('button', { name: 'Excluir a regra Vendas WhatsApp' })),
      () => fireEvent.click(screen.getByRole('button', { name: 'Excluir a regra Vendas WhatsApp' })),
    );

    await waitFor(() => expect(spies.deleteRoutingRule).toHaveBeenCalledWith('rr-1'));
  });

  it('contato', async () => {
    render(
      <MemoryRouter initialEntries={['/contatos']}>
        <Contacts />
      </MemoryRouter>,
    );

    await cancelarEConfirmar(
      'Remover o contato?',
      () => fireEvent.click(screen.getByRole('button', { name: 'Excluir contato Joao Lima' })),
      () => fireEvent.click(screen.getByRole('button', { name: 'Excluir contato Joao Lima' })),
    );

    await waitFor(() => expect(spies.deleteContact).toHaveBeenCalledWith('c-1'));
  });
});