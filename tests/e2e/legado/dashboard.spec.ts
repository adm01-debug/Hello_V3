import { test, expect } from '@playwright/test';
import { seedAdminSession } from '../helpers/adminSession';
import { shouldSkipNoSession } from '../helpers/skipGuard';

// Etapa 285: spec resgatado de e2e/ (nunca rodava).
test.describe('Dashboard', () => {
  test('sem sessao redireciona para /login', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/(login|auth)/);
  });

  test.describe('com sessao', () => {
    test.beforeEach(async ({ page, context }) => {
      const seeded = await seedAdminSession(context, page);
      await page.goto('/');
      if (await shouldSkipNoSession(page, seeded)) {
        test.skip(true, 'configure E2E_ADMIN_EMAIL/E2E_ADMIN_PASSWORD para rodar logado');
      }
    });

    test('carrega a home com o titulo do app', async ({ page }) => {
      await expect(page).toHaveTitle(/CallCenter|Hello/i);
    });

    test('a navegacao lateral aparece', async ({ page }) => {
      await expect(page.getByRole('navigation', { name: 'Navegação Principal' })).toBeVisible();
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