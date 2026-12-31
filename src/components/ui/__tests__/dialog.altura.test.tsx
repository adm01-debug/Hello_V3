import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

// Achado 36: o rodape de 54 dialogos ficava fora da tela no celular.
describe('DialogContent (achado 36)', () => {
  it('limita a altura e rola por dentro', () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Titulo</DialogTitle>
        </DialogContent>
      </Dialog>
    );

    const caixa = screen.getByRole('dialog');
    expect(caixa.className).toContain('max-h-[90dvh]');
    expect(caixa.className).toContain('overflow-y-auto');
  });
});
