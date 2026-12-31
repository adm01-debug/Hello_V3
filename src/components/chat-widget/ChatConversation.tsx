import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { AlertCircle, Loader2, MessageCircle, Send } from 'lucide-react';
import {
  buscarMensagens,
  criarSessao,
  enviarMensagem,
  type ChatWidgetMessage,
} from '@/lib/chat-widget/client';

const TOKEN_KEY = 'hello_chat_visitor_token';
const POLL_MS = 6000;

function lerToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function gravarToken(token: string) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Navegador em modo privado bloqueia storage: a sessão vive só nesta aba.
  }
}

function apagarToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // idem
  }
}

function hora(iso: string): string {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return '';
  return data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

interface ChatConversationProps {
  /** URL do projeto Supabase; vem de VITE_SUPABASE_URL. */
  baseUrl: string;
  titulo?: string;
  subtitulo?: string;
}

export function ChatConversation({
  baseUrl,
  titulo = 'Fale com a gente',
  subtitulo = 'Respondemos por aqui mesmo; você pode fechar a página e voltar depois.',
}: ChatConversationProps) {
  const [token, setToken] = useState<string | null>(() => lerToken());
  const [mensagens, setMensagens] = useState<ChatWidgetMessage[]>([]);
  const [texto, setTexto] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const fimDaLista = useRef<HTMLDivElement | null>(null);

  const garantirSessao = useCallback(
    async (signal?: AbortSignal): Promise<string> => {
      if (token) return token;
      const sessao = await criarSessao(
        baseUrl,
        {
          origin_url: typeof window !== 'undefined' ? window.location.href : undefined,
          referrer: typeof document !== 'undefined' ? document.referrer || undefined : undefined,
        },
        signal,
      );
      gravarToken(sessao.visitor_token);
      setToken(sessao.visitor_token);
      return sessao.visitor_token;
    },
    [baseUrl, token],
  );

  const carregar = useCallback(
    async (signal?: AbortSignal) => {
      if (!token) {
        setCarregando(false);
        return;
      }
      try {
        const lista = await buscarMensagens(baseUrl, token, signal);
        setMensagens(lista);
        setErro(null);
      } catch (e) {
        const apagada = e instanceof Error && 'status' in e && (e as { status?: number }).status === 404;
        if (apagada) {
          apagarToken();
          setToken(null);
          setMensagens([]);
        } else {
          setErro('Não conseguimos atualizar a conversa. Tentando de novo em instantes.');
        }
      } finally {
        setCarregando(false);
      }
    },
    [baseUrl, token],
  );

  useEffect(() => {
    const controller = new AbortController();
    void carregar(controller.signal);
    return () => controller.abort();
  }, [carregar]);

  useEffect(() => {
    if (!token) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') void carregar();
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [carregar, token]);

  useEffect(() => {
    fimDaLista.current?.scrollIntoView({ block: 'end' });
  }, [mensagens.length, enviando]);

  const enviar = async () => {
    const conteudo = texto.trim();
    if (!conteudo || enviando) return;

    setEnviando(true);
    setErro(null);
    try {
      const visitorToken = await garantirSessao();
      await enviarMensagem(baseUrl, visitorToken, conteudo.slice(0, 4000));
      setTexto('');
      await carregar();
    } catch (e) {
      const codigo = e instanceof Error && 'code' in e ? (e as { code?: string }).code : undefined;
      if (codigo === 'NOT_FOUND') {
        apagarToken();
        setToken(null);
        setErro('Sua sessão expirou. Envie a mensagem novamente para abrir uma nova conversa.');
      } else if (codigo === 'RATE_LIMITED') {
        setErro('Muitas mensagens em pouco tempo. Aguarde um minuto e tente de novo.');
      } else {
        setErro(e instanceof Error ? e.message : 'Não foi possível enviar. Tente novamente.');
      }
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <header className="flex items-center gap-3 border-b px-4 py-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
          <MessageCircle className="h-5 w-5 text-primary-text" />
        </div>
        <div className="min-w-0">
          <p className="truncate font-semibold">{titulo}</p>
          <p className="truncate text-xs text-muted-foreground">{subtitulo}</p>
        </div>
      </header>

      <div
        role="log"
        aria-live="polite"
        aria-label="Mensagens da conversa"
        className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4"
      >
        {carregando && (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Carregando conversa…
          </div>
        )}

        {!carregando && mensagens.length === 0 && (
          <div className="py-8 text-center text-sm text-muted-foreground">
            Conte o que você precisa na primeira mensagem — não é preciso cadastro.
          </div>
        )}

        {mensagens.map((m) => {
          const doVisitante = m.direction === 'inbound';
          return (
            <div key={m.id} className={doVisitante ? 'flex justify-end' : 'flex justify-start'}>
              <div
                className={
                  doVisitante
                    ? 'max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-sm text-primary-foreground'
                    : 'max-w-[85%] rounded-2xl rounded-bl-sm bg-muted px-3 py-2 text-sm'
                }
              >
                {!doVisitante && m.sender_name && (
                  <p className="mb-0.5 text-xs font-medium opacity-70">{m.sender_name}</p>
                )}
                <p className="whitespace-pre-wrap break-words">{m.content}</p>
                <p
                  className={
                    doVisitante
                      ? 'mt-1 text-right text-[10px] text-primary-foreground/70'
                      : 'mt-1 text-right text-[10px] text-muted-foreground'
                  }
                >
                  {hora(m.created_at)}
                </p>
              </div>
            </div>
          );
        })}

        <div ref={fimDaLista} />
      </div>

      {erro && (
        <p role="alert" className="flex items-start gap-2 border-t bg-destructive/5 px-4 py-2 text-xs text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {erro}
        </p>
      )}

      <form
        className="flex items-end gap-2 border-t p-3"
        onSubmit={(e) => {
          e.preventDefault();
          void enviar();
        }}
      >
        <Textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void enviar();
            }
          }}
          placeholder="Escreva sua mensagem…"
          aria-label="Mensagem"
          maxLength={4000}
          rows={1}
          className="max-h-32 min-h-[44px] resize-none"
        />
        <Button type="submit" size="icon" disabled={!texto.trim() || enviando} aria-label="Enviar mensagem">
          {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </form>
    </div>
  );
}