/**
 * 🔔 COMPONENT: NotificationCenter
 * 
 * Central de notificações completa com:
 * - Badge de contador
 * - Lista de notificações
 * - Marcar como lida
 * - Deletar notificações
 * - Ações rápidas
 * - Agrupamento visual
 * 
 * @example
 * <NotificationCenter />
 */

import { Bell, Check, CheckCheck, Trash2, X, Settings } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useNotifications } from '@/hooks/useNotifications';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import type { Notification } from '@/hooks/useNotifications';

export function NotificationCenter() {
  const {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllRead,
  } = useNotifications();

  const [showRead, setShowRead] = useState(false);

  const filteredNotifications = showRead
    ? notifications
    : notifications.filter((n) => !n.is_read);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-[10px] font-bold"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-96 p-0" align="end">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-muted/50">
          <h3 className="font-semibold text-lg flex items-center gap-2">
            <Bell className="h-4 w-4" />
            Notificações
            {unreadCount > 0 && (
              <Badge variant="secondary" className="ml-1">
                {unreadCount}
              </Badge>
            )}
          </h3>

          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => markAllAsRead()}
              disabled={unreadCount === 0}
              title="Marcar todas como lidas"
            >
              <CheckCheck className="h-4 w-4" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => deleteAllRead()}
              title="Remover lidas"
            >
              <Trash2 className="h-4 w-4" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              asChild
            >
              <a href="/settings/notifications" title="Configurações">
                <Settings className="h-4 w-4" />
              </a>
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b">
          <button
            className={cn(
              "flex-1 py-2 text-sm font-medium transition-colors",
              !showRead
                ? "border-b-2 border-primary text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
            onClick={() => setShowRead(false)}
          >
            Não lidas ({unreadCount})
          </button>
          <button
            className={cn(
              "flex-1 py-2 text-sm font-medium transition-colors",
              showRead
                ? "border-b-2 border-primary text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
            onClick={() => setShowRead(true)}
          >
            Todas ({notifications.length})
          </button>
        </div>

        {/* Lista */}
        <ScrollArea className="h-[500px]">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2" />
              <p className="text-sm">Carregando...</p>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              <Bell className="h-16 w-16 mx-auto mb-4 opacity-20" />
              <p className="text-sm">
                {showRead
                  ? "Nenhuma notificação"
                  : "Nenhuma notificação não lida"}
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {filteredNotifications.map((notif) => (
                <NotificationItem
                  key={notif.id}
                  notification={notif}
                  onRead={() => markAsRead(notif.id)}
                  onDelete={() => deleteNotification(notif.id)}
                />
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}

// Componente individual de notificação
interface NotificationItemProps {
  notification: Notification;
  onRead: () => void;
  onDelete: () => void;
}

function NotificationItem({ notification, onRead, onDelete }: NotificationItemProps) {
  const getTypeIcon = () => {
    switch (notification.type) {
      case 'success':
        return '✅';
      case 'warning':
        return '⚠️';
      case 'error':
      case 'urgent':
        return '🔴';
      default:
        return 'ℹ️';
    }
  };

  const getTypeColor = () => {
    switch (notification.type) {
      case 'success':
        return 'border-l-green-500';
      case 'warning':
        return 'border-l-yellow-500';
      case 'error':
      case 'urgent':
        return 'border-l-red-500';
      default:
        return 'border-l-blue-500';
    }
  };

  return (
    <div
      className={cn(
        "p-4 hover:bg-accent/50 cursor-pointer transition-all border-l-4",
        !notification.is_read && "bg-accent/30",
        getTypeColor()
      )}
      onClick={() => {
        if (!notification.is_read) onRead();
        if (notification.action_url) {
          window.location.href = notification.action_url;
        }
      }}
    >
      <div className="flex items-start gap-3">
        {/* Icon */}
        <div className="text-xl flex-shrink-0 mt-0.5">
          {getTypeIcon()}
        </div>

        {/* Conteúdo */}
        <div className="flex-1 min-w-0 space-y-1">
          {/* Título */}
          <div className="flex items-start gap-2">
            <p
              className={cn(
                "text-sm font-medium flex-1",
                !notification.is_read && "font-semibold"
              )}
            >
              {notification.title}
            </p>

            {/* Agrupamento */}
            {notification.is_grouped && notification.group_count > 1 && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                +{notification.group_count - 1}
              </Badge>
            )}
          </div>

          {/* Mensagem */}
          <p className="text-sm text-muted-foreground line-clamp-2">
            {notification.message}
          </p>

          {/* Metadata */}
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="capitalize">{notification.source_system}</span>
            <span>•</span>
            <span>
              {formatDistanceToNow(new Date(notification.created_at), {
                addSuffix: true,
                locale: ptBR,
              })}
            </span>
            {notification.category && (
              <>
                <span>•</span>
                <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                  {notification.category}
                </Badge>
              </>
            )}
          </div>

          {/* Ação */}
          {notification.action_url && (
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs mt-2"
              onClick={(e) => {
                e.stopPropagation();
                window.location.href = notification.action_url!;
              }}
            >
              {notification.action_label || 'Ver detalhes'}
            </Button>
          )}
        </div>

        {/* Ações */}
        <div className="flex flex-col gap-1 flex-shrink-0">
          {!notification.is_read && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={(e) => {
                e.stopPropagation();
                onRead();
              }}
              title="Marcar como lida"
            >
              <Check className="h-3.5 w-3.5" />
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-destructive hover:text-destructive"
            onClick={(e) => {
              e.stopPropagation();
              if (confirm('Remover esta notificação?')) {
                onDelete();
              }
            }}
            title="Remover"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
