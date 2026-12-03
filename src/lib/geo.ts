import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';

export interface GeoInfo {
  ip: string | null;
  country?: string;
  city?: string;
  countryCode?: string;
}

/**
 * IP e pais do acesso, obtidos pela edge `validate-geo`.
 *
 * E o mesmo caminho que decide o bloqueio geografico do login, com o IP lido dos
 * cabecalhos no servidor. Antes, Login, `useSessionManager` e `useDeviceDetection`
 * consultavam um provedor externo direto do navegador -- mandando o IP de quem abre
 * a tela para um terceiro e dependendo da rede do usuario (etapa 228).
 */
export async function fetchGeoInfo(clientIp?: string): Promise<GeoInfo> {
  try {
    const { data, error } = await supabase.functions.invoke('validate-geo', {
      body: { ip_address: clientIp ?? null },
    });
    if (error) throw error;
    return {
      ip: clientIp || data?.ip || null,
      country: data?.countryName || data?.country || undefined,
      countryCode: data?.country || undefined,
      city: data?.city || undefined,
    };
  } catch (error) {
    logger.create('Geo').warn('Nao foi possivel obter IP e pais', error);
    return { ip: clientIp || null };
  }
}
