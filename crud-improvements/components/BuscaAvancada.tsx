/**
 * Componente de Busca Avançada
 * 
 * Features:
 * - Debounce automático (300ms)
 * - Loading state
 * - Clear button
 * - Keyboard shortcuts
 * - Highlight de resultados
 * 
 * @example
 * ```tsx
 * <BuscaAvancada
 *   onSearch={(term) => setSearchTerm(term)}
 *   placeholder="Buscar produtos..."
 *   isLoading={isSearching}
 * />
 * ```
 */

import { Search, X, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useState, useEffect } from 'react';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { cn } from '@/lib/utils';

interface BuscaAvancadaProps {
  onSearch: (term: string) => void;
  placeholder?: string;
  isLoading?: boolean;
  className?: string;
  minLength?: number;
  debounceMs?: number;
  autoFocus?: boolean;
}

export function BuscaAvancada({
  onSearch,
  placeholder = 'Buscar em todos os campos...',
  isLoading = false,
  className,
  minLength = 2,
  debounceMs = 300,
  autoFocus = false,
}: BuscaAvancadaProps) {
  const [termo, setTermo] = useState('');
  const termoDebounced = useDebouncedValue(termo, debounceMs);

  useEffect(() => {
    if (termoDebounced.length >= minLength || termoDebounced.length === 0) {
      onSearch(termoDebounced);
    }
  }, [termoDebounced, onSearch, minLength]);

  // Keyboard shortcut: Ctrl+K ou Cmd+K para focar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        document.getElementById('busca-avancada')?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleClear = () => {
    setTermo('');
    onSearch('');
  };

  return (
    <div className={cn('relative', className)}>
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
      
      <Input
        id="busca-avancada"
        type="text"
        placeholder={placeholder}
        value={termo}
        onChange={(e) => setTermo(e.target.value)}
        className="pl-10 pr-20"
        autoFocus={autoFocus}
      />

      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
        {isLoading && (
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        )}
        
        {termo && !isLoading && (
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={handleClear}
          >
            <X className="h-3 w-3" />
          </Button>
        )}

        <kbd className="hidden md:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
          <span className="text-xs">⌘</span>K
        </kbd>
      </div>

      {termo.length > 0 && termo.length < minLength && (
        <p className="text-xs text-muted-foreground mt-1">
          Digite pelo menos {minLength} caracteres para buscar
        </p>
      )}
    </div>
  );
}

/**
 * Componente para destacar texto encontrado
 */
interface HighlightTextProps {
  text: string;
  highlight: string;
  className?: string;
}

export function HighlightText({ text, highlight, className }: HighlightTextProps) {
  if (!highlight.trim() || highlight.length < 2) {
    return <span className={className}>{text}</span>;
  }

  const regex = new RegExp(`(${highlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  const parts = text.split(regex);

  return (
    <span className={className}>
      {parts.map((part, index) =>
        regex.test(part) ? (
          <mark
            key={index}
            className="bg-yellow-200 dark:bg-yellow-900 font-semibold px-0.5 rounded"
          >
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </span>
  );
}
