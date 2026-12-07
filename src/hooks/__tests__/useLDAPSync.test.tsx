import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useLDAPSync } from '../useLDAPSync';

const mocks = vi.hoisted(() => ({
  invoke: vi.fn(),
  parseEdgeError: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
  logError: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke: mocks.invoke } },
}));
vi.mock('sonner', () => ({ toast: { error: mocks.toastError, success: mocks.toastSuccess } }));
vi.mock('@/lib/edgeError', () => ({ parseEdgeErrorFromContext: mocks.parseEdgeError }));
vi.mock('@/lib/logger', () => ({
  logger: {
    error: mocks.logError,
    warn: vi.fn(),
    info: vi.fn(),
    create: () => ({ error: mocks.logError, warn: vi.fn(), info: vi.fn() }),
  },
}));

const LOG = { id: 'l1', status: 'success', at: '2026-01-01', created: 1, updated: 2, failed: 0 };

/** Responde por acao, na ordem em que a edge a recebe. */
const route = (handlers: Record<string, (body: any) => unknown>) => {
  mocks.invoke.mockImplementation((_fn: string, opts: { body: any }) => {
    const handler = handlers[opts?.body?.action];
    if (!handler) return Promise.resolve({ data: null, error: null });
    return Promise.resolve(handler(opts.body));
  });
};

const bodyOf = (call = 0) => mocks.invoke.mock.calls[call][1].body;

