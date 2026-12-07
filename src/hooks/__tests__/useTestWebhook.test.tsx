import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useTestWebhook } from '../useTestWebhook';

const mocks = vi.hoisted(() => ({
  send: vi.fn(),
  loading: vi.fn(() => 't-loading'),
  dismiss: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock('@/lib/security-alerts-webhook', () => ({ sendExportWebhook: mocks.send }));
vi.mock('sonner', () => ({
  toast: { loading: mocks.loading, dismiss: mocks.dismiss, success: mocks.success, error: mocks.error },
}));

const validValidation = {
  errors: {},
  normalizedUrl: 'https://hooks.example.com/x',
  normalizedSecret: 'segredo',
};

const baseOptions = {
  validation: validValidation,
  maxAttemptsDraft: 3,
  baseDelayDraft: 200,
  maxDelayDraft: 2000,
};

const okResult = (over: Record<string, unknown> = {}) => ({
  ok: true,
  status: 200,
  signed: true,
  attempts: 1,
  error: null,
  request_id: 'r1',
  response_snippet: '',
  response_headers: {},
  attempts_detail: [],
  ...over,
});

describe('useTestWebhook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.loading.mockReturnValue('t-loading');
  });

  afterEach(() => vi.unstubAllGlobals());

  it('URL invalida barra antes de qualquer envio', async () => {
    const record = vi.fn();
    const { result } = renderHook(() =>
      useTestWebhook({
        ...baseOptions,
        validation: { errors: { url: 'URL invalida' }, normalizedUrl: '', normalizedSecret: '' },
        recordHistory: record,
      }),
    );

    await act(async () => {
      await result.current.testWebhook();
    });

    expect(mocks.send).not.toHaveBeenCalled();
    expect(mocks.error).toHaveBeenCalledWith('URL invalida');
    expect(record).not.toHaveBeenCalled();
  });

  it('URL vazia sem erro mostra o texto padrao de URL', async () => {
    const { result } = renderHook(() =>
      useTestWebhook({
        ...baseOptions,
        validation: { errors: {}, normalizedUrl: '', normalizedSecret: '' },
        recordHistory: vi.fn(),
      }),
    );

    await act(async () => {
      await result.current.testWebhook();
    });

    expect(mocks.error).toHaveBeenCalledWith('Informe uma URL http(s) válida antes de testar');
  });

  it('segredo invalido barra o envio', async () => {
    const { result } = renderHook(() =>
      useTestWebhook({
        ...baseOptions,
        validation: { ...validValidation, errors: { secret: 'curto demais' } },
        recordHistory: vi.fn(),
      }),
    );

    await act(async () => {
      await result.current.testWebhook();
    });

    expect(mocks.send).not.toHaveBeenCalled();
    expect(mocks.error).toHaveBeenCalledWith('Segredo: curto demais');
  });

  it('parametro de retry invalido barra o envio', async () => {
    const { result } = renderHook(() =>
      useTestWebhook({
        ...baseOptions,
        validation: { ...validValidation, errors: { maxAttempts: 'precisa ser >= 1' } },
        recordHistory: vi.fn(),
      }),
    );

    await act(async () => {
      await result.current.testWebhook();
    });

    expect(mocks.send).not.toHaveBeenCalled();
    expect(mocks.error).toHaveBeenCalledWith('Corrija os parâmetros de retry antes de testar.');
  });

  it('envio OK avisa HTTP, HMAC e latencia e grava no historico', async () => {
    mocks.send.mockResolvedValue(okResult());
    const record = vi.fn();
    const { result } = renderHook(() => useTestWebhook({ ...baseOptions, recordHistory: record }));

    await act(async () => {
      await result.current.testWebhook();
    });

    expect(mocks.send).toHaveBeenCalledWith(
      'https://hooks.example.com/x',
      expect.objectContaining({
        event: 'security_alerts.export',
        format: 'csv',
        count: 0,
        scope: 'all',
      }),
      { secret: 'segredo', maxAttempts: 3, baseDelayMs: 200, maxDelayMs: 2000 },
    );
    expect(mocks.success).toHaveBeenCalledWith(expect.stringMatching(/^Webhook OK \(HTTP 200\).*assinado \(HMAC\).*ms$/));
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ url: 'https://hooks.example.com/x', ok: true, kind: 'test', status: 200 }),
    );
    expect(result.current.isTesting).toBe(false);
  });

  it('maxDelay nunca fica abaixo do baseDelay', async () => {
    mocks.send.mockResolvedValue(okResult());
    const { result } = renderHook(() =>
      useTestWebhook({
        ...baseOptions,
        baseDelayDraft: 5000,
        maxDelayDraft: 1000,
        recordHistory: vi.fn(),
      }),
    );

    await act(async () => {
      await result.current.testWebhook();
    });

    expect(mocks.send.mock.calls[0][2]).toMatchObject({ baseDelayMs: 5000, maxDelayMs: 5000 });
  });

  it('envio sem segredo nao envia o campo secret', async () => {
    mocks.send.mockResolvedValue(okResult({ signed: false }));
    const { result } = renderHook(() =>
      useTestWebhook({
        ...baseOptions,
        validation: { ...validValidation, normalizedSecret: '' },
        recordHistory: vi.fn(),
      }),
    );

    await act(async () => {
      await result.current.testWebhook();
    });

    expect(mocks.send.mock.calls[0][2].secret).toBeUndefined();
    expect(mocks.success).toHaveBeenCalledWith(expect.stringMatching(/^Webhook OK \(HTTP 200\).*ms$/));
  });

  it('envio com retry informa as tentativas', async () => {
    mocks.send.mockResolvedValue(okResult({ attempts: 3 }));
    const { result } = renderHook(() => useTestWebhook({ ...baseOptions, recordHistory: vi.fn() }));

    await act(async () => {
      await result.current.testWebhook();
    });

    expect(mocks.success).toHaveBeenCalledWith(expect.stringContaining('3 tentativas'));
  });

  it('falha sem status mostra o erro devolvido', async () => {
    mocks.send.mockResolvedValue(okResult({ ok: false, status: 500, error: 'timeout' }));
    const { result } = renderHook(() => useTestWebhook({ ...baseOptions, recordHistory: vi.fn() }));

    await act(async () => {
      await result.current.testWebhook();
    });

    expect(mocks.error).toHaveBeenCalledWith('Webhook falhou: timeout');
    expect(mocks.success).not.toHaveBeenCalled();
  });

  it('falha sem mensagem cai no codigo HTTP', async () => {
    mocks.send.mockResolvedValue(okResult({ ok: false, status: 502, error: null }));
    const { result } = renderHook(() => useTestWebhook({ ...baseOptions, recordHistory: vi.fn() }));

    await act(async () => {
      await result.current.testWebhook();
    });

    expect(mocks.error).toHaveBeenCalledWith('Webhook falhou: HTTP 502');
  });

  it('libera isTesting mesmo se o envio lancar', async () => {
    mocks.send.mockRejectedValue(new Error('rede caiu'));
    const { result } = renderHook(() => useTestWebhook({ ...baseOptions, recordHistory: vi.fn() }));

    await act(async () => {
      await expect(result.current.testWebhook()).rejects.toThrow('rede caiu');
    });

    await waitFor(() => expect(result.current.isTesting).toBe(false));
  });
});