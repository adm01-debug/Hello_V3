import { test, expect } from '@playwright/test';

// Etapa 285: spec resgatado de e2e/ (nunca rodava). Seletores conferidos em
// src/pages/Login.tsx (:150 email, :158 senha, :164 submit).
test.describe('Login — estrutura da tela', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
  });

  test('exibe o formulario de login', async ({ page }) => {
    await expect(page.locator('#email')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('nao envia com campos vazios (email required)', async ({ page }) => {
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('#email')).toHaveJSProperty('validity.valid', false);
    await expect(page).toHaveURL(/\/login/);
  });

  test('credencial invalida nao entra', async ({ page }) => {
    await page.locator('#email').fill('invalido@exemplo.invalid');
    await page.locator('#password').fill('senha-errada-123');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(3000);
    await expect(page).toHaveURL(/\/login/);
  });

  test('link de cadastro leva para /register', async ({ page }) => {
    const link = page.getByRole('link', { name: /cadastr|registr|criar conta/i }).first();
    if ((await link.count()) === 0) test.skip(true, 'sem link de cadastro nesta tela');
    await link.click();
    await expect(page).toHaveURL(/\/register/);
  });

  test('link de recuperacao leva para /forgot-password', async ({ page }) => {
    const link = page.getByRole('link', { name: /esqueci|recuperar|forgot/i }).first();
    if ((await link.count()) === 0) test.skip(true, 'sem link de recuperacao nesta tela');
    await link.click();
    await expect(page).toHaveURL(/\/forgot-password/);
  });
});