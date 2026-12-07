import { describe, expect, it, vi } from 'vitest';

import { checkDialingGate, isEmergencyNumber, normalizeDialNumber } from '@/lib/dialer/dialing-gate';

const gate = (responses: Record<string, { data?: unknown; error?: unknown }>) => ({
  invoke: vi.fn(async (fn: string) => {
    const r = responses[fn];
    return { data: r?.data ?? null, error: r?.error ?? null };
  }),
});

describe('dialing-gate (etapa 297)', () => {
  it('normaliza o numero para digitos', () => {
    expect(normalizeDialNumber('+55 (11) 98888-7777')).toBe('5511988887777');
    expect(normalizeDialNumber(null as unknown as string)).toBe('');
  });

  it('reconhece os numeros de emergencia', () => {
    for (const n of ['190', '191', '192', '193', '(190)']) {
      expect(isEmergencyNumber(n)).toBe(true);
    }
    expect(isEmergencyNumber('1900')).toBe(false);
    expect(isEmergencyNumber('5511999999999')).toBe(false);
  });

  it('emergencia disca sem consultar nada', async () => {
    const deps = gate({});
    const r = await checkDialingGate('192', deps);
    expect(r).toEqual({ allowed: true, emergency: true, reasons: [] });
    expect(deps.invoke).not.toHaveBeenCalled();
  });

  it('libera quando DNC e horario permitem', async () => {
    const r = await checkDialingGate(
      '5511988887777',
      gate({
        'check-dnc': { data: { blocked: false } },
        'check-calling-hours': { data: { can_call: true } },
      }),
    );
    expect(r.allowed).toBe(true);
    expect(r.reasons).toEqual([]);
  });

  it('bloqueia numero na lista de nao-perturbe', async () => {
    const r = await checkDialingGate(
      '5511988887777',
      gate({
        'check-dnc': { data: { blocked: true } },
        'check-calling-hours': { data: { can_call: true } },
      }),
    );
    expect(r.allowed).toBe(false);
    expect(r.reasons.join(' ')).toContain('não-perturbe');
  });

  it('bloqueia fora do horario legal e mostra o motivo do banco', async () => {
    const r = await checkDialingGate(
      '5511988887777',
      gate({
        'check-dnc': { data: { blocked: false } },
        'check-calling-hours': { data: { can_call: false, reason: 'Fora da janela 09:00-18:00' } },
      }),
    );
    expect(r.allowed).toBe(false);
    expect(r.reasons).toEqual(['Fora da janela 09:00-18:00']);
  });

  it('falha de consulta bloqueia por seguranca', async () => {
    const r = await checkDialingGate(
      '5511988887777',
      gate({
        'check-dnc': { error: new Error('boom') },
        'check-calling-hours': { error: new Error('boom') },
      }),
    );
    expect(r.allowed).toBe(false);
    expect(r.reasons).toHaveLength(2);
  });

  it('excecao na chamada (nao so error retornado) tambem bloqueia', async () => {
    const r = await checkDialingGate('5511988887777', {
      invoke: vi.fn(async () => {
        throw new Error('network');
      }),
    });
    expect(r.allowed).toBe(false);
    expect(r.reasons).toHaveLength(2);
  });

  it('numero vazio nao disca', async () => {
    const r = await checkDialingGate('', gate({}));
    expect(r.allowed).toBe(false);
    expect(r.reasons).toEqual(['Número vazio']);
  });
});
