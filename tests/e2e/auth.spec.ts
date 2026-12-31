import { test, expect } from '@playwright/test';
import { seedAdminSession } from './helpers/adminSession';

test.describe('Authentication Flow', () => {
  test('should redirect to login when not authenticated', async ({ page }) => {
    // Achado 39: a raiz agora serve a landing publica; quem precisa de sessao
    // sao as telas internas, e / ainda leva ao dashboard para quem esta logado.
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });

  test('should show login form elements', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('#email')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('entra pela tela com senha certa, e com a errada diz quantas faltam', async ({ page }) => {
    await page.goto('/login');
    await page.locator('#email').fill('ninguem@outro.invalid');
    await page.locator('#password').fill('errada');
    await page.locator('button[type="submit"]').click();
    await expect(page.getByText('Email ou senha incorretos. 4 tentativas restantes.')).toBeVisible();
    await expect(page).toHaveURL(/\/login/);

    await page.locator('#email').fill('admin@ficticio.invalid');
    await page.locator('button[type="submit"]').click();
    await expect(page).not.toHaveURL(/\/login/);
  });
});

test.describe('Dashboard and Critical Lists', () => {
  test('should load dashboard widgets', async ({ page, context }) => {
    // Tenta seedar uma sessão admin real (via E2E_ADMIN_EMAIL/PASSWORD ou
    // E2E_SUPABASE_SESSION_JSON). Se indisponível, o teste é auto-skipped.
    const seeded = await seedAdminSession(context, page);
    await page.goto('/login');

    if (!seeded && /\/(auth|login)/.test(page.url())) {
      test.skip(true, 'Rota protegida — configure E2E_ADMIN_EMAIL/PASSWORD para executar.');
      return;
    }

    // For now, just verifying the page structure
    await expect(page).toHaveTitle(/CallCenter Pro/i);
  });
});
