/**
 * Componente Dropdown de Filtros Salvos
 * 
 * Features:
 * - Salvar filtro atual
 * - Listar filtros salvos
 * - Aplicar filtro salvo
 * - Deletar filtro
 * - Definir como padrão (estrela)
 * - Ver filtros públicos de outros usuários
 * - Duplicar filtro
 * 
 * @example
 * ```tsx
 * <SavedFiltersDropdown
 *   entityType="produtos"
 *   currentFilters={filtros}
 *   onApplyFilter={setFiltros}
 * />
 * ```
 */

import { useState } from 'react';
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
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Filter, Star, Trash2, Copy, Globe, Lock } from 'lucide-react';
import { useSavedFilters, FilterInput } from '@/hooks/useSavedFilters';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface SavedFiltersDropdownProps {
  entityType: string;
  currentFilters: Record<string, any>;
  onApplyFilter: (filters: Record<string, any>) => void;
}

export function SavedFiltersDropdown({
  entityType,
  currentFilters,
  onApplyFilter,
}: SavedFiltersDropdownProps) {
  const {
    filters,
    publicFilters,
    defaultFilter,
    isLoading,
    saveFilter,
    deleteFilter,
    setDefault,
    trackUsage,
    duplicateFilter,
  } = useSavedFilters(entityType);

  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [filterName, setFilterName] = useState('');
  const [filterDescription, setFilterDescription] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [setAsDefault, setSetAsDefault] = useState(false);

  const handleSaveFilter = () => {
    if (!filterName.trim()) return;

    const filterData: FilterInput = {
      name: filterName.trim(),
      filters: currentFilters,
      description: filterDescription.trim() || undefined,
      is_public: isPublic,
      is_default: setAsDefault,
    };

    saveFilter(filterData);
    
    // Reset form
    setFilterName('');
    setFilterDescription('');
    setIsPublic(false);
    setSetAsDefault(false);
    setShowSaveDialog(false);
  };

  const handleApplyFilter = (filter: any) => {
    onApplyFilter(filter.filters);
    trackUsage(filter.id);
  };

  const hasFilters = Object.keys(currentFilters).length > 0;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm">
            <Filter className="h-4 w-4 mr-2" />
            Filtros Salvos
            {(filters.length > 0 || publicFilters.length > 0) && (
              <Badge variant="secondary" className="ml-2">
                {filters.length + publicFilters.length}
              </Badge>
            )}
          </Button>
        </DropdownMenuTrigger>
        
        <DropdownMenuContent align="end" className="w-80">
          <DropdownMenuItem
            onClick={() => setShowSaveDialog(true)}
            disabled={!hasFilters}
          >
            <Star className="h-4 w-4 mr-2" />
            Salvar Filtro Atual
          </DropdownMenuItem>

          {/* Meus Filtros */}
          {filters.length > 0 && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="flex items-center gap-2">
                <Lock className="h-3 w-3" />
                Meus Filtros ({filters.length})
              </DropdownMenuLabel>
              <DropdownMenuGroup>
                {filters.map((filter) => (
                  <DropdownMenuItem
                    key={filter.id}
                    className="flex items-center justify-between p-2 cursor-pointer hover:bg-accent"
                    onClick={() => handleApplyFilter(filter)}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {filter.is_default && (
                          <Star className="h-3 w-3 fill-yellow-500 text-yellow-500 flex-shrink-0" />
                        )}
                        <span className="font-medium truncate">{filter.name}</span>
                      </div>
                      {filter.description && (
                        <p className="text-xs text-muted-foreground truncate">
                          {filter.description}
                        </p>
                      )}
                    </div>
                    
                    <div className="flex gap-1 ml-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateFilter(filter.id);
                        }}
                        title="Duplicar"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                      
                      <Button
                        variant="ghost"
                        size="icon"
                        className={cn(
                          "h-7 w-7",
                          filter.is_default && "text-yellow-500"
                        )}
                        onClick={(e) => {
                          e.stopPropagation();
                          setDefault(filter.id);
                        }}
                        title="Definir como padrão"
                      >
                        <Star className={cn(
                          "h-3 w-3",
                          filter.is_default && "fill-current"
                        )} />
                      </Button>
                      
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm('Deseja realmente remover este filtro?')) {
                            deleteFilter(filter.id);
                          }
                        }}
                        title="Remover"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </>
          )}

          {/* Filtros Públicos */}
          {publicFilters.length > 0 && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="flex items-center gap-2">
                <Globe className="h-3 w-3" />
                Filtros Compartilhados ({publicFilters.length})
              </DropdownMenuLabel>
              <DropdownMenuGroup>
                {publicFilters.map((filter) => (
                  <DropdownMenuItem
                    key={filter.id}
                    className="flex items-center justify-between p-2 cursor-pointer hover:bg-accent"
                    onClick={() => handleApplyFilter(filter)}
                  >
                    <div className="flex-1 min-w-0">
                      <span className="font-medium truncate block">{filter.name}</span>
                      <p className="text-xs text-muted-foreground truncate">
                        Por: {filter.user?.full_name || filter.user?.email}
                      </p>
                    </div>
                    
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 ml-2"
                      onClick={(e) => {
                        e.stopPropagation();
                        duplicateFilter(filter.id);
                      }}
                      title="Duplicar para meus filtros"
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </>
          )}

          {filters.length === 0 && publicFilters.length === 0 && (
            <>
              <DropdownMenuSeparator />
              <div className="p-4 text-center text-sm text-muted-foreground">
                Nenhum filtro salvo ainda
              </div>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Dialog para salvar novo filtro */}
      <Dialog open={showSaveDialog} onOpenChange={setShowSaveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Salvar Filtro</DialogTitle>
            <DialogDescription>
              Dê um nome para este filtro para reutilizá-lo depois
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="filter-name">Nome do Filtro *</Label>
              <Input
                id="filter-name"
                placeholder="Ex: Produtos em estoque"
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="filter-description">Descrição (opcional)</Label>
              <Textarea
                id="filter-description"
                placeholder="Descreva o que este filtro faz..."
                value={filterDescription}
                onChange={(e) => setFilterDescription(e.target.value)}
                rows={2}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="set-default">Definir como padrão</Label>
                <p className="text-xs text-muted-foreground">
                  Aplicar automaticamente ao abrir a página
                </p>
              </div>
              <Switch
                id="set-default"
                checked={setAsDefault}
                onCheckedChange={setSetAsDefault}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="is-public">Compartilhar com equipe</Label>
                <p className="text-xs text-muted-foreground">
                  Permitir que outros usuários vejam este filtro
                </p>
              </div>
              <Switch
                id="is-public"
                checked={isPublic}
                onCheckedChange={setIsPublic}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSaveDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveFilter} disabled={!filterName.trim()}>
              Salvar Filtro
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
