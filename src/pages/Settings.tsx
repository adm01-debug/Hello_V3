import { useEffect, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { SystemMaintenancePanel } from '@/components/settings/SystemMaintenancePanel';
import { ProfileSettings } from '@/components/settings/ProfileSettings';
import { IntegracoesCrm } from '@/components/settings/IntegracoesCrm';
import { VoipSettings } from '@/components/settings/VoipSettings';
import { ChatWidgetSettings } from '@/components/settings/ChatWidgetSettings';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  User,
  Phone,
  Bell,
  Volume2,
  Mic,
  Save,
  Link,
  Wrench,
  LifeBuoy,
  MessageSquare,
} from 'lucide-react';
import { toast } from 'sonner';
import { usePageTitle } from '@/hooks/usePageTitle';
import {
  AudioTestError,
  playTestTone,
  startMicLevel,
  type MicTestHandle,
} from '@/lib/audio/deviceTest';
import { useNotificationPreferences } from '@/hooks/useNotificationPreferences';
import { useAudioOutputDevices } from '@/hooks/useAudioOutputDevices';
import { AudioOutputSelector } from '@/components/calls/AudioOutputSelector';
import {
  getPreferredMicrophoneId,
  listAudioInputDevices,
  setPreferredMicrophoneId,
  type AudioInputDevice,
} from '@/lib/audio/preferredDevices';

