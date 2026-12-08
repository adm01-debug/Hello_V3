import { useState, useCallback, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';
import { reportError } from '@/lib/error-tracking';
import { normalizeBrPhone, stripNonDigits, isE164 } from '@/lib/phone-normalization';

// Os validadores de contato (zod) entram por import dinâmico dentro de `createContact`/`updateContact`:
// este hook está no chunk de entrada e o schema só é necessário no envio do formulário (etapa 251).

const log = logger.create('Contacts');

function normalizePhoneForStorage(phone?: string): string | undefined {
  if (!phone) return undefined;
  if (isE164(phone)) return phone;
  const br = normalizeBrPhone(phone);
  if (br) return br;
  const digits = stripNonDigits(phone);
  return digits.length >= 8 ? digits : undefined;
}

export interface Contact {
  id: string;
  external_id: string | null;
  name: string;
  phone: string | null;
  email: string | null;
  company: string | null;
  position: string | null;
  notes: string | null;
  tags: string[] | null;
  preferences: Record<string, unknown>;
  personality_insights: Record<string, unknown>;
  source: string;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface ContactInteraction {
  id: string;
  contact_id: string;
  call_session_id: string | null;
  interaction_type: string;
  direction: string | null;
  summary: string | null;
  transcript: string | null;
  sentiment: string | null;
  topics: string[] | null;
  duration_seconds: number | null;
  agent_name: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface CreateContactInput {
  name: string;
  phone?: string;
  email?: string;
  company?: string;
  position?: string;
  notes?: string;
  tags?: string[];
  external_id?: string;
  source?: string;
}

const CONTACTS_PAGE_SIZE = 50;
// Teto da carga automatica: acima disso a tela precisa paginar de verdade.
const CONTACTS_MAX_AUTO = 2000;

export interface UseContactsOptions {
  /** true = pagina de 50 em 50 (telas com "Carregar mais"); default carrega tudo. */
  paginar?: boolean;
}

export const useContacts = ({ paginar = false }: UseContactsOptions = {}) => {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const pageRef = useRef(0);
  const searchRef = useRef<string | undefined>(undefined);

  const fetchPage = useCallback(async (search: string | undefined, pageToFetch: number) => {
    const from = pageToFetch * CONTACTS_PAGE_SIZE;
    let query = supabase
      .from('contacts')
      .select('*', pageToFetch === 0 ? { count: 'exact' } : undefined)
      // Desempate por id: sem ordem estavel a paginacao repete/pula linha.
      .order('updated_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, from + CONTACTS_PAGE_SIZE - 1);

    if (search) {
      query = query.or(`name.ilike.%${search}%,phone.ilike.%${search}%,company.ilike.%${search}%`);
    }

    const { data, error: fetchError, count } = await query;

    if (fetchError) throw fetchError;
    const rows = (data || []) as Contact[];
    if (pageToFetch === 0 && typeof count === 'number') setTotalCount(count);
    setHasMore(rows.length === CONTACTS_PAGE_SIZE);
    setContacts((prev) => (pageToFetch === 0 ? rows : [...prev, ...rows]));
    return rows;
  }, []);

  const fetchContacts = useCallback(async (search?: string) => {
    setIsLoading(true);
    setError(null);
    searchRef.current = search;
    pageRef.current = 0;
    try {
      const primeiraPagina = await fetchPage(search, 0);

      // Achado 237: selects e agregacoes (dialer, cadencias, insights) liam a
      // lista inteira e passaram a receber so a primeira pagina de 50.
      if (!paginar && primeiraPagina.length === CONTACTS_PAGE_SIZE) {
        const acumulado = [...primeiraPagina];
        let pagina = 0;
        let lidas = primeiraPagina;
        while (lidas.length === CONTACTS_PAGE_SIZE && acumulado.length < CONTACTS_MAX_AUTO) {
          pagina += 1;
          lidas = await fetchPage(search, pagina);
          acumulado.push(...lidas);
        }
        pageRef.current = pagina;
        setContacts(acumulado);
        setHasMore(lidas.length === CONTACTS_PAGE_SIZE);
      }
      return primeiraPagina;
    
    } catch (err: unknown) {
      log.error('Error fetching contacts', err);
      // Silent error reporting for background refresh
      if (!contacts.length) {
        reportError({
          message: 'Erro ao carregar contatos (falha inicial)',
          type: 'network-error',
          error: err instanceof Error ? err : undefined,
          metadata: { search }
        });
        setError('Erro ao carregar contatos');
        toast.error('Erro ao carregar lista de contatos');
      }
      return [];
    } finally {
      setIsLoading(false);
    }
    // Motivo: `contacts.length` so e lido no caminho de erro; incluido, recriaria `fetchContacts` a cada carga e o efeito que a consome buscaria em laco.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paginar]);

  const loadMore = useCallback(async () => {
    if (!hasMore || isLoading || loadingMore) return;
    setLoadingMore(true);
    try {
      pageRef.current += 1;
      await fetchPage(searchRef.current, pageRef.current);
    } catch (err: unknown) {
      log.error('Error loading more contacts', err);
    } finally {
      setLoadingMore(false);
    }
  }, [fetchPage, hasMore, isLoading, loadingMore]);

  const getContactByPhone = useCallback(async (phone: string): Promise<Contact | null> => {
    try {
      const normalizedPhone = phone.replace(/\D/g, '');
      const { data, error } = await supabase
        .from('contacts')
        .select('*')
        .or(`phone.eq.${normalizedPhone},phone.eq.${phone}`)
        .maybeSingle();

      if (error) throw error;
      return data as Contact | null;
    } catch (err: unknown) {
      log.error('Error finding contact by phone', err);
      reportError({
        message: 'Erro ao buscar contato por telefone',
        type: 'network-error',
        error: err instanceof Error ? err : undefined,
        metadata: { phone }
      });
      toast.error('Erro ao buscar contato por telefone');
      return null;
    }
  }, []);

  const createContact = useCallback(async (input: CreateContactInput): Promise<Contact | null> => {
    const { contactInputSchema, mapContactError } = await import('@/lib/validation/contact-schema');
    const parsed = contactInputSchema.safeParse(input);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      const field = first?.path.join('.') || 'campo';
      toast.error('Dados inválidos', { description: `${field}: ${first?.message ?? 'inválido'}` });
      return null;
    }

    const clean = parsed.data;
    const phone = normalizePhoneForStorage(clean.phone);

    try {
      const { data, error } = await supabase
        .from('contacts')
        .insert({
          name: clean.name,
          phone,
          email: clean.email ?? null,
          company: clean.company ?? null,
          position: clean.position ?? null,
          notes: clean.notes ?? null,
          tags: clean.tags ?? null,
          external_id: clean.external_id ?? null,
          source: clean.source || 'manual',
        })
        .select()
        .single();

      if (error) throw error;

      toast.success('Contato criado', { description: clean.name });
      await fetchContacts();
      return data as Contact;
    } catch (err: unknown) {
      log.error('Error creating contact', err);
      const friendly = mapContactError(err);
      reportError({
        message: 'Erro ao criar contato',
        type: 'network-error',
        error: err instanceof Error ? err : undefined,
        metadata: { input: { ...input, notes: undefined } },
      });
      toast.error(friendly);
      return null;
    }
  }, [fetchContacts]);

  const updateContact = useCallback(async (
    id: string,
    updates: Partial<CreateContactInput> & { version?: number }
  ): Promise<Contact | null> => {
    if (!id || typeof id !== 'string') {
      toast.error('ID de contato inválido');
      return null;
    }

    const { version, ...rest } = updates;
    const { contactInputSchema, mapContactError } = await import('@/lib/validation/contact-schema');
    const parsed = contactInputSchema.partial().safeParse(rest);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      const field = first?.path.join('.') || 'campo';
      toast.error('Dados inválidos', { description: `${field}: ${first?.message ?? 'inválido'}` });
      return null;
    }

    const clean = parsed.data;
    const payload: Record<string, unknown> = { ...clean };
    if ('phone' in clean) payload.phone = normalizePhoneForStorage(clean.phone);
    if (typeof version === 'number') payload.version = version;

    if (Object.keys(payload).length === 0) {
      toast.info('Nenhum campo alterado');
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('contacts')
        .update(payload as never)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        if (error.message?.includes('OPTIMISTIC_LOCK_CONFLICT')) {
          toast.error('Este contato foi alterado por outro usuário. Recarregando...');
          await fetchContacts();
          return null;
        }
        throw error;
      }

      toast.success('Contato atualizado');
      await fetchContacts();
      return data as Contact;
    } catch (err: unknown) {
      log.error('Error updating contact', err);
      const friendly = mapContactError(err);
      reportError({
        message: 'Erro ao atualizar contato',
        type: 'network-error',
        error: err instanceof Error ? err : undefined,
        metadata: { id },
      });
      toast.error(friendly);
      return null;
    }
  }, [fetchContacts]);

  const deleteContact = useCallback(async (id: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('contacts')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      toast.success('Contato removido');
      await fetchContacts();
      return true;
    } catch (err: unknown) {
      log.error('Error deleting contact', err);
      reportError({
        message: 'Erro ao remover contato',
        type: 'network-error',
        error: err instanceof Error ? err : undefined,
        metadata: { id }
      });
      toast.error('Erro ao remover contato');
      return false;
    }
  }, [fetchContacts]);

  const getContactInteractions = useCallback(async (contactId: string): Promise<ContactInteraction[]> => {
    try {
      const { data, error } = await supabase
        .from('contact_interactions')
        .select('*')
        .eq('contact_id', contactId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as ContactInteraction[];
    } catch (err: unknown) {
      log.error('Error fetching interactions', err);
      reportError({
        message: 'Erro ao carregar histórico de interações',
        type: 'network-error',
        error: err instanceof Error ? err : undefined,
        metadata: { contactId }
      });
      toast.error('Erro ao carregar histórico de interações');
      return [];
    }
  }, []);

  const addContactInteraction = useCallback(async (
    contactId: string,
    interaction: {
      interaction_type: string;
      direction?: string;
      summary?: string;
      transcript?: string;
      sentiment?: string;
      topics?: string[];
      duration_seconds?: number;
      agent_name?: string;
      call_session_id?: string;
      metadata?: Record<string, unknown>;
    }
  ): Promise<ContactInteraction | null> => {
    try {
      const insertData = {
        contact_id: contactId,
        interaction_type: interaction.interaction_type,
        direction: interaction.direction,
        summary: interaction.summary,
        transcript: interaction.transcript,
        sentiment: interaction.sentiment,
        topics: interaction.topics,
        duration_seconds: interaction.duration_seconds,
        agent_name: interaction.agent_name,
        call_session_id: interaction.call_session_id,
        metadata: interaction.metadata as Record<string, unknown> | undefined
      };

      const { data, error } = await supabase
        .from('contact_interactions')
        .insert(insertData as never)
        .select()
        .single();

      if (error) throw error;
      return data as ContactInteraction;
    } catch (err: unknown) {
      log.error('Error adding interaction', err);
      reportError({
        message: 'Erro ao adicionar interação',
        type: 'network-error',
        error: err instanceof Error ? err : undefined,
        metadata: { contactId, interaction }
      });
      // Sem aviso, a chamada some do historico do contato e o agente so descobre
      // quando o cliente reclama que o ultimo atendimento nao aparece.
      toast.error('Não foi possível registrar a interação no histórico do contato');
      return null;
    }
  }, []);

  const findOrCreateContact = useCallback(async (phone: string, name?: string): Promise<Contact | null> => {
    const existing = await getContactByPhone(phone);
    if (existing) return existing;

    return createContact({
      name: name || `Contato ${phone}`,
      phone: phone.replace(/\D/g, ''),
      source: 'auto'
    });
  }, [getContactByPhone, createContact]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  return {
    contacts,
    isLoading,
    error,
      totalCount,
      hasMore,
      loadingMore,
      loadMore,
    fetchContacts,
    getContactByPhone,
    createContact,
    updateContact,
    deleteContact,
    getContactInteractions,
    addContactInteraction,
    findOrCreateContact
  };
};

