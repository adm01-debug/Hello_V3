import { describe, expect, it } from 'vitest';
import { reportPeriodBounds, REPORT_PERIOD_LABELS } from '../useDashboardData';

const NOW = new Date(2026, 11, 9, 15, 30, 0);

describe('reportPeriodBounds', () => {
  it('semana comeca na segunda-feira do dia atual', () => {
    const { current } = reportPeriodBounds('week', NOW);
    expect(current.start.getDay()).toBe(1);
    expect(current.start.getHours()).toBe(0);
    expect(current.start.getTime()).toBeLessThanOrEqual(NOW.getTime());
    expect(NOW.getTime() - current.start.getTime()).toBeLessThanOrEqual(7 * 86400000);
  });

  it('mes comeca no dia 1 do mes corrente', () => {
    const { current } = reportPeriodBounds('month', NOW);
    expect(current.start.getDate()).toBe(1);
    expect(current.start.getMonth()).toBe(NOW.getMonth());
    expect(current.end.getTime()).toBe(NOW.getTime());
  });

  it('trimestre comeca em um mes multiplo de 3', () => {
    const { current } = reportPeriodBounds('quarter', NOW);
    expect(current.start.getMonth() % 3).toBe(0);
    expect(current.start.getDate()).toBe(1);
  });

  it('periodo anterior tem a mesma duracao e termina onde o atual comeca', () => {
    for (const period of ['week', 'month', 'quarter'] as const) {
      const { current, previous } = reportPeriodBounds(period, NOW);
      expect(previous.end.getTime()).toBe(current.start.getTime());
      expect(current.end.getTime() - current.start.getTime()).toBe(
        previous.end.getTime() - previous.start.getTime(),
      );
    }
  });

  it('tem rotulo para todo periodo do seletor', () => {
    expect(Object.keys(REPORT_PERIOD_LABELS).sort()).toEqual(
      ['month', 'quarter', 'today', 'week'].sort(),
    );
  });
});
