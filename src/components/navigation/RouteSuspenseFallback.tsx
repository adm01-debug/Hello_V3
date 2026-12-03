import { Component, Suspense, type ReactNode } from 'react';
import { EmptyErrorState } from '@/components/ui/empty-state';
import { NavigationProgressMarker } from '@/components/navigation/NavigationProgressMarker';
import { SkeletonDashboard } from '@/components/ui/skeleton-loader';
import { ErrorBoundary } from '@/components/error-boundary/ErrorBoundary';

interface Props {
  children: ReactNode;
}

function PageFallback() {
  return (
    <>
      <NavigationProgressMarker />
      <SkeletonDashboard />
    </>
  );
}

const TENTATIVAS_MAXIMAS = 2;

interface RetryState {
  tentativas: number;
  falhou: boolean;
}

/**
 * Um chunk que ainda falha depois do `ErrorBoundary` tentar recarregar a página
 * (uma vez por minuto) não se resolve renderizando de novo — o arquivo com hash
 * antigo não existe mais no servidor. Este limite dá uma segunda chance (rede
 * instável) e depois mostra um erro explícito em vez de skeleton eterno.
 */
class ChunkRetryBoundary extends Component<{ children: ReactNode }, RetryState> {
  state: RetryState = { tentativas: 0, falhou: false };

  static getDerivedStateFromError(): Partial<RetryState> {
    return { falhou: true };
  }

  componentDidCatch() {
    this.setState((prev) => ({ tentativas: prev.tentativas + 1 }));
  }

  render() {
    if (this.state.falhou) {
      return this.state.tentativas < TENTATIVAS_MAXIMAS ? (
        <Suspense fallback={<PageFallback />}>{this.props.children}</Suspense>
      ) : (
        <div className="min-h-[400px] flex items-center justify-center p-6">
          <EmptyErrorState
            title="Não foi possível carregar esta página"
            description="Verifique a conexão e tente novamente. Se o problema continuar, recarregue a página."
            onRetry={() => window.location.reload()}
            className="max-w-md w-full"
          />
        </div>
      );
    }
    return <Suspense fallback={<PageFallback />}>{this.props.children}</Suspense>;
  }
}

/**
 * Fronteira única das rotas lazy: sinal de progresso real enquanto o chunk é
 * baixado, recuperação automática quando o chunk sumiu (deploy novo) e erro
 * explícito quando a rede não devolve o arquivo.
 */
export function RouteSuspenseFallback({ children }: Props) {
  return (
    <ErrorBoundary section="chunk-da-rota">
      <ChunkRetryBoundary>{children}</ChunkRetryBoundary>
    </ErrorBoundary>
  );
}
