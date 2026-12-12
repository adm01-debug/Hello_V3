// Decisao de saude do tronco, isolada do handler para poder ser testada sem
// rede. O healthcheck antigo fazia HEAD HTTP no host do SIP: respondia 200 e o
// tronco ganhava "healthy" mesmo com o registro SIP morto (achado E2-22).
export type Transporte =
  | "tcp"
  | "tls"
  | "udp"
  | "wss"
  | "ws"
  | "http"
  | "https";

export interface DestinoSip {
  host: string;
  porta: number;
  transporte: Transporte;
}

export interface SaudeTronco {
  status: "healthy" | "degraded" | "offline";
  motivo: string;
}

const PORTA_PADRAO: Record<string, number> = {
  tcp: 5060,
  udp: 5060,
  tls: 5061,
  wss: 5061,
  ws: 5060,
  http: 5060,
  https: 5061,
};

/** Aceita "host", "host:5070", "sip:host", "sip:host;transport=tcp" e "wss://host". */
export function parseSipServer(
  sipServer: string | null | undefined,
  transport: string | null | undefined,
): DestinoSip | null {
  const bruto = (sipServer ?? "").trim();
  if (!bruto) return null;

  const semSchema = bruto.replace(
    /^(sips?|tls|wss?|udp|tcp|https?):(\/\/)?/i,
    "",
  );
  const [hostComPorta, ...parametros] = semSchema.split(";");
  const [host, portaTexto] = hostComPorta.split(":");
  if (!host) return null;

  let transporte = (transport ?? "").trim().toLowerCase() as Transporte;
  const paramTransporte = parametros
    .map((p) => p.trim().toLowerCase())
    .find((p) => p.startsWith("transport="));
  if (paramTransporte) transporte = paramTransporte.split("=")[1] as Transporte;
  if (!(transporte in PORTA_PADRAO)) {
    transporte = /^sips?:/i.test(bruto) ? "tls" : "tcp";
  }

  const porta = portaTexto ? Number(portaTexto) : PORTA_PADRAO[transporte];
  if (!Number.isInteger(porta) || porta <= 0 || porta > 65535) return null;

  return { host, porta, transporte };
}

/** OPTIONS sem corpo: pedido de capacidade que qualquer UAS SIP deve responder. */
export function montarOptionsSip(
  destino: DestinoSip,
  ramal = "healthcheck",
): string {
  const callId = `${Date.now()}-${
    Math.floor(Math.random() * 1e6)
  }@healthcheck.local`;
  return [
    `OPTIONS sip:${destino.host} SIP/2.0`,
    `Via: SIP/2.0/${destino.transporte.toUpperCase()} ${destino.host}:${destino.porta};branch=z9hG4bK${Date.now()}`,
    "Max-Forwards: 70",
    `To: <sip:${destino.host}>`,
    `From: <sip:${ramal}@healthcheck.local>;tag=${Date.now()}`,
    `Call-ID: ${callId}`,
    "CSeq: 1 OPTIONS",
    `Contact: <sip:${ramal}@healthcheck.local>`,
    "User-Agent: HelloV3-Healthcheck",
    "Content-Length: 0",
    "",
    "",
  ].join("\r\n");
}

/** Extrai o codigo da linha de status SIP/2.0 da resposta. */
export function codigoRespostaSip(bruto: string): number | null {
  const casamento = /^SIP\/2\.0\s+(\d{3})/m.exec(bruto ?? "");
  return casamento ? Number(casamento[1]) : null;
}

/**
 * Classifica a saude a partir do que foi realmente medido.
 * Regra central: so existe "healthy" quando o proprio SIP respondeu. O caminho
 * HTTP de emergencia prova alcance de host, nunca saude do registro SIP.
 */
export function classificarSaude(medicao: {
  metodo: "sip" | "http";
  conectou: boolean;
  codigoSip: number | null;
  latenciaMs: number;
  erro?: string;
}): SaudeTronco {
  const { metodo, conectou, codigoSip, latenciaMs, erro } = medicao;

  if (!conectou) {
    return { status: "offline", motivo: erro ?? "host inalcancavel" };
  }

  if (metodo === "http") {
    return {
      status: "degraded",
      motivo: "host responde HTTP, mas o registro SIP nao foi medido",
    };
  }

  if (codigoSip === null) {
    return {
      status: "degraded",
      motivo: "conectou na porta SIP sem resposta SIP valida",
    };
  }

  if (codigoSip >= 500) {
    return { status: "offline", motivo: `SIP respondeu ${codigoSip}` };
  }

  return {
    status: latenciaMs < 300 ? "healthy" : "degraded",
    motivo: `SIP respondeu ${codigoSip}`,
  };
}
