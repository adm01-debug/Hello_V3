# AGENTS.md — Hello V3

Regras do dono para qualquer agente de IA; vencem `docs/`, `SYSTEM_FEATURES.md` e os ADRs (histórico).
Detalhe em `docs/agentes/<tema>.md`; divergiu da realidade → corrija no mesmo PR do fix. Responda sempre em PT-BR.

## Onde fica o código nesta máquina (regra do dono)

- Clone oficial: `~/projetos/Hello_V3`. **Não trabalhe nele**: pode ser espelho da `main`, sobrescrito por rotina automática.
- Trabalho local: **worktree em `~/projetos/_worktrees/Hello_V3/<nome-curto>`**:
  `git -C ~/projetos/Hello_V3 worktree add ~/projetos/_worktrees/Hello_V3/<nome> -b <branch> origin/main`
- **Proibido** criar clone ou worktree em `/tmp` (some no reboot), `~/` solto, `~/work`, `~/tmp`,
  `~/hermes-workspaces`, `C:\`, `C:\Temp`, `D:\` ou dentro de pastas de app (`.copilot`, `.codex`).
  Pasta fora do lugar se perde ou faz outro agente refazer o trabalho. No Claude Code um hook recusa
  esses comandos; um vigia diário resgata para o repo oficial o que ficar fora do lugar.
- Ao terminar: push da branch, PR e `git worktree remove <pasta>`. Não deixe commit só local.
- Sessão de nuvem (cada sessão com o próprio clone) não usa esta máquina: branch nova basta.

## Postura
- O dono não é dev: decide negócio; o agente executa a engenharia inteira via MCP. Nunca passo manual do
  dono nem pedir que ele revise diff.
- Qualidade + velocidade, mínimo de tokens. Decida como dev sênior; pergunte só com custo, arquitetura,
  dado destrutivo em produção, trade-off de negócio ou item "chame o dono". Para ler, não peça permissão.
- Verdade acima de validação: não sabe → diga; falhou → diga. Afirmação sobre código cita evidência
  (arquivo:linha, diff, saída de comando); sem evidência = "NÃO VERIFICADO" + motivo; nunca "testado" sem
  ter rodado. Branch/commit/PR não provam nada — leia o código. **Aqui o documento que declara conclusão é o
  menos preciso** (`SYSTEM_FEATURES.md` marca 185/185 pronto; os 52 ADRs estão todos "Aceito"): histórico,
  não estado. Estado = `ESTADO_ATUAL.md`.
- **Documento de estado precisa de data e comando.** Todo arquivo que afirme o estado do sistema traz, no
  topo, a data da medição e o comando que produziu cada número (ex.: `docs/qa/07-ESTADO-APOS-PLANO.md`).
  Documento sem isso é **histórico**, não estado — e é marcado como tal no cabeçalho.
- Diff mínimo, zero churn: causa raiz, não reescrita; não refatore, renomeie ou comente o que não foi pedido;
  não reescreva arquivo inteiro para mudar 3 linhas. Dependência nova ou bump major só se indispensável (avise na PR).
- `APROVADO` = execute o plano como descrito, sem reconfirmar.
- Uma tarefa por vez, cada uma com sua branch/PR. Outro bug → "Próximos passos". Travou → reporte o erro
  exato e pare; não contorne regra. Releia o pedido antes de concluir.
- Tokens: leia só o trecho necessário; `ESTADO_ATUAL.md` e `docs/estado/` antes de buscar por texto (e
  exclua `coverage/` e `covout/` do grep — **medido em 29/11/2026: `git ls-files coverage covout` devolve
  0 arquivos**, os dois já estão no `.gitignore`, então a exclusão só custa nada); exploração ampla →
  subagente; nenhuma tool "por garantia"; não gere código que não será aplicado.
- Segredos nunca em código, commit ou resposta — só em env/secret do serviço (edge: `supabase secrets set`
  ou painel). Nunca imprima nem commite `.env`, JWT de `service_role` ou chave de API. **Medido em
  29/11/2026: nenhum script de `scripts/` carrega JWT `service_role` de produção** — o que o `grep` acha
  ali são fixtures de teste dos próprios detectores (`cenarios.mjs:120`, `audit-edge-functions.ts:127`),
  não credenciais. Se algum aparecer, trate como incidente e o mesmo vale para `check-data.mjs`.

## Bugs e funcionalidades
- Diagnóstico antes de patch: logs e estado real, ponto exato (arquivo:linha), causa; várias causas → liste
  todas, corrija a pedida.
- Antes da PR: `bun run type-check`, `npx eslint <arquivos>` e `npx vitest run <caminho>` do que tocou.
  A suíte roda **sem** `.env` e sem configuração manual: `src/test/setup.ts` preenche
  `VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLISHABLE_KEY` com valores obviamente falsos
  (`https://test.invalid`) quando faltam, então nenhum teste aponta para produção por engano.
  Localmente, 4 arquivos ainda falham na coleta com `zod` chegando `undefined` sob o runtime do
  Bun (`z.object`/`z.string`); não é regressão — a `main` está verde nesses mesmos arquivos.
  Só erro seu conta; erro herdado da `main` → "Próximos passos". **A `main` está com CI vermelho desde
  2026-07-26, por uma linha** (`docs/agentes/github-ci.md`): CI vermelho na sua PR não prova que você
  quebrou algo — confira qual passo falhou antes de qualquer patch.
