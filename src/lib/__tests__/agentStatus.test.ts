import { describe, it, expect } from 'vitest';
import { AGENT_STATUSES, normalizarStatus, estaOcupado, estaDisponivel } from '@/lib/agentStatus';

describe('agentStatus — vocabulario unico (etapa 117)', () => {
  it('aceita exatamente os quatro status canonicos', () => {
    expect(AGENT_STATUSES).toEqual(['available', 'busy', 'away', 'offline']);
  });

  it('normaliza os valores do vocabulario antigo', () => {
    expect(normalizarStatus('online')).toBe('available');
    expect(normalizarStatus('on_call')).toBe('busy');
    expect(normalizarStatus('break')).toBe('away');
  });

  it('desconhecido vira offline, nunca available', () => {
    expect(normalizarStatus('qualquer-coisa')).toBe('offline');
    expect(normalizarStatus(null)).toBe('offline');
    expect(normalizarStatus(undefined)).toBe('offline');
  });

  it('ignora caixa e espacos', () => {
    expect(normalizarStatus('  AVAILABLE ')).toBe('available');
  });

  it('os contadores do painel nao se sobrepoem', () => {
    const valores = ['available', 'busy', 'on_call', 'away', 'break', 'offline'];
    const disponiveis = valores.filter(estaDisponivel);
    const ocupados = valores.filter(estaOcupado);
    const pausa = valores.filter((v) => normalizarStatus(v) === 'away');
    expect(disponiveis).toEqual(['available']);
    expect(ocupados).toEqual(['busy', 'on_call']);
    expect(pausa).toEqual(['away', 'break']);
    expect(disponiveis.length + ocupados.length + pausa.length).toBeLessThanOrEqual(valores.length);
  });
});