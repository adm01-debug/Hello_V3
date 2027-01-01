import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  CloudDownload,
  Loader2,
  Plus,
  RefreshCw,
  Star,
  Users,
} from 'lucide-react';
import { NeonPageHeader } from '@/components/layout/NeonPageHeader';
import { SearchInput } from '@/components/ui/search-input';
import { EmptyState } from '@/components/ui/empty-state';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { useContacts, type Contact } from '@/hooks/useContacts';
// Os dois so aparecem quando o usuario abre ou cria um contato, e concentram
// Radix Dialog/Sheet + react-hook-form: carregados sob demanda para o chunk da
// rota caber no orcamento (scripts/check-bundle-budget.mjs).
const ContactDetailSheet = lazy(() =>
  import('@/components/contacts/ContactDetailSheet').then((m) => ({ default: m.ContactDetailSheet })),
);
const CreateContactDialog = lazy(() =>
  import('@/components/contacts/CreateContactDialog').then((m) => ({ default: m.CreateContactDialog })),
);
import { ContactGrid } from '@/components/contacts/ContactGrid';
import { ContactFilters } from '@/components/contacts/ContactFilters';
import { SavedFiltersBar } from '@/components/contacts/SavedFiltersBar';
import {
  defaultContactFilters,
  type ContactFiltersState,
} from '@/components/contacts/contactFiltersState';
import { ContactPagination } from '@/components/contacts/ContactPagination';
import { type PageSize } from '@/components/contacts/pagination';
import { useContatosSync } from '@/components/contacts/useContatosSync';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useDebouncedSearchParam } from '@/hooks/useDebouncedSearchParam';
import { dialerTarget } from '@/lib/dialerLink';

const DEFAULT_PAGE_SIZE: PageSize = 24;

/**
 * `source` gravado pelos produtores do barramento (contato.criado) e pelas
 * importacoes que substituiram o Bitrix. A aba "Da rede" mostra so estes.
 */
const ORIGENS_DA_REDE = new Set(['singu', 'rede', 'import', 'bitrix24']);

interface ContactsSavedFilter {
  search: string;
  filters: ContactFiltersState;
}

