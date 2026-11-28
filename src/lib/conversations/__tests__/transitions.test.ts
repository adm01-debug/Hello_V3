import { describe, it, expect } from 'vitest';
import { canTransition, ehStatusValido, CONVERSATION_STATUSES } from '../transitions';

describe('maquina de estados de conversa (etapa 124)', () => {
  it('so aceita os estados que existem no produto', () => {
    expect(CONVERSATION_STATUSES).toEqual(['open', 'pending', 'snoozed', 'closed', 'resolved']);
    expect(ehStatusValido('open')).toBe(true);
    expect(ehStatusValido('arquivada')).toBe(false);
    expect(ehStatusValido(null)).toBe(false);
  });

  it('permite as transicoes de produto a partir de open', () => {
    for (const destino of ['pending', 'snoozed', 'closed', 'resolved']) {
      expect(canTransition('open', destino)).toEqual({ ok: true });
    }
  });

  it('nao deixa uma conversa resolvida virar qualquer estado', () => {
    expect(canTransition('resolved', 'pending').ok).toBe(false);
    expect(canTransition('closed', 'snoozed').ok).toBe(false);
    expect(canTransition('open', 'arquivada').ok).toBe(false);
  });

  it('reabrir exige motivo', () => {
    expect(canTransition('closed', 'open', '')).toMatchObject({ ok: false });
    expect(canTransition('closed', 'open', '   ')).toMatchObject({ ok: false });
    expect(canTransition('resolved', 'open')).toMatchObject({ ok: false });
    expect(canTransition('closed', 'open', 'cliente voltou')).toEqual({ ok: true });
  });

  it('deixa passar atualizacao que nao muda o status', () => {
    expect(canTransition('open', 'open')).toEqual({ ok: true });
  });
});