describe('useLDAPSync', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.parseEdgeError.mockResolvedValue({ message: 'erro da edge' });
    route({
      'get-config': () => ({ data: { config: { serverUrl: 'ldap://corp', port: '636', hasPassword: true } }, error: null }),
      'list-logs': () => ({ data: { logs: [LOG] }, error: null }),
    });
  });

  it('comeca carregando e monta com a configuracao padrao', () => {
    const { result } = renderHook(() => useLDAPSync());
    expect(result.current.loading).toBe(true);
    expect(result.current.config.serverUrl).toBe('');
    expect(result.current.config.port).toBe('389');
  });

  it('hidrata a configuracao e o historico da edge', async () => {
    const { result } = renderHook(() => useLDAPSync());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.config.serverUrl).toBe('ldap://corp');
    expect(result.current.config.port).toBe('636');
    expect(result.current.logs).toEqual([LOG]);
    expect(bodyOf(0)).toEqual({ action: 'get-config' });
  });

  it('nunca expoe a senha guardada no Vault', async () => {
    const { result } = renderHook(() => useLDAPSync());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.config.bindPassword).toBe('');
  });

  it('falha ao carregar avisa pelo toast e sai do loading', async () => {
    route({ 'get-config': () => ({ data: null, error: { message: 'boom' } }) });
    const { result } = renderHook(() => useLDAPSync());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(mocks.toastError).toHaveBeenCalledWith('erro da edge');
  });

  it('falha no historico nao impede a configuracao de aparecer', async () => {
    mocks.invoke.mockImplementation((_fn: string, opts: { body: any }) =>
      Promise.resolve(opts?.body?.action === 'list-logs'
        ? { data: null, error: { message: 'x' } }
        : { data: { config: { serverUrl: 'ldap://corp' } }, error: null }));
    const { result } = renderHook(() => useLDAPSync());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.config.serverUrl).toBe('ldap://corp');
    expect(mocks.logError).toHaveBeenCalledWith('Falha ao carregar histórico LDAP:', expect.anything());
  });

  it('salvar manda a senha uma unica vez e limpa o campo', async () => {
    route({ 'get-config': () => ({ data: { config: {} }, error: null }), 'list-logs': () => ({ data: { logs: [] }, error: null }) });
    const { result } = renderHook(() => useLDAPSync());
    await waitFor(() => expect(result.current.loading).toBe(false));

    act(() => {
      result.current.setConfig(prev => ({ ...prev, serverUrl: 'ldap://novo', bindPassword: 'segredo' }));
    });
    await waitFor(() => expect(result.current.config.serverUrl).toBe('ldap://novo'));

    let ok = false;
    await act(async () => {
      ok = await result.current.save();
    });

    expect(ok).toBe(true);
    const call = mocks.invoke.mock.calls.find(c => c[1]?.body?.action === 'save-config');
    expect(call![1].body.config.password).toBe('segredo');
    expect(result.current.config.bindPassword).toBe('');
    expect(mocks.toastSuccess).toHaveBeenCalledWith('Configuração salva');
  });

  it('salvar sem senha nao envia password', async () => {
    route({ 'get-config': () => ({ data: { config: {} }, error: null }), 'list-logs': () => ({ data: { logs: [] }, error: null }) });
    const { result } = renderHook(() => useLDAPSync());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.save();
    });

    const call = mocks.invoke.mock.calls.find(c => c[1]?.body?.action === 'save-config');
    expect(call![1].body.config.password).toBeUndefined();
  });

  it('falha ao salvar mantem a senha digitada e devolve false', async () => {
    mocks.invoke.mockImplementation((_fn: string, opts: { body: any }) => {
      if (opts?.body?.action === 'save-config') return Promise.resolve({ data: null, error: { message: 'x' } });
      if (opts?.body?.action === 'list-logs') return Promise.resolve({ data: { logs: [] }, error: null });
      return Promise.resolve({ data: { config: {} }, error: null });
    });
    const { result } = renderHook(() => useLDAPSync());
    await waitFor(() => expect(result.current.loading).toBe(false));

    act(() => {
      result.current.setConfig(prev => ({ ...prev, bindPassword: 'segredo' }));
    });

    let ok = true;
    await act(async () => {
      ok = await result.current.save();
    });

    expect(ok).toBe(false);
    expect(result.current.config.bindPassword).toBe('segredo');
    expect(mocks.toastError).toHaveBeenCalledWith('erro da edge');
  });

  it('testar conexao exige servidor e Base DN', async () => {
    route({ 'get-config': () => ({ data: { config: {} }, error: null }), 'list-logs': () => ({ data: { logs: [] }, error: null }) });
    const { result } = renderHook(() => useLDAPSync());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.testConnection();
    });

    expect(mocks.toastError).toHaveBeenCalledWith('Preencha servidor e Base DN');
    expect(mocks.invoke.mock.calls.some(c => c[1]?.body?.action === 'test-connection')).toBe(false);
  });

  it('testar conexao salva antes e reporta latencia e entradas', async () => {
    route({
      'get-config': () => ({ data: { config: { serverUrl: 'ldap://corp', baseDn: 'dc=corp' } }, error: null }),
      'list-logs': () => ({ data: { logs: [] }, error: null }),
      'save-config': () => ({ data: {}, error: null }),
      'test-connection': () => ({ data: { ok: true, latencyMs: 12, entriesVisible: 7 }, error: null }),
    });
    const { result } = renderHook(() => useLDAPSync());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.testConnection();
    });

    const actions = mocks.invoke.mock.calls.map(c => c[1]?.body?.action);
    expect(actions.indexOf('save-config')).toBeLessThan(actions.indexOf('test-connection'));
    expect(mocks.toastSuccess).toHaveBeenCalledWith('Conexão LDAP OK (12ms, 7 entrada(s) visível(is))');
  });

  it('testar conexao recusada pela edge mostra o motivo', async () => {
    route({
      'get-config': () => ({ data: { config: { serverUrl: 'ldap://corp', baseDn: 'dc=corp' } }, error: null }),
      'list-logs': () => ({ data: { logs: [] }, error: null }),
      'save-config': () => ({ data: {}, error: null }),
      'test-connection': () => ({ data: { ok: false }, error: null }),
    });
    const { result } = renderHook(() => useLDAPSync());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.testConnection();
    });

    expect(mocks.toastError).toHaveBeenCalledWith('Falha na conexão: erro desconhecido');
  });

  it('sincronizar exige servidor configurado', async () => {
    route({ 'get-config': () => ({ data: { config: {} }, error: null }), 'list-logs': () => ({ data: { logs: [] }, error: null }) });
    const { result } = renderHook(() => useLDAPSync());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.runSync();
    });

    expect(mocks.toastError).toHaveBeenCalledWith('Configure o servidor LDAP primeiro');
  });

  it('sincronizar resume criados, atualizados e falhas e recarrega o historico', async () => {
    route({
      'get-config': () => ({ data: { config: { serverUrl: 'ldap://corp' } }, error: null }),
      'list-logs': () => ({ data: { logs: [LOG] }, error: null }),
      sync: () => ({ data: { ok: true, synced: 10, created: 4, updated: 5, failed: 1 }, error: null }),
    });
    const { result } = renderHook(() => useLDAPSync());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.runSync();
    });

    expect(mocks.toastSuccess).toHaveBeenCalledWith(
      'Sincronização concluída: 10 contato(s) — 4 criado(s), 5 atualizado(s), 1 falha(s)',
    );
    expect(result.current.lastResult).toMatchObject({ ok: true, synced: 10 });
    expect(mocks.invoke.mock.calls.filter(c => c[1]?.body?.action === 'list-logs')).toHaveLength(2);
  });

  it('sincronizacao recusada pela edge zera o ultimo resultado', async () => {
    route({
      'get-config': () => ({ data: { config: { serverUrl: 'ldap://corp' } }, error: null }),
      'list-logs': () => ({ data: { logs: [] }, error: null }),
      sync: () => ({ data: { ok: false, error: 'bind recusado' }, error: null }),
    });
    const { result } = renderHook(() => useLDAPSync());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.runSync();
    });

    expect(mocks.toastError).toHaveBeenCalledWith('Sincronização falhou: bind recusado');
    expect(result.current.syncing).toBe(false);
  });

  it('reloadLogs expoe a recarga do historico', async () => {
    const { result } = renderHook(() => useLDAPSync());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.reloadLogs();
    });

    expect(mocks.invoke.mock.calls.filter(c => c[1]?.body?.action === 'list-logs')).toHaveLength(2);
  });
});