const Settings = () => {
  usePageTitle('Configurações');

  const { preferences, savePreferences, isSaving } = useNotificationPreferences();

  const [notifications, setNotifications] = useState({
    incomingCalls: true,
    missedCalls: true,
    voicemail: true,
    sound: true,
  });

  const [audio, setAudio] = useState({
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    betaProgram: false,
  });

  useEffect(() => {
    if (preferences) {
      setNotifications({
        incomingCalls: preferences.notify_incoming_calls,
        missedCalls: preferences.notify_missed_calls,
        voicemail: preferences.notify_voicemail,
        sound: preferences.notify_sound,
      });
      setAudio({
        echoCancellation: preferences.audio_echo_cancellation,
        noiseSuppression: preferences.audio_noise_suppression,
        autoGainControl: preferences.audio_auto_gain_control,
        betaProgram: preferences.beta_program,
      });
    }
  }, [preferences]);

  const handleSave = () => {
    savePreferences({
      notify_incoming_calls: notifications.incomingCalls,
      notify_missed_calls: notifications.missedCalls,
      notify_voicemail: notifications.voicemail,
      notify_sound: notifications.sound,
      audio_echo_cancellation: audio.echoCancellation,
      audio_noise_suppression: audio.noiseSuppression,
      audio_auto_gain_control: audio.autoGainControl,
      beta_program: audio.betaProgram,
    });
  };

  const [micTesting, setMicTesting] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const micTestRef = useRef<MicTestHandle | null>(null);

  const [micDevices, setMicDevices] = useState<AudioInputDevice[]>([]);
  const [micDeviceId, setMicDeviceId] = useState<string>(
    () => getPreferredMicrophoneId() ?? 'default'
  );
  const speakerAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioOutput = useAudioOutputDevices(speakerAudioRef);

  const refreshMicDevices = async () => {
    setMicDevices(await listAudioInputDevices());
  };

  useEffect(() => {
    void refreshMicDevices();
    navigator.mediaDevices?.addEventListener?.('devicechange', refreshMicDevices);
    return () => {
      navigator.mediaDevices?.removeEventListener?.('devicechange', refreshMicDevices);
    };
  }, []);

  const handleMicChange = (deviceId: string) => {
    setMicDeviceId(deviceId);
    setPreferredMicrophoneId(deviceId === 'default' ? null : deviceId);
    toast.success('Microfone atualizado', {
      description: 'A escolha vale para chamadas, gravacoes e transcricoes.',
    });
  };

  const handleStopMicTest = () => {
    micTestRef.current?.stop();
    micTestRef.current = null;
    setMicTesting(false);
    setMicLevel(0);
  };

  const handleTestMicrophone = async () => {
    try {
      micTestRef.current = await startMicLevel(setMicLevel);
      setMicTesting(true);
      // Sem permissão o navegador esconde os nomes dos aparelhos: reenumera agora.
      void refreshMicDevices();
    } catch (error) {
      micTestRef.current = null;
      setMicTesting(false);
      toast.error('Teste de microfone', {
        description:
          error instanceof AudioTestError ? error.message : 'Não foi possível acessar o microfone.',
      });
    }
  };

  const handleTestAudio = async () => {
    try {
      await playTestTone();
      toast.success('Tom reproduzido', {
        description: 'Se você ouviu o bipe, a saída de áudio está funcionando.',
      });
    } catch (error) {
      toast.error('Teste de áudio', {
        description:
          error instanceof AudioTestError ? error.message : 'Não foi possível tocar o áudio.',
      });
    }
  };

  // Libera o microfone se o usuário sair da tela com o teste aberto.
  useEffect(() => () => micTestRef.current?.stop(), []);

  return (
    <div className="space-y-6 relative">
      <div className="fixed inset-0 pointer-events-none gradient-mesh-intense opacity-30" />
      <div className="relative space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gradient">
            Configurações
          </h1>
          <p className="text-muted-foreground">Gerencie suas preferências do sistema</p>
        </div>

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="grid w-full max-w-4xl grid-cols-7">
            <TabsTrigger value="support" className="gap-2">
              <LifeBuoy className="h-4 w-4" />
              Suporte
            </TabsTrigger>
            {/* Support Tab */}
            <TabsContent value="support">
              <Card>
                <CardHeader>
                  <CardTitle>Suporte e Feedback</CardTitle>
                  <CardDescription>Precisa de ajuda ou quer sugerir uma melhoria?</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-4 md:grid-cols-2">
                    <RouterLink
                      to="/knowledge"
                      className="block p-4 rounded-lg border border-border bg-accent/30 hover:bg-accent/50 transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 rounded-lg bg-primary/10 text-primary-text group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                          <LifeBuoy className="h-5 w-5" />
                        </div>
                        <h4 className="font-semibold">Central de Ajuda</h4>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Acesse nossos tutoriais e documentação completa sobre o sistema.
                      </p>
                    </RouterLink>

                    <div className="p-4 rounded-lg border border-border bg-accent/30 hover:bg-accent/50 transition-colors cursor-pointer group">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 rounded-lg bg-primary/10 text-primary-text group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                          <MessageSquare className="h-5 w-5" />
                        </div>
                        <h4 className="font-semibold">Enviar Feedback</h4>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Sua opinião é fundamental para evoluirmos. Envie bugs ou sugestões.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
            <TabsTrigger value="profile" className="gap-2">
              <User className="h-4 w-4" />
              Perfil
            </TabsTrigger>
            <TabsTrigger value="integrations" className="gap-2">
              <Link className="h-4 w-4" />
              Integrações
            </TabsTrigger>
            <TabsTrigger value="voip" className="gap-2">
              <Phone className="h-4 w-4" />
              VoIP
            </TabsTrigger>
            <TabsTrigger value="notifications" className="gap-2">
              <Bell className="h-4 w-4" />
              Notificações
            </TabsTrigger>
            <TabsTrigger value="audio" className="gap-2">
              <Volume2 className="h-4 w-4" />
              Áudio
            </TabsTrigger>
            <TabsTrigger value="system" className="gap-2">
              <Wrench className="h-4 w-4" />
              Sistema
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <ProfileSettings />
          </TabsContent>

          <TabsContent value="integrations">
            <IntegracoesCrm />
          </TabsContent>

          <TabsContent value="voip">
            <VoipSettings />
            <div className="mt-6">
              <ChatWidgetSettings />
            </div>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications">
            <Card>
              <CardHeader>
                <CardTitle>Preferências de Notificação</CardTitle>
                <CardDescription>Escolha quais notificações deseja receber</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between rounded-lg border border-border p-4">
                    <div className="space-y-0.5">
                      <Label htmlFor="settings-1" className="text-base">Chamadas recebidas</Label>
                      <p className="text-sm text-muted-foreground">
                        Notificar quando receber uma nova chamada
                      </p>
                    </div>
                    <Switch aria-label="Chamadas recebidas"
                      checked={notifications.incomingCalls}
                      onCheckedChange={(checked) =>
                        setNotifications((prev) => ({ ...prev, incomingCalls: checked }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-border p-4">
                    <div className="space-y-0.5">
                      <Label htmlFor="settings-2" className="text-base">Chamadas perdidas</Label>
                      <p className="text-sm text-muted-foreground">
                        Alerta para chamadas não atendidas
                      </p>
                    </div>
                    <Switch aria-label="Chamadas perdidas"
                      checked={notifications.missedCalls}
                      onCheckedChange={(checked) =>
                        setNotifications((prev) => ({ ...prev, missedCalls: checked }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-border p-4">
                    <div className="space-y-0.5">
                      <Label htmlFor="settings-3" className="text-base">Mensagens de voz</Label>
                      <p className="text-sm text-muted-foreground">
                        Notificar novas mensagens na caixa postal
                      </p>
                    </div>
                    <Switch aria-label="Mensagens de voz"
                      checked={notifications.voicemail}
                      onCheckedChange={(checked) =>
                        setNotifications((prev) => ({ ...prev, voicemail: checked }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-border p-4">
                    <div className="space-y-0.5">
                      <Label htmlFor="settings-4" className="text-base">Som de notificação</Label>
                      <p className="text-sm text-muted-foreground">
                        Reproduzir som ao receber notificações
                      </p>
                    </div>
                    <Switch aria-label="Som de notificação"
                      checked={notifications.sound}
                      onCheckedChange={(checked) =>
                        setNotifications((prev) => ({ ...prev, sound: checked }))
                      }
                    />
                  </div>
                </div>

                <Button className="gap-2" onClick={handleSave} disabled={isSaving}>
                  <Save className="h-4 w-4" />
                  {isSaving ? 'Salvando...' : 'Salvar preferências'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Audio Tab */}
          <TabsContent value="audio">
            <Card>
              <CardHeader>
                <CardTitle>Configurações de Áudio</CardTitle>
                <CardDescription>Configure microfone e alto-falantes</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="settings-mic-select">Microfone</Label>
                    <Select value={micDeviceId} onValueChange={handleMicChange}>
                      <SelectTrigger id="settings-mic-select">
                        <Mic className="mr-2 h-4 w-4" />
                        <SelectValue placeholder="Microfone padrão do sistema" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="default">Microfone padrão do sistema</SelectItem>
                        {micDevices
                          .filter((device) => device.deviceId !== 'default')
                          .map((device) => (
                            <SelectItem key={device.deviceId} value={device.deviceId}>
                              {device.label}
                            </SelectItem>
                          ))}
                        {micDeviceId !== 'default' &&
                          !micDevices.some((device) => device.deviceId === micDeviceId) && (
                            <SelectItem value={micDeviceId}>
                              Microfone salvo (não conectado agora)
                            </SelectItem>
                          )}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      {micDevices.some((device) => device.label.startsWith('Microfone '))
                        ? 'Libere o microfone com "Testar microfone" para ver os nomes dos aparelhos.'
                        : 'Vale para chamadas, gravações e transcrições.'}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label>Alto-falante</Label>
                    <AudioOutputSelector
                      supported={audioOutput.supported}
                      devices={audioOutput.devices}
                      selectedSinkId={audioOutput.selectedSinkId}
                      onChange={audioOutput.setSinkId}
                    />
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="settings-5" className="text-base">Cancelamento de eco</Label>
                      <p className="text-sm text-muted-foreground">Reduz eco durante chamadas</p>
                    </div>
                    <Switch aria-label="Reduz eco durante chamadas"
                      checked={audio.echoCancellation}
                      onCheckedChange={(checked) =>
                        setAudio((prev) => ({ ...prev, echoCancellation: checked }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="settings-6" className="text-base">Supressão de ruído</Label>
                      <p className="text-sm text-muted-foreground">Remove ruídos de fundo</p>
                    </div>
                    <Switch aria-label="Remove ruídos de fundo"
                      checked={audio.noiseSuppression}
                      onCheckedChange={(checked) =>
                        setAudio((prev) => ({ ...prev, noiseSuppression: checked }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="settings-7" className="text-base">Ganho automático</Label>
                      <p className="text-sm text-muted-foreground">Ajusta volume automaticamente</p>
                    </div>
                    <Switch aria-label="Ajusta volume automaticamente"
                      checked={audio.autoGainControl}
                      onCheckedChange={(checked) =>
                        setAudio((prev) => ({ ...prev, autoGainControl: checked }))
                      }
                    />
                  </div>
                </div>

                <div className="flex gap-3 flex-wrap">
                  <Button
                    variant="outline"
                    className="gap-2"
                    onClick={micTesting ? handleStopMicTest : handleTestMicrophone}
                  >
                    <Mic className="h-4 w-4" />
                    {micTesting ? 'Parar teste' : 'Testar microfone'}
                  </Button>
                  <Button variant="outline" className="gap-2" onClick={handleTestAudio}>
                    <Volume2 className="h-4 w-4" />
                    Testar áudio
                  </Button>
                </div>

                {micTesting && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Nível do microfone</span>
                      <span>{Math.round(micLevel * 100)}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-[width] duration-75"
                        style={{ width: `${Math.round(micLevel * 100)}%` }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Fale algo: a barra precisa reagir à sua voz.
                    </p>
                  </div>
                )}

                <Button className="gap-2" onClick={handleSave} disabled={isSaving}>
                  <Save className="h-4 w-4" />
                  {isSaving ? 'Salvando...' : 'Salvar configurações'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* System Tab */}
          <TabsContent value="system">
            <SystemMaintenancePanel />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

// SystemMaintenancePanel extracted to src/components/settings/SystemMaintenancePanel.tsx

export default Settings;
