import { defineConfig, devices } from '@playwright/test';

/**
 * Os testes de navegador rodam contra um Supabase fictício, nunca contra o projeto real: o repositório é público, e o
 * que o teste vê sai em log e em foto. Vale mesmo que o ambiente traga credenciais.
 * `E2E_BANCO_REAL=1` existe para rodar à mão `ramais-espelho-sessao-real.spec.ts`; o CI não usa.
 */
const PORTA_FICTICIA = 54399;
const BANCO_REAL = process.env.E2E_BANCO_REAL === '1';
if (!BANCO_REAL) {
  Object.assign(process.env, {
    VITE_SUPABASE_URL: `http://127.0.0.1:${PORTA_FICTICIA}`,
    VITE_SUPABASE_PUBLISHABLE_KEY: 'chave-ficticia',
    VITE_SUPABASE_PROJECT_ID: '127',
    E2E_ADMIN_EMAIL: 'admin@ficticio.invalid',
    E2E_ADMIN_PASSWORD: 'senha-ficticia',
  });
  delete process.env.E2E_SUPABASE_SESSION_JSON;
}

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    ...(BANCO_REAL ? [] : [{
      command: `node tests/e2e/helpers/supabase-ficticio.mjs ${PORTA_FICTICIA}`,
      url: `http://127.0.0.1:${PORTA_FICTICIA}/saude`,
      reuseExistingServer: false,
    }]),
    {
      command: 'bun run build && bunx vite preview --port 5173',
      url: 'http://localhost:5173',
      // Reaproveitar um servidor já aberto traria o endereço do banco com que ele foi montado.
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
});
