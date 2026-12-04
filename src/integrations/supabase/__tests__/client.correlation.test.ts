import { describe, it, expect, vi, beforeEach } from 'vitest';

const createClientSpy = vi.fn();

vi.mock('@supabase/supabase-js', () => ({
  createClient: (...args: unknown[]) => createClientSpy(...args),
}));

describe('client Supabase: correlacao nas chamadas de edge', () => {
  let invoke: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.resetModules();
    invoke = vi.fn().mockResolvedValue({ data: null, error: null });
    createClientSpy.mockReset();
    createClientSpy.mockReturnValue({ functions: { invoke } });
  });

  async function carregar() {
    const { supabase } = await import('../client');
    const tracing = await import('../../../lib/tracing');
    return { supabase, tracing };
  }

  it('toda invocacao carrega o x-correlation-id da acao corrente', async () => {
    const { supabase, tracing } = await carregar();

    await supabase.functions.invoke('minha-edge', { body: { a: 1 } });

    const id = tracing.getTraceId();
    expect(id).toBeTruthy();
    expect(invoke).toHaveBeenCalledTimes(1);
    const [fn, options] = invoke.mock.calls[0];
    expect(fn).toBe('minha-edge');
    expect(options.headers['x-correlation-id']).toBe(id);
    expect(options.body).toEqual({ a: 1 });
  });

  it('o id muda quando a acao muda', async () => {
    const { supabase, tracing } = await carregar();

    await supabase.functions.invoke('a');
    tracing.endTrace();
    await supabase.functions.invoke('b');

    const primeiro = invoke.mock.calls[0][1].headers['x-correlation-id'];
    const segundo = invoke.mock.calls[1][1].headers['x-correlation-id'];
    expect(primeiro).not.toBe(segundo);
  });

  it('header explicito do chamador tem precedencia', async () => {
    const { supabase } = await carregar();

    await supabase.functions.invoke('c', { headers: { 'x-correlation-id': 'do-chamador' } });

    expect(invoke.mock.calls[0][1].headers['x-correlation-id']).toBe('do-chamador');
  });
});
