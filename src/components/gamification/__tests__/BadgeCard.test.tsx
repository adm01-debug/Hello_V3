import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TooltipProvider } from '@/components/ui/tooltip';
import { BadgeCard } from '../BadgeCard';

describe('BadgeCard', () => {
  it('desenha o icone em vez de escrever o nome dele', () => {
    render(
      <TooltipProvider>
        <BadgeCard
          earned
          size="sm"
          badge={{
            id: 'b1', name: 'Primeira ligação', description: '', icon: 'star', category: 'milestone', tier: 'gold',
            points: 10, requirement_type: 'total_calls', requirement_value: 1,
          }}
        />
      </TooltipProvider>,
    );
    expect(screen.getByRole('img', { name: 'Primeira ligação' })).toBeInTheDocument();
    expect(screen.queryByText('star')).toBeNull();
  });
});
