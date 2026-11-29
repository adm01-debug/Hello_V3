import { logger } from '@/lib/logger';
import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { toast } from 'sonner';
import {
  startSyncAttempt,
  markSyncSuccess,
  markSyncFailure,
} from '@/lib/bitrix/sync-log';
import {
  shouldShortCircuit,
  recordSuccess,
  recordFailure,
  tripOpen,
  cooldownRemainingMs,
} from '@/lib/bitrix/circuit-breaker';
import {
  ehAcaoDeEscrita,
  statusTransitorio,
  statusDoErro,
  esperaDaTentativa,
} from '@/lib/bitrix/retry';

export interface BitrixContact {
  ID: string;
  NAME: string;
  LAST_NAME: string;
  PHONE: Array<{ VALUE: string; VALUE_TYPE: string }>;
  EMAIL: Array<{ VALUE: string; VALUE_TYPE: string }>;
}

export interface BitrixLead {
  ID: string;
  TITLE: string;
  NAME: string;
  PHONE: Array<{ VALUE: string; VALUE_TYPE: string }>;
  STATUS_ID: string;
  SOURCE_ID: string;
}

export interface BitrixDeal {
  ID: string;
  TITLE: string;
  STAGE_ID: string;
  OPPORTUNITY: string;
  CURRENCY_ID: string;
  CONTACT_ID: string;
}

export interface BitrixCallData {
  CALL_ID?: string;
  USER_PHONE_INNER?: string;
  USER_ID?: string;
  PHONE_NUMBER: string;
  TYPE: 1 | 2; // 1 = outbound, 2 = inbound
  CRM_CREATE?: 0 | 1;
  SHOW?: 0 | 1;
}

