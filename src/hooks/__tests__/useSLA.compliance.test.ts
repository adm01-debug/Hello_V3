// Etapa 112 (A-039): adiar ou fechar a conversa atrasada nao pode "subir" a
// conformidade. A conta passa a considerar so o que tinha prazo e ja venceu.
import { describe, it, expect } from 'vitest';
import { venceuPrazo, type SlaComplianceRow } from '../useSLA';

const AGORA = new Date('2026-12-04T12:00:00Z').getTime();

function conversa(over: Partial<SlaComplianceRow>): SlaComplianceRow {
  return {
    id: 'c1',
    status: 'open',
    channel: 'whatsapp',
    created_at: '2026-12-01T10:00:00Z',
    sla_breached: false,
    sla_resolution_due_at: '2026-12-03T10:00:00Z',
    ...over,
  };
}

describe('venceuPrazo (etapa 112)', () => {
  it('prazo no passado venceu', () => {
    expect(venceuPrazo(conversa({}), AGORA)).toBe(true);
  });

  it('prazo no futuro nao venceu', () => {
    expect(venceuPrazo(conversa({ sla_resolution_due_at: '2026-12-10T10:00:00Z' }), AGORA)).toBe(false);
  });

  it('sem prazo e sem prazo aplicavel: nao entra na conta', () => {
    expect(venceuPrazo(conversa({ sla_resolution_due_at: null }), AGORA)).toBe(false);
  });
});
