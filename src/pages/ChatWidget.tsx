import { ChatConversation } from '@/components/chat-widget/ChatConversation';

/**
 * Página pública que serve de conteúdo ao widget incorporado no site do cliente.
 *
 * Fica fora do AppLayout de propósito: dentro de um iframe o cliente não deve ver
 * menu, sessão ou qualquer tela interna. A conversa chega na Caixa de entrada via
 * `chat-widget-session` (channel `chat`).
 */
export default function ChatWidget() {
  const baseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? '';

  if (!baseUrl) {
    return (
      <div className="flex h-dvh items-center justify-center p-6 text-center text-sm text-muted-foreground">
        Chat indisponível neste ambiente: o endereço do backend não foi configurado.
      </div>
    );
  }

  return (
    <div className="h-dvh w-full">
      <ChatConversation baseUrl={baseUrl} />
    </div>
  );
}