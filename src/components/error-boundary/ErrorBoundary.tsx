import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { logger } from '@/lib/logger';
import { reportError } from '@/lib/error-tracking';

const log = logger.create('ErrorBoundary');

/**
 * Falha de carregamento de chunk: acontece quando um deploy novo troca os
 * arquivos com hash e o chunk que o usuário tinha em memória deixa de existir.
 * Renderizar de novo não resolve — só baixar o HTML novo resolve.
 */
export function ehFalhaDeChunk(error: Error | null | undefined): boolean {
  if (!error) return false;
  const msg = error.message ?? '';
  return (
    error.name === 'ChunkLoadError' ||
    /Loading chunk \d+ failed/i.test(msg) ||
    /Loading CSS chunk/i.test(msg) ||
    /Failed to fetch dynamically imported module/i.test(msg) ||
    /Importing a module script failed/i.test(msg) ||
    /error loading dynamically imported module/i.test(msg)
  );
}

const CHAVE_RECARGA = 'chunk-reload-em';

/**
 * Recarrega uma única vez por minuto. Se o chunk continuar falhando depois da
 * recarga, um recarregamento automático em loop esconderia o erro real.
 */
export function tentarRecarregarPorChunk(): boolean {
  try {
    const ultima = Number(sessionStorage.getItem(CHAVE_RECARGA) ?? 0);
    if (Date.now() - ultima < 60_000) return false;
    sessionStorage.setItem(CHAVE_RECARGA, String(Date.now()));
  } catch {
    // sessionStorage indisponível (modo restrito): recarrega mesmo assim
  }
  window.location.reload();
  return true;
}

interface Props {
  children: ReactNode;
  /** Custom fallback UI */
  fallback?: ReactNode;
  /** Callback when an error is caught */
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  /** Compact mode for section-level boundaries */
  compact?: boolean;
  /** Section label for error reporting */
  section?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const section = this.props.section ?? 'global';
    log.error(`Error in [${section}]:`, { error: error.message, stack: errorInfo.componentStack });
    reportError({
      message: error.message,
      type: 'react-component',
      error,
      metadata: { section, componentStack: errorInfo.componentStack },
    });
    this.props.onError?.(error, errorInfo);
    if (!this.props.compact) tentarRecarregarPorChunk();
  }

  handleRetry = () => this.setState({ hasError: false, error: null });

  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    if (this.props.fallback) return this.props.fallback;

    if (this.props.compact) {
      return (
        <div className="flex items-center justify-center p-4 rounded-lg border border-destructive/20 bg-destructive/5" role="alert">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-destructive" aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                Erro ao carregar {this.props.section ? `"${this.props.section}"` : 'seção'}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5 truncate">{this.state.error?.message}</p>
            </div>
            <Button onClick={this.handleRetry} variant="ghost" size="sm" className="ml-auto flex-shrink-0" aria-label="Tentar carregar novamente">
              <RefreshCw className="h-3 w-3" />
            </Button>
          </div>
        </div>
      );
    }

    if (ehFalhaDeChunk(this.state.error)) {
      return (
        <div className="min-h-[400px] flex items-center justify-center p-6 bg-background" role="alert">
          <Card className="max-w-md w-full border-2 shadow-lg">
            <CardHeader className="text-center pb-2">
              <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                <RefreshCw className="h-9 w-9 text-muted-foreground" aria-hidden="true" />
              </div>
              <CardTitle className="text-2xl font-bold text-foreground">O sistema foi atualizado</CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-6">
              <p className="text-base text-muted-foreground leading-relaxed">
                Uma versão nova do Lalamove está disponível. Recarregue a página para continuar
                de onde parou — nenhum dado seu foi perdido.
              </p>
              <Button onClick={() => window.location.reload()} className="w-full" aria-label="Recarregar a página">
                <RefreshCw className="h-4 w-4 mr-2" aria-hidden="true" />
                Recarregar a página
              </Button>
            </CardContent>
          </Card>
        </div>
      );
    }

    return (
      <div className="min-h-[400px] flex items-center justify-center p-6 bg-background" role="alert">
        <Card className="max-w-md w-full border-2 border-destructive/20 shadow-lg">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mb-4">
              <AlertTriangle className="h-10 w-10 text-destructive" aria-hidden="true" />
            </div>
            <CardTitle className="text-2xl font-bold text-foreground">Algo deu errado</CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-6">
            <p className="text-base text-muted-foreground leading-relaxed">
              Tivemos um problema inesperado ao renderizar esta página. Tentamos recuperar o estado
              automaticamente, mas o erro persistiu.
            </p>

            {this.state.error && (
              <div className="text-left bg-muted p-3 rounded-md overflow-hidden">
                <p className="text-[10px] font-mono text-muted-foreground uppercase mb-1">Detalhes técnicos</p>
                <p className="text-xs font-mono text-destructive break-words">{this.state.error.message}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2">
              <Button onClick={this.handleRetry} variant="default" className="w-full" aria-label="Tentar carregar novamente">
                <RefreshCw className="h-4 w-4 mr-2" aria-hidden="true" />
                Tentar novamente
              </Button>
              <Button onClick={this.handleGoHome} variant="outline" className="w-full">
                <Home className="h-4 w-4 mr-2" />
                Ir para Home
              </Button>
            </div>

            <div className="pt-4 border-t border-border/40">
              <p className="text-[10px] text-muted-foreground">
                Se o erro persistir, entre em contato com o suporte técnico.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }
}

/** Lightweight wrapper for section-level error boundaries */
export function SectionBoundary({ children, section }: { children: ReactNode; section: string }) {
  return (
    <ErrorBoundary compact section={section}>
      {children}
    </ErrorBoundary>
  );
}
