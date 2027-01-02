import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

// Achado 37: um toque acidental apagava o turno da escala, sem pergunta.
const deleteShift = vi.fn();

vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: () => undefined }));
vi.mock('@/hooks/useShifts', () => ({
  useShifts: () => ({
    shifts: [
      {
        id: 's1',
        agent_name: 'Ana',
        shift_date: '2026-12-31',
        start_time: '2026-12-31T09:00:00',
        end_time: '2026-12-31T18:00:00',
        break_minutes: 60,
      },
    ],
    templates: [],
    isLoading: false,
    createShift: { mutate: vi.fn(), isPending: false },
    updateShift: { mutate: vi.fn(), isPending: false },
    deleteShift,
  }),
}));
vi.mock('@/hooks/useTimeOff', () => ({
  useTimeOff: () => ({ requests: [], review: vi.fn(), create: vi.fn() }),
  TIME_OFF_TYPES: [],
  timeOffTypeLabel: (t: string) => t,
  validateTimeOffRequest: () => null,
}));
vi.mock('@/components/scheduling/AdherencePanel', () => ({ AdherencePanel: () => null }));

import Scheduling from '@/pages/Scheduling';

describe('Scheduling (achado 37)', () => {
  it('pede confirmacao antes de remover o turno', () => {
    render(<Scheduling />);

    fireEvent.click(screen.getByRole('button', { name: 'Remover' }));
    expect(deleteShift).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(deleteShift).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Remover' }));
    const confirmar = screen.getAllByRole('button', { name: 'Remover' }).at(-1)!;
    fireEvent.click(confirmar);
    expect(deleteShift).toHaveBeenCalledWith('s1');
  });
});
