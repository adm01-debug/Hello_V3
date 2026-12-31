import { memo } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, Phone, Users, Clock, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';
import { routeRoles } from '@/routes/protectedRoutes';
import { useAuthContext } from '@/contexts/AuthContext';

const mobileNavItems = [
  { title: 'Discador', url: '/discador', icon: LayoutDashboard },
  { title: 'Chamadas', url: '/calls', icon: Phone },
  { title: 'Contatos', url: '/contacts', icon: Users },
  { title: 'Histórico', url: '/history', icon: Clock },
  { title: 'Config', url: '/settings', icon: Settings },
];

export const MobileBottomNav = memo(function MobileBottomNav() {
  const location = useLocation();
  const { profile } = useAuthContext();
  const role = profile?.role;

  // Mesmo filtro do menu lateral: item cuja rota exige papel ausente sai da barra.
  const itensVisiveis = mobileNavItems.filter((item) => {
    const roles = routeRoles[item.url];
    if (!roles || roles.length === 0) return true;
    if (!role) return false;
    return roles.includes(role);
  });

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 flex md:hidden items-center justify-around border-t border-border/50 glass px-1 pb-[env(safe-area-inset-bottom)]"
      aria-label="Navegação principal mobile"
      role="navigation"
    >
      {itensVisiveis.map((item) => {
        const Icon = item.icon;
        const active = location.pathname === item.url;
        return (
          <NavLink
            key={item.url}
            to={item.url}
            className={cn(
              'flex flex-col items-center gap-0.5 py-2 px-3 text-[10px] font-medium transition-colors relative',
              active
                ? 'text-primary-text'
                : 'text-muted-foreground hover:text-foreground'
            )}
            aria-current={active ? 'page' : undefined}
          >
            {active && (
              <span
                className="absolute -top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-primary shadow-[0_0_8px_hsl(var(--primary)/0.6)]"
                aria-hidden="true"
              />
            )}
            <Icon className={cn('h-5 w-5', active && 'drop-shadow-[0_0_6px_hsl(var(--primary)/0.5)]')} />
            <span>{item.title}</span>
          </NavLink>
        );
      })}
    </nav>
  );
});
