/**
 * Configuração central de ICE servers para WebRTC.
 *
 * O TURN (relay) não usa mais credencial estática no bundle: `VITE_TURN_*` era
 * substituída no build, então a credencial ia inteira para o JavaScript
 * público. Agora a credencial é efêmera e vem de `turn-credentials` (etapa 024):
 * HMAC-SHA1 com validade de 1 hora, servido só para usuário logado.
 *
 * Degradação: qualquer falha na edge devolve só STUN — perder o relay é pior
 * que perder a chamada inteira, mas lançar exceção aqui derrubaria o softphone.
 */
const STUN_SERVERS: RTCIceServer[] = [
  { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] },
  { urls: "stun:stun.cloudflare.com:3478" },
];

type CredencialTurn = { urls: string[]; username: string; credential: string; expires_at: number };

let cache: { valor: RTCIceServer; expiraEm: number } | null = null;

/** Renova 5 minutos antes de expirar para a chamada nunca começar com credencial vencida. */
const MARGEM_SEGUNDOS = 300;

async function credencialTurn(): Promise<RTCIceServer | null> {
  const agora = Math.floor(Date.now() / 1000);
  if (cache && cache.expiraEm - MARGEM_SEGUNDOS > agora) return cache.valor;

  try {
    const { supabase } = await import("@/integrations/supabase/client");
    const { data, error } = await supabase.functions.invoke("turn-credentials", { body: {} });
    if (error) throw error;

    const c = data as CredencialTurn | null;
    if (!c || !c.urls?.length || !c.username || !c.credential) return null;

    const valor: RTCIceServer = { urls: c.urls, username: c.username, credential: c.credential };
    cache = { valor, expiraEm: c.expires_at ?? agora + 3600 };
    return valor;
  } catch (error) {
    console.warn("webrtc-config: credencial TURN indisponível, usando apenas STUN", error);
    return null;
  }
}

/** ICE servers para a chamada. Nunca lança: sem TURN, devolve os STUN públicos. */
export async function getIceServers(): Promise<RTCIceServer[]> {
  const turn = await credencialTurn();
  return turn ? [...STUN_SERVERS, turn] : [...STUN_SERVERS];
}

/** Só para teste: descarta a credencial em cache. */
export function limparCacheIceServers(): void {
  cache = null;
}

export const RECOMMENDED_AUDIO_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
};
