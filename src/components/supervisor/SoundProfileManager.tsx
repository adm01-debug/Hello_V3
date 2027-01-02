import { useState, type FormEvent } from 'react';
import { Check, Plus, Settings2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { AlertSoundConfig } from '@/hooks/useCriticalAlertNotifications';
import { ConfirmarExclusao } from '@/components/ui/confirmar-exclusao';

interface SoundProfile {
  id: string;
  name: string;
  config: AlertSoundConfig;
}

const PERFIS_PADRAO: SoundProfile[] = [
  {
    id: 'silent',
    name: 'Silencioso',
    config: {
      warningFrequency: 440, warningPattern: 'single', warningVolume: 0,
      criticalFrequency: 660, criticalPattern: 'single', criticalVolume: 0,
    },
  },
  {
    id: 'normal',
    name: 'Normal',
    config: {
      warningFrequency: 520, warningPattern: 'single', warningVolume: 0.2,
      criticalFrequency: 880, criticalPattern: 'urgent', criticalVolume: 0.3,
    },
  },
  {
    id: 'urgent',
    name: 'Alto',
    config: {
      warningFrequency: 660, warningPattern: 'double', warningVolume: 0.5,
      criticalFrequency: 1000, criticalPattern: 'urgent', criticalVolume: 0.7,
    },
  },
];

// Mesma chave da versao anterior da tela: perfis salvos antes voltam a aparecer.
const CHAVE_DOS_PERFIS = 'supervisor-sound-profiles';
const CAMPOS = Object.keys(PERFIS_PADRAO[0].config) as (keyof AlertSoundConfig)[];

function lerPerfisSalvos(): SoundProfile[] {
  try {
    const salvos: unknown = JSON.parse(localStorage.getItem(CHAVE_DOS_PERFIS) ?? '[]');
    if (!Array.isArray(salvos)) return [];
    return (salvos as Array<Partial<SoundProfile> | null>).filter(
      (p): p is SoundProfile => !!p?.id && !!p.name && !!p.config && CAMPOS.every((c) => p.config?.[c] !== undefined),
    );
  } catch {
    return [];
  }
}

const mesmaConfig = (a: AlertSoundConfig, b: AlertSoundConfig) => CAMPOS.every((c) => a[c] === b[c]);

interface SoundProfileManagerProps {
  currentConfig: AlertSoundConfig;
  onApplyProfile: (config: AlertSoundConfig) => void;
}

export function SoundProfileManager({ currentConfig, onApplyProfile }: SoundProfileManagerProps) {
  const [salvos, setSalvos] = useState(lerPerfisSalvos);
  const [nome, setNome] = useState('');

  const gravar = (perfis: SoundProfile[]) => {
    try {
      localStorage.setItem(CHAVE_DOS_PERFIS, JSON.stringify(perfis));
    } catch {
      toast.error('Não foi possível guardar o perfil neste navegador');
      return false;
    }
    setSalvos(perfis);
    return true;
  };

  const criar = (evento: FormEvent) => {
    evento.preventDefault();
    const name = nome.trim();
    if (!name) {
      toast.error('Digite um nome para o perfil');
      return;
    }
    if (gravar([...salvos, { id: `custom-${Date.now()}`, name, config: { ...currentConfig } }])) {
      setNome('');
      toast.success(`Perfil "${name}" criado`);
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button aria-label="Escolher o perfil de som" variant="ghost" size="icon" className="h-7 w-7">
          <Settings2 className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64" align="end">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground mb-2">Perfil de Som</p>
          {[...PERFIS_PADRAO, ...salvos].map((perfil) => {
            const ativo = mesmaConfig(perfil.config, currentConfig);
            return (
              <div key={perfil.id} className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  aria-pressed={ativo}
                  className="min-w-0 flex-1 justify-between text-sm"
                  onClick={() => onApplyProfile({ ...perfil.config })}
                >
                  <span className="truncate">{perfil.name}</span>
                  {ativo && <Check className="h-4 w-4 text-success-text" />}
                </Button>
                {salvos.includes(perfil) && (
                  <ConfirmarExclusao
                    titulo={`Excluir o perfil ${perfil.name}?`}
                    descricao="O perfil de som salvo é apagado."
                    onConfirm={() => gravar(salvos.filter((p) => p.id !== perfil.id))}
                  >
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label={`Excluir o perfil ${perfil.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </ConfirmarExclusao>
                )}
              </div>
            );
          })}
          <form onSubmit={criar} className="flex gap-1 border-t pt-2">
            <Input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              maxLength={40}
              placeholder="Salvar o som atual como…"
              aria-label="Nome do novo perfil"
              className="h-8 text-xs"
            />
            <Button type="submit" size="icon" variant="outline" className="h-8 w-8 shrink-0" aria-label="Criar perfil">
              <Plus className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </PopoverContent>
    </Popover>
  );
}
