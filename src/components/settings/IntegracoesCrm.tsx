import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Database, ExternalLink, Link as LinkIcon, Phone, RefreshCw, User } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { FilaCrmStatus } from './FilaCrmStatus';

type LogDestination = 'crm_timeline' | 'call_list';

const isLogDestination = (val: unknown): val is LogDestination =>
  val === 'crm_timeline' || val === 'call_list';

/**
 * Integracao do CRM Proprio (substitui o `BitrixIntegration`).
 *
 * O que o Bitrix fazia aqui e agora feito por:
 *   - contatos e empresas: `contacts`/`companies` do Hello, publicados no
 *     barramento pelo gatilho `z_contato_registrado_publica` (contato.criado);
 *   - historico de chamada: gatilho `z_ligacao_registrada_publica` em
 *     `call_sessions` (ligacao.registrada), consumido pelo Singu e demais donos;
 *   - agente e fila: cadastro local (`agents`), sem espelho externo;
 *   - retentativa de escrita: fila `crm_sync_queue`, drenada pelo job de 5 min.
 *
 * Nada aqui depende do Bitrix24.
 */
export function IntegracoesCrm() {
  const [logDestination, setLogDestination] = useState<LogDestination>('crm_timeline');
  // Valor persistido na linha, para gravar de volta sem sobrescrever chaves de terceiros.
  const [savedConfig, setSavedConfig] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);
  const [carregando, setCarregando] = useState(true);

  const loadSettings = useCallback(async () => {
    setCarregando(true);
    const { data } = await supabase
      .from('system_settings')
      .select('value')
      .eq('key', 'bitrix_config')
      .maybeSingle();
    if (data?.value && typeof data.value === 'object' && !Array.isArray(data.value)) {
      const stored = data.value as Record<string, unknown>;
      setSavedConfig(stored);
      // Le a chave nova e cai na antiga: quem ja configurou no Bitrix nao perde a escolha.
      const dest = stored.historico_destino ?? stored.log_destination;
      if (isLogDestination(dest)) setLogDestination(dest);
    }
    setCarregando(false);
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const saveSettings = async (val: string) => {
    if (!isLogDestination(val)) return;
    setSaving(true);
    // A linha carrega outras chaves (sync_enabled e as que o backend gravar);
    // trocar o destino reescrevendo o objeto inteiro apagava o resto.
    const { error } = await supabase.from('system_settings').upsert(
      {
        key: 'bitrix_config',
        value: { ...savedConfig, historico_destino: val },
      },
      { onConflict: 'key' },
    );
    if (!error) {
      setSavedConfig((prev) => ({ ...prev, historico_destino: val }));
      setLogDestination(val);
      toast.success('Configuracao de log atualizada');
    } else {
      toast.error('Nao foi possivel salvar a configuracao de log');
    }
    setSaving(false);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5 text-primary-text" />
                CRM Proprio
                <Badge variant="default" className="bg-success/10 text-success-text border-success/20">
                  Ativo
                </Badge>
              </CardTitle>
              <CardDescription>
                Contatos, empresas e historico de chamadas dentro do ecossistema
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-muted bg-muted/30 p-4">
            <p className="text-sm text-muted-foreground">
              A agenda deste sistema e a fonte da verdade. Contato novo sai pelo barramento
              (<code>contato.criado</code>) e e registrado no Singu; ligacao encerrada sai como
              <code> ligacao.registrada</code> e volta para o sistema que pediu o atendimento.
              Nenhuma configuracao externa e necessaria.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="p-4 rounded-lg border">
              <h4 className="font-medium flex items-center gap-2 mb-2">
                <User className="h-4 w-4 text-primary-text" />
                CRM
              </h4>
              <p className="text-xs text-muted-foreground">
                Contatos e empresas sincronizados entre os sistemas pelo barramento
              </p>
            </div>
            <div className="p-4 rounded-lg border">
              <h4 className="font-medium flex items-center gap-2 mb-2">
                <Phone className="h-4 w-4 text-primary-text" />
                Telefonia
              </h4>
              <p className="text-xs text-muted-foreground">
                Chamadas registradas automaticamente no historico do contato
              </p>
            </div>
            <div className="p-4 rounded-lg border">
              <h4 className="font-medium flex items-center gap-2 mb-2">
                <LinkIcon className="h-4 w-4 text-primary-text" />
                Eventos
              </h4>
              <p className="text-xs text-muted-foreground">
                Eventos em tempo real entre os sistemas (outbox com retentativa)
              </p>
            </div>
          </div>

          <div className="space-y-2 py-2 border-t border-b my-4">
            <Label>Destino dos Logs de Chamada</Label>
            <Select
              value={logDestination}
              onValueChange={saveSettings}
              disabled={saving || carregando}
            >
              <SelectTrigger className="w-full sm:w-[300px]">
                <SelectValue placeholder="Selecione o destino" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="crm_timeline">Linha do tempo do contato</SelectItem>
                <SelectItem value="call_list">Lista de Chamadas (Telefonia)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-[10px] text-muted-foreground italic">
              Define onde os eventos de auditoria e logs de chamadas sao exibidos na tela do contato.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button variant="outline" className="gap-2" asChild>
              <Link to="/contacts">
                <User className="h-4 w-4" />
                Abrir agenda de contatos
              </Link>
            </Button>
            <Button variant="outline" className="gap-2" onClick={() => loadSettings()} disabled={carregando}>
              <RefreshCw className={`h-4 w-4 ${carregando ? 'animate-spin' : ''}`} />
              Recarregar configuracao
            </Button>
            <Button variant="ghost" className="gap-2" asChild>
              <Link to="/integrations">
                <ExternalLink className="h-4 w-4" />
                Ver integracoes do ecossistema
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Fila de sincronizacao</CardTitle>
          <CardDescription>
            Escritas pendentes e falhas com retentativa automatica
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FilaCrmStatus />
        </CardContent>
      </Card>
    </div>
  );
}