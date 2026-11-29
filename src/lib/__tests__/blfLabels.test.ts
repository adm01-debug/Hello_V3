import { describe, it, expect } from 'vitest';
import { AGENT_STATUS_LABELS, LAMP_LABELS, rotuloStatusAgente } from '../blf';

describe('vocabulário de status (etapa 276)', () => {
  it('busy tem UM texto, o mesmo do painel de ramais', () => {
    expect(AGENT_STATUS_LABELS.busy).toBe(LAMP_LABELS.talking);
    expect(AGENT_STATUS_LABELS.busy).toBe('Em chamada');
  });

  it('available, away e offline também vêm do dicionário de lâmpadas', () => {
    expect(AGENT_STATUS_LABELS.available).toBe(LAMP_LABELS.available);
    expect(AGENT_STATUS_LABELS.away).toBe(LAMP_LABELS.away);
    expect(AGENT_STATUS_LABELS.offline).toBe(LAMP_LABELS.offline);
  });

  it('não sobrou o rótulo antigo divergente', () => {
    expect(Object.values(AGENT_STATUS_LABELS)).not.toContain('Ocupado');
  });

  it('rotuloStatusAgente traduz e trata ausente/desconhecido', () => {
    expect(rotuloStatusAgente('busy')).toBe('Em chamada');
    expect(rotuloStatusAgente('available')).toBe('Disponível');
    expect(rotuloStatusAgente(null)).toBe('Offline');
    expect(rotuloStatusAgente('on_call')).toBe('On call');
  });
});