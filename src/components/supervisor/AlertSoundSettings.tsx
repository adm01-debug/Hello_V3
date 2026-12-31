import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Volume2, Play } from 'lucide-react';
import { AlertSoundConfig } from '@/hooks/useCriticalAlertNotifications';
import { safeParseInt } from '@/lib/safe-number';

interface AlertSoundSettingsProps {
  config: AlertSoundConfig;
  onConfigChange: (config: AlertSoundConfig) => void;
  onTestSound: (severity: 'critical' | 'warning') => void;
}

const TONS = [
  { hz: 440, nome: 'Grave' },
  { hz: 520, nome: 'Médio-grave' },
  { hz: 660, nome: 'Médio' },
  { hz: 880, nome: 'Agudo' },
  { hz: 1000, nome: 'Muito agudo' },
];

const TOQUES = [
  { valor: 'single', nome: 'Único' },
  { valor: 'double', nome: 'Duplo' },
  { valor: 'triple', nome: 'Triplo' },
  { valor: 'urgent', nome: 'Urgente' },
];

const GRAVIDADES = [
  { gravidade: 'warning', nome: 'aviso', toques: TOQUES.filter((t) => t.valor !== 'urgent') },
  { gravidade: 'critical', nome: 'alerta crítico', toques: TOQUES },
] as const;

export function AlertSoundSettings({ config, onConfigChange, onTestSound }: AlertSoundSettingsProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button aria-label="Configurar o som dos alertas" variant="ghost" size="icon" className="h-7 w-7">
          <Volume2 className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 max-h-[80vh] overflow-y-auto" align="end">
        <div className="space-y-5">
          <p className="text-sm font-medium">Configurações de Som</p>
          {GRAVIDADES.map(({ gravidade, nome, toques }) => {
            const volume = config[`${gravidade}Volume`];
            const id = `som-${gravidade}`;
            return (
              <div key={gravidade} className="space-y-2">
                <p className="text-xs font-medium">Som de {nome}</p>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor={`${id}-tom`} className="text-xs text-muted-foreground">Tom</Label>
                    <Select
                      value={String(config[`${gravidade}Frequency`])}
                      onValueChange={(v) => onConfigChange({ ...config, [`${gravidade}Frequency`]: safeParseInt(v, { fallback: 520 }) })}
                    >
                      <SelectTrigger id={`${id}-tom`} className="h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {TONS.map((t) => <SelectItem key={t.hz} value={String(t.hz)}>{t.nome}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`${id}-toque`} className="text-xs text-muted-foreground">Toque</Label>
                    <Select
                      value={config[`${gravidade}Pattern`]}
                      onValueChange={(v) => onConfigChange({ ...config, [`${gravidade}Pattern`]: v })}
                    >
                      <SelectTrigger id={`${id}-toque`} className="h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {toques.map((t) => <SelectItem key={t.valor} value={t.valor}>{t.nome}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Label className="text-xs text-muted-foreground">Volume: {Math.round(volume * 100)}%</Label>
                <Slider
                  aria-label={`Volume do ${nome}`}
                  value={[volume * 100]}
                  onValueChange={([v]) => onConfigChange({ ...config, [`${gravidade}Volume`]: v / 100 })}
                  max={100}
                  step={5}
                />
                <Button variant="outline" size="sm" onClick={() => onTestSound(gravidade)} className="w-full gap-1">
                  <Play className="h-3 w-3" /> Ouvir {nome}
                </Button>
              </div>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
