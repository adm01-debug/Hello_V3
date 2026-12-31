import { test, expect } from '@playwright/test';
import { seedAdminSession } from '../helpers/adminSession';
import { shouldSkipNoSession } from '../helpers/skipGuard';

// Etapa 285: spec resgatado de e2e/ (nunca rodava).
test.describe('Dashboard', () => {
  test('sem sessao redireciona para /login', async ({ page }) => {
    // Achado 39: a raiz agora serve a landing publica (publicRoutes), nao mais
    // o /* protegido. A regra de sessao se mede numa tela interna.
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/(login|auth)/);
  });

  test.describe('com sessao', () => {
    test.beforeEach(async ({ page, context }) => {
      const seeded = await seedAdminSession(context, page);
      // Achado 39: a raiz e a landing publica; com sessao, a home do app e /dashboard.
      await page.goto('/dashboard');
      if (await shouldSkipNoSession(page, seeded)) {
        test.skip(true, 'configure E2E_ADMIN_EMAIL/E2E_ADMIN_PASSWORD para rodar logado');
      }
    });

    test('carrega a home com o titulo do app', async ({ page }) => {
      await expect(page).toHaveTitle(/CallCenter|Hello/i);
    });

    test('a navegacao lateral aparece', async ({ page }) => {
      // A sidebar e renderizada duas vezes (desktop fixa e mobile em Sheet).
      // No viewport do CI vale a de desktop: primeiro o container marcado e
      // depois o papel semantico, que e o que um leitor de tela anuncia.
      await expect(page.locator('[data-sidebar="sidebar"]').first()).toBeVisible();
      await expect(page.getByRole('navigation').first()).toBeVisible();
    });

    test('navega para /contacts', async ({ page }) => {
      await page.goto('/contacts');
      await expect(page).not.toHaveURL(/\/(login|auth)/);
    });

    test('navega para /calls', async ({ page }) => {
      await page.goto('/calls');
      await expect(page).not.toHaveURL(/\/(login|auth)/);
    });
  });
});