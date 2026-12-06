/**
 * ⏱️ HOOK: Debounced Value
 * 
 * Funcionalidade: Atrasa atualização de valor para evitar chamadas excessivas
 * Performance: Delay configurável (default 300ms)
 * Uso: Busca fulltext, filtros em tempo real
 * 
 * @example
 * const [search, setSearch] = useState('');
 * const debouncedSearch = useDebouncedValue(search, 300);
 */

import { useEffect, useState } from 'react';

/**
 * Hook que retorna um valor após um delay (debounce)
 * @param value Valor a ser "debounced"
 * @param delay Delay em milissegundos (default: 300ms)
 */
export function useDebouncedValue<T>(value: T, delay: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    // Criar timeout para atualizar o valor
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // Cleanup: cancela timeout se valor mudar antes do delay
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}
