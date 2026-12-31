import { describe, expect, it } from 'vitest';
import { protectedRoutes, routeRoles } from '@/routes/protectedRoutes';

describe('papel declarado em toda rota protegida (A-292)', () => {
  it('nenhuma rota de negocio fica sem papel', () => {
    const semPapel = protectedRoutes
      .filter((route) => !route.roles || route.roles.length === 0)
      .map((route) => route.path);
    expect(semPapel).toEqual([]);
  });

  it('admin alcanca todas as rotas e supervisor alcanca tudo o que agent alcanca', () => {
    const buracos = protectedRoutes.filter((route) => {
      const roles = route.roles ?? [];
      if (!roles.includes('admin')) return true;
      // O papel efetivo e unico (admin > supervisor > agent > viewer), entao
      // quem pode supervisor precisa estar na lista das rotas de agent.
      return roles.includes('agent') && !roles.includes('supervisor');
    });
    expect(buracos.map((route) => route.path)).toEqual([]);
  });

  it('as telas que mexem na operacao inteira exigem admin ou supervisor', () => {
    const criticas = ['/hold-settings', '/settings', '/voice-security', '/onboarding'];
    for (const path of criticas) {
      expect(routeRoles[path]).toEqual(['admin']);
    }
    // Atendente ouve as proprias (regra do dono, 26/12/2026); quais, o banco decide.
    expect(routeRoles['/recordings']).toEqual(['agent', 'supervisor', 'admin']);
    expect(routeRoles['/call-library']).toEqual(['supervisor', 'admin']);
    expect(routeRoles['/hot-desking']).toEqual(['supervisor', 'admin']);
  });

  it('viewer continua entrando no painel e nos proprios dados de seguranca', () => {
    for (const path of ['/discador', '/dashboard', '/two-factor-auth', '/passkeys', '/security', '*']) {
      expect(routeRoles[path]).toContain('viewer');
    }
  });
});
