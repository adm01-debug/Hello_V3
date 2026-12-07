import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getPreferredMicrophoneId,
  getUserMediaWithPreferredMicrophone,
  listAudioInputDevices,
  setPreferredMicrophoneId,
} from '../preferredDevices';

const getUserMedia = vi.fn();

function setMediaDevices(devices?: MediaDeviceInfo[]) {
  Object.assign(navigator, {
    mediaDevices: {
      getUserMedia,
      enumerateDevices: devices
        ? vi.fn().mockResolvedValue(devices)
        : vi.fn().mockRejectedValue(new Error('sem permissao')),
    },
  });
}

beforeEach(() => {
  getUserMedia.mockReset();
  getUserMedia.mockResolvedValue({ id: 'stream' });
  window.localStorage.clear();
  setMediaDevices();
});

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('preferredDevices', () => {
  it('guarda e le a preferencia por aparelho e limpa no padrao', () => {
    setPreferredMicrophoneId('mic-1');
    expect(getPreferredMicrophoneId()).toBe('mic-1');
    setPreferredMicrophoneId(null);
    expect(getPreferredMicrophoneId()).toBeNull();
    setPreferredMicrophoneId('mic-2');
    setPreferredMicrophoneId('default');
    expect(getPreferredMicrophoneId()).toBeNull();
    expect(window.localStorage.getItem('audio:preferred-mic-id')).toBeNull();
  });

  it('sem preferencia usa o padrao do sistema', async () => {
    await getUserMediaWithPreferredMicrophone({ audio: true });
    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
  });

  it('aplica o aparelho escolhido preservando as opcoes da chamada', async () => {
    setPreferredMicrophoneId('mic-1');
    await getUserMediaWithPreferredMicrophone({
      audio: { sampleRate: 16000, echoCancellation: true },
    });
    expect(getUserMedia).toHaveBeenCalledWith({
      audio: { sampleRate: 16000, echoCancellation: true, deviceId: { exact: 'mic-1' } },
    });
  });

  it('cai para o padrao e esquece o aparelho quando ele sumiu', async () => {
    setPreferredMicrophoneId('mic-sumiu');
    getUserMedia
      .mockRejectedValueOnce(Object.assign(new Error('gone'), { name: 'OverconstrainedError' }))
      .mockResolvedValueOnce({ id: 'stream' });

    await expect(getUserMediaWithPreferredMicrophone({ audio: true })).resolves.toEqual({
      id: 'stream',
    });
    expect(getUserMedia).toHaveBeenLastCalledWith({ audio: true });
    expect(getPreferredMicrophoneId()).toBeNull();
  });

  it('nao engole recusa de permissao', async () => {
    setPreferredMicrophoneId('mic-1');
    getUserMedia.mockRejectedValueOnce(
      Object.assign(new Error('denied'), { name: 'NotAllowedError' })
    );

    await expect(getUserMediaWithPreferredMicrophone({ audio: true })).rejects.toThrow('denied');
    expect(getPreferredMicrophoneId()).toBe('mic-1');
  });

  it('lista microfones e usa rotulo generico quando o navegador esconde o nome', async () => {
    setMediaDevices([
      { kind: 'audioinput', deviceId: 'mic-a', label: 'Headset' } as MediaDeviceInfo,
      { kind: 'videoinput', deviceId: 'cam', label: 'Camera' } as MediaDeviceInfo,
      { kind: 'audioinput', deviceId: '', label: '' } as MediaDeviceInfo,
    ]);
    await expect(listAudioInputDevices()).resolves.toEqual([
      { deviceId: 'mic-a', label: 'Headset' },
      { deviceId: 'default', label: 'Microfone 2' },
    ]);
  });

  it('devolve lista vazia quando a enumeracao falha', async () => {
    setMediaDevices();
    await expect(listAudioInputDevices()).resolves.toEqual([]);
  });
});
