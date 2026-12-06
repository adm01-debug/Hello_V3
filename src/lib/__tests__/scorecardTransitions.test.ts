import { describe, it, expect } from 'vitest';
import {
  canTransitionScorecard,
  ehStatusScorecardValido,
  SCORECARD_STATUSES,
} from '../scorecardTransitions';

describe('maquina de estados de scorecard (etapa 125)', () => {
  it('so aceita os status do CHECK da etapa 108', () => {
    expect(SCORECARD_STATUSES).toEqual(['draft', 'submitted', 'approved']);
    expect(ehStatusScorecardValido('reviewed')).toBe(false);
    expect(ehStatusScorecardValido(null)).toBe(false);
  });

  it('aceita draft -> submitted e exige supervisor nas demais', () => {
    expect(canTransitionScorecard('draft', 'submitted')).toEqual({ ok: true, exigeSupervisor: false });
    expect(canTransitionScorecard('submitted', 'approved')).toEqual({ ok: true, exigeSupervisor: true });
    expect(canTransitionScorecard('approved', 'draft')).toEqual({ ok: true, exigeSupervisor: true });
  });

  it('recusa status fora do vocabulario e devolve o motivo', () => {
    expect(canTransitionScorecard('draft', 'reviewed')).toMatchObject({ ok: false });
    expect(canTransitionScorecard('xpto', 'approved').motivo).toContain('desconhecido');
  });

  it('deixa passar atualizacao que nao muda o status', () => {
    expect(canTransitionScorecard('approved', 'approved')).toEqual({ ok: true, exigeSupervisor: false });
  });
});