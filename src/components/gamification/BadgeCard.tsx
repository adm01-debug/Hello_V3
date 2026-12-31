import { Award, Clock, Crown, Medal, Phone, Smile, Star, Trophy, Zap, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge as BadgeType } from '@/hooks/useGamification';

import { safeFormatDatePtBR } from "@/lib/safe-date";

// `badges.icon` guarda o nome do desenho, nao o desenho.
const DESENHOS: Record<string, LucideIcon> = {
  trophy: Trophy, star: Star, award: Award, crown: Crown, phone: Phone,
  smile: Smile, clock: Clock, zap: Zap, medal: Medal,
};

const NIVEIS: Record<BadgeType['tier'], { nome: string; cor: string }> = {
  bronze: { nome: 'Bronze', cor: 'text-amber-700 dark:text-amber-500' },
  silver: { nome: 'Prata', cor: 'text-slate-500 dark:text-slate-300' },
  gold: { nome: 'Ouro', cor: 'text-yellow-600 dark:text-yellow-400' },
  platinum: { nome: 'Platina', cor: 'text-purple-600 dark:text-purple-400' },
};

interface BadgeCardProps {
  badge: BadgeType;
  earned: boolean;
  earnedAt?: string;
  size?: 'sm' | 'md';
}

export function BadgeCard({ badge, earned, earnedAt, size = 'md' }: BadgeCardProps) {
  const sizeClasses = size === 'sm' ? 'p-2' : 'p-3';
  const Desenho = DESENHOS[badge.icon] ?? Trophy;
  const nivel = NIVEIS[badge.tier];

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          className={cn(
            'flex flex-col items-center justify-center rounded-lg border transition-all cursor-default',
            sizeClasses,
            earned
              ? 'bg-primary/10 border-primary/30 shadow-sm'
              : 'bg-muted/30 border-border/50 opacity-40 grayscale'
          )}
        >
          <Desenho aria-label={badge.name} role="img" className={cn(size === 'sm' ? 'h-7 w-7' : 'h-9 w-9', nivel?.cor)} />
          {size === 'md' && (
            <span className="text-[10px] mt-1 text-center leading-tight text-muted-foreground truncate w-full">
              {badge.name}
            </span>
          )}
        </div>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-[200px]">
        <p className="font-semibold">{badge.name}</p>
        <p className="text-xs text-muted-foreground">{badge.description}</p>
        <p className="text-xs mt-1">{nivel ? `${nivel.nome} • ` : ''}+{badge.points} pontos</p>
        {earned && earnedAt && (
          <p className="text-xs text-primary-text mt-1">
            Conquistado em {safeFormatDatePtBR(earnedAt, "dd/MM/yyyy")}
          </p>
        )}
      </TooltipContent>
    </Tooltip>
  );
}
