import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface NeonPageHeaderProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  actions?: ReactNode;
  badge?: ReactNode;
  className?: string;
}

export function NeonPageHeader({ title, description, icon, actions, badge, className }: NeonPageHeaderProps) {
  return (
    // E527 39: justify-start na base ? o sm:justify-between, sem contrapeso, empurra o bloco
    // de a??es para fora da tela quando o cabe?alho empilha no celular/tablet.
    <div className={cn("relative flex flex-col justify-start sm:flex-row sm:items-start sm:justify-between gap-4 animate-in fade-in slide-in-from-top-2 duration-500", className)}>
      {/* E527 39: min-w-0 + flex-wrap no titulo e no badge (status/Sincronizado) ? o badge,
          mesmo escondido abaixo de sm, ocupava a largura inteira e empurrava as acoes para fora. */}
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="flex items-center gap-3 text-2xl sm:text-3xl font-bold tracking-tight text-gradient">
            {icon && (
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary-text shrink-0 shadow-[0_0_15px_hsl(var(--primary)/0.15)]">
                {icon}
              </span>
            )}
            {title}
          </h1>
          {badge}
        </div>
        {description && (
          <p className="text-sm text-muted-foreground max-w-lg">{description}</p>
        )}
      </div>
      {actions && (
        // E527 39: shrink-0 no bloco de acoes para elas nao espremerem o titulo no tablet.
        <div className="flex shrink-0 items-center gap-2 flex-wrap">
          {actions}
        </div>
      )}
    </div>
  );
}
