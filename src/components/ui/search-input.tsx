import { forwardRef, useEffect, useState } from "react";
import { Loader2, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface SearchInputProps
  extends Omit<React.ComponentPropsWithoutRef<typeof Input>, "onChange" | "value"> {
  /** Valor imediato do input (bind ao estado do usuário). */
  value: string;
  /** Handler de mudança — recebe a nova string diretamente. */
  onValueChange: (value: string) => void;
  /** Texto do placeholder. */
  placeholder?: string;
  /** Label acessível se não houver <label> associado. */
  ariaLabel?: string;
  /** Callback opcional ao limpar (Escape ou botão). Default: onValueChange(""). */
  onClear?: () => void;
  /** Classes do wrapper. */
  wrapperClassName?: string;
  /** Mostra o indicador de carregamento e esconde o bot?o limpar enquanto busca. */
  isLoading?: boolean;
  /**
   * Atraso (ms) entre a digita??o e o disparo de `onValueChange`, para telas que
   * consultam o servidor. Default 0: repassa a cada tecla (o pai aplica o seu).
   */
  debounceMs?: number;
  /** Foca o campo ao montar. */
  autoFocus?: boolean;
}

/**
 * Campo de busca unificado com ícone, botão "limpar" e suporte a tecla Esc.
 *
 * Cenários cobertos:
 * - Rajada de digitação: repassa a cada tecla ao pai (que aplica debounce).
 * - Limpar via botão ou Esc: chama onClear (ou onValueChange("")).
 * - Acessibilidade: role="searchbox", aria-label, botão limpar com aria-label.
 * - Caracteres especiais / IME: preserva `value` sem sanitizar.
 * - Busca remota: `isLoading` mostra o spinner e `debounceMs` agrupa a rajada
 *   antes de chamar `onValueChange` (o input nunca perde o foco).
 */
export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  function SearchInput(
    {
      value,
      onValueChange,
      onClear,
      placeholder = "Buscar...",
      ariaLabel,
      className,
      wrapperClassName,
      disabled,
      isLoading = false,
      debounceMs = 0,
      autoFocus = false,
      ...rest
    },
    ref,
  ) {
    // Espelho local do valor para o modo debounced: o input responde na hora e
    // o pai recebe a rajada agrupada. Com debounceMs = 0 vai direto ao pai.
    const [internalValue, setInternalValue] = useState(value);
    useEffect(() => {
      setInternalValue(value);
    }, [value]);

    // Só espelha na hora; a entrega ao pai sai do efeito de debounce abaixo.
    const emit = (next: string) => setInternalValue(next);

    useEffect(() => {
      if (debounceMs <= 0) return;
      if (internalValue === value) return;
      const timer = setTimeout(() => onValueChange(internalValue), debounceMs);
      return () => clearTimeout(timer);
    }, [internalValue, value, debounceMs, onValueChange]);

    const shownValue = debounceMs > 0 ? internalValue : value;

    const handleClear = () => {
      setInternalValue("");
      if (onClear) onClear();
      else onValueChange("");
    };

    return (
      <div className={cn("relative w-full", wrapperClassName)}>
        <Search
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          ref={ref}
          type="search"
          role="searchbox"
          aria-label={ariaLabel ?? placeholder}
          placeholder={placeholder}
          value={shownValue}
          disabled={disabled}
          autoFocus={autoFocus}
          onChange={(e) => (debounceMs > 0 ? emit(e.target.value) : onValueChange(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Escape" && shownValue) {
              e.preventDefault();
              handleClear();
            }
          }}
          className={cn("pl-9", shownValue ? "pr-9" : "pr-3", className)}
          {...rest}
        />
        {isLoading ? (
          <Loader2
            aria-hidden="true"
            className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground"
          />
        ) : shownValue && !disabled ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Limpar busca"
            onClick={handleClear}
            className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 text-muted-foreground hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        ) : null}
      </div>
    );
  },
);
