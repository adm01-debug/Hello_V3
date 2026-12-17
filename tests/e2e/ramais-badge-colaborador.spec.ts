import { test, expect, type Route } from '@playwright/test';

/**
 * Prova, no navegador e sobre o build de producao, que a tela de Ramais
 * (`/admin/extensions`) renderiza o badge de cargo/departamento do colaborador do DP.
 *
 * Por que interceptar a rede em vez de usar `helpers/adminSession.ts`: aquele helper
 * precisa de `E2E_ADMIN_EMAIL`/`E2E_ADMIN_PASSWORD` ou `E2E_SUPABASE_SESSION_JSON`, e sem
 * esses segredos os specs que dependem dele caem em `test.skip()`. Este roda sempre, em
 * qualquer maquina e no CI, sem segredo e sem tocar em producao.
 *
 * O que fica provado de verdade: a rota esta registrada, o ProtectedRoute aceita o papel
 * admin, o chunk lazy do SeletorColaborador desce, o hook useColaborador resolve o vinculo
 * e os badges aparecem. Os dados sao semeados pela interceptacao — nao sao dados reais.
 */

const COLABORADORES = [
  {
    origem_id: 'o1', nome: 'Ana Lima', nome_social: null, cargo: 'Analista de Suporte',
    departamento: 'Atendimento', matricula: null, email: null, status: 'ativo',
    data_admissao: null, data_desligamento: null, cargo_nivel: null, cargo_cbo: null,
    sincronizado_em: null, sincronizacao_erro: null,
  },
  {
    origem_id: 'o3', nome: 'Caio Reis', nome_social: null, cargo: 'Estagiario',
    departamento: null, matricula: null, email: null, status: 'desligado',
    data_admissao: null, data_desligamento: null, cargo_nivel: null, cargo_cbo: null,
    sincronizado_em: null, sincronizacao_erro: null,
  },
];

const AGENTS = [
  {
    id: 'a1', name: 'Ana', extension: '101', status: 'available', department: 'Atendimento',
    email: 'ana@corp.com', avatar_url: null, colaborador_origem_id: 'o1',
  },
  {
    id: 'a2', name: 'Caio', extension: '102', status: 'offline', department: null,
    email: null, avatar_url: null, colaborador_origem_id: 'o3',
  },
  {
    id: 'a3', name: 'Sem vinculo', extension: '103', status: 'offline', department: null,
    email: null, avatar_url: null, colaborador_origem_id: null,
  },
];

const USUARIO = {
  id: '00000000-0000-4000-8000-000000000001',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'e2e@local.invalid',
  app_metadata: {},
  user_metadata: {},
  created_at: '2026-01-01T00:00:00Z',
};

const PERFIL = {
  id: USUARIO.id,
  agent_id: 'a1',
  full_name: 'Admin E2E',
  role: 'admin',
  email: USUARIO.email,
  avatar_url: null,
};

/**
 * Responde por nome de tabela; o que nao for semeado volta vazio.
 * `unico` reproduz o `Accept: application/vnd.pgrst.object+json` que o supabase-js
 * manda em `.maybeSingle()`/`.single()` — sem isso `useAuthProfile` recebe lista,
 * nao acha o perfil e o ProtectedRoute nega a tela.
 */
function corpoPara(url: string, unico: boolean): unknown {
  const tabela = url.split('/rest/v1/')[1]?.split('?')[0] ?? '';
  if (tabela === 'rh_colaboradores_espelho') return COLABORADORES;
  if (tabela === 'agents') return AGENTS;
  if (tabela === 'user_roles') {
    return [{ user_id: USUARIO.id, role: 'admin', is_active: true, expires_at: null }];
  }
  if (tabela === 'user_profiles') return unico ? PERFIL : [PERFIL];
  return unico ? null : [];
}

test.describe('Ramais — badge do colaborador do DP', () => {
  test.beforeEach(async ({ context, page }) => {
    const sessao = {
      access_token: 'e2e-access-token',
      refresh_token: 'e2e-refresh-token',
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      user: USUARIO,
    };

    // Registrada PRIMEIRO de proposito: no Playwright a ultima rota registrada vence,
    // entao o catch-all precisa vir antes das especificas. Serve so para impedir que
    // algo deste host (realtime por websocket, por exemplo) saia para a internet.
    await context.route('**e2elocal.supabase.co/**', (route: Route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
    );

    await context.route('**/auth/v1/**', (route: Route) => {
      const u = route.request().url();
      if (u.includes('/auth/v1/user')) {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(USUARIO) });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(sessao) });
    });

    await context.route('**/rest/v1/**', (route: Route) => {
      const accept = route.request().headers()['accept'] ?? '';
      const unico = accept.includes('vnd.pgrst.object');
      return route.fulfill({
        status: 200,
        contentType: unico ? 'application/vnd.pgrst.object+json' : 'application/json',
        headers: { 'content-range': '0-2/3' },
        body: JSON.stringify(corpoPara(route.request().url(), unico)),
      });
    });

    await context.route('**/functions/v1/**', (route: Route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }),
    );

    await page.goto('/');
    await page.evaluate(
      ([chave, valor]) => window.localStorage.setItem(chave, valor),
      [`sb-e2elocal-auth-token`, JSON.stringify(sessao)] as const,
    );
  });

  test('a tela abre e mostra cargo, departamento e aviso de desligado', async ({ page }) => {
    await page.goto('/admin/extensions');

    // A rota nao pode ter devolvido o usuario para o login.
    await expect(page).toHaveURL(/\/admin\/extensions/);

    // Coluna da feature, vinda de ExtensionsTable.tsx:53.
    await expect(page.getByRole('columnheader', { name: 'Colaborador (DP)' })).toBeVisible({ timeout: 20000 });

    // O chunk lazy do seletor desce e ha um seletor por ramal.
    await expect(page.getByLabel('Colaborador do DP').first()).toBeVisible({ timeout: 20000 });

    // O badge que esta auditoria ligou: cargo + departamento do vinculo ativo.
    await expect(page.getByText('Analista de Suporte').first()).toBeVisible();
    await expect(page.getByText('Atendimento').first()).toBeVisible();

    // Vinculo com colaborador desligado deixa de ficar invisivel.
    await expect(page.getByText('Desligado').first()).toBeVisible();
    await expect(page.getByText(/Colaborador desligado no DP/).first()).toBeVisible();
  });

  test('o ramal sem vinculo nao ganha badge nem aviso', async ({ page }) => {
    await page.goto('/admin/extensions');
    await expect(page.getByLabel('Colaborador do DP').first()).toBeVisible({ timeout: 20000 });

    // 'Analista de Suporte' aparece 2x no ramal 101: no gatilho do select
    // ('Ana Lima — Analista de Suporte') e no badge. Nos outros dois ramais, 0x —
    // o 102 esta vinculado a outro colaborador e o 103 nao tem vinculo nenhum.
    await expect(page.getByText('Analista de Suporte')).toHaveCount(2);

    // O 103 nao tem vinculo: nada de badge e nada de aviso.
    await expect(page.getByText(/Vínculo órfão/)).toHaveCount(0);
    await expect(page.getByText('Sem vínculo')).toHaveCount(1);
  });
});
