import type { Json } from '@/integrations/supabase/types';
import { logger } from '@/lib/logger';
const log = logger.create('DNCCompliance');

import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  avaliarRegrasDeDiscagem,
  comoNumero,
  consentimentoVigente,
  mesmoTelefone,
  type ConsentimentoDoNumero,
  type HistoricoDoNumero,
} from '@/lib/compliance/discagem';

/** Inicio do dia no fuso de Brasilia, como ISO — o "dia" das regras e o do cliente. */
function inicioDoDiaIso(): string {
  const agora = new Date();
  const meiaNoite = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  return meiaNoite.toISOString();
}
import { toast } from 'sonner';

export interface DNCBulkImportResult {
  success: number;
  failed: number;
  duplicates: number;
}

interface DNCEntry {
  id: string;
  phone: string;
  phone_normalized: string;
  reason: string;
  source: string;
  added_by: string | null;
  notes: string | null;
  expires_at: string | null;
  is_active: boolean;
  removed_by?: string | null;
  removed_at?: string | null;
  removal_reason?: string | null;
  created_at: string;
  updated_at: string;
}

interface CallingHoursConfig {
  id: string;
  region_code: string;
  region_name: string;
  timezone: string;
  weekday_start: string;
  weekday_end: string;
  saturday_start: string | null;
  saturday_end: string | null;
  sunday_allowed: boolean;
  sunday_start: string | null;
  sunday_end: string | null;
  holidays_allowed: boolean;
  is_active: boolean;
}

interface ComplianceSetting {
  id: string;
  setting_key: string;
  setting_value: Json;
  description: string | null;
}

interface CallingHoursCheck {
  can_call: boolean;
  reason: string;
  current_time?: string;
  timezone?: string;
  day_of_week?: number;
}

