import { useEffect, useState } from 'react';

export interface CallMediaInfo {
  /** Rotulo curto do codec de audio recebido (ex.: OPUS, PCMU). */
  codec: string | null;
  /** RTT medido no transporte WebRTC, em ms. */
  rttMs: number | null;
}

const ROTULOS: Record<string, string> = {
  opus: 'OPUS',
  pcmu: 'PCMU',
  pcma: 'PCMA',
  g722: 'G.722',
  isac: 'iSAC',
  ilbc: 'iLBC',
  red: 'RED',
};

/** 'audio/opus' -> 'OPUS'. Devolve null quando nao ha mimeType util. */
export function rotuloCodec(mimeType: string | null | undefined): string | null {
  if (!mimeType) return null;
  const base = mimeType.split(';')[0]?.trim() ?? '';
  const subtipo = base.split('/')[1]?.trim().toLowerCase() ?? '';
  if (!subtipo) return null;
  return ROTULOS[subtipo] ?? subtipo.toUpperCase();
}

type RelatorioStats = Record<string, unknown>;

function lerCodec(s: RTCStatsReport): string | null {
  const codecs = new Map<string, string>();
  let codecId: string | null = null;
  s.forEach((relatorio) => {
    const r = relatorio as RelatorioStats;
    if (r.type === 'codec' && typeof r.id === 'string' && typeof r.mimeType === 'string') {
      codecs.set(r.id, r.mimeType);
    }
    if (
      r.type === 'inbound-rtp' &&
      (r.kind === 'audio' || r.mediaType === 'audio') &&
      codecId === null &&
      typeof r.codecId === 'string'
    ) {
      codecId = r.codecId;
    }
  });
  return codecId ? rotuloCodec(codecs.get(codecId)) : null;
}

function lerRtt(s: RTCStatsReport): number | null {
  let rtt: number | null = null;
  s.forEach((relatorio) => {
    const r = relatorio as RelatorioStats;
    if (rtt === null && r.type === 'remote-inbound-rtp' && typeof r.roundTripTime === 'number') {
      rtt = r.roundTripTime * 1000;
    }
    if (
      rtt === null &&
      r.type === 'candidate-pair' &&
      r.state === 'succeeded' &&
      typeof r.currentRoundTripTime === 'number'
    ) {
      rtt = r.currentRoundTripTime * 1000;
    }
  });
  return rtt === null ? null : Math.round(rtt);
}

/**
 * Le codec e RTT reais da chamada direto do RTCPeerConnection.
 *
 * Durante a chamada a UI mostrava 'Latencia: 45ms' e 'Codec: OPUS' literais --
 * dois numeros que nunca vinham do navegador. Aqui a leitura vem de
 * `pc.getStats()` (inbound-rtp + codec + remote-inbound-rtp/candidate-pair);
 * sem medicao a UI mostra '--' em vez de inventar valor.
 */
export function useCallMediaInfo(pc: RTCPeerConnection | null, intervaloMs = 5000): CallMediaInfo {
  const [info, setInfo] = useState<CallMediaInfo>({ codec: null, rttMs: null });

  useEffect(() => {
    if (!pc) {
      setInfo({ codec: null, rttMs: null });
      return;
    }

    let vivo = true;

    const coletar = async () => {
      if (pc.connectionState === 'closed') return;
      try {
        const stats = await pc.getStats();
        if (!vivo) return;
        setInfo({ codec: lerCodec(stats), rttMs: lerRtt(stats) });
      } catch {
        // getStats pode falhar durante o teardown da chamada; mantem o ultimo valor lido.
      }
    };

    void coletar();
    const id = window.setInterval(() => void coletar(), intervaloMs);
    return () => {
      vivo = false;
      window.clearInterval(id);
    };
  }, [pc, intervaloMs]);

  return info;
}
