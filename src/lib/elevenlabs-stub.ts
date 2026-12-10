// Stub for @elevenlabs/react - provides a mock useConversation hook
import { logger } from '@/lib/logger';
// Install @elevenlabs/react for real WebRTC functionality

export function useConversation(options?: {
  onConnect?: () => void;
  onDisconnect?: () => void;
  onMessage?: (message: Record<string, unknown>) => void;
  onError?: (error: unknown) => void;
}) {
  return {
    status: 'disconnected' as const,
    isSpeaking: false,
    startSession: async (_opts?: Record<string, unknown>) => {
      // Nunca sinaliza conexão bem-sucedida: sem @elevenlabs/react instalado não há áudio.
      // E100/PR #752: o canal WhatsApp-Voz (wavoip) responde 501 — a mensagem não pode
      // mandar o atendente para uma via que não existe.
      const err = new Error(
        'Chamada WebRTC indisponível: o cliente ElevenLabs (@elevenlabs/react) não está instalado. Use o softphone SIP.'
      );
      logger.warn('ElevenLabs not configured. Install @elevenlabs/react for WebRTC support.');
      options?.onError?.(err);
      return false;
    },
    endSession: async () => {
      options?.onDisconnect?.();
    },
    setVolume: (_opts: { volume: number }) => {},
  };
}
