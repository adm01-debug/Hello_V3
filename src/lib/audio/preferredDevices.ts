/**
 * Preferencia de microfone do agente.
 *
 * O aparelho escolhido em Configuracoes -> Audio precisa valer em tudo que abre o
 * microfone (softphone, gravacao, transcricao, comando de voz, biometria e o teste
 * de microfone). Sem isso o seletor da tela era decorativo.
 */
const MIC_STORAGE_KEY = 'audio:preferred-mic-id';

export interface AudioInputDevice {
  deviceId: string;
  label: string;
}

export function getPreferredMicrophoneId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = window.localStorage.getItem(MIC_STORAGE_KEY);
    return stored && stored.length > 0 ? stored : null;
  } catch {
    return null;
  }
}

export function setPreferredMicrophoneId(deviceId: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!deviceId || deviceId === 'default') {
      window.localStorage.removeItem(MIC_STORAGE_KEY);
    } else {
      window.localStorage.setItem(MIC_STORAGE_KEY, deviceId);
    }
  } catch {
    // localStorage bloqueado (modo privado/quota): a preferencia vale so na sessao.
  }
}

export async function listAudioInputDevices(): Promise<AudioInputDevice[]> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
    return [];
  }
  try {
    const all = await navigator.mediaDevices.enumerateDevices();
    return all
      .filter((device) => device.kind === 'audioinput')
      .map((device, index) => ({
        deviceId: device.deviceId || 'default',
        label: device.label || `Microfone ${index + 1}`,
      }));
  } catch {
    return [];
  }
}

function applyPreferredMic(
  constraints: MediaStreamConstraints,
  deviceId: string
): MediaStreamConstraints {
  const audio = constraints.audio;
  const audioConstraints = typeof audio === 'object' && audio !== null ? { ...audio } : {};
  return {
    ...constraints,
    audio: { ...audioConstraints, deviceId: { exact: deviceId } },
  };
}

/**
 * Abre o microfone respeitando o dispositivo escolhido em Configuracoes.
 * Se o aparelho sumiu (desconectado, permissao revogada) cai para o padrao do sistema
 * em vez de derrubar a chamada.
 */
export async function getUserMediaWithPreferredMicrophone(
  constraints: MediaStreamConstraints = { audio: true }
): Promise<MediaStream> {
  const preferredId = constraints.audio === false ? null : getPreferredMicrophoneId();
  if (!preferredId) {
    return navigator.mediaDevices.getUserMedia(constraints);
  }
  try {
    return await navigator.mediaDevices.getUserMedia(applyPreferredMic(constraints, preferredId));
  } catch (error) {
    const name = (error as { name?: string } | null)?.name;
    if (name === 'OverconstrainedError' || name === 'NotFoundError' || name === 'TypeError') {
      setPreferredMicrophoneId(null);
      return navigator.mediaDevices.getUserMedia(constraints);
    }
    throw error;
  }
}
