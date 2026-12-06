/**
 * ⚙️ COMPONENT: NotificationPreferences
 * 
 * Página completa de preferências de notificações
 * Seções:
 * - Canais (Email, Push, SMS, WhatsApp)
 * - Do Not Disturb (DND)
 * - Digest (Resumo diário/semanal)
 * - Preferências por categoria
 * - Contatos
 * - Som e agrupamento
 */

import { useNotificationPreferences } from '@/hooks/useNotificationPreferences';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Mail, Smartphone, MessageSquare, Phone, Moon, FileText, Volume2, Users } from 'lucide-react';

export function NotificationPreferences() {
  const {
    preferences,
    isLoading,
    toggleChannel,
    updateDND,
    updateDigest,
    updateContacts,
    updatePreferences,
    updateCategoryPreferences,
  } = useNotificationPreferences();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    );
  }

  if (!preferences) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Erro ao carregar preferências
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto p-6">
      <div>
        <h1 className="text-3xl font-bold">Preferências de Notificações</h1>
        <p className="text-muted-foreground mt-2">
          Configure como e quando você deseja receber notificações
        </p>
      </div>

      {/* Canais de Notificação */}
      <Card>
        <CardHeader>
          <CardTitle>Canais de Notificação</CardTitle>
          <CardDescription>
            Escolha os canais pelos quais você deseja receber notificações
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Email */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <div>
                <Label htmlFor="email" className="text-base font-medium">
                  E-mail
                </Label>
                <p className="text-sm text-muted-foreground">
                  Receber notificações por e-mail
                </p>
              </div>
            </div>
            <Switch
              id="email"
              checked={preferences.email_enabled}
              onCheckedChange={(checked) => toggleChannel('email', checked)}
            />
          </div>

          <Separator />

          {/* Push */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Smartphone className="h-5 w-5 text-muted-foreground" />
              <div>
                <Label htmlFor="push" className="text-base font-medium">
                  Push Notifications
                </Label>
                <p className="text-sm text-muted-foreground">
                  Notificações no navegador e mobile
                </p>
              </div>
            </div>
            <Switch
              id="push"
              checked={preferences.push_enabled}
              onCheckedChange={(checked) => toggleChannel('push', checked)}
            />
          </div>

          <Separator />

          {/* SMS */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <MessageSquare className="h-5 w-5 text-muted-foreground" />
              <div>
                <Label htmlFor="sms" className="text-base font-medium flex items-center gap-2">
                  SMS
                  <Badge variant="secondary" className="text-xs">
                    Urgentes
                  </Badge>
                </Label>
                <p className="text-sm text-muted-foreground">
                  Apenas notificações urgentes via SMS
                </p>
              </div>
            </div>
            <Switch
              id="sms"
              checked={preferences.sms_enabled}
              onCheckedChange={(checked) => toggleChannel('sms', checked)}
            />
          </div>

          <Separator />

          {/* WhatsApp */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Phone className="h-5 w-5 text-muted-foreground" />
              <div>
                <Label htmlFor="whatsapp" className="text-base font-medium">
                  WhatsApp
                </Label>
                <p className="text-sm text-muted-foreground">
                  Receber notificações via WhatsApp
                </p>
              </div>
            </div>
            <Switch
              id="whatsapp"
              checked={preferences.whatsapp_enabled}
              onCheckedChange={(checked) => toggleChannel('whatsapp', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Do Not Disturb */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Moon className="h-5 w-5" />
            Não Perturbe (DND)
          </CardTitle>
          <CardDescription>
            Configure horários em que você não quer ser incomodado
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="dnd-enabled" className="text-base">
              Ativar Não Perturbe
            </Label>
            <Switch
              id="dnd-enabled"
              checked={preferences.dnd_enabled}
              onCheckedChange={(checked) => updateDND({ enabled: checked })}
            />
          </div>

          {preferences.dnd_enabled && (
            <>
              <Separator />

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="dnd-start">Horário de Início</Label>
                  <Input
                    id="dnd-start"
                    type="time"
                    value={preferences.dnd_start_time || '22:00'}
                    onChange={(e) => updateDND({ start_time: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dnd-end">Horário de Fim</Label>
                  <Input
                    id="dnd-end"
                    type="time"
                    value={preferences.dnd_end_time || '08:00'}
                    onChange={(e) => updateDND({ end_time: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Dias da Semana</Label>
                <div className="flex gap-2 flex-wrap">
                  {[
                    { label: 'Dom', value: 0 },
                    { label: 'Seg', value: 1 },
                    { label: 'Ter', value: 2 },
                    { label: 'Qua', value: 3 },
                    { label: 'Qui', value: 4 },
                    { label: 'Sex', value: 5 },
                    { label: 'Sáb', value: 6 },
                  ].map((day) => {
                    const isSelected = preferences.dnd_days?.includes(day.value);
                    return (
                      <Button
                        key={day.value}
                        variant={isSelected ? 'default' : 'outline'}
                        size="sm"
                        className="w-12"
                        onClick={() => {
                          const currentDays = preferences.dnd_days || [];
                          const newDays = isSelected
                            ? currentDays.filter((d) => d !== day.value)
                            : [...currentDays, day.value];
                          updateDND({ days: newDays });
                        }}
                      >
                        {day.label}
                      </Button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="allow-urgent" className="text-sm font-medium">
                    Permitir notificações urgentes
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Notificações de prioridade 3 ignoram DND
                  </p>
                </div>
                <Switch
                  id="allow-urgent"
                  checked={preferences.dnd_allow_urgent}
                  onCheckedChange={(checked) => updateDND({ allow_urgent: checked })}
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Digest (Resumo) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Resumo de Notificações
          </CardTitle>
          <CardDescription>
            Receba um resumo consolidado das suas notificações
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="digest-enabled" className="text-base">
              Ativar Resumo
            </Label>
            <Switch
              id="digest-enabled"
              checked={preferences.digest_enabled}
              onCheckedChange={(checked) => updateDigest({ enabled: checked })}
            />
          </div>

          {preferences.digest_enabled && (
            <>
              <Separator />

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="digest-frequency">Frequência</Label>
                  <Select
                    value={preferences.digest_frequency}
                    onValueChange={(value: any) => updateDigest({ frequency: value })}
                  >
                    <SelectTrigger id="digest-frequency">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Diário</SelectItem>
                      <SelectItem value="weekly">Semanal</SelectItem>
                      <SelectItem value="monthly">Mensal</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="digest-time">Horário</Label>
                  <Input
                    id="digest-time"
                    type="time"
                    value={preferences.digest_time}
                    onChange={(e) => updateDigest({ time: e.target.value })}
                  />
                </div>
              </div>

              {preferences.digest_frequency === 'weekly' && (
                <div className="space-y-2">
                  <Label>Dia da Semana</Label>
                  <Select
                    value={preferences.digest_days?.[0]?.toString() || '1'}
                    onValueChange={(value) => updateDigest({ days: [parseInt(value)] })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">Segunda-feira</SelectItem>
                      <SelectItem value="2">Terça-feira</SelectItem>
                      <SelectItem value="3">Quarta-feira</SelectItem>
                      <SelectItem value="4">Quinta-feira</SelectItem>
                      <SelectItem value="5">Sexta-feira</SelectItem>
                      <SelectItem value="6">Sábado</SelectItem>
                      <SelectItem value="0">Domingo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Contatos */}
      <Card>
        <CardHeader>
          <CardTitle>Contatos para Notificações</CardTitle>
          <CardDescription>
            Configure seus números para receber SMS e WhatsApp
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="phone">Telefone (SMS)</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="+55 11 99999-9999"
              value={preferences.phone_number || ''}
              onChange={(e) => updateContacts({ phone_number: e.target.value })}
            />
            {preferences.phone_number_verified && (
              <p className="text-xs text-green-600 flex items-center gap-1">
                ✓ Verificado
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="whatsapp-number">WhatsApp</Label>
            <Input
              id="whatsapp-number"
              type="tel"
              placeholder="+55 11 99999-9999"
              value={preferences.whatsapp_number || ''}
              onChange={(e) => updateContacts({ whatsapp_number: e.target.value })}
            />
            {preferences.whatsapp_number_verified && (
              <p className="text-xs text-green-600 flex items-center gap-1">
                ✓ Verificado
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Som e Agrupamento */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Volume2 className="h-5 w-5" />
            Som e Agrupamento
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <Label htmlFor="sound" className="text-base">
              Som de Notificação
            </Label>
            <Switch
              id="sound"
              checked={preferences.sound_enabled}
              onCheckedChange={(checked) =>
                updatePreferences({ sound_enabled: checked })
              }
            />
          </div>

          {preferences.sound_enabled && (
            <>
              <div className="space-y-2">
                <Label>Volume ({Math.round(preferences.sound_volume * 100)}%)</Label>
                <Slider
                  value={[preferences.sound_volume]}
                  onValueChange={([value]) =>
                    updatePreferences({ sound_volume: value })
                  }
                  max={1}
                  step={0.1}
                  className="w-full"
                />
              </div>
            </>
          )}

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="grouping" className="text-base">
                Agrupar Notificações
              </Label>
              <p className="text-sm text-muted-foreground">
                Agrupa notificações similares em {preferences.grouping_window_minutes} minutos
              </p>
            </div>
            <Switch
              id="grouping"
              checked={preferences.grouping_enabled}
              onCheckedChange={(checked) =>
                updatePreferences({ grouping_enabled: checked })
              }
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
