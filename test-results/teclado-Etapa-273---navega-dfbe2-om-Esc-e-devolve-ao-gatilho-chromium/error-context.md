# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: teclado.spec.ts >> Etapa 273 - navegacao por teclado no fluxo de chamada >> dialogo do assistente prende o foco, fecha com Esc e devolve ao gatilho
- Location: tests/e2e/teclado.spec.ts:155:3

# Error details

```
Error: o gatilho do assistente de voz nao existe no discador

expect(locator).toBeVisible() failed

Locator: getByRole('button', { name: /assistente de voz/i }).first()
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - o gatilho do assistente de voz nao existe no discador getByRole('button', { name: /assistente de voz/i }).first() with timeout 5000ms
  - waiting for getByRole('button', { name: /assistente de voz/i }).first()

```

```yaml
- region "Notifications (F8)":
  - list
- region "Notifications alt+T"
- link "Ir para conteúdo principal":
  - /url: "#main-content"
- navigation "Navegação Principal":
  - button "Principal" [expanded]
  - list:
    - listitem:
      - link "Discador":
        - /url: /
      - button "Adicionar Discador aos favoritos"
    - listitem:
      - link "Dashboard":
        - /url: /dashboard
      - button "Adicionar Dashboard aos favoritos"
    - listitem:
      - link "Executivo":
        - /url: /executive
      - button "Adicionar Executivo aos favoritos"
    - listitem:
      - link "Impacto Financeiro":
        - /url: /financial-impact
      - button "Adicionar Impacto Financeiro aos favoritos"
    - listitem:
      - link "Métricas Fila":
        - /url: /queue-dashboard
      - button "Adicionar Métricas Fila aos favoritos"
    - listitem:
      - link "Chamadas":
        - /url: /calls
      - button "Adicionar Chamadas aos favoritos"
    - listitem:
      - link "Estacionamento":
        - /url: /call-park
      - button "Adicionar Estacionamento aos favoritos"
    - listitem:
      - link "Painel BLF":
        - /url: /blf
      - button "Adicionar Painel BLF aos favoritos"
    - listitem:
      - link "Discador Preditivo":
        - /url: /dialer
      - button "Adicionar Discador Preditivo aos favoritos"
    - listitem:
      - link "Contatos":
        - /url: /contacts
      - button "Adicionar Contatos aos favoritos"
    - listitem:
      - link "Insights":
        - /url: /contacts/insights
      - button "Adicionar Insights aos favoritos"
    - listitem:
      - link "Histórico Completo":
        - /url: /history
      - button "Adicionar Histórico Completo aos favoritos"
  - button "CRM"
  - button "Atendimento" [expanded]
  - list:
    - listitem:
      - link "Caixa de Entrada":
        - /url: /inbox
      - button "Adicionar Caixa de Entrada aos favoritos"
    - listitem:
      - link "Base de Conhecimento":
        - /url: /knowledge
      - button "Adicionar Base de Conhecimento aos favoritos"
    - listitem:
      - link "Regras de Roteamento":
        - /url: /routing-rules
      - button "Adicionar Regras de Roteamento aos favoritos"
    - listitem:
      - link "Políticas SLA":
        - /url: /sla-policies
      - button "Adicionar Políticas SLA aos favoritos"
    - listitem:
      - link "Violações de SLA":
        - /url: /sla-violations
      - button "Adicionar Violações de SLA aos favoritos"
  - button "Ferramentas"
  - button "Segurança"
  - button "Sistema"
  - button "Administração"
  - text: AF Admin Fictício admin
- banner:
  - button "Toggle Sidebar"
  - navigation "Navegação estrutural":
    - list:
      - listitem:
        - link "Ir para página inicial":
          - /url: /
          - text: Início
      - listitem: Dashboard
  - button "Buscar no sistema (Ctrl+K)": Buscar... ⌘ K
  - button "Mudar para tema claro"
  - button "Escolher skin"
  - button "Notificações"
  - button "Alertas de contatos"
- main:
  - main "Dashboard principal":
    - heading "Dashboard" [level=1]
    - text: Ativo Sincronizado 13:01:42
    - paragraph: Visão geral do seu centro de atendimento
    - button "Biblioteca de Widgets"
    - button "Customizar"
    - button "Sincronizar"
    - region "Métricas principais":
      - 'article "Chamadas Hoje: 128"':
        - paragraph: Chamadas Hoje
        - paragraph: "128"
        - text: 12% vs ontem
      - 'article "Duração Média: 3:07"':
        - paragraph: Duração Média
        - paragraph: 3:07
        - text: 4% vs ontem
      - 'article "Taxa Atendimento: 86%"':
        - paragraph: Taxa Atendimento
        - paragraph: 86%
        - text: 3% vs ontem
      - 'article "Agentes Ativos: 1/2"':
        - paragraph: Agentes Ativos
        - paragraph: 1/2
    - region "Chamadas ativas e tendência de espera":
      - heading "Chamadas Ativas 3" [level=3]
      - text: 3 0
      - button "Desligar o som das chamadas" [pressed]
      - combobox: Todos
      - combobox: Todos os agentes
      - paragraph: Cliente Fictício
      - paragraph: +55 11 90000-0003
      - text: Em Chamada 144:18 Bernardo Fictício de Vasconcelos
      - paragraph: Maria Aparecida Fictícia dos Santos Albuquerque
      - paragraph: +55 11 90000-0007
      - text: Em Chamada 332:18 Bernardo Fictício de Vasconcelos
      - paragraph: Comércio Fictício de Embalagens Personalizadas Ltda.
      - paragraph: +55 11 90000-0011
      - text: Em Chamada 520:18 Bernardo Fictício de Vasconcelos
      - heading "Evolução de Chamadas em Espera" [level=3]
      - text: 0 em espera
      - paragraph: Últimos 5 minutos (atualização a cada 10s)
      - paragraph: Coletando dados...
      - text: Em Chamada Em Espera
    - region "Volume de chamadas e fila de atendimento":
      - heading "Volume de Chamadas" [level=3]
      - img "Gráfico de volume de chamadas por hora":
        - list:
          - listitem:
            - img "incoming legend icon"
            - text: Recebidas
          - listitem:
            - img "outgoing legend icon"
            - text: Realizadas
        - application: 08:00 09:00 10:00 11:00 12:00 13:00 14:00 15:00 16:00 17:00 18:00 19:00 0 3 6 9 12
      - heading "Fila de Atendimento" [level=3]
      - text: Nível de Serviço 91%
      - progressbar
      - text: Em espera
      - paragraph: "3"
      - text: Tempo médio
      - paragraph: 42s
      - text: Maior espera
      - paragraph: 1:58
      - text: Abandonadas
      - paragraph: "1"
    - region "Callbacks agendados e painel do supervisor":
      - heading "Callbacks Agendados" [level=3]
      - button "Agendar Callback"
      - tablist:
        - tab "Pendentes (0)" [selected]
        - tab "Concluídos"
        - tab "Cancelados"
        - tab "Todos"
      - tabpanel "Pendentes (0)":
        - status "Nenhum callback encontrado":
          - heading "Nenhum callback encontrado" [level=3]
          - paragraph: Agende um novo callback usando o botão acima para começar.
      - heading "Painel do Supervisor" [level=3]
      - button "Escolher o perfil de som"
      - button "Configurar o som dos alertas"
      - button "Desativar o som dos alertas" [pressed]
      - text: Espera Média
      - paragraph: 0:00
      - text: Abandono
      - paragraph: 67%
      - text: Nível Serviço
      - paragraph: 0%
      - text: Maior Espera
      - paragraph: 0:00
      - button "Tendência do Dia"
      - heading "Chamadas Ativas (3)" [level=4]
      - button "Selecionar chamada Cliente Fictício":
        - paragraph: Cliente Fictício
        - paragraph: Bernardo Fictício de Vasconcelos
        - text: 144:13
      - button "Selecionar chamada Maria Aparecida Fictícia dos Santos Albuquerque":
        - paragraph: Maria Aparecida Fictícia dos Santos Albuquerque
        - paragraph: Bernardo Fictício de Vasconcelos
        - text: 332:13
      - button "Selecionar chamada Comércio Fictício de Embalagens Personalizadas Ltda.":
        - paragraph: Comércio Fictício de Embalagens Personalizadas Ltda.
        - paragraph: Bernardo Fictício de Vasconcelos
        - text: 520:13
      - text: Selecione uma chamada para gerenciar
    - region "Chamadas recentes e lista de agentes":
      - heading "Chamadas Recentes" [level=3]
      - button "Ver todas"
      - paragraph: Cliente Fictício
      - text: +55 11 90000-0000 • há 3 minutos 0
      - button "Mais opções da chamada de Cliente Fictício"
      - paragraph: Maria Aparecida Fictícia dos Santos Albuquerque
      - text: +55 11 90000-0001 • há cerca de 1 hora 1:01
      - button "Mais opções da chamada de Maria Aparecida Fictícia dos Santos Albuquerque"
      - paragraph: Comércio Fictício de Embalagens Personalizadas Ltda.
      - text: +55 11 90000-0002 • há cerca de 2 horas 2:02
      - button "Mais opções da chamada de Comércio Fictício de Embalagens Personalizadas Ltda."
      - paragraph: Cliente Fictício
      - text: +55 11 90000-0003 • há cerca de 2 horas 3:03
      - button "Mais opções da chamada de Cliente Fictício"
      - paragraph: Maria Aparecida Fictícia dos Santos Albuquerque
      - text: +55 11 90000-0004 • há cerca de 3 horas 4:04
      - button "Mais opções da chamada de Maria Aparecida Fictícia dos Santos Albuquerque"
      - heading "Agentes" [level=3]
      - text: AF
      - paragraph: Ana Fictícia
      - paragraph: Disponível • Ramal 901
      - text: BF
      - paragraph: Bernardo Fictício de Vasconcelos
      - paragraph: Offline • Ramal 902
    - status
```

