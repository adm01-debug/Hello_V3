import { useTrunkFailoverMonitor } from "@/hooks/useTrunkFailoverMonitor";
import { useQualityAlerts } from "@/hooks/useQualityAlerts";
import { useNotificationPreferences } from "@/hooks/useNotificationPreferences";

export function GlobalServices() {
  // Carrega a preferencia de audio no login para a captura (eco/ruido/ganho)
  // respeitar a escolha feita em Configuracoes antes da primeira chamada.
  useNotificationPreferences();
  useTrunkFailoverMonitor();
  useQualityAlerts();
  return null;
}
