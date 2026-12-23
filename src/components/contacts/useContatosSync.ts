import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';
import { useContatosCrm } from '@/hooks/useContatosCrm';
import type { Contact, CreateContactInput } from '@/hooks/useContacts';

const log = logger.create('ContatosSync');

interface Options {
  contacts: Contact[];
  createContact: (input: CreateContactInput) => Promise<Contact | null>;
  fetchContacts: () => Promise<unknown> | void;
}

const normalizarNome = (nome: string | null | undefined) =>
  (nome ?? '').toLowerCase().replace(/\s+/g, ' ').trim();

const digitos = (valor: string | null | undefined) => (valor ?? '').replace(/\D/g, '');

/**
 * Substitui o `useBitrixSync` (que importava `crm.contact.list` do Bitrix24 e
 * gravava com `source: 'bitrix24'`). Agora a fonte e o proprio `contacts`: a
 * sincronizacao so confere se a tela esta vendo tudo o que ja existe aqui
 * (importacoes antigas, contatos criados por outro usuario) e traz o que falta,
 * sem duplicar pessoa por causa de formatacao de telefone.
 */
export function useContatosSync({ contacts, createContact, fetchContacts }: Options) {
  const { getContacts, isLoading: contatosLoading } = useContatosCrm();
  const [isSyncing, setIsSyncing] = useState(false);

  const sincronizar = useCallback(async () => {
    setIsSyncing(true);
    try {
      const doCrm = await getContacts();
      if (!doCrm || doCrm.length === 0) {
        toast.info('Nenhum contato no CRM proprio ainda');
        return;
      }

      const nomes = new Set(contacts.map((c) => normalizarNome(c.name)));
      const telefones = new Set(
        contacts.flatMap((c) => {
          const d = digitos(c.phone);
          // Ultimos 8 digitos cobrem o nono digito e o DDD escrito de formas
          // diferentes (11 9999-1111 x 11999991111).
          return d.length >= 8 ? [d, d.slice(-8)] : d ? [d] : [];
        }),
      );

      let importados = 0;
      for (const c of doCrm) {
        const d = digitos(c.phone);
        const jaExiste =
          telefones.has(d) ||
          (d.length >= 8 && telefones.has(d.slice(-8))) ||
          (normalizarNome(c.name) && nomes.has(normalizarNome(c.name)));
        if (jaExiste) continue;

        const criado = await createContact({
          name: c.name || `Contato ${d}`,
          phone: c.phone ?? undefined,
          email: c.email ?? undefined,
          company: c.company ?? undefined,
          position: c.position ?? undefined,
          source: 'auto',
        });
        if (!criado) continue;
        importados++;
        nomes.add(normalizarNome(criado.name));
        if (d) telefones.add(d);
      }

      await fetchContacts();
      if (importados > 0) {
        toast.success('Sincronizacao concluida', {
          description: `${importados} contato(s) do CRM acrescentado(s) a agenda`,
        });
      } else {
        toast.success('Agenda ja estava em dia com o CRM');
      }
    } catch (error) {
      log.error('falha ao sincronizar a agenda com o CRM', error);
      toast.error('Erro ao sincronizar com o CRM');
    } finally {
      setIsSyncing(false);
    }
  }, [getContacts, contacts, createContact, fetchContacts]);

  return {
    sincronizarComRede: sincronizar,
    isSyncing,
    carregandoRede: contatosLoading,
  };
}