import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useWebhookConfig } from '../useWebhookConfig';

const mocks = vi.hoisted(() => ({
  loadWebhookUrl: vi.fn(() => 'https://a.example.com/hook'),
  saveWebhookUrl: vi.fn(),
  loadWebhookSecret: vi.fn(() => 'segredo-antigo'),
  saveWebhookSecret: vi.fn(),
  loadWebhookMaxAttempts: vi.fn(() => 3),
  saveWebhookMaxAttempts: vi.fn(),
  loadWebhookBaseDelayMs: vi.fn(() => 200),
  saveWebhookBaseDelayMs: vi.fn(),
  loadWebhookMaxDelayMs: vi.fn(() => 2000),
  saveWebhookMaxDelayMs: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock('@/lib/security-alerts-webhook', () => ({
  loadWebhookUrl: mocks.loadWebhookUrl,
  saveWebhookUrl: mocks.saveWebhookUrl,
  loadWebhookSecret: mocks.loadWebhookSecret,
  saveWebhookSecret: mocks.saveWebhookSecret,
  loadWebhookMaxAttempts: mocks.loadWebhookMaxAttempts,
  saveWebhookMaxAttempts: mocks.saveWebhookMaxAttempts,
  loadWebhookBaseDelayMs: mocks.loadWebhookBaseDelayMs,
  saveWebhookBaseDelayMs: mocks.saveWebhookBaseDelayMs,
  loadWebhookMaxDelayMs: mocks.loadWebhookMaxDelayMs,
  saveWebhookMaxDelayMs: mocks.saveWebhookMaxDelayMs,
  WEBHOOK_MAX_ATTEMPTS_MIN: 1,
  WEBHOOK_BASE_DELAY_MIN: 0,
  WEBHOOK_MAX_DELAY_MIN: 0,
}));

vi.mock('@/lib/security-alerts-webhook-validation', () => ({
  validateWebhookConfig: (cfg: Record<string, unknown>) => ({
    errors: cfg.url ? {} : { url: 'Informe a URL' },
    normalizedUrl: String(cfg.url ?? '').trim(),
    normalizedSecret: String(cfg.secret ?? '').trim(),
  }),
  hasBlockingErrors: (v: { errors: Record<string, unknown> }) => Object.keys(v.errors).length > 0,
  summarizeErrors: () => 'URL obrigatoria',
}));

vi.mock('sonner', () => ({ toast: { success: mocks.success, error: mocks.error } }));

describe('useWebhookConfig', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hidrata o estado com o que esta persistido', () => {
    const { result } = renderHook(() => useWebhookConfig());
    expect(result.current.url).toBe('https://a.example.com/hook');
    expect(result.current.secret).toBe('segredo-antigo');
    expect(result.current.maxAttempts).toBe(3);
    expect(result.current.baseDelayMs).toBe(200);
    expect(result.current.maxDelayMs).toBe(2000);
  });

  it('modal fecha por padrao e abre copiando o estado salvo para o rascunho', () => {
    const { result } = renderHook(() => useWebhookConfig());
    expect(result.current.dialogOpen).toBe(false);

    act(() => result.current.openDialog());

    expect(result.current.dialogOpen).toBe(true);
    expect(result.current.urlDraft).toBe('https://a.example.com/hook');
    expect(result.current.secretDraft).toBe('segredo-antigo');
    expect(result.current.maxAttemptsDraft).toBe(3);
    expect(result.current.baseDelayDraft).toBe(200);
    expect(result.current.maxDelayDraft).toBe(2000);
  });

  it('salvar com erro bloqueia, avisa e nao persiste', () => {
    const { result } = renderHook(() => useWebhookConfig());
    act(() => result.current.openDialog());
    act(() => result.current.setUrlDraft(''));

    act(() => result.current.save());

    expect(mocks.saveWebhookUrl).not.toHaveBeenCalled();
    expect(mocks.error).toHaveBeenCalledWith('Corrija os campos: URL obrigatoria');
    expect(result.current.dialogOpen).toBe(true);
  });

  it('salvar valido persiste tudo aparado e confirma', () => {
    const { result } = renderHook(() => useWebhookConfig());
    act(() => result.current.openDialog());
    act(() => result.current.setUrlDraft('  https://b.example.com/hook  '));
    act(() => result.current.setSecretDraft(' novo '));
    act(() => result.current.setMaxAttemptsDraft(5));

    act(() => result.current.save());

    expect(mocks.saveWebhookUrl).toHaveBeenCalledWith('https://b.example.com/hook');
    expect(mocks.saveWebhookSecret).toHaveBeenCalledWith('novo');
    expect(mocks.saveWebhookMaxAttempts).toHaveBeenCalledWith(5);
    expect(mocks.success).toHaveBeenCalledWith('Webhook salvo');
    expect(result.current.dialogOpen).toBe(false);
    expect(result.current.url).toBe('https://b.example.com/hook');
  });

  it('maxDelay e elevado ate baseDelay ao salvar', () => {
    const { result } = renderHook(() => useWebhookConfig());
    act(() => result.current.openDialog());
    act(() => result.current.setBaseDelayDraft(9000));
    act(() => result.current.setMaxDelayDraft(1000));

    act(() => result.current.save());

    expect(mocks.saveWebhookMaxDelayMs).toHaveBeenCalledWith(9000);
    expect(result.current.maxDelayMs).toBe(9000);
  });

  it('remover a URL salva limpa a configuracao', () => {
    const { result } = renderHook(() => useWebhookConfig());
    act(() => result.current.openDialog());
    act(() => result.current.setUrlDraft(''));

    act(() => result.current.save());

    expect(mocks.error).toHaveBeenCalledWith('Corrija os campos: URL obrigatoria');
    expect(mocks.saveWebhookUrl).not.toHaveBeenCalled();
  });
});