const Contacts = () => {
  usePageTitle('Contatos');
  const {
    inputValue: searchInput,
    debouncedValue: search,
    setValue: setSearch,
  } = useDebouncedSearchParam({ paramKey: 'q', delay: 250 });
  const [favorites, setFavorites] = useState<string[]>([]);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editContact, setEditContact] = useState<Contact | null>(null);
  const [filters, setFilters] = useState<ContactFiltersState>(defaultContactFilters);
  const [tab, setTab] = useState<'all' | 'favorites' | 'rede'>('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<PageSize>(DEFAULT_PAGE_SIZE);

  const { contacts, isLoading, totalCount, hasMore, loadingMore, loadMore, fetchContacts, deleteContact, createContact } = useContacts({ paginar: true });
  const navigate = useNavigate();
  const applySavedFilter = useCallback(
    (preset: ContactsSavedFilter) => {
      setSearch(preset.search);
      setFilters(preset.filters);
      setPage(1);
    },
    [setSearch],
  );

  const { sincronizarComRede, isSyncing, carregandoRede } = useContatosSync({
    contacts,
    createContact,
    fetchContacts,
  });

  // Aplicação combinada de busca + filtros + ordenação
  const filteredContacts = useMemo(() => {
    const term = search.trim().toLowerCase();
    const digits = term.replace(/\D/g, '');

    const matched = contacts.filter((c) => {
      // Busca textual multi-campo
      if (term) {
        const hitsText =
          c.name.toLowerCase().includes(term) ||
          (c.company?.toLowerCase().includes(term) ?? false) ||
          (c.email?.toLowerCase().includes(term) ?? false) ||
          (c.tags?.some((t) => t.toLowerCase().includes(term)) ?? false);
        const hitsPhone =
          digits.length > 0 && (c.phone?.replace(/\D/g, '').includes(digits) ?? false);
        if (!hitsText && !hitsPhone) return false;
      }

      if (filters.source !== 'all' && c.source !== filters.source) return false;
      if (filters.hasPhone && !c.phone) return false;
      if (filters.hasEmail && !c.email) return false;
      if (filters.company && c.company !== filters.company) return false;
      if (filters.tag && !c.tags?.includes(filters.tag)) return false;
      return true;
    });

    const sorted = [...matched];
    switch (filters.sort) {
      case 'name-asc':
        sorted.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
        break;
      case 'name-desc':
        sorted.sort((a, b) => b.name.localeCompare(a.name, 'pt-BR'));
        break;
      case 'company':
        sorted.sort((a, b) =>
          (a.company ?? '').localeCompare(b.company ?? '', 'pt-BR') ||
          a.name.localeCompare(b.name, 'pt-BR'),
        );
        break;
      case 'recent':
      default:
        sorted.sort(
          (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
        );
    }
    return sorted;
  }, [contacts, search, filters]);

  const favoriteContacts = useMemo(
    () => filteredContacts.filter((c) => favorites.includes(c.id)),
    [filteredContacts, favorites],
  );
  // Contatos que chegaram de outro sistema do ecossistema (Singu e demais
  // origens do barramento). Substitui a antiga aba "Bitrix24".
  const contactsDaRede = useMemo(
    () => filteredContacts.filter((c) => ORIGENS_DA_REDE.has(c.source ?? '')),
    [filteredContacts],
  );
  const totalDaRede = useMemo(
    () => contacts.filter((c) => ORIGENS_DA_REDE.has(c.source ?? '')).length,
    [contacts],
  );

  const activeList =
    tab === 'favorites' ? favoriteContacts : tab === 'rede' ? contactsDaRede : filteredContacts;

  // Reset da paginação quando filtros/busca/aba mudam
  useEffect(() => {
    setPage(1);
  }, [search, filters, tab, pageSize]);

  const total = activeList.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginated = useMemo(
    () => activeList.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [activeList, currentPage, pageSize],
  );

  const toggleFavorite = (id: string) =>
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id],
    );

  const handleCall = (contact: Contact) => {
    // Sem telefone o card/detalhe ainda mostra "Ligar": avisa em vez de abrir o discador vazio.
    if (!contact.phone) {
      toast.info(`Sem telefone cadastrado para ${contact.name}`);
      return;
    }
    // O audio sai do SIP do discador (unica instancia que registra o ramal),
    // entao "Ligar" leva o numero para la em vez de criar um estado de chamada
    // sem audio nenhum.
    const destino = dialerTarget(contact.phone, contact.name, { autoDial: true });
    navigate(destino.to, { state: destino.state });
  };

  const handleContactClick = (contact: Contact) => {
    setSelectedContact(contact);
    setShowDetail(true);
  };

  const handleEdit = (contact: Contact) => {
    setEditContact(contact);
    setShowCreateDialog(true);
  };

  const [contatoAExcluir, setContatoAExcluir] = useState<Contact | null>(null);

  const handleDelete = async (contact: Contact) => {
    setContatoAExcluir(contact);
  };

  const confirmarExclusao = async () => {
    if (!contatoAExcluir) return;
    await deleteContact(contatoAExcluir.id);
    setContatoAExcluir(null);
    setShowDetail(false);
  };

  const gridProps = {
    favorites,
    onToggleFavorite: toggleFavorite,
    onSelect: handleContactClick,
    onCall: handleCall,
    onEdit: handleEdit,
    onDelete: handleDelete,
  };

  const showPagination = total > pageSize;

  return (
    <div className="space-y-6 relative">
      <div className="fixed inset-0 pointer-events-none gradient-mesh-intense opacity-30" />

      <NeonPageHeader
        title="Contatos"
        description="Gerencie seus contatos e histórico de interações"
        actions={
          <>
            <Button
              variant="outline"
              className="gap-2 border-border/50 hover:border-primary/30 hover:shadow-[0_0_12px_hsl(var(--primary)/0.1)]"
              onClick={sincronizarComRede}
              disabled={isSyncing || carregandoRede}
            >
              {isSyncing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CloudDownload className="h-4 w-4" />
              )}
              Sincronizar com a rede
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="border-border/50 hover:border-primary/30"
              onClick={() => fetchContacts()}
              disabled={isLoading}
              aria-label="Recarregar contatos"
            >
              <RefreshCw className={cn('h-4 w-4', isLoading && 'animate-spin')} />
            </Button>
            <Button
              className="gap-2 shadow-[0_0_15px_hsl(var(--primary)/0.2)]"
              onClick={() => setShowCreateDialog(true)}
            >
              <Plus className="h-4 w-4" />
              Novo Contato
            </Button>
          </>
        }
      />

      <div className="relative flex items-center gap-4">
        <SearchInput
          value={searchInput}
          onValueChange={setSearch}
          placeholder="Buscar por nome, telefone, email, empresa ou tag..."
          wrapperClassName="flex-1"
          className="bg-muted/30 border-border/50 focus:border-primary/40 focus:shadow-[0_0_15px_hsl(var(--primary)/0.12)] transition-shadow"
        />
        <ContactFilters contacts={contacts} value={filters} onChange={setFilters} />
      </div>

      <SavedFiltersBar<ContactsSavedFilter>
        entityType="contacts"
        current={{ search, filters }}
        onApply={applySavedFilter}
      />

      <Tabs
        value={tab}
        onValueChange={(v) => setTab(v as 'all' | 'favorites' | 'rede')}
        className="relative"
      >
        <TabsList className="bg-muted/50 border border-border/30">
          <TabsTrigger
            value="all"
            className="gap-2 data-[state=active]:shadow-[0_0_10px_hsl(var(--primary)/0.15)]"
          >
            Todos
            <Badge variant="secondary" className="ml-1 bg-primary/10 text-primary-text text-[10px]">
              {filteredContacts.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger
            value="favorites"
            className="gap-2 data-[state=active]:shadow-[0_0_10px_hsl(var(--primary)/0.15)]"
          >
            <Star className="h-4 w-4" />
            Favoritos
            <Badge variant="secondary" className="ml-1 bg-primary/10 text-primary-text text-[10px]">
              {favoriteContacts.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger
            value="rede"
            className="gap-2 data-[state=active]:shadow-[0_0_10px_hsl(var(--primary)/0.15)]"
          >
            Da rede
            <Badge variant="secondary" className="ml-1 bg-primary/10 text-primary-text text-[10px]">
              {totalDaRede}
            </Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value={tab} className="mt-6 space-y-4">
          {isLoading ? (
            <div className="py-12 text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary-text" />
              <p className="mt-2 text-muted-foreground">Carregando contatos...</p>
            </div>
          ) : total === 0 ? (
            <div className="py-16 text-center">
              {tab === 'favorites' ? (
                <>
                  <Star className="mx-auto h-12 w-12 text-muted-foreground/30 mb-3" />
                  <p className="text-muted-foreground">Nenhum favorito encontrado</p>
                </>
              ) : tab === 'rede' && totalDaRede === 0 ? (
                <>
                  <CloudDownload className="mx-auto mb-3 h-12 w-12 text-muted-foreground/30" />
                  <p className="text-muted-foreground">
                    Nenhum contato veio de outro sistema ainda
                  </p>
                  <Button
                    variant="link"
                    className="mt-2 text-primary-text"
                    onClick={sincronizarComRede}
                  >
                    Sincronizar agora
                  </Button>
                </>
              ) : search || filters !== defaultContactFilters ? (
                <>
                  <Users className="mx-auto h-12 w-12 text-muted-foreground/30 mb-3" />
                  <p className="text-muted-foreground">Nenhum contato encontrado</p>
                  <Button
                    variant="link"
                    className="mt-2 text-primary-text"
                    onClick={() => {
                      setSearch('');
                      setFilters(defaultContactFilters);
                    }}
                  >
                    Limpar busca e filtros
                  </Button>
                </>
              ) : (
                <EmptyState
                  iconType="contacts"
                  title="Nenhum contato encontrado"
                  description="Sua agenda está vazia. Crie o primeiro contato ou sincronize com a rede — o contato fica disponível no discador e nas campanhas."
                  action={{ label: "Criar contato", onClick: () => setShowCreateDialog(true) }}
                />
              )}
            </div>
          ) : (
            <>
              <ContactGrid contacts={paginated} {...gridProps} />
              {showPagination && (
                <ContactPagination
                  page={currentPage}
                  pageSize={pageSize}
                  total={total}
                  onPageChange={setPage}
                  onPageSizeChange={setPageSize}
                />
              )}
              {hasMore && (
                <div className="text-center">
                  <Button variant="outline" size="sm" onClick={loadMore} disabled={loadingMore}>
                    {loadingMore ? 'Carregando...' : 'Carregar mais contatos'}
                  </Button>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {contacts.length} de {totalCount ?? contacts.length} contatos carregados — busca, filtros e favoritos consideram apenas o que ja foi carregado.
                  </p>
                </div>
              )}
            </>
          )}
        </TabsContent>
      </Tabs>

      <Suspense fallback={null}>
        {showDetail && (
          <ContactDetailSheet
            contact={selectedContact}
            open={showDetail}
            onOpenChange={setShowDetail}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onCall={handleCall}
          />
        )}

        {showCreateDialog && (
          <CreateContactDialog
            open={showCreateDialog}
            onOpenChange={(open) => {
              setShowCreateDialog(open);
              if (!open) setEditContact(null);
            }}
            editContact={editContact}
            onSuccess={() => fetchContacts()}
          />
        )}
      </Suspense>
    </div>
      <AlertDialog open={!!contatoAExcluir} onOpenChange={(o) => { if (!o) setContatoAExcluir(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover o contato?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{contatoAExcluir?.name}</strong> sai da lista de contatos. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => void confirmarExclusao()}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
  );

};

export default Contacts;
