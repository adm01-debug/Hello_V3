import { useState } from 'react';
import { NeonPageLayout } from '@/components/layout/NeonPageLayout';
import { NeonPageHeader } from '@/components/layout/NeonPageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Cloud, Loader2, Download, CheckCircle2, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { usePageTitle } from '@/hooks/usePageTitle';

interface ResultadoTeams {
  configurado?: boolean;
  conectado?: boolean;
  grupos_encontrados?: number;
  gravacoes_importadas?: number;
  motivo?: string;
}

export default function ExternalRecordingsImport() {
  usePageTitle('Importar Gravações Externas');
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState<ResultadoTeams | null>(null);
  const [falha, setFalha] = useState<string | null>(null);

  const consultarTeams = async () => {
    setLoading(true);
    setResultado(null);
    setFalha(null);
    try {
      const { data, error } = await supabase.functions.invoke('teams-fetch-recordings', { body: {} });
      if (error) {
        // 503 = credenciais do Entra ID ausentes; o corpo traz a instrução.
        const corpo = (data as { detail?: string } | null)?.detail;
        throw new Error(corpo || error.message);
      }
      setResultado(data as ResultadoTeams);
      toast.success('Consulta ao Microsoft Teams concluída');
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Erro ao consultar o Microsoft Teams';
      toast.error(msg);
      setFalha(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <NeonPageLayout>
      <NeonPageHeader
        icon={<Cloud className="h-5 w-5" />}
        title="Importar Gravações Externas"
        description="Conecta ao Microsoft Teams para verificar se as gravações de reuniões podem ser importadas para a biblioteca interna"
      />

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-start gap-3 mb-4">
            <div className="rounded-lg bg-primary/10 p-2">
              <Cloud className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">Microsoft Teams</h3>
              <p className="text-sm text-muted-foreground">
                Testa a conexão com o Microsoft Graph e informa quantos grupos a conta enxerga.
              </p>
            </div>
          </div>
          <Button onClick={consultarTeams} disabled={loading} className="w-full">
            {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
            Consultar Teams
          </Button>
          <p className="text-xs text-muted-foreground mt-3">
            Requer app registration no Entra ID com permissão Group.Read.All (secrets MS_TENANT_ID, MS_CLIENT_ID, MS_CLIENT_SECRET).
          </p>
        </Card>

        <Card className="p-6 opacity-60">
          <div className="flex items-start gap-3 mb-4">
            <div className="rounded-lg bg-muted p-2">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold">Zoom / Google Meet</h3>
              <p className="text-sm text-muted-foreground">
                Não disponível. Requer configuração OAuth dedicada de cada plataforma.
              </p>
            </div>
          </div>
          <Button disabled className="w-full">Não disponível</Button>
        </Card>
      </div>

      {falha && (
        <Alert variant="destructive" className="mt-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Não foi possível consultar</AlertTitle>
          <AlertDescription>{falha}</AlertDescription>
        </Alert>
      )}

      {resultado && (
        <Card className="p-4 mt-6 space-y-2">
          <h4 className="font-semibold text-sm flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-primary" />
            Resultado
          </h4>
          <p className="text-sm">
            Grupos encontrados: <strong>{resultado.grupos_encontrados ?? 0}</strong> · Gravações importadas:{' '}
            <strong>{resultado.gravacoes_importadas ?? 0}</strong>
          </p>
          {resultado.motivo && <p className="text-xs text-muted-foreground">{resultado.motivo}</p>}
        </Card>
      )}
    </NeonPageLayout>
  );
}

