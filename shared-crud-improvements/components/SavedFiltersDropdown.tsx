/**
 * 💾 COMPONENT: Saved Filters Dropdown
 * 
 * Funcionalidade: Gerenciar filtros salvos (salvar, aplicar, deletar, marcar como padrão)
 * Uso: 14 dos 16 sistemas
 * 
 * @example
 * <SavedFiltersDropdown
 *   entityType="produtos"
 *   currentFilters={filters}
 *   onApplyFilter={setFilters}
 * />
 */

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuGroup,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Filter, Star, Trash2, Save, Check } from 'lucide-react';
import { useSavedFilters } from '@/hooks/useSavedFilters';
import { useState } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export interface SavedFiltersDropdownProps {
  /** Tipo de entidade (ex: 'produtos', 'pedidos') */
  entityType: string;
  /** Filtros atualmente aplicados */
  currentFilters: Record<string, any>;
  /** Callback ao aplicar filtro salvo */
  onApplyFilter: (filters: Record<string, any>) => void;
  /** Label do botão */
  label?: string;
  /** Variant do botão */
  variant?: 'default' | 'outline' | 'ghost' | 'secondary';
  /** Tamanho do botão */
  size?: 'default' | 'sm' | 'lg' | 'icon';
  /** Classes CSS adicionais */
  className?: string;
}

export function SavedFiltersDropdown({
  entityType,
  currentFilters,
  onApplyFilter,
  label = 'Filtros',
  variant = 'outline',
  size = 'sm',
  className,
}: SavedFiltersDropdownProps) {
  const { 
    filters, 
    saveFilter, 
    deleteFilter, 
    setDefault,
    isSaving,
    isDeleting,
  } = useSavedFilters(entityType);

  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [filterName, setFilterName] = useState('');
  const [setAsDefault, setSetAsDefault] = useState(false);

  const handleSaveFilter = () => {
    if (!filterName.trim()) {
      toast.error('Digite um nome para o filtro');
      return;
    }

    // Verificar se filtros estão vazios
    const hasFilters = Object.keys(currentFilters).length > 0;
    if (!hasFilters) {
      toast.error('Aplique alguns filtros antes de salvar');
      return;
    }

    saveFilter({
      name: filterName.trim(),
      filters: currentFilters,
      is_default: setAsDefault,
    });

    // Resetar e fechar
    setFilterName('');
    setSetAsDefault(false);
    setShowSaveDialog(false);
  };

  const handleDeleteFilter = (id: string, name: string) => {
    if (confirm(`Deseja realmente remover o filtro "${name}"?`)) {
      deleteFilter(id);
    }
  };

  const handleSetDefault = (id: string) => {
    setDefault(id);
  };

  const activeFilterCount = Object.keys(currentFilters).length;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button 
            variant={variant} 
            size={size}
            className={className}
          >
            <Filter className="h-4 w-4 mr-2" />
            {label}
            {activeFilterCount > 0 && (
              <span className="ml-2 px-1.5 py-0.5 text-xs bg-primary text-primary-foreground rounded">
                {activeFilterCount}
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>
        
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel>Filtros Salvos</DropdownMenuLabel>
          
          {/* Botão salvar filtro atual */}
          <DropdownMenuItem 
            onClick={() => setShowSaveDialog(true)}
            disabled={activeFilterCount === 0}
          >
            <Save className="h-4 w-4 mr-2" />
            Salvar Filtro Atual
          </DropdownMenuItem>
          
          {filters.length > 0 && <DropdownMenuSeparator />}
          
          {/* Lista de filtros salvos */}
          <DropdownMenuGroup className="max-h-64 overflow-y-auto">
            {filters.length === 0 ? (
              <div className="px-2 py-6 text-center text-sm text-muted-foreground">
                Nenhum filtro salvo ainda
              </div>
            ) : (
              filters.map((filter) => (
                <DropdownMenuItem
                  key={filter.id}
                  className="flex items-center justify-between gap-2 pr-2"
                  onSelect={(e) => e.preventDefault()}
                >
                  {/* Nome do filtro (clicável) */}
                  <button
                    className="flex-1 flex items-center gap-2 text-left min-w-0"
                    onClick={() => {
                      onApplyFilter(filter.filters);
                      toast.success(`Filtro "${filter.name}" aplicado`);
                    }}
                  >
                    {filter.is_default && (
                      <Star className="h-3 w-3 flex-shrink-0 fill-yellow-500 text-yellow-500" />
                    )}
                    <span className="truncate">{filter.name}</span>
                  </button>

                  {/* Ações */}
                  <div className="flex gap-1 flex-shrink-0">
                    {/* Botão marcar como padrão */}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSetDefault(filter.id);
                      }}
                      title="Marcar como padrão"
                    >
                      <Star 
                        className={cn(
                          "h-3 w-3",
                          filter.is_default && "fill-yellow-500 text-yellow-500"
                        )} 
                      />
                    </Button>

                    {/* Botão deletar */}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-destructive hover:text-destructive"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteFilter(filter.id, filter.name);
                      }}
                      disabled={isDeleting}
                      title="Remover filtro"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </DropdownMenuItem>
              ))
            )}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Dialog para salvar filtro */}
      <Dialog open={showSaveDialog} onOpenChange={setShowSaveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Salvar Filtro</DialogTitle>
            <DialogDescription>
              Salve os filtros atuais para reutilizar depois
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="filter-name">Nome do Filtro</Label>
              <Input
                id="filter-name"
                placeholder="Ex: Produtos em estoque baixo"
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSaveFilter();
                  }
                }}
                autoFocus
              />
            </div>

            {/* Preview dos filtros */}
            <div className="space-y-2">
              <Label>Filtros Aplicados</Label>
              <div className="p-3 bg-muted rounded-md text-sm">
                {Object.entries(currentFilters).length === 0 ? (
                  <p className="text-muted-foreground">Nenhum filtro aplicado</p>
                ) : (
                  <ul className="space-y-1">
                    {Object.entries(currentFilters).map(([key, value]) => (
                      <li key={key} className="flex items-center gap-2">
                        <Check className="h-3 w-3 text-green-600" />
                        <span className="font-medium">{key}:</span>
                        <span className="text-muted-foreground truncate">
                          {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Checkbox definir como padrão */}
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="set-default"
                checked={setAsDefault}
                onChange={(e) => setSetAsDefault(e.target.checked)}
                className="rounded border-input"
              />
              <Label 
                htmlFor="set-default"
                className="text-sm cursor-pointer"
              >
                Definir como filtro padrão
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowSaveDialog(false);
                setFilterName('');
                setSetAsDefault(false);
              }}
            >
              Cancelar
            </Button>
            <Button 
              onClick={handleSaveFilter}
              disabled={isSaving || !filterName.trim()}
            >
              {isSaving ? 'Salvando...' : 'Salvar Filtro'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
