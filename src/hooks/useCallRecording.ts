import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';
import { getUserMediaWithPreferredMicrophone } from '@/lib/audio/preferredDevices';
import { ouvirGravacao } from '@/lib/recordings/ouvirGravacao';

const log = logger.create('CallRecording');

// Teto explicito para nao depender do corte silencioso de 1000 linhas do PostgREST.
const RECORDINGS_LIMIT = 200;

interface SaveRecordingOptions {
  callSessionId?: string;
  conferenceId?: string;
  participantCount?: number;
}

interface Recording {
  id: string;
  file_path: string;
  duration_seconds: number | null;
  recorded_at: string;
  participant_count: number | null;
}

interface StartRecordingOptions {
  /** Sessao da chamada: entra no caminho do arquivo e no registro da gravacao. */
  callSessionId?: string;
  /** Audio do outro lado (WebRTC/WhatsApp). Sem ele so o microfone local e gravado. */
  remoteStream?: MediaStream | null;
}

export function useCallRecording() {
  const [isRecording, setIsRecording] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sessionIdRef = useRef<string | null>(null);

  const startRecording = useCallback(async (options?: StartRecordingOptions): Promise<boolean> => {
    try {
      const micStream = await getUserMediaWithPreferredMicrophone({ audio: true });
      micStreamRef.current = micStream;
      sessionIdRef.current = options?.callSessionId ?? null;
      let stream: MediaStream = micStream;

      // Sem o audio remoto a gravacao guardava so o lado do agente, o que nao
      // serve como registro do atendimento. Mixa os dois lados quando existir
      // um stream do outro lado; se o navegador nao tiver AudioContext, cai
      // para o microfone em vez de perder a gravacao.
      const remote = options?.remoteStream;
      if (remote && remote.getAudioTracks().length > 0) {
        try {
          const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (Ctx) {
            const ctx = new Ctx();
            const dest = ctx.createMediaStreamDestination();
            ctx.createMediaStreamSource(micStream).connect(dest);
            ctx.createMediaStreamSource(remote).connect(dest);
            audioContextRef.current = ctx;
            stream = dest.stream;
          }
        } catch (err) {
          log.warn('Mix de audio falhou; gravando apenas o microfone', err);
          stream = micStream;
        }
      }

      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mediaRecorderRef.current = recorder;
      recorder.start(1000);
      setIsRecording(true);
      return true;
    } catch {
      log.error('Failed to start recording');
      return false;
    }
  }, []);

  const stopAndSaveRecording = useCallback(async (options?: SaveRecordingOptions): Promise<string | null> => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === 'inactive') return null;
    setIsSaving(true);

    return new Promise((resolve) => {
      recorder.onstop = async () => {
        try {
          const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
          const sessionId = options?.callSessionId ?? sessionIdRef.current ?? null;
          const fileName = `recording_${Date.now()}.webm`;
          // O id da sessao no caminho permite achar o arquivo de uma chamada sem
          // depender da linha em `call_recordings`.
          const filePath = sessionId ? `recordings/${sessionId}/${fileName}` : `recordings/${fileName}`;
          const { error: uploadError } = await supabase.storage.from('call-recordings').upload(filePath, blob);
          if (uploadError) throw uploadError;
          const { error: recordError } = await supabase.from('call_recordings').insert({
            file_path: filePath, call_session_id: sessionId,
            conference_id: options?.conferenceId || null, participant_count: options?.participantCount || null,
            duration_seconds: null, file_size_bytes: blob.size,
          });
          if (recordError) {
            // O áudio está no storage, mas o registro da gravação não existe: sem a
            // linha em `call_recordings` a chamada fica sem o registro legal do
            // atendimento. Devolver o caminho aqui faria a tela anunciar sucesso.
            log.error(`Gravação enviada mas não registrada em call_recordings (${filePath})`, recordError);
            resolve(null);
            return;
          }
          resolve(filePath);
        } catch (err) {
          log.error('Save failed', err);
          resolve(null);
        } finally {
          setIsRecording(false); setIsSaving(false);
          recorder.stream.getTracks().forEach((t) => t.stop());
          micStreamRef.current?.getTracks().forEach((t) => t.stop());
          micStreamRef.current = null;
          void audioContextRef.current?.close();
          audioContextRef.current = null;
          sessionIdRef.current = null;
        }
      };
      recorder.stop();
    });
  }, []);

  const getRecordings = useCallback(async (sessionOrConferenceId?: string): Promise<Recording[]> => {
    let query = supabase.from('call_recordings').select('*').order('recorded_at', { ascending: false }).limit(RECORDINGS_LIMIT);
    if (sessionOrConferenceId) query = query.or(`call_session_id.eq.${sessionOrConferenceId},conference_id.eq.${sessionOrConferenceId}`);
    const { data } = await query;
    return (data || []) as Recording[];
  }, []);

  // O storage não assina mais gravação para ninguém, nem administrador: o link
  // curto sai da função `ouvir-gravacao`, que confere o papel e registra a
  // escuta (tarefa 151). O caminho do arquivo vira o id da gravação.
  const getRecordingUrl = useCallback(async (filePathOrRecordingId: string): Promise<string | null> => {
    const escuta = await ouvirGravacao(filePathOrRecordingId);
    if (!escuta.ok) { log.warn('Escuta recusada', { code: escuta.erro.codigo }); return null; }
    return escuta.url;
  }, []);

  return { isRecording, isSaving, startRecording, stopAndSaveRecording, getRecordings, getRecordingUrl };
}