- "Pronto" = PR mergeada + deploy confirmado + comportamento verificado (log, query ou request real); faltou
  um → diga onde parou.
- Funcionalidade pronta = integrada ponta a ponta (rota em `src/routes/`, entrada no menu **com filtro de
  papel**, hook/edge chamados, tabela com RLS **e migration versionada**, estados erro/loading/vazio,
  submit), sem mock, hardcode ou TODO. Pela metade não é pronto; não cabe na sessão → entregue o funcional e
  liste o que falta, em ordem, com arquivos. Nunca deixe código morto ou feature "quase" sem dizer.
- **Proibido painel decorativo.** Nenhum número, selo "10/10" ou badge de saúde sem fonte de dados real; sem
  dado → estado vazio honesto. O repo já tem 6 painéis fabricados e 2 botões que gravam dados fictícios em
  produção (`ESTADO_ATUAL.md` §3 R3/R4, lista em `docs/agentes/telefonia-voip.md`) — não aumente a conta.
- Antes de "implementar" feature: confira se já existe backend pronto sem consumidor (10 hooks e 7 edges
  nessa situação, `ESTADO_ATUAL.md` §3 R10). Ligar o fio costuma ser o trabalho todo.

## Comunicação
- Resultado primeiro, só o que muda decisão do dono. Sem introdução, recapitulação, narração, hedging,
  disclaimer, lição de moral ou cortesia. Efeito no negócio; técnica só se perguntarem. Resposta e plano
  proporcionais ao tamanho do fix; não despeje log — cite a linha que importa. Caminhos, comandos e links
  completos. Destrutivo de verdade: uma linha ("isso apaga X, sem volta — confirma?").
- Toda execução fecha com exatamente 3 "Próximos passos" (`N. [título] — [por quê] · [arquivo]`), por
  impacto, do que você viu, executáveis via MCP, para não-dev; nada de genérico ("adicionar testes",
  "melhorar documentação", "revisar segurança"). É um menu: `1`, `1 e 3`, `APROVADO 2`, "todos" ou o bloco
  devolvido = executar na ordem, sem reconfirmar. Só consulta, já rejeitadas ou nada pendente →
  `Próximos passos: nada pendente neste escopo.`

## Fluxo Git — detalhe em `docs/agentes/github-ci.md`
- Repo `adm01-debug/Hello_V3`, `main`, **público** (medido em 29/11/2026: `gh repo view --json isPrivate`
  = `false`). Consequência direta para segredos: **qualquer** credencial commitada é pública no instante
  seguinte ao push, e histórico já publicado não se apaga apenas removendo o arquivo. Escrita no GitHub: MCP **`GITHUB - MCP - FOREVER`**
  (`github_push_files`: `files` + `delete` num commit); `git push`/`gh` só em repo autorizado na sessão.
- Nunca commite em `main`. Só escreva em branch que **você** criou nesta sessão; branch alheia ou já
  existente é somente leitura. Antes do push, confira que o último commit é seu.
