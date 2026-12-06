import { useEffect, useLayoutEffect, useRef } from 'react';

export type AcaoAtalhoChamada = 'atender' | 'desligar' | 'mudo' | 'espera';

export type AcoesAtalhoChamada = Partial<Record<AcaoAtalhoChamada, () => void>> & {
  /** Abre a lista de atalhos (tecla "?"). */
  ajuda?: () => void;
};

/**
 * Atalhos fixos do softphone. Alt + letra, lidos pelo `code` da tecla: no Mac o
 * Option troca o `key` (Alt+M vira "µ"). Letras escolhidas para não colidir com
 * o navegador: Alt+D/F/E (Chrome/Edge) e Alt+F/E/V/S/B/T/H (menus do Firefox).
 */
export const ATALHOS_CHAMADA: ReadonlyArray<{
  acao: AcaoAtalhoChamada;
  code: string;
  teclas: string;
  descricao: string;
}> = [
  { acao: 'atender', code: 'KeyA', teclas: 'Alt + A', descricao: 'Atender a chamada que está tocando' },
  { acao: 'desligar', code: 'KeyX', teclas: 'Alt + X', descricao: 'Desligar (ou recusar a que está tocando)' },
  { acao: 'mudo', code: 'KeyM', teclas: 'Alt + M', descricao: 'Ligar ou desligar o microfone' },
  { acao: 'espera', code: 'KeyP', teclas: 'Alt + P', descricao: 'Colocar em espera ou retomar' },
];

function estaDigitando(alvo: EventTarget | null): boolean {
  const el = alvo as HTMLElement | null;
  if (!el) return false;
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable;
}

/**
 * Liga os atalhos de teclado da chamada enquanto a tela do softphone está aberta.
 * Ação ausente (ex.: `atender` sem chamada tocando) = atalho inerte, sem
 * `preventDefault`. Alt + letra funciona mesmo com o cursor no campo do número
 * (Alt não digita); o "?" só abre a ajuda fora de campos de texto.
 */
export function useAtalhosChamada(acoes: AcoesAtalhoChamada, ativo = true): void {
  const acoesRef = useRef(acoes);
  useLayoutEffect(() => {
    acoesRef.current = acoes;
  });

  useEffect(() => {
    if (!ativo) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.defaultPrevented) return;
      if (event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
        const atalho = ATALHOS_CHAMADA.find((a) => a.code === event.code);
        const executar = atalho ? acoesRef.current[atalho.acao] : undefined;
        if (!executar) return;
        event.preventDefault();
        executar();
        return;
      }
      const abrirAjuda = acoesRef.current.ajuda;
      if (event.key === '?' && !event.altKey && !event.ctrlKey && !event.metaKey && abrirAjuda && !estaDigitando(event.target)) {
        event.preventDefault();
        abrirAjuda();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [ativo]);
}
