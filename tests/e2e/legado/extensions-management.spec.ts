import { test, expect } from '@playwright/test';
import { seedAdminSession } from '../helpers/adminSession';
import { shouldSkipNoSession } from '../helpers/skipGuard';

// Etapa 285: spec resgatado de e2e/. Rota admin (protectedRoutes.tsx:200).
test.describe('Gestao de ramais (admin)', () => {
  test.beforeEach(async ({ page, context }) => {
    const seeded = await seedAdminSession(context, page);
    await page.goto('/admin/extensions');
    if (await shouldSkipNoSession(page, seeded)) {
      test.skip(true, 'configure E2E_ADMIN_EMAIL/E2E_ADMIN_PASSWORD para rodar logado como admin');
    }
  });

  test('a pagina carrega sem cair no login', async ({ page }) => {
    await expect(page).not.toHaveURL(/\/(login|auth)/);
    await expect(page.locator('main, h1').first()).toBeVisible();
  });
});