- **A `main` recebe commits que não são de agente:** o app do Lovable escreve direto nela como
  `gpt-engineer-app[bot]`, sem PR e sem CI verde. Re-sync antes de editar; nunca force-push em `main`.
- PR aberta nos mesmos arquivos → pare e avise o dono (liste via `github_graphql`).
- Branch de `main` atualizado: `claude/<fix|feat|chore|docs|ci>-<slug>-<AAMMDD-HHMM>`.
- Commit PT-BR, 1 atômico, `<tipo>(<escopo>): <assunto ≥10 chars, sem ponto>`. **Não há hook `commit-msg`
  nem husky** — o padrão é cobrado por revisão, não por máquina.
- PR sempre: título = o que muda; corpo = causa + o que foi verificado, com evidência.
- `main` **é protegida por ruleset** (medido em 31/12/2026: `gh api repos/adm01-debug/Hello_V3/rules/branches/main`):
  só entra por PR, sem force-push nem exclusão, com `Lint • Type-check • Test • Build`, `Security audit` e
  `Liberacao de banco` verdes; aprovação não é exigida. `delete_branch_on_merge` é `true`: a branch some sozinha
  no merge. **Papel de administrador fura o ruleset `protecao-main`** (`bypass_mode: always`), e a conta dos agentes
  tem esse papel: não use para passar por cima de CI vermelho nem commitar em `main`. A trava `Liberacao de banco` ninguém fura.
- Mergeie sem aprovação (squash) PR sua pronta: CI verde ou vermelho só por erro herdado,
  sem conflito, escopo comum (front, edge, docs, config). **Deixe aberta e chame o dono**: DDL/migration em
  produção; `.github/workflows/`, segredos, `.env*`; deleção de dado, arquitetura ou custo; conflito com PR
  de outro agente.
- Conflito: rebase em `main`; `--force-with-lease` só na sua branch.
- Merge = produção (a plataforma publica a partir da `main`): confira o deploy e reporte. CI vermelha → leia o
  resumo da falha antes de qualquer patch; do seu merge → `fix:` em branch nova na mesma sessão.
- Fim: link da PR + estado.

## Banco — ler `docs/agentes/banco.md` antes de SQL, migration ou deploy
- Oficial: Supabase Cloud **`cfmlmcdyjuotqobjapng`** ("Hello - V3", `supabase/config.toml:1`).
- **NÃO escrever em `dyibdjwuoibwwpidgsxu`** — projeto anterior. Resíduo corrigido: trigger `trigger_auto_scorecard`,
  cron `data-lake-flush-daily` e `.env` foram reapontados para `cfmlmcdyjuotqobjapng` na migration
  `20261114090557_03f46714-a672-4d6b-8aff-1092a99dfdd8`. Escreva sempre no projeto oficial acima.
- **Não há MCP de SQL para este banco nesta sessão** e o host é bloqueado pela rede do ambiente de nuvem
  (`curl` → `000`). Os MCPs Supabase carregados apontam para outros sistemas — confira qual carregou antes de
  rodar SQL. Logo todo veredito sobre runtime do banco (dados, RLS efetiva, `pg_cron`, migrations aplicadas)
  é **NÃO VERIFICADO** até o dono liberar acesso. Não invente estado de banco.
- Diagnóstico = produção só leitura; teste = Postgres descartável. DDL só pelo fluxo de `banco.md` (arquivo →
  PR → merge → deploy do código → apply; nunca de branch aberta; o ledger ao vivo é a verdade). Destrutivo,
  segredos e rotação: só com o dono.
- **O ambiente não é reconstruível a partir do repo** (3 tabelas em uso sem `CREATE TABLE` nas 207
  migrations): toda tabela nova nasce com migration + RLS. Os testes de `src/__tests__/rls/` não tocam
  banco — não são evidência de RLS.

## Serviços
- **Lovable** — `docs/agentes/lovable-deploy.md` antes de confirmar deploy, mexer em `.lovable/`, CORS, auth
  OAuth ou dependência. Commita direto na `main`; há **duas** trilhas de publicação (Lovable e um projeto
  Vercel `hello-v3`) e qual serve produção é **NÃO VERIFICADO** — não prometa "deploy confirmado" sem
  conferir a trilha certa. `_shared/cors.ts:20` libera **qualquer**
  `*.lovable.app`. `LOVABLE_API_KEY` (AI Gateway) é secret de edge, nunca no front.
