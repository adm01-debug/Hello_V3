import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { COUNTRIES } from '@/lib/geo-countries';

export interface GeoSettings {
  id: string;
  enabled: boolean;
  mode: string;
  log_blocked_attempts: boolean;
  notify_on_block: boolean;
}

export interface GeoRestriction {
  id: string;
  country_code: string;
  country_name: string;
  restriction_type: string;
  reason: string | null;
  created_at: string;
  created_by: string | null;
}

export function useGeoBlocking() {
  const queryClient = useQueryClient();
  const [selectedCountry, setSelectedCountry] = useState('');
  const [reason, setReason] = useState('');
  const [testIp, setTestIp] = useState('');
  const [testResult, setTestResult] = useState<Record<string, unknown> | null>(null);

  const { data: settings, isLoading: settingsLoading } = useQuery({
    queryKey: ['geo-settings'],
    queryFn: async () => {
      const { data, error } = await supabase.from('geo_settings').select('*').limit(1).maybeSingle();
      if (error) throw error;
      return data as GeoSettings | null;
    },
  });

  const { data: restrictions = [], isLoading: restrictionsLoading } = useQuery({
    queryKey: ['geo-restrictions'],
    queryFn: async () => {
      const { data, error } = await supabase.from('geo_restrictions').select('*').order('country_name', { ascending: true });
      if (error) throw error;
      return data as GeoRestriction[];
    },
  });

  const { data: accessLogs = [] } = useQuery({
    queryKey: ['geo-access-logs'],
    queryFn: async () => {
      const { data, error } = await supabase.from('geo_access_logs').select('*').order('created_at', { ascending: false }).limit(50);
      if (error) throw error;
      return data;
    },
  });

  // `geo_settings.mode` so aceita 'allowlist'/'blocklist' (CHECK no banco).
  const mode: 'allowlist' | 'blocklist' = settings?.mode === 'blocklist' ? 'blocklist' : 'allowlist';
  const restrictionType = mode === 'blocklist' ? 'blocked' : 'allowed';
  const listLabel = mode === 'blocklist' ? 'blacklist' : 'whitelist';

  const initializeSettings = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.from('geo_settings').insert({ enabled: false, mode: 'allowlist', log_blocked_attempts: true, notify_on_block: false }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['geo-settings'] }),
  });

  const updateSettings = useMutation({
    mutationFn: async (updates: Partial<GeoSettings>) => {
      if (!settings?.id) return;
      // Etapa 142 (A-068): ligar o bloqueio com a lista do modo vazia era o que
      // fazia a edge liberar todo mundo com a tela dizendo "ativo". O caso deixa
      // de existir: nao se liga sem lista. A constraint do banco repete a regra.
      if (updates.enabled === true) {
        const modoAlvo = (updates.mode ?? settings.mode) === 'blocklist' ? 'blocklist' : 'allowlist';
        const tipo = modoAlvo === 'blocklist' ? 'blocked' : 'allowed';
        if (restrictions.filter((r) => r.restriction_type === tipo).length === 0) {
          throw new Error(
            modoAlvo === 'blocklist'
              ? 'Adicione ao menos um país na blacklist antes de ativar o bloqueio'
              : 'Adicione ao menos um país na whitelist antes de ativar o bloqueio',
          );
        }
      }
      const { error } = await supabase.from('geo_settings').update(updates).eq('id', settings.id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['geo-settings'] }); toast.success('Configurações atualizadas'); },
    onError: (err) => toast.error('Configurações não atualizadas', {
      description: err instanceof Error ? err.message : 'Erro ao atualizar configurações',
    }),
  });

  const addCountry = useMutation({
    mutationFn: async () => {
      const country = COUNTRIES.find(c => c.code === selectedCountry);
      if (!country) throw new Error('País não encontrado');
      // O CHECK em produção recusa 'allow'/'block': gravar o valor errado fazia o
      // botão "Adicionar" falhar sempre, sem nenhum país entrar na lista.
      const { error } = await supabase.from('geo_restrictions').insert({ country_code: country.code, country_name: country.name, restriction_type: restrictionType, reason: reason || null });
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['geo-restrictions'] }); setSelectedCountry(''); setReason(''); toast.success(`País adicionado à ${listLabel}`); },
    onError: (error: Error) => { toast.error(error.message.includes('duplicate') ? 'Este país já está na lista' : 'Erro ao adicionar país'); },
  });

  const removeCountry = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('geo_restrictions').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['geo-restrictions'] }); toast.success(`País removido da ${listLabel}`); },
    onError: () => toast.error('Erro ao remover país'),
  });

  const testGeoValidation = useMutation({
    mutationFn: async (ip: string) => {
      const { data, error } = await supabase.functions.invoke('validate-geo', { body: { ip_address: ip } });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      setTestResult(data as Record<string, unknown>);
      if (data?.allowed) toast.success('IP permitido', { description: `País: ${data.country_name || 'Desconhecido'}` });
      else toast.error('IP bloqueado', { description: `País: ${data.country_name || 'Desconhecido'} — ${data.reason || 'Não autorizado'}` });
    },
    onError: () => toast.error('Erro ao validar IP'),
  });

  useEffect(() => {
    if (!settingsLoading && !settings) initializeSettings.mutate();
    // Motivo: `initializeSettings` e o objeto da mutation, com identidade nova a cada render; incluido, a mutation dispararia em laco.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsLoading, settings]);

  // Lista do modo atual: cada país aparece uma vez (UNIQUE em country_code), então o
  // mesmo país não pode estar nas duas listas ao mesmo tempo.
  const modeCountries = restrictions.filter(r => r.restriction_type === restrictionType);
  const availableCountries = COUNTRIES.filter(c => !modeCountries.some(r => r.country_code === c.code));
  const blockedLogs = accessLogs.filter(log => log.action === 'blocked');

  return {
    settings, settingsLoading, restrictionsLoading,
    selectedCountry, setSelectedCountry, reason, setReason,
    testIp, setTestIp, testResult,
    mode, listLabel, modeCountries, availableCountries, blockedLogs,
    updateSettings, addCountry, removeCountry, testGeoValidation,
  };
}
