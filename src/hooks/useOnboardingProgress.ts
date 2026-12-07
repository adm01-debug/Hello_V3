import { useCallback, useEffect, useMemo, useState } from 'react';

const PREFIX = 'onboarding:concluidos';

function storageKey(userId?: string | null): string {
  return userId ? `${PREFIX}:${userId}` : PREFIX;
}

function read(key: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((v): v is string => typeof v === 'string'));
  } catch {
    return new Set();
  }
}

function write(key: string, steps: Set<string>): void {
  try {
    window.localStorage.setItem(key, JSON.stringify([...steps]));
  } catch {
    // modo privado / quota: o progresso segue em memoria na sessao
  }
}

/**
 * Progresso do setup guiado, persistido por usuario.
 *
 * Antes era um `useState<Set<string>>` puro: recarregar a pagina zerava tudo e o
 * usuario via "0 de 4" para sempre, mesmo tendo concluido os passos.
 */
export function useOnboardingProgress(userId?: string | null) {
  const key = useMemo(() => storageKey(userId), [userId]);
  const [completed, setCompleted] = useState<Set<string>>(() => read(key));

  // Troca de usuario no mesmo navegador nao pode herdar o progresso do anterior.
  useEffect(() => { setCompleted(read(key)); }, [key]);

  const toggle = useCallback((stepKey: string) => {
    setCompleted(prev => {
      const next = new Set(prev);
      if (next.has(stepKey)) next.delete(stepKey);
      else next.add(stepKey);
      write(key, next);
      return next;
    });
  }, [key]);

  const reset = useCallback(() => {
    write(key, new Set());
    setCompleted(new Set());
  }, [key]);

  return { completed, toggle, reset };
}
