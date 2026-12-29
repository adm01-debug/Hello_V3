import { Button } from "@/components/ui/button";
import { CheckCircle2, RefreshCw, ShieldAlert } from "lucide-react";

interface AlertsHeaderProps {
  onRefresh: () => void;
  onMarkAllRead: () => void;
  unreadCount: number;
  hasActiveFilters: boolean;
}

export function AlertsHeader({
  onRefresh,
  onMarkAllRead,
  unreadCount,
  hasActiveFilters,
}: AlertsHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold flex items-center gap-2">
          <ShieldAlert className="w-6 h-6 text-primary" />
          Alertas de Segurança
        </h1>
        <p className="text-sm text-muted-foreground">
          Timeline dos últimos 30 dias — categoria <code className="font-mono">security</code>.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={onRefresh}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Atualizar
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={onMarkAllRead}
          disabled={unreadCount === 0}
        >
          <CheckCircle2 className="w-4 h-4 mr-2" />
          Marcar {hasActiveFilters ? "filtrados" : "todos"} como lidos ({unreadCount})
        </Button>
      </div>
    </div>
  );
}