export const useBitrix = () => {
  const [isConfigured, setIsConfigured] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [contacts, setContacts] = useState<BitrixContact[]>([]);
  const [leads, setLeads] = useState<BitrixLead[]>([]);
  const [deals, setDeals] = useState<BitrixDeal[]>([]);

  const callBitrixApi = useCallback(async (action: string, params?: Record<string, unknown>, maxRetries = 2) => {
    // Circuit breaker client-side: se aberto, curto-circuita e informa o usuário
    if (shouldShortCircuit()) {
      const seconds = Math.ceil(cooldownRemainingMs() / 1000);
      toast.warning('Bitrix24 indisponível', {
        description: `Circuito aberto após falhas consecutivas. Nova tentativa em ${seconds}s.`,
      });
      return null;
    }

    setIsLoading(true);
    let lastError: unknown = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const { data, error } = await supabase.functions.invoke('bitrix-api', {
          body: { action, params }
        });

        // Servidor sinalizou circuito aberto → propaga estado local
        if (data?.circuit_open === true) {
          tripOpen();
          setIsLoading(false);
          toast.warning('Bitrix24 indisponível', {
            description: 'Circuito aberto no servidor. Aguarde alguns segundos.',
          });
          return null;
        }

        if (!error) {
          if (data?.configured === false) {
            setIsConfigured(false);
            setIsLoading(false);
            recordSuccess();
            return null;
          }
          setIsConfigured(true);
          setIsLoading(false);
          recordSuccess();
          return data;
        }

        lastError = error;
        const { status, retryAfterMs } = await statusDoErro(error);
        const podeRepetir = attempt < maxRetries
          && !ehAcaoDeEscrita(action)
          && statusTransitorio(status);
        if (podeRepetir) {
          await new Promise(r => setTimeout(r, esperaDaTentativa(attempt, retryAfterMs)));
          continue;
        }
        break;
      } catch (err) {
        lastError = err;
        // Falha de rede (sem resposta HTTP) e transitoria; escrita segue sem repetir.
        const { status, retryAfterMs } = await statusDoErro(err);
        const podeRepetir = attempt < maxRetries
          && !ehAcaoDeEscrita(action)
          && (status === null || statusTransitorio(status));
        if (podeRepetir) {
          await new Promise(r => setTimeout(r, esperaDaTentativa(attempt, retryAfterMs)));
          continue;
        }
        break;
      }
    }

    // Todas as tentativas falharam → contabiliza no breaker
    recordFailure();
    if (lastError) {
      logger.warn('bitrix-api falhou após retries', { action, error: String(lastError) });
    }
    setIsLoading(false);
    return null;
  }, []);

  const syncAgents = useCallback(async () => {
    setIsLoading(true);
    const attemptId = await startSyncAttempt('sync_agents');
    try {
      const result = await callBitrixApi('get_users', { FILTER: { ACTIVE: 'Y' } });
      if (!result?.data) {
        throw new Error('Bitrix24 não retornou dados de usuários');
      }
      const users = result.data;
      let failedUsers = 0;
      for (const user of users) {
        const { error: upsertError } = await supabase.from('bitrix_users').upsert({
          id: user.ID,
          name: user.NAME,
          last_name: user.LAST_NAME,
          email: user.EMAIL,
          work_phone: user.WORK_PHONE,
          personal_phone: user.PERSONAL_PHONE,
          active: user.ACTIVE === 'Y'
        });
        if (upsertError) {
          failedUsers += 1;
          logger.error('Falha ao salvar agente do Bitrix:', upsertError);
        }
      }
      if (failedUsers > 0) {
        throw new Error(`${failedUsers} de ${users.length} agentes não foram salvos`);
      }
      await markSyncSuccess(attemptId);
      toast.success('Agentes sincronizados com sucesso');
      return users;
    } catch (error) {
      logger.error('Error syncing agents:', error);
      await markSyncFailure(attemptId, error);
      toast.error('Erro ao sincronizar agentes', {
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setIsLoading(false);
    }
    return null;
  }, [callBitrixApi]);

  const syncDepartments = useCallback(async () => {
    setIsLoading(true);
    const attemptId = await startSyncAttempt('sync_departments');
    try {
      const result = await callBitrixApi('get_departments');
      if (!result?.data) {
        throw new Error('Bitrix24 não retornou departamentos');
      }
      const departments = result.data;
      let failedDepartments = 0;
      for (const dept of departments) {
        const { error: upsertError } = await supabase.from('bitrix_departments').upsert({
          id: dept.ID,
          name: dept.NAME,
          parent_id: dept.PARENT
        });
        if (upsertError) {
          failedDepartments += 1;
          logger.error('Falha ao salvar departamento do Bitrix:', upsertError);
        }
      }
      if (failedDepartments > 0) {
        throw new Error(`${failedDepartments} de ${departments.length} departamentos não foram salvos`);
      }
      await markSyncSuccess(attemptId);
      toast.success('Departamentos sincronizados');
      return departments;
    } catch (error) {
      logger.error('Error syncing departments:', error);
      await markSyncFailure(attemptId, error);
      toast.error('Erro ao sincronizar departamentos', {
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setIsLoading(false);
    }
    return null;
  }, [callBitrixApi]);

  const checkConfiguration = useCallback(async () => {
    const result = await callBitrixApi('get_user');
    return result?.configured === true;
  }, [callBitrixApi]);

  // CRM Functions
  const getContacts = useCallback(async (filter?: Record<string, unknown>) => {
    const result = await callBitrixApi('get_contacts', { filter, select: ['ID', 'NAME', 'LAST_NAME', 'PHONE', 'EMAIL'] });
    if (result?.data) {
      setContacts(result.data);
      return result.data;
    }
    return [];
  }, [callBitrixApi]);

  const getLeads = useCallback(async (filter?: Record<string, unknown>) => {
    const result = await callBitrixApi('get_leads', { filter, select: ['ID', 'TITLE', 'NAME', 'PHONE', 'STATUS_ID', 'SOURCE_ID'] });
    if (result?.data) {
      setLeads(result.data);
      return result.data;
    }
    return [];
  }, [callBitrixApi]);

   const createLead = useCallback(async (leadData: Partial<BitrixLead>) => {
     // 1. Tentar sincronização imediata
     const result = await callBitrixApi('create_lead', leadData);
     
     if (result?.success) {
       toast.success('Lead criado no Bitrix24');
       return result.data;
     }
 
     // 2. Se falhar por rede/indisponibilidade, enfileirar (offline-first strategy)
     const { error: queueError } = await supabase.from('crm_sync_queue').insert({
       action: 'create_lead',
       payload: leadData,
       status: 'pending'
     });
 
     if (!queueError) {
       toast.info('Lead agendado para sincronização', { 
         description: 'O Bitrix24 está temporariamente instável. Sincronizaremos em breve.' 
       });
       return { queued: true };
     }
 
     // Sem a fila o lead nao existe em lugar nenhum: avisar em vez de sumir calado.
     logger.error('Falha ao enfileirar lead para o Bitrix:', queueError);
     toast.error('Lead não salvo', {
       description: 'O Bitrix24 está fora do ar e a fila de sincronização recusou o registro. Cadastre o lead novamente em instantes.',
     });
     return { error: queueError.message };
   }, [callBitrixApi]);

  const getDeals = useCallback(async (filter?: Record<string, unknown>) => {
    const result = await callBitrixApi('get_deals', { filter, select: ['ID', 'TITLE', 'STAGE_ID', 'OPPORTUNITY', 'CURRENCY_ID', 'CONTACT_ID'] });
    if (result?.data) {
      setDeals(result.data);
      return result.data;
    }
    return [];
  }, [callBitrixApi]);

  // Telephony Functions
   const registerCall = useCallback(async (callData: BitrixCallData) => {
     const result = await callBitrixApi('register_call', callData as unknown as Record<string, unknown>);
     
     if (result?.success) {
       logger.create('Bitrix').debug('Call registered:', result.data);
       return result.data;
     }
 
     // Enfileirar registro de chamada se falhar
     const { error: queueError } = await supabase.from('crm_sync_queue').insert({
       action: 'register_call',
       payload: callData as unknown as Json,
       status: 'pending'
     });
     if (queueError) {
       // Sem a fila, o registro da chamada se perde: o chamador recebe null como falha.
       logger.error('Falha ao enfileirar registro de chamada:', queueError);
       toast.error('Chamada não registrada no Bitrix24', {
         description: 'O Bitrix24 está fora do ar e a fila de sincronização recusou o registro.',
       });
       return { error: queueError.message };
     }

     toast.info('Chamada agendada para sincronização', {
       description: 'O Bitrix24 está temporariamente instável. Registraremos a chamada em breve.',
     });
     return { queued: true };
   }, [callBitrixApi]);

  const finishCall = useCallback(async (callId: string, duration: number, statusCode: string = '200') => {
    const result = await callBitrixApi('finish_call', {
      CALL_ID: callId,
      DURATION: duration,
      STATUS_CODE: statusCode
    });
    if (result?.success) {
      logger.create('Bitrix').debug('Call finished:', result.data);
      return result.data;
    }
    return null;
  }, [callBitrixApi]);

  // Search contact by phone
  const findContactByPhone = useCallback(async (phone: string) => {
    const normalizedPhone = phone.replace(/\D/g, '');
    const result = await callBitrixApi('get_contacts', {
      filter: { PHONE: normalizedPhone },
      select: ['ID', 'NAME', 'LAST_NAME', 'PHONE', 'EMAIL']
    });
    return result?.data?.[0] || null;
  }, [callBitrixApi]);

  return {
    isConfigured,
    isLoading,
    contacts,
    leads,
    deals,
    checkConfiguration,
    getContacts,
    getLeads,
    createLead,
    getDeals,
    registerCall,
    finishCall,
    syncAgents,
    syncDepartments,
    findContactByPhone
  };
};
