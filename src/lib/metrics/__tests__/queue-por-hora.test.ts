import { describe, expect, it } from 'vitest';
import { filaPorHora } from '../queue-por-hora';

const as = (hora: number) => new Date(2026, 11, 30, hora, 10).toISOString();

describe('filaPorHora', () => {
  it('calcula espera, abandono e nivel de servico de cada hora ate a atual', () => {
    const horas = filaPorHora(
      [
        { created_at: as(9), status: 'completed', hold_time_seconds: 10 },
        { created_at: as(9), status: 'missed', hold_time_seconds: 50 },
        { created_at: as(11), status: 'completed', hold_time_seconds: 5 },
      ],
      20,
      new Date(2026, 11, 30, 11, 30),
    );
    expect(horas).toEqual([
      { hora: '09h', espera: 30, abandono: 50, servico: 50 },
      { hora: '10h', espera: null, abandono: null, servico: null },
      { hora: '11h', espera: 5, abandono: 0, servico: 100 },
    ]);
  });

  it('dia sem chamadas nao inventa horas', () => {
    expect(filaPorHora([], 20)).toEqual([]);
  });
});
