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

/**
 * Eco, supressao de ruido e ganho automatico ficam em `user_preferences` e eram
 * gravados pela tela de Configuracoes sem nunca chegarem a captura: o microfone
 * abria sempre com `true` fixo (item 077 do audit de 05/12).
 */
const AUDIO_PREFS_STORAGE_KEY = 'audio:capture-preferences';

export interface AudioCapturePreferences {
  echoCancellation: boolean;
  noiseSuppression: boolean;
  autoGainControl: boolean;
}

export const DEFAULT_AUDIO_CAPTURE_PREFERENCES: AudioCapturePreferences = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
};

/** Copia local da preferencia: a captura precisa dela antes de qualquer consulta ao banco. */
export function getAudioCapturePreferences(): AudioCapturePreferences {
  if (typeof window === 'undefined') return DEFAULT_AUDIO_CAPTURE_PREFERENCES;
  try {
    const bruto = window.localStorage.getItem(AUDIO_PREFS_STORAGE_KEY);
    if (!bruto) return DEFAULT_AUDIO_CAPTURE_PREFERENCES;
    const salvo = JSON.parse(bruto) as Partial<AudioCapturePreferences>;
    return {
      echoCancellation: salvo.echoCancellation ?? DEFAULT_AUDIO_CAPTURE_PREFERENCES.echoCancellation,
      noiseSuppression: salvo.noiseSuppression ?? DEFAULT_AUDIO_CAPTURE_PREFERENCES.noiseSuppression,
      autoGainControl: salvo.autoGainControl ?? DEFAULT_AUDIO_CAPTURE_PREFERENCES.autoGainControl,
    };
  } catch {
    return DEFAULT_AUDIO_CAPTURE_PREFERENCES;
  }
}

export function setAudioCapturePreferences(prefs: Partial<AudioCapturePreferences> | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!prefs) {
      window.localStorage.removeItem(AUDIO_PREFS_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(AUDIO_PREFS_STORAGE_KEY, JSON.stringify({ ...getAudioCapturePreferences(), ...prefs }));
  } catch {
    // localStorage bloqueado (modo privado/quota): vale o padrao ate a proxima consulta.
  }
}

/**
 * Aplica a escolha do usuario na captura. O que o chamador declara explicitamente
 * vence a preferencia, para nao quebrar fluxos que precisam de um valor fixo.
 */
export function withAudioCapturePreferences(
  constraints: MediaStreamConstraints
): MediaStreamConstraints {
  const audio = constraints.audio;
  if (!audio) return constraints;
  const prefs = getAudioCapturePreferences();
  if (audio === true) return { ...constraints, audio: { ...prefs } };
  if (typeof audio !== 'object') return constraints;
  return { ...constraints, audio: { ...prefs, ...audio } };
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
  const comPreferencias = withAudioCapturePreferences(constraints);
  const preferredId = comPreferencias.audio === false ? null : getPreferredMicrophoneId();
  if (!preferredId) {
    return navigator.mediaDevices.getUserMedia(comPreferencias);
  }
  try {
    return await navigator.mediaDevices.getUserMedia(applyPreferredMic(comPreferencias, preferredId));
  } catch (error) {
    const name = (error as { name?: string } | null)?.name;
    if (name === 'OverconstrainedError' || name === 'NotFoundError' || name === 'TypeError') {
      setPreferredMicrophoneId(null);
      return navigator.mediaDevices.getUserMedia(comPreferencias);
    }
    throw error;
  }
}
