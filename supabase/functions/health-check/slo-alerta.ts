/**
 * Decisao de alerta de SLO, isolada do handler para ser testavel sem banco.
 *
 * Antes desta correcao (achado C1) a violacao de SLO so virava `logError`: o
 * painel mostrava o problema para quem abrisse a pagina, e ninguem era avisado.
 * O alerta agora vira notificacao na caixa de admins/supervisores, com chave de
 * deduplicacao por janela para nao repetir a cada verificacao.
 */

export type SeveridadeAlerta = "warning" | "critical";

export interface AlertaSlo {
  chave: string;
  titulo: string;
  mensagem: string;
  severidade: SeveridadeAlerta;
  categoria: "slo";
}

export interface EntradaDecisao {
  overall: "operational" | "degraded" | "outage" | "unknown";
  componentesFora: string[];
  componentesBudgetEsgotado: string[];
  agora: Date;
  janelaMinutos: number;
}

/** Janela truncada: 1 identificador estavel por periodo, para deduplicar. */
export function bucketDe(agora: Date, janelaMinutos: number): number {
  const janela = Math.max(1, Math.floor(janelaMinutos));
  return Math.floor(agora.getTime() / (janela * 60 * 1000));
}

const ROTULO: Record<string, string> = {
  trunks: "troncos VoIP",
  webhooks: "webhooks",
  database: "banco de dados",
};

export function decidirAlerta(entrada: EntradaDecisao): AlertaSlo | null {
  const {
    overall,
    componentesFora,
    componentesBudgetEsgotado,
    agora,
    janelaMinutos,
  } = entrada;
  const bucket = bucketDe(agora, janelaMinutos);

  if (overall === "outage" || overall === "degraded") {
    const nomes = componentesFora.map((c) => ROTULO[c] ?? c);
    const severidade: SeveridadeAlerta = overall === "outage"
      ? "critical"
      : "warning";
    return {
      chave: `slo:${overall}:${bucket}`,
      titulo: overall === "outage"
        ? "SLO violado: componente fora do ar"
        : "SLO degradado",
      mensagem: nomes.length
        ? `Componentes afetados: ${
          nomes.join(", ")
        }. Janela de ${janelaMinutos} min.`
        : `Status geral ${overall} na janela de ${janelaMinutos} min.`,
      severidade,
      categoria: "slo",
    };
  }

  if (componentesBudgetEsgotado.length > 0) {
    const nomes = componentesBudgetEsgotado.map((c) => ROTULO[c] ?? c);
    return {
      chave: `slo:budget:${bucket}`,
      titulo: "Error budget esgotado",
      mensagem: `Tolerancia de falha consumida em ${
        nomes.join(", ")
      } antes do fim da janela de ${janelaMinutos} min.`,
      severidade: "warning",
      categoria: "slo",
    };
  }

  return null;
}

export interface PreferenciaNotificacao {
  user_id: string;
  categories?: Record<string, boolean> | null;
  quiet_hours_enabled?: boolean | null;
  quiet_hours_start?: string | null;
  quiet_hours_end?: string | null;
}

/** Mesmas regras de `send-notification`: categoria desligada e horario silencioso. */
export function deveReceber(
  preferencia: PreferenciaNotificacao | undefined,
  severidade: SeveridadeAlerta,
  agora: Date,
): boolean {
  if (!preferencia) return true;

  const categorias = preferencia.categories ?? null;
  if (categorias && categorias["slo"] === false) return false;

  if (
    preferencia.quiet_hours_enabled && preferencia.quiet_hours_start &&
    preferencia.quiet_hours_end
  ) {
    const atual = `${String(agora.getHours()).padStart(2, "0")}:${
      String(agora.getMinutes()).padStart(2, "0")
    }`;
    // TIME do Postgres chega como HH:MM:SS; a comparacao e por HH:MM.
    const inicio = preferencia.quiet_hours_start.slice(0, 5);
    const fim = preferencia.quiet_hours_end.slice(0, 5);
    const dentro = inicio <= fim
      ? atual >= inicio && atual <= fim
      : atual >= inicio || atual <= fim;
    // Alerta critico fura o horario silencioso, igual ao send-notification.
    if (dentro && severidade !== "critical") return false;
  }

  return true;
}

export function filtrarDestinatarios(
  ids: string[],
  preferencias: PreferenciaNotificacao[],
  severidade: SeveridadeAlerta,
  agora: Date,
): string[] {
  const porUsuario = new Map(preferencias.map((p) => [p.user_id, p]));
  return ids.filter((id) => deveReceber(porUsuario.get(id), severidade, agora));
}
