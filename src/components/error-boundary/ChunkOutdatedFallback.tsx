import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

/** Mostrado quando o chunk da rota não existe mais porque o sistema foi atualizado. */
export function ChunkOutdatedFallback() {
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
