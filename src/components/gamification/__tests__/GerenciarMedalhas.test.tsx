import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GerenciarMedalhas } from '../GerenciarMedalhas';
import type { AgentBadge, Badge } from '@/hooks/useGamification';

const medalha = (id: string, name: string): Badge => ({
  id, name, description: 'd', icon: 'star', category: 'milestone', tier: 'gold', points: 30, requirement_type: 'total_calls', requirement_value: 1,
});
const onDar = vi.fn().mockResolvedValue(true);
const onTirar = vi.fn().mockResolvedValue(true);

describe('GerenciarMedalhas', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    render(
      <GerenciarMedalhas
        badges={[medalha('b1', 'Centena'), medalha('b2', 'Estrela')]}
        agentBadges={[{ id: 'ab', agent_id: 'a1', badge_id: 'b2', earned_at: '2026-12-01' } as AgentBadge]}
        nomeDoAgente="Ana"
        onDar={onDar}
        onTirar={onTirar}
      />,
    );
  });

  it('da a medalha que a pessoa ainda nao tem', async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Dar a medalha Centena' }));
    await waitFor(() => expect(onDar).toHaveBeenCalledWith('b1'));
  });

  it('so tira depois de confirmar', async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Tirar a medalha Estrela' }));
    expect(onTirar).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole('button', { name: 'Tirar medalha' }));
    await waitFor(() => expect(onTirar).toHaveBeenCalledWith('b2'));
  });
});