# Test source

```ts
  95  |       `a sessao de admin nao autenticou: /dashboard caiu em ${page.url()}`,
  96  |     ).not.toMatch(/^\/(login|auth)/);
  97  | 
  98  |     await page.setViewportSize({ width: 1280, height: 900 });
  99  |     await page.goto(ROTA_DISCADOR, { waitUntil: 'domcontentloaded' });
  100 |     await page.waitForLoadState('networkidle').catch(() => undefined);
  101 |     await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  102 |     await page.keyboard.press('Escape');
  103 | 
  104 |     const comTabindexPositivo = await page.evaluate(() =>
  105 |       Array.from(document.querySelectorAll('[tabindex]'))
  106 |         .map((el) => Number(el.getAttribute('tabindex')))
  107 |         .filter((n) => n > 0),
  108 |     );
  109 |     expect(
  110 |       comTabindexPositivo,
  111 |       'tabindex positivo quebra a ordem natural de tabulacao (WCAG 2.4.3)',
  112 |     ).toEqual([]);
  113 | 
  114 |     const paradas: Parada[] = [];
  115 |     let semFoco = 0;
  116 |     for (let i = 0; i < MAX_TABS; i += 1) {
  117 |       await page.keyboard.press('Tab');
  118 |       const parada = await lerFoco(page, i + 1);
  119 |       if (!parada) {
  120 |         semFoco += 1;
  121 |         continue;
  122 |       }
  123 |       paradas.push(parada);
  124 |     }
  125 | 
  126 |     process.stdout.write(`TELA-273 ${ROTA_DISCADOR} paradas=${paradas.length} semFoco=${semFoco}\n`);
  127 |     for (const p of paradas) {
  128 |       process.stdout.write(
  129 |         `FOCO-273 ${p.ordem}\t${p.indicador ? 'anel' : 'SEM-ANEL'}\t${p.visivel ? 'visivel' : 'INVISIVEL'}\t${p.el}\t${p.texto}\n`,
  130 |       );
  131 |     }
  132 |     process.stdout.write(
  133 |       `RELATORIO-273 ${JSON.stringify({
  134 |         rota: ROTA_DISCADOR,
  135 |         paradas: paradas.length,
  136 |         elementosDistintos: new Set(paradas.map((p) => p.el)).size,
  137 |         semIndicador: paradas.filter((p) => !p.indicador),
  138 |         invisiveis: paradas.filter((p) => !p.visivel),
  139 |         semFoco,
  140 |       })}\n`,
  141 |     );
  142 | 
  143 |     expect(paradas.length, 'o Tab nao alcancou nenhum controle no discador').toBeGreaterThanOrEqual(8);
  144 |     expect(
  145 |       paradas.filter((p) => !p.visivel),
  146 |       'controle focavel invisivel: o teclado para onde o olho nao ve',
  147 |     ).toEqual([]);
  148 |     expect(
  149 |       paradas.filter((p) => !p.indicador),
  150 |       'controle com foco sem indicador visivel (WCAG 2.4.7)',
  151 |     ).toEqual([]);
  152 |     expect(semFoco, 'o foco caiu no body no meio da sequencia de Tab').toBe(0);
  153 |   });
  154 | 
  155 |   test('dialogo do assistente prende o foco, fecha com Esc e devolve ao gatilho', async ({
  156 |     page,
  157 |     context,
  158 |   }) => {
  159 |     test.setTimeout(180_000);
  160 | 
  161 |     const marco = (etapa: string) => process.stdout.write(`MARCO-273 ${etapa}\n`);
  162 |     // O dialogo anima um overlay de tela cheia; no headless sem GPU uma acao
  163 |     // pode ficar na fila para sempre. Prazo por passo = fail rapido com o
  164 |     // nome do passo, em vez de estourar o timeout de 15 min do job.
  165 |     const comPrazo = <T,>(promessa: Promise<T>, ms: number, etapa: string): Promise<T> =>
  166 |       Promise.race([
  167 |         promessa,
  168 |         new Promise<T>((_, rejeitar) =>
  169 |           setTimeout(() => rejeitar(new Error(`MARCO-273 ${etapa}: sem resposta em ${ms} ms`)), ms),
  170 |         ),
  171 |       ]);
  172 | 
  173 |     const seeded = await seedAdminSession(context, page);
  174 |     await page.goto('/dashboard');
  175 |     if (!hasAdminCredentials() && !seeded) {
  176 |       test.skip(true, 'Rota protegida - configure E2E_ADMIN_EMAIL/PASSWORD/SESSION_JSON para executar.');
  177 |       return;
  178 |     }
  179 |     await page.waitForLoadState('networkidle').catch(() => undefined);
  180 |     await page.setViewportSize({ width: 1280, height: 900 });
  181 |     await page.goto(ROTA_DISCADOR, { waitUntil: 'domcontentloaded' });
  182 |     await page.waitForLoadState('networkidle').catch(() => undefined);
  183 |     await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  184 |     // O overlay do assistente e blur de tela cheia com cor animada: no headless
  185 |     // sem GPU isso satura o renderer e engasga o teclado. Desligar o blur aqui
  186 |     // mede o comportamento de foco, nao o custo de pintura.
  187 |     await page.emulateMedia({ reducedMotion: 'reduce' });
  188 |     await page.addStyleTag({
  189 |       content:
  190 |         '*,*::before,*::after{animation:none !important;transition:none !important;backdrop-filter:none !important;}',
  191 |     });
  192 |     marco('disco-pronto');
  193 | 
  194 |     const gatilho = page.getByRole('button', { name: /assistente de voz/i }).first();
> 195 |     await expect(gatilho, 'o gatilho do assistente de voz nao existe no discador').toBeVisible();
      |                                                                                    ^ Error: o gatilho do assistente de voz nao existe no discador
  196 |     marco('gatilho-visivel');
  197 | 
  198 |     // Quem opera sem mouse usa o skip-link: o sidebar inteiro tem 40+ paradas
  199 |     // de foco antes do conteudo. Tab 1 -> skip-link, Enter -> foco no <main>,
  200 |     // e a partir dai o Tab percorre so a tela do discador.
  201 |     await comPrazo(page.keyboard.press('Tab'), 15_000, 'tab-skip-link');
  202 |     const noSkip = await comPrazo(
  203 |       page.evaluate(() => {
  204 |         const el = document.activeElement as HTMLElement | null;
  205 |         if (!el) return { classe: '', texto: '' };
  206 |         return { classe: el.className ?? '', texto: (el.textContent ?? '').trim().slice(0, 60) };
  207 |       }),
  208 |       15_000,
  209 |       'ler-skip-link',
  210 |     );
  211 |     process.stdout.write(`SKIP-273 classe="${noSkip.classe}" texto="${noSkip.texto}"\n`);
  212 |     expect(noSkip.classe, 'o primeiro Tab nao alcancou o skip-link').toContain('skip-link');
  213 |     marco('skip-link-focado');
  214 | 
  215 |     await comPrazo(page.keyboard.press('Enter'), 15_000, 'enter-no-skip');
  216 |     const noMain = await comPrazo(
  217 |       page.evaluate(() => document.activeElement?.id ?? ''),
  218 |       15_000,
  219 |       'ler-main',
  220 |     );
  221 |     process.stdout.write(`SKIP-273 destino="${noMain}"\n`);
  222 |     expect(noMain, 'o skip-link nao levou o foco ao conteudo principal').toBe('main-content');
  223 |     marco('skip-link-usado');
  224 | 
  225 |     // Do conteudo principal ate o gatilho, so com Tab.
  226 |     let achou = false;
  227 |     for (let i = 0; i < MAX_TABS; i += 1) {
  228 |       await comPrazo(page.keyboard.press('Tab'), 15_000, `tab-ate-gatilho-${i + 1}`);
  229 |       // Um evaluate leve por Tab. Resolver o locator getByRole a cada passo custa
  230 |       // um snapshot da arvore ARIA inteira e travava o teste no runner.
  231 |       const rotulo = await comPrazo(
  232 |         page.evaluate(() => {
  233 |           const el = document.activeElement as HTMLElement | null;
  234 |           if (!el) return '';
  235 |           const texto = `${el.getAttribute('aria-label') ?? ''} ${el.textContent ?? ''}`;
  236 |           return texto.replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 200);
  237 |         }),
  238 |         15_000,
  239 |         `ler-foco-${i + 1}`,
  240 |       );
  241 |       if (rotulo.includes('assistente de voz')) {
  242 |         achou = true;
  243 |         // Marca o proprio gatilho: no fim comparamos identidade de elemento sem
  244 |         // resolver locator nenhum.
  245 |         await comPrazo(
  246 |           page.evaluate(() => {
  247 |             (document.activeElement as HTMLElement | null)?.setAttribute('data-marco273', 'gatilho');
  248 |           }),
  249 |           15_000,
  250 |           'marcar-gatilho',
  251 |         );
  252 |         break;
  253 |       }
  254 |     }
  255 |     expect(achou, 'o Tab nunca alcancou o gatilho do assistente de voz').toBe(true);
  256 |     marco('gatilho-focado');
  257 | 
  258 |     await comPrazo(page.keyboard.press('Enter'), 15_000, 'enter-no-gatilho');
  259 |     const dialogo = page.locator('[role="dialog"][aria-modal="true"]').first();
  260 |     await comPrazo(
  261 |       expect(dialogo, 'Enter no gatilho nao abriu o dialogo').toBeVisible({ timeout: 10_000 }),
  262 |       20_000,
  263 |       'dialogo-visivel',
  264 |     );
  265 |     marco('dialogo-aberto');
  266 | 
  267 |     const estado = await comPrazo(
  268 |       page.evaluate(() => {
  269 |         const d = document.querySelector('[role="dialog"][aria-modal="true"]');
  270 |         const ativo = document.activeElement as HTMLElement | null;
  271 |         return {
  272 |           dentro: !!d && !!ativo && d.contains(ativo),
  273 |           focado: ativo?.tagName.toLowerCase() ?? 'null',
  274 |         };
  275 |       }),
  276 |       20_000,
  277 |       'medir-foco-inicial',
  278 |     );
  279 |     process.stdout.write(`DIALOGO-273 focoDentro=${estado.dentro} elementoFocado=${estado.focado}\n`);
  280 |     expect(estado.dentro, 'o foco nao entrou no dialogo: o Tab continua na tela de tras').toBe(true);
  281 |     marco('foco-dentro');
  282 | 
  283 |     // Tres Tabs: o foco nao pode escapar do modal.
  284 |     for (let i = 0; i < 3; i += 1) {
  285 |       await comPrazo(page.keyboard.press('Tab'), 15_000, `tab-no-dialogo-${i + 1}`);
  286 |       const aindaDentro = await comPrazo(
  287 |         page.evaluate(() => {
  288 |           const d = document.querySelector('[role="dialog"][aria-modal="true"]');
  289 |           return !!d && !!document.activeElement && d.contains(document.activeElement);
  290 |         }),
  291 |         15_000,
  292 |         `medir-tab-no-dialogo-${i + 1}`,
  293 |       );
  294 |       expect(aindaDentro, `o foco escapou do dialogo na tabulacao ${i + 1}`).toBe(true);
  295 |       marco(`tab-preso-${i + 1}`);
```