export function useDNCCompliance() {
  
  const queryClient = useQueryClient();
  const [isChecking, setIsChecking] = useState(false);

  // Fetch DNC List
  const { data: dncList = [], isLoading: isLoadingDNC } = useQuery({
    queryKey: ['dnc-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('dnc_list')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as DNCEntry[];
    },
  });

  // Fetch Calling Hours Config
  const { data: callingHours = [], isLoading: isLoadingHours } = useQuery({
    queryKey: ['calling-hours-config'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('calling_hours_config')
        .select('*')
        .order('region_code');
      
      if (error) throw error;
      return data as CallingHoursConfig[];
    },
  });

  // Fetch Compliance Settings
  const { data: settings = [], isLoading: isLoadingSettings } = useQuery({
    queryKey: ['compliance-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('compliance_settings')
        .select('*')
        .order('setting_key');
      
      if (error) throw error;
      return data as ComplianceSetting[];
    },
  });

  // Check if phone is in DNC
  const checkDNC = useCallback(async (phone: string): Promise<boolean> => {
    setIsChecking(true);
    try {
      const { data, error } = await supabase.rpc('check_dnc', { p_phone: phone });
      if (error) throw error;
      return data as boolean;
    } catch (error) {
      // Etapa 035: falha de leitura nao pode virar "nao esta na DNC". Quem
      // chama (preDialCheck) decide o bloqueio; engolir aqui liberava a
      // discagem quando o RPC estava fora do ar ou sem permissao.
      log.error('Error checking DNC:', error);
      throw error;
    } finally {
      setIsChecking(false);
    }
  }, []);

  // Check calling hours
  const checkCallingHours = useCallback(async (regionCode: string = 'BR'): Promise<CallingHoursCheck> => {
    try {
      const { data, error } = await supabase.rpc('check_calling_hours', { p_region_code: regionCode });
      if (error) throw error;
      return data as unknown as CallingHoursCheck;
    } catch (error) {
      // Mesmo motivo do checkDNC: devolver can_call=true escondia a falha.
      log.error('Error checking calling hours:', error);
      throw error;
    }
  }, []);

  // Add to DNC
  const addToDNCMutation = useMutation({
    mutationFn: async ({ 
      phone, 
      reason = 'manual', 
      source = 'manual', 
      notes = null,
      expiresAt = null 
    }: { 
      phone: string; 
      reason?: string; 
      source?: string; 
      notes?: string | null;
      expiresAt?: string | null;
    }) => {
      const { data, error } = await supabase.rpc('add_to_dnc', {
        p_phone: phone,
        p_reason: reason,
        p_source: source,
        p_notes: notes ?? undefined,
        p_expires_at: expiresAt ?? undefined,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dnc-list'] });
      toast.success('Número adicionado', { description: 'O número foi adicionado à lista DNC com sucesso.' });
    },
    onError: (error: Error) => {
      toast.error('Erro ao adicionar', { description: (error instanceof Error ? error.message : String(error)) });
    },
  });

  // Remove from DNC (deactivate)
  const removeFromDNCMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('dnc_list')
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dnc-list'] });
      toast.success('Número removido', { description: 'O número foi removido da lista DNC.' });
    },
    onError: (error: Error) => {
      toast.error('Erro ao remover', { description: (error instanceof Error ? error.message : String(error)) });
    },
  });

  // Edita motivo, observacao e validade de uma entrada existente (etapa 175).
  // O autor e a data da remocao continuam sendo carimbados pelo gatilho do banco.
  const updateDNCMutation = useMutation({
    mutationFn: async (payload: {
      id: string;
      reason?: string;
      notes?: string | null;
      expires_at?: string | null;
    }) => {
      const { id, ...fields } = payload;
      const { error } = await supabase
        .from('dnc_list')
        .update({ ...fields, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dnc-list'] });
      toast.success('Entrada atualizada', { description: 'Motivo, observação e validade foram salvos.' });
    },
    onError: (error: Error) => {
      toast.error('Erro ao atualizar', { description: (error instanceof Error ? error.message : String(error)) });
    },
  });

  // Update compliance setting
  const updateSettingMutation = useMutation({
    mutationFn: async ({ key, value }: { key: string; value: Json }) => {
      const { error } = await supabase
        .from('compliance_settings')
        .update({ 
          setting_value: JSON.stringify(value),
          updated_at: new Date().toISOString()
        })
        .eq('setting_key', key);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance-settings'] });
      toast.success('Configuração atualizada', { description: 'A configuração de compliance foi salva.' });
    },
    onError: (error: Error) => {
      toast.error('Erro ao salvar', { description: (error instanceof Error ? error.message : String(error)) });
    },
  });

  // Bulk import DNC
  const bulkImportDNC = useCallback(async (phones: string[], reason: string = 'import', source: string = 'bulk_import'): Promise<DNCBulkImportResult> => {
    const results: DNCBulkImportResult = {
      success: 0,
      failed: 0,
      duplicates: 0,
    };

    for (const phone of phones) {
      // postgrest-js nao lanca: devolve { error } (shouldThrowOnError = false).
      // O try/catch anterior contava todo telefone recusado pelo banco como sucesso (A-025).
      const { error } = await supabase.rpc('add_to_dnc', {
        p_phone: phone,
        p_reason: reason,
        p_source: source,
        p_notes: undefined,
        p_expires_at: undefined,
      });
      if (!error) {
        results.success++;
      } else if (String(error.message ?? '').includes('duplicate')) {
        results.duplicates++;
      } else {
        results.failed++;
      }
    }

    queryClient.invalidateQueries({ queryKey: ['dnc-list'] });
    return results;
  }, [queryClient]);

  // Get setting value helper
  const getSettingValue = useCallback((key: string, defaultValue: unknown = null) => {
    const setting = settings.find(s => s.setting_key === key);
    if (!setting) return defaultValue;
    try {
      return JSON.parse(String(setting.setting_value));
    } catch {
      return setting.setting_value;
    }
  }, [settings]);

  // Pre-dial compliance check
  const preDialCheck = useCallback(async (phone: string, regionCode: string = 'BR'): Promise<{
    canDial: boolean;
    reasons: string[];
  }> => {
    const reasons: string[] = [];

    // Etapa 035: fail-closed. Se a verificacao nao puder ser feita, a
    // discagem nao acontece -- o risco de ligar para numero da DNC ou fora do
    // horario legal e maior que o de uma chamada nao sair.
    const mensagem = (error: unknown) => (error instanceof Error ? error.message : String(error));

    // Check DNC
    const isDNC = getSettingValue('dnc_enabled', true);
    if (isDNC) {
      try {
        const inDNC = await checkDNC(phone);
        if (inDNC) {
          reasons.push('Número está na lista DNC (Do Not Call)');
        }
      } catch (error) {
        reasons.push(`Não foi possível verificar a lista DNC (${mensagem(error)}). Discagem bloqueada por segurança.`);
      }
    }

    // Check calling hours
    const hoursEnabled = getSettingValue('calling_hours_enabled', true);
    if (hoursEnabled) {
      try {
        const hoursCheck = await checkCallingHours(regionCode);
        if (!hoursCheck.can_call) {
          reasons.push(hoursCheck.reason);
        }
      } catch (error) {
        reasons.push(`Não foi possível verificar o horário legal (${mensagem(error)}). Discagem bloqueada por segurança.`);
      }
    }

    // Etapa 121 (A-026): as tres regras que so existiam na tela passam a valer aqui.
    // Uma unica ida ao banco para as duas que dependem de historico.
    const maxTentativas = comoNumero(getSettingValue('max_attempts_per_day', 3), 3);
    const intervaloSegundos = comoNumero(getSettingValue('min_interval_between_calls', 3600), 3600);
    const lgpdExige = Boolean(getSettingValue('lgpd_consent_required', true));
    const digitos = phone.replace(/\D/g, '');

    let historico: HistoricoDoNumero | null = null;
    let consentimento: ConsentimentoDoNumero | null = null;

    if (digitos) {
      // O mesmo numero pode estar gravado com ou sem mascara; o `%` casa qualquer
      // variacao e o filtro por digitos e refeito aqui.
      const padrao = `%${digitos}%`;
      try {
        const [sessoes, consentimentos] = await Promise.all([
          supabase
            .from('call_sessions')
            .select('caller_phone, created_at')
            .eq('direction', 'outbound')
            .ilike('caller_phone', padrao)
            .gte('created_at', inicioDoDiaIso())
            .order('created_at', { ascending: false })
            .limit(200),
          lgpdExige
            ? supabase
                .from('consent_history')
                .select('phone, consent_given, revoked_at, expires_at, recorded_at')
                .ilike('phone', padrao)
                .order('recorded_at', { ascending: false })
                .limit(20)
            : Promise.resolve({ data: [] as Array<Record<string, unknown>>, error: null }),
        ]);

        if (sessoes.error) {
          reasons.push(`Não foi possível verificar o histórico de ligações (${mensagem(sessoes.error)}). Discagem bloqueada por segurança.`);
        } else {
          const doNumero = (sessoes.data ?? []).filter((r) =>
            typeof r.caller_phone === 'string' && mesmoTelefone(r.caller_phone, phone),
          );
          historico = {
            tentativasNoDia: doNumero.length,
            ultimaTentativaEm: doNumero[0]?.created_at ?? null,
          };
        }

        if (lgpdExige) {
          if (consentimentos.error) {
            reasons.push(`Não foi possível verificar o consentimento LGPD (${mensagem(consentimentos.error)}). Discagem bloqueada por segurança.`);
          } else {
            const registros = (consentimentos.data ?? []).filter((r) =>
              mesmoTelefone((r as { phone?: string }).phone, phone),
            ) as Array<{ consent_given: boolean; revoked_at: string | null; expires_at: string | null; recorded_at: string | null }>;
            consentimento = consentimentoVigente(registros, new Date());
          }
        }
      } catch (error) {
        reasons.push(`Não foi possível aplicar as regras de discagem (${mensagem(error)}). Discagem bloqueada por segurança.`);
      }
    }

    for (const motivo of avaliarRegrasDeDiscagem({
      maxTentativasPorDia: maxTentativas,
      intervaloSegundos,
      historico,
      lgpdExigeConsentimento: lgpdExige,
      consentimento,
      agora: new Date(),
    }).motivos) {
      reasons.push(motivo);
    }

    return {
      canDial: reasons.length === 0,
      reasons,
    };
  }, [checkDNC, checkCallingHours, getSettingValue]);

  return {
    // Data
    dncList,
    callingHours,
    settings,
    
    // Loading states
    isLoadingDNC,
    isLoadingHours,
    isLoadingSettings,
    isChecking,
    
    // Functions
    checkDNC,
    checkCallingHours,
    preDialCheck,
    getSettingValue,
    bulkImportDNC,
    
    // Mutations
    addToDNC: addToDNCMutation.mutate,
    removeFromDNC: removeFromDNCMutation.mutate,
    updateDNC: updateDNCMutation.mutate,
    updateSetting: updateSettingMutation.mutate,
    
    // Mutation states
    isAddingToDNC: addToDNCMutation.isPending,
    isRemovingFromDNC: removeFromDNCMutation.isPending,
    isUpdatingDNC: updateDNCMutation.isPending,
  };
}
