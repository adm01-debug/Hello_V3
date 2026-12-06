/**
 * 🔍 COMPONENT: Busca Avançada
 * 
 * Funcionalidade: Input de busca com debounce e highlight
 * Performance: Delay 300ms, ícone de loading
 * Uso: Todos os 16 sistemas
 * 
 * @example
 * <BuscaAvancada 
 *   placeholder="Buscar produtos..."
 *   onSearch={handleSearch}
 *   isLoading={isSearching}
 * />
 */

import { Search, X, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useState, useEffect } from 'react';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { cn } from '@/lib/utils';

export interface BuscaAvancadaProps {
  /** Placeholder do input */
  placeholder?: string;
  /** Callback quando busca muda (já debounced) */
  onSearch: (term: string) => void;
  /** Estado de loading */
  isLoading?: boolean;
  /** Delay do debounce em ms (default: 300) */
  debounceMs?: number;
  /** Mínimo de caracteres para buscar (default: 2) */
  minChars?: number;
  /** Valor inicial */
  defaultValue?: string;
  /** Mostrar contador de resultados */
  resultCount?: number;
  /** Classes CSS adicionais */
  className?: string;
  /** Desabilitado */
  disabled?: boolean;
}

export function BuscaAvancada({
  placeholder = 'Buscar em todos os campos...',
  onSearch,
  isLoading = false,
  debounceMs = 300,
  minChars = 2,
  defaultValue = '',
  resultCount,
  className,
  disabled = false,
}: BuscaAvancadaProps) {
  const [termo, setTermo] = useState(defaultValue);
  const termoDebounced = useDebouncedValue(termo, debounceMs);

  useEffect(() => {
    // Só chama onSearch se atingir mínimo de caracteres ou se limpar
    if (termoDebounced.length >= minChars || termoDebounced.length === 0) {
      onSearch(termoDebounced);
    }
  }, [termoDebounced, onSearch, minChars]);

  const handleClear = () => {
    setTermo('');
    onSearch('');
  };

  const showClearButton = termo.length > 0;
  const isBelowMinChars = termo.length > 0 && termo.length < minChars;

  return (
    <div className={cn('relative', className)}>
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
      
      <Input
        placeholder={placeholder}
        value={termo}
        onChange={(e) => setTermo(e.target.value)}
        className={cn(
          'pl-10',
          showClearButton && 'pr-20',
          isBelowMinChars && 'border-yellow-500 focus-visible:ring-yellow-500'
        )}
        disabled={disabled}
      />

      {/* Indicadores à direita */}
      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
        {/* Loading spinner */}
        {isLoading && (
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        )}

        {/* Contador de resultados */}
        {resultCount !== undefined && !isLoading && termo.length >= minChars && (
          <span className="text-xs text-muted-foreground px-2 py-1 bg-muted rounded">
            {resultCount}
          </span>
        )}

        {/* Botão limpar */}
        {showClearButton && !isLoading && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={handleClear}
          >
            <X className="h-3 w-3" />
          </Button>
        )}
      </div>

      {/* Aviso de caracteres mínimos */}
      {isBelowMinChars && (
        <p className="text-xs text-yellow-600 mt-1">
          Digite pelo menos {minChars} caracteres para buscar
        </p>
      )}
    </div>
  );
}