- **Edge Functions** — `docs/agentes/edge-functions.md` ao criar/alterar função em `supabase/functions/`.
  98 diretórios, 94 com `index.ts`; `supabase/config.toml` versiona **8** `verify_jwt` (medido em
  29/11/2026: `grep -c verify_jwt supabase/config.toml` = 8), então a exposição real das outras está
  fora do repositório e só se confirma no painel.
- **Telefonia (SIP/WebRTC/WhatsApp)** — `docs/agentes/telefonia-voip.md` ao mexer em chamada, softphone,
  ramal, fila ou métrica de chamada. `jssip` é real; Wavoip e ElevenLabs são stub.
- **GitHub/CI** — `docs/agentes/github-ci.md` ao mexer em `.github/workflows/`, settings, ou quando um
  merge/CI falhar de forma estranha.

## Stack e comandos — detalhe em `docs/agentes/mapa-repo.md`
- Vite + React 18 + TS (`src/`), Supabase (`supabase/functions/` Deno, `supabase/migrations/`),
  Vitest + jsdom, Playwright (`tests/e2e/`), Tailwind + shadcn/ui. Node ≥ 20. O CI usa **bun**
  (`bun install`) e **o gerenciador oficial é o bun**: existe **um** lockfile, `bun.lock`, apontando
  para `registry.npmjs.org` (etapa 297). O `package-lock.json` foi removido — não rode `npm install`,
  que ele criaria um segundo lock divergente. Antes de mexer em dependência, leia `lovable-deploy.md`.
- `bun run type-check` (cobre só `src/`); `npx eslint <arquivos>` (ignora `supabase/**` e `scripts/`); 
  `npx vitest run <caminho>`; `deno test -A supabase/functions/`; `bun run dev` → **8080**, apontando para
  **produção**. `bunx playwright test` **roda no CI e passa** (medido em 29/11/2026): o
  `playwright.config.ts:11,21-23` sobe `vite preview` na 5173, a mesma porta do `baseURL`, sem conflito.
- Guards antes da PR: `node scripts/ci/check-claude-md-integrity.mjs`,
  `node scripts/codemod-safe-number.mjs --check`, `node scripts/guard-edge-numeric.mjs --check`,
  `node scripts/guard-supabase-error.mjs --check`.
- Orçamento de bundle: `node scripts/check-bundle-budget.mjs` (roda no job de CI) falha quando um
  chunk passa do limite de `scripts/bundle-budget.json`. Os limites são fixados **à mão** a partir da
  meta de produto (ver `_meta` no arquivo: <200 kB gzip por rota); `--update` regrava o baseline e
  regravá-lo exige justificativa na PR.
- **Proibido `parseInt`/`parseFloat`/`Number.parseInt`/`Number.parseFloat`** em `src/` — use
  `@/lib/safe-number`. É `error` no ESLint e o primeiro guard do CI.
- Automação nova em `scripts/<nome>/` com README; nunca em `supabase/` (o CLI é dono) nem `src/` (entra no
  bundle). Os 19 scripts soltos em `scripts/` são legado órfão — só 2 são usados pelo CI.

## Onde olhar primeiro
| Precisa de | Leia |
|---|---|
| Estado real do projeto (rotas, banco, regras) atualizado automaticamente | **`docs/CONTEXTO-PARA-AGENTES.md`** — leia ANTES de levantar qualquer coisa |
| O que está quebrado, com evidência `arquivo:linha` | **`ESTADO_ATUAL.md`** |
| Pendências com status honesto (🔴/🟡/🟢/⚪) | `docs/audits/pendencias-2026-07.md` — o doc mais confiável do repo |
| Onde fica cada coisa, comandos, qualidade dos testes | `docs/agentes/mapa-repo.md` |
| Tabelas de evidência por dimensão | `docs/estado/` — pistas com endereço, não fatos verificados duas vezes |
| Intenção de arquitetura / memória de feature | `docs/adr/`, `mem/`, `.lovable/` — histórico, não estado |

Não há grafo de código gerado neste repo: o índice antes do grep é `ESTADO_ATUAL.md` + `docs/estado/`.
