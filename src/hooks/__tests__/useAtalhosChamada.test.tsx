import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useAtalhosChamada } from '@/hooks/useAtalhosChamada';

function tecla(init: KeyboardEventInit, alvo: EventTarget = window) {
  const ev = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  alvo.dispatchEvent(ev);
  return ev;
}

describe('useAtalhosChamada', () => {
  it('Alt + letra dispara a ação pelo code da tecla (vale para o Option do Mac)', () => {
    const atender = vi.fn(); const desligar = vi.fn(); const mudo = vi.fn(); const espera = vi.fn();
    renderHook(() => useAtalhosChamada({ atender, desligar, mudo, espera }));
    expect(tecla({ altKey: true, code: 'KeyA', key: 'å' }).defaultPrevented).toBe(true);
    tecla({ altKey: true, code: 'KeyX', key: 'x' });
    tecla({ altKey: true, code: 'KeyM', key: 'µ' });
    tecla({ altKey: true, code: 'KeyP', key: 'p' });
    expect([atender, desligar, mudo, espera].map((f) => f.mock.calls.length)).toEqual([1, 1, 1, 1]);
  });

  it('ação ausente não bloqueia a tecla; Ctrl/Shift e repetição são ignorados', () => {
    const mudo = vi.fn();
    renderHook(() => useAtalhosChamada({ mudo }));
    expect(tecla({ altKey: true, code: 'KeyA' }).defaultPrevented).toBe(false);
    tecla({ altKey: true, ctrlKey: true, code: 'KeyM' });
    tecla({ altKey: true, shiftKey: true, code: 'KeyM' });
    tecla({ altKey: true, code: 'KeyM', repeat: true });
    expect(mudo).not.toHaveBeenCalled();
  });

  it('"?" abre a ajuda fora de campo de texto e não dentro dele', () => {
    const ajuda = vi.fn();
    renderHook(() => useAtalhosChamada({ ajuda }));
    tecla({ key: '?' });
    const campo = document.createElement('input'); document.body.appendChild(campo);
    tecla({ key: '?' }, campo);
    expect(ajuda).toHaveBeenCalledTimes(1);
    campo.remove();
  });

  it('Alt + letra funciona com o cursor no campo do número', () => {
    const desligar = vi.fn();
    renderHook(() => useAtalhosChamada({ desligar }));
    const campo = document.createElement('input'); document.body.appendChild(campo);
    tecla({ altKey: true, code: 'KeyX' }, campo);
    expect(desligar).toHaveBeenCalledTimes(1);
    campo.remove();
  });

  it('desligado (ativo=false) não escuta e usa sempre a ação mais recente', () => {
    const v1 = vi.fn(); const v2 = vi.fn();
    const { rerender } = renderHook(({ f, on }) => useAtalhosChamada({ mudo: f }, on), { initialProps: { f: v1, on: false } });
    tecla({ altKey: true, code: 'KeyM' });
    expect(v1).not.toHaveBeenCalled();
    rerender({ f: v2, on: true });
    tecla({ altKey: true, code: 'KeyM' });
    expect(v1).not.toHaveBeenCalled();
    expect(v2).toHaveBeenCalledTimes(1);
  });
});
