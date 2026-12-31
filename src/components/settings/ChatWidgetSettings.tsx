import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Check, Copy, ExternalLink, MessagesSquare } from 'lucide-react';
import { toast } from 'sonner';

import { montarSnippet } from '@/lib/chat-widget/embed';

export function ChatWidgetSettings() {
  const [copiado, setCopiado] = useState(false);
  const origem = typeof window !== 'undefined' ? window.location.origin : '';
  const snippet = montarSnippet(origem);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiado(true);
      toast.success('Código do widget copiado');
    } catch {
      toast.error('O navegador bloqueou a cópia; selecione o texto manualmente');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Widget de chat no site</CardTitle>
        <CardDescription>
          Receba mensagens do site direto na Caixa de entrada, com roteamento por regras e distribuição entre agentes.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 space-y-2">
          <div className="flex items-start gap-3">
            <MessagesSquare className="h-5 w-5 text-primary-text mt-0.5" />
            <div className="flex-1">
              <p className="font-medium">Cole o código abaixo no site do cliente</p>
              <p className="text-sm text-muted-foreground">
                A conversa abre dentro de uma janela no próprio site; o visitante não precisa de cadastro.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="widget-snippet">Código para incorporar</Label>
          <pre
            id="widget-snippet"
            className="max-h-72 overflow-auto rounded-lg border bg-muted/50 p-3 text-xs"
          >
            <code>{snippet}</code>
          </pre>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" className="gap-2" onClick={copiar}>
              {copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiado ? 'Copiado' : 'Copiar código'}
            </Button>
            <Button type="button" variant="ghost" className="gap-2" asChild>
              <a href="/chat-widget" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4" />
                Abrir prévia do widget
              </a>
            </Button>
            <Button type="button" variant="ghost" className="gap-2" asChild>
              <a href="/inbox">
                <MessagesSquare className="h-4 w-4" />
                Ver mensagens na Caixa de entrada
              </a>
            </Button>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          O visitante recebe um identificador anônimo na primeira mensagem e o reaproveita ao voltar. O endpoint limita
          chamadas por IP para não ser usado como proxy de abuso.
        </p>
      </CardContent>
    </Card>
  );
}