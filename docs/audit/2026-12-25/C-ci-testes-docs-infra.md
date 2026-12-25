# Bloco C — CI/CD, testes, documentação, infra, operacionalidade e processo

> Anexo da [auditoria técnica de 25/12/2026](../scorecard-final.md), que traz as notas e o plano consolidado. Quando houver diferença, vale o documento principal.
> Só leitura. Os trechos de código e SQL são **propostas não executadas**: revisar e testar no banco descartável antes de aplicar. Sem valor de segredo e sem dado pessoal.

Código: `main` 69a8ab09 (25/12/2026). Retrato do banco: 25/12 06:30 UTC. Tudo somente leitura. Nenhum teste ou build foi executado (não há `node_modules`); os guards estáticos do CI foram rodados sobre uma cópia descartável e **passaram os 11 que o CI usa e são offline**. O que dependia de GitHub e Vercel foi conferido depois, em 25/12, e está marcado no texto. `CTX` = `docs/contexto`, na branch `contexto`.

---

## 5. CI/CD

**Justificativa.** O CI é mais rigoroso que a média: 11 guards próprios offline, lint, tipos, unitários com cobertura, E2E, testes e tipos das edges, build, orçamento de bundle, auditoria de dependências que reprova, e um Postgres descartável que aplica todas as migrations. As actions estão todas fixadas por SHA. O que derruba a nota: (1) os testes SQL rodam **também contra produção** em toda PR de banco, incluindo um que derruba três tabelas reais; (2) o token de deploy das edges responde 401 desde 20/12; (3) o lockfile não corresponde ao `package.json`; (4) nenhum workflow de produção tem gate de aprovação.

**Evidências positivas**
- Pipeline completo num job: guards, lint, tipos, vitest com cobertura, Playwright, Deno test e check, build, bundle — `.github/workflows/ci.yml:35-213`.
- Auditoria de dependências bloqueia em high/critical, sem `|| true` — `ci.yml:232-235` (a doc `docs/agentes/github-ci.md:92` ainda diz o contrário).
- Banco descartável: aplica todas as migrations e roda os testes de RLS — `ci.yml:240-281`; segundo job em PR de migration — `banco-virgem.yml:66-80`.
- 9 workflows: 0 `uses:` sem SHA, 0 `pull_request_target`, 0 expressão `${{ }}` dentro de `run:` (contagem por script próprio). Entradas passam por `env:`.
- Migrations: dry-run por padrão, exige digitar `APLICAR`, neutraliza `COMMIT` do arquivo, `concurrency` sem cancelamento — `migrations.yml:43-47,65-67,140-174`.
- Vigia semanal de objeto em produção sem migration, com issue automática — `migrations.yml:345-377`.
- Remover edge exige nome digitado duas vezes e código já fora do ref — `remover-edge-function.yml:41-52`.
- `contexto.yml` tem guard contra JWT/`sb_secret_`/string de conexão antes de publicar (`:250-255`), só executa código da `main` (`:75`) e isola a escrita em um job (`:312-313`).

**Evidências negativas**
- Testes de RLS com `SUPABASE_DB_URL` de produção em `pull_request` e toda segunda — `migrations.yml:53-59,285-313`. Checkout é o da PR (`:74-76`), sem revisão antes. Detalhe em **Achado 2**.
- Token da Management API: `CTX/supabase/errors.md` lista **14 seções com HTTP 401**. Pelo histórico da branch `contexto`, a coleta de 20/12 13:10 UTC tinha 0 erros 401 e a de 14:16 UTC tinha 14, e continua assim (`git show <commit>:docs/contexto/supabase/errors.md`). É o mesmo secret do deploy de edges (`deploy-edge.yml:86`). Ver **Achado 3**.
- `deploy-edge.yml` só publica quem mudou `index.ts` (`:66-67`). Mudança em `_shared` gera apenas aviso (`:72-74`) e mudança em arquivo auxiliar da edge não gera nem aviso. Em dezembro: `77c18ccd` mexeu em 12 arquivos de `_shared` e 1 `index.ts`; `a3303e7e`, 3 e 1. 14 edges têm arquivo auxiliar próprio.
- `deploy-edge.yml` dispara no push junto com o CI, sem depender dele (`:12-20`): edge vai a produção mesmo com CI vermelho.
- `deploy-edge-functions.yml` repete o mesmo deploy e **não tem `concurrency`** (`:15-39`), então pode correr em paralelo com o outro.
- Nenhum workflow que escreve em produção usa `environment:`; o único `environment:` do repositório é `e2e` (`ci.yml:21`). Secrets de produção ficam em nível de repositório.
- `bun install` sem `--frozen-lockfile` (`ci.yml:33`, `vercel.json:2`) com lock defasado em 5 pacotes. Ver **Achado 5**.
- `bun-version: latest` (`ci.yml:30,231`) e Supabase CLI `version: latest` (`deploy-edge.yml:81`, `deploy-edge-functions.yml:59`, `remover-edge-function.yml:56`): build e deploy não reprodutíveis.
- `ci.yml` não declara `permissions:` (os outros 8 declaram): herda o padrão do repositório, que é só leitura (conferido em 25/12), mas permite aprovar PR.
- Guard que existe e ninguém chama: `scripts/ci/check-verify-jwt.mjs` (passa hoje: 100 edges, 23 públicas). Só o catálogo é conferido no CI. Sem o guard, uma edge nova pode entrar sem `verify_jwt` declarado.
- Outros testes que o CI não executa: `scripts/ci/__tests__/verificar-schema.test.mjs`, `scripts/inventario/__tests__/gerar-rotas.test.mjs`, `scripts/regras_negocio/test_generate.py`. `scripts/check-migrations.mjs` está morto (sai 1: `ledger.json` não existe).
- `verificar-schema.mjs ... || true` no inventário semanal (`inventario-estado-semanal.yml:79,82`): a conferência nunca reprova.
- Sem cache de dependências ou do navegador; o próprio workflow mede ~9 min só no `playwright install` (`ci.yml:17-20`).
- `cancel-in-progress: true` vale também para a `main` (`ci.yml:9-11`): dois merges seguidos deixam o primeiro sem CI concluído.
- `contexto.yml` diz "10 min" no nome e nos comentários (`:2,:10`), mas o cron é horário (`:43`).

**Checklist**
- ✅ Build, lint, tipos, unitários, E2E, tipos e testes de edge
- ⚠️ Formatação: Prettier instalado, nenhum passo o executa; `eslint-plugin-prettier` instalado e não usado em `eslint.config.js`
- ✅ Audit bloqueia · ❌ audita um lock defasado · ❌ sem SAST, CodeQL ou secret scanning em workflow (no GitHub, em 25/12: varredura e bloqueio de segredo ligados, Dependabot sem alertas, CodeQL desligado)
- ⚠️ Preview por PR na Vercel (`docs/agentes/trilha-de-producao.md:11`); o preview usa o banco de produção (mesmas variáveis nos dois escopos, conferido em 25/12)
- ⚠️ Deploy: front automático na Vercel; edge automática no push; migration manual. ❌ sem aprovação
- ❌ Rollback automatizado · ❌ versão/changelog (0 tags `v*` entre 237; `CHANGELOG.md` removido em `867cdac6`)
- ❌ Cache · ❌ notificação de falha (só issue semanal de migrations)
- ✅ Actions por SHA · ✅ sem `pull_request_target` · ✅ sem injeção de expressão
- ⚠️ `continue-on-error`: 2 usos, ambos não críticos (`contexto.yml:149`, `inventario-estado-semanal.yml`)
- ⚠️ Workflow que publica dados do banco em repo público: valores de segredo filtrados e nenhum e-mail encontrado no retrato; porém policies, funções, grants, lints e **nomes** dos segredos do Vault ficam públicos
- Conferido em 25/12: proteção da `main` por regra, verificação principal e de segurança obrigatórias, ambiente `e2e` sem aprovação exigida.

**Gaps para 10/10:** produção fora dos testes; deploy de edge confiável e dependente do CI; lock íntegro; aprovação para produção; versões de ferramentas fixas; rollback; alerta de falha.

**Ações corretivas**
1. **Tirar os testes SQL de produção** — P0 · impacto alto · esforço P · tipo CI · `migrations.yml`, `supabase/tests/` — ver Achado 2.
2. **Trocar o `SUPABASE_ACCESS_TOKEN` e republicar as edges mudadas desde 20/12** — P0 · impacto alto · esforço P · tipo operação — ver Achado 3. Aceite: `errors.md` sem 401 e hash publicado = repositório.
3. **Lock íntegro** — P1 · esforço P — ver Achado 5.
4. **Gate de produção** — P1 · impacto alto · esforço P · workflows de deploy e migrations. Aceite: job espera aprovação e PR não lê `SUPABASE_DB_URL`.
```yaml
jobs:
  publicar:
    environment: producao   # required reviewers + só branch main; mover os secrets para cá
```
5. **Deploy de edge só com CI verde e cobrindo `_shared`** — P1 · esforço M · `deploy-edge.yml`. Trocar o gatilho por `workflow_run` do CI concluído com sucesso na `main`, calcular o alvo por qualquer arquivo da pasta e, para `_shared`, pelo grafo de imports:
```bash
diretas=$(git diff --name-only HEAD~1 HEAD -- supabase/functions \
  | grep -vE '__tests__|(_test|\.test)\.ts$' | awk -F/ '$3!="_shared"{print $3}')
for s in $(git diff --name-only HEAD~1 HEAD -- supabase/functions/_shared | grep -vE 'test'); do
  grep -rl "$(basename "$s")" supabase/functions/*/ --include='*.ts' | awk -F/ '$3!="_shared"{print $3}'
done | sort -u   # um _shared que importa outro _shared exige percorrer o grafo (deno info --json)
```
   Aceite: PR que muda só `_shared/cors.ts` republica todas as edges que o importam. Apagar `deploy-edge-functions.yml`.
6. **`permissions: contents: read` no `ci.yml`; fixar Bun e Supabase CLI** — P2 · esforço P.
7. **Ligar `check-verify-jwt.mjs` e os testes de scripts no CI** — P2 · esforço P:
```yaml
      - run: node scripts/ci/check-verify-jwt.mjs
      - run: node --test scripts/ci/__tests__/ scripts/inventario/__tests__/
```
8. **Dividir o job `quality` e cachear** — P2 · esforço M: `~/.bun/install/cache` por hash do `bun.lock`, `~/.cache/ms-playwright` por versão; na `main`, `cancel-in-progress: ${{ github.event_name == 'pull_request' }}`.
9. **Alerta de falha na `main` e nos agendados** — P2 · esforço P: passo `if: failure()` que abre ou comenta uma issue, como `migrations.yml:315-339` já faz.

---

## 7. Documentação

**Justificativa.** Há muito material e parte dele é boa: catálogo de edges verificado no CI, contexto gerado do banco e do código, `.env.example` explicado variável a variável. Mas a porta de entrada está errada: o README descreve outro produto e a instrução de `.env` não funciona. O `AGENTS.md`, que todo agente lê primeiro, contém fatos vencidos. Quantidade não compensa contradição, ainda mais num projeto desenvolvido por agentes.

**Evidências positivas**
- `docs/edge-functions/README.md` gerado e conferido no CI (`ci.yml:80-81`); rodei `--check`: atualizado, 100 edges.
- Contexto vivo (schema, RLS, funções, grants, lints) na branch `contexto`; `docs/CONTEXTO-PARA-AGENTES.md`.
- Documentos aposentados marcados como histórico: `SYSTEM_FEATURES.md:1`, `ESTADO_ATUAL.md:1`, e o aviso "Aceito não significa em vigor" em `docs/adr/README.md`.
- SLI/SLO escritos com fonte e fórmula — `docs/observabilidade/SLI_SLO.md`.

**Evidências negativas — README**
- Título e texto "Bitrix Call Connect", "integrada nativamente ao Bitrix24" — `README.md:1,3`, `:47`. O Bitrix foi removido em `db822651` (#923, 23/12).
- `.env` ensina `VITE_SUPABASE_ANON_KEY` (`README.md:59`); o código lê `VITE_SUPABASE_PUBLISHABLE_KEY` (`src/integrations/supabase/client.ts:7`) e nada em `src/` lê a primeira. **Quem segue o README não sobe o sistema.**
- Cita "SIP.js" (`:75`); a biblioteca é `jssip`. Cita IA via Gemini/Lovable (`:18,:74`); o chat é DeepSeek desde `770beee8`. "Maturidade técnica 10/10" (`:78`).

**Contradições confirmadas**

| Documento | Diz | Fato conferido |
|---|---|---|
| `AGENTS.md:55` | `main` com CI vermelho desde 26/07 por uma linha | O guard citado passa hoje; merges de dezembro relatam CI verde (em 25/12: CI vermelho em `69a8ab09`, por outro motivo; verde em `b24b4b1a`) |
| `AGENTS.md:121` | ambiente não reconstruível; "207 migrations" | 382 migrations; `banco-descartavel` existe para provar a reconstrução |
| `AGENTS.md:132` | 98 diretórios, 94 com `index.ts`, 8 `verify_jwt` | 102, 100 e 100 |
| `AGENTS.md:123` | testes em `src/__tests__/rls/` | a pasta não existe; os testes estão em `supabase/tests/` |
| `AGENTS.md:127` | qual trilha serve produção é NÃO VERIFICADO | `docs/agentes/trilha-de-producao.md:8`: é a Vercel |
| `docs/agentes/lovable-deploy.md:73` | nenhum workflow publica edges | `deploy-edge.yml` publica |
| `docs/agentes/github-ci.md:40` | 1 workflow | 9 |
| `docs/agentes/github-ci.md:89,92,106` | E2E "não pode passar"; `bun audit \|\| true`; actions por tag | portas corretas; audit bloqueia; tudo por SHA |
| `docs/agentes/seguranca-cliente.md:18` | CSP em Report-Only | `vercel.json` tem a bloqueante |
| `trilha-de-producao.md:9` | URL em `package.json` → `homepage` | o campo não existe |
| `.hermes.md:8` | repositório privado | público |
| `.github/SECURITY.md:7,12` | versões 1.x, `security@hello.app` | versão 2.0.0; contato herdado de outro produto |
| `.env.example:14-16` | guard reprova variável documentada e não usada | o script só confere usada e não documentada (`check-env-example.mjs:57`); por isso sobraram `BITRIX_WEBHOOK_URL` (`:116`) e variáveis de e-mail de entrada (`:103-104`) |

- `SECURITY.md` é o caso mais sério: quem achar uma falha escreve para um endereço que nada indica ser do projeto.
- ADR: 53 arquivos, **todos** aceitos, dois com número 012, sem 045. Nenhum "Substituído", embora `docs/adr/README.md` reconheça decisões superadas.
- Regras de negócio manuais nunca preenchidas: só README e TEMPLATE em `docs/contexto/regras/manual/`.
- `docs/qa/` + `docs/auditoria-design/` somam vários MB de texto corrido; `04-PLANO.md` e `05-PROGRESSO.md` têm mais de 600 KB cada.

**Checklist**
- ❌ README · ❌ OpenAPI (nenhum arquivo) · ⚠️ ADRs · ⚠️ ER (relacionamentos gerados em `CTX/supabase/relationships.md`; nenhum `erDiagram` na `main`)
- ⚠️ Runbook (existe, defasado; ver 13) · ⚠️ onboarding (só para agente) · ❌ CHANGELOG
- ✅ Integrações e variáveis · ⚠️ dicionário de dados (gerado, sem descrição de negócio garantida)

**Gaps para 10/10:** README verdadeiro; fatos medidos fora do `AGENTS.md`; contato de segurança real; ADRs com ciclo de vida; contrato das edges; changelog; regras de negócio escritas.

**Ações corretivas**
1. **Reescrever o README** — P1 · impacto alto · esforço P. Aceite: máquina limpa sobe seguindo só o README. Trecho mínimo:
```env
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<chave publicável>
```
2. **Tirar do `AGENTS.md` todo número medido** (linhas 41-44, 55-57, 95-99, 121-123, 126-134) e apontar para o arquivo gerado — P1 · esforço P. Aceite: nenhum "medido em" no arquivo.
3. **`SECURITY.md` com contato real**, ou GitHub Private Vulnerability Reporting — P1 · esforço P.
4. **Guard do `.env.example` nos dois sentidos** — P2 · esforço P:
```js
const sobrando = [...documentadas].filter((n) => !encontradas.has(n) && !USADAS_EM_SCRIPTS.has(n));
if (sobrando.length) { console.error('::error::documentada e não usada: ' + sobrando.join(', ')); process.exit(1); }
```
5. **ADRs: status `Substituído por`/`Obsoleto`, renumerar o 012 repetido, ADR da saída do Bitrix e do DeepSeek** — P2 · esforço M.
6. **Contratos das edges** a partir dos schemas Zod — P3 · esforço G. **CHANGELOG** pelas releases do GitHub — P3 · esforço P.
7. **Arquivar `docs/qa` e `docs/estado` em `docs/historico/`** — P3 · esforço P.

---

## 8. Infraestrutura e DevOps

**Justificativa.** Para uma SPA na Vercel com Supabase gerenciado, pouca IaC é aceitável, e o que existe (config das edges, cabeçalhos, migrations, cron em SQL) é bom. Faltam os itens que protegem o negócio: não há segundo ambiente, não há backup documentado nem testado e uma chave mestra de produção está em histórico público.

**Evidências**
- ✅ Cabeçalhos completos e CSP bloqueante com `script-src 'self'` — `vercel.json`, conferidos no CI (`check-csp.mjs`).
- ❌ **Um só ambiente.** `docs/qa/01-INVENTARIO.md:47`: sem staging versionado. O mesmo ref está fixo nos três workflows de edge. `AGENTS.md:147`: `bun run dev` aponta para produção. O E2E do CI usa `VITE_SUPABASE_URL` e credencial de admin (`ci.yml:107-111`) e um deles dispara 10 chamadas simultâneas à edge de IA `analyze-call` (`tests/e2e/performance.spec.ts:58-63`). O valor dos secrets não foi lido; só existe um projeto Supabase conhecido.
- ❌ **Backup:** nenhum procedimento, RPO, RTO, cópia externa ou teste de restauração no repositório (busca por `backup|PITR|restore|RTO|RPO` em `docs/`). A estratégia e os scripts antigos foram apagados (`36a9ccfa`, `690ab3d2`, `45cec250`). O retrato não diz se há PITR (`CTX/supabase/project-config.md`: `backups_config: null`, por causa do 401).
- ❌ A edge `database-backup` **não faz backup**: conta linhas de 18 tabelas (`supabase/functions/database-backup/index.ts:50-60`). O nome induz a crer que há cópia.
- ❌ A CSP bloqueia o próprio softphone. Ver **Achado 4**.
- ⚠️ `Content-Security-Policy-Report-Only` sem `report-uri`/`report-to`: `check-csp.mjs:40` o chama de "sensor", mas ele não envia a lugar nenhum. É também mais frouxo que a bloqueante, então não testa nada.
- ⚠️ `connect-src https://*.supabase.co` permite falar com qualquer projeto Supabase, não só o do sistema.
- ❌ Chave `service_role` e senha do Postgres em histórico público. Ver **Achado 1**.

**Checklist**
- ⚠️ IaC parcial (Terraform/K8s decorativos já removidos, correto) · ❌ ambientes isolados · ❌ segredos
- ✅ TLS/CDN pela plataforma · ❌ DR · ⚠️ health check existe, mas nenhum cron ou monitor externo o chama · ❌ backup · ❌ off-site

**Gaps para 10/10:** staging; backup testado e externo; segredos rotacionados; CSP compatível com a telefonia; monitor externo.

**Ações corretivas**
1. **Rotacionar os segredos** — P0 — Achado 1.
2. **Backup diário externo, com restauração ensaiada** — P0 · impacto alto · esforço M · novo `.github/workflows/backup.yml` + `docs/runbooks/restauracao.md`. `pg_dump` cifrado para armazenamento fora do Supabase, mais os buckets; o `apply-migrations.sh` já fornece o alvo do ensaio. Aceite: restauração mensal com contagem de linhas igual e tempo registrado. Confirmar o plano/PITR no painel.
```bash
pg_dump "$SUPABASE_DB_URL" -Fc --no-owner -n public -n auth -n storage \
  | age -r "$BACKUP_PUBKEY" > "hello-$(date +%F).dump.age"
```
3. **Projeto Supabase de staging** — P1 · impacto alto · esforço M. Preview da Vercel, `bun run dev` e environment `e2e` apontando para ele. Aceite: ref de produção só no escopo Production.
4. **CSP para o SIP** — P1 (antes de ligar a telefonia) — Achado 4.
5. **CSP mais fechada e com relatório** — P2 · esforço P: trocar `*.supabase.co` pelo host do projeto e dar destino ao Report-Only.
6. **Renomear `database-backup` para `database-stats` ou fazê-la copiar de fato** — P2 · esforço P.

---

## 13. Operacionalidade

**Justificativa.** Resiliência de código é boa: prazos, retentativas e circuit breaker compartilhados, watchdog de cron, SLOs calculados. A operação humana não acompanha: rollback não está escrito, o runbook aponta para painel e contatos que não existem, e o alerta de SLO é uma linha de log que ninguém recebe.

**Evidências**
- ✅ `supabase/functions/_shared/resilience.ts`, importado por **31** arquivos, com teste; `cron-watchdog-hourly` ativo (`CTX/supabase/cron.md`).
- ✅ Migrations idempotentes e fila reaplicável do zero (`banco-virgem.yml`).
- ❌ Runbook (`docs/runbooks/incident-response.md`): manda abrir "Lovable Cloud → Functions/Database" e contatar "suporte Lovable" (`:26,:46,:53`), mas o banco é Supabase Cloud próprio; contatos são canal `#oncall` e e-mail de domínio genérico (`:122-124`); supõe L1/L2 e plantão que uma operação de um dono não tem; `docs/incidents/` não existe. Não cobre: tronco SIP fora, edge que não publicou, rollback de front, migration ruim, chave vazada, restauração.
- ❌ Alerta: `health-check` só emite log JSON (`docs/observabilidade/SLI_SLO.md`, seção Alerta).
- ❌ Reversão: 0 arquivos de `down`/`rollback` em 382 migrations; só 9 citam rollback/desativação no texto.
- ❌ Feature flags: nenhuma implementação encontrada (`rg -i 'feature.?flag'` em `src` e `functions`: 0 arquivos).
- ⚠️ Ordem de publicação: front e edge vão no merge; migration é manual depois. Código que depende de coluna nova roda sem ela no intervalo.
- ⚠️ Dois jobs de retenção com nomes quase iguais e ambos ativos: `retencao-logs-diaria` (04:05) e `retencao_logs_diaria` (04:20) em `cron.md`.

**Checklist:** ⚠️ deploy documentado (disperso e contraditório) · ❌ rollback · ❌ feature flags · ❌ migrations reversíveis · ⚠️ zero downtime · ⚠️ incidente · ✅ circuit breaker · ✅ degradação (TURN→STUN, tronco reserva) · ⚠️ runbooks

**Gaps para 10/10:** rollback em minutos por peça; runbook real; alerta que chega a alguém; flags para tirar função do ar sem deploy.

**Ações corretivas**
1. **`docs/runbooks/rollback.md`** — P1 · impacto alto · esforço P. Front: promover o deployment anterior na Vercel. Edge: `deploy-edge-functions.yml` com `ref` do commit anterior. Banco: migration de correção, nunca edição da aplicada. Aceite: um ensaio registrado por peça.
2. **Reescrever o runbook de incidentes** com Supabase/Vercel, contatos reais e os seis cenários que faltam — P1 · esforço P.
3. **Alerta entregue** — P1 · esforço P: monitor externo em `health-check` e no site a cada 5 min, com aviso no WhatsApp ou e-mail do dono.
4. **Regra expandir → publicar → contrair** em `docs/agentes/banco.md`, com cabeçalho `-- reversao:` obrigatório cobrado por `check-migrations.mjs` para arquivo novo — P2 · esforço P.
5. **Tabela `feature_flags`** com leitura por RLS e hook único, começando por discador e IA — P2 · esforço M.
6. **Remover o job de retenção repetido** — P3 · esforço P · conferir os corpos antes.

---

## 17. Testes

**Justificativa.** Volume e intenção são fortes: teste de banco com papel real, fuzz, concorrência real por `dblink`, portão de discagem que falha fechado. A nota não sobe por três motivos: metade das edges não tem teste, justamente nas críticas; dezenas de testes de edge ficam verdes sem rodar; e a cobertura mínima é de 40 a 54%.

**Números (com o comando)**

| Tipo | Quantidade | Como |
|---|---|---|
| Unitário/componente (Vitest) | 422 arquivos, ~3.052 `it/test` declarados, ~6.800 `expect` | `git ls-files src \| grep test`; `rg -c` |
| Edge (Deno) | 118 arquivos, 871 `Deno.test` | idem em `supabase/functions` |
| SQL | 87 arquivos; **83** rodam em CI (`*_rls_test.sql`) | `ls supabase/tests` |
| E2E | 16 specs, 35 testes | `grep -c 'test('` |
| Carga / contrato HTTP | 0 no CI | — |

**Evidências positivas**
- Portão de discagem: 9 casos, incluindo DNC, horário legal, emergência e **falha de consulta bloqueia** — `src/lib/__tests__/dialing-gate.test.ts:26-91`; no banco, sem configuração a discagem é recusada — `calling_hours_fail_closed_rls_test.sql:32-47`.
- Papéis: toda rota tem papel e admin alcança todas — `src/routes/__tests__/protectedRoutes.roles.test.tsx`; último admin protegido por dois testes SQL.
- Concorrência real do discador, 8 conexões — `etapa_224_concorrencia_claim_rls_test.sql:153-172`.
- Barramento: 10+ arquivos de contrato/assinatura e `barramento_eventos_rls_test.sql`.
- Nenhum `.only`, `.todo` ou `.skip` fixo em `src`. `forbidOnly` no CI (`playwright.config.ts:6`). Ambiente falso por padrão evita tocar produção (`src/test/setup.ts:8-13`).
- Cobertura medida sobre `src/**` inteiro, com o piso honesto comentado — `vitest.config.ts:21-37`.

**Evidências negativas**
- **Verde sem rodar (edge).** 20 testes em 6 arquivos têm `ignore: SEM_LOCAL` e dependem de Supabase em `localhost:54321` (`_shared/__tests__/local-supabase.ts:14`), que nenhum workflow sobe. São `check-dnc`, `check-calling-hours`, `check-hold-alerts`, `check-queue-metrics`, `approve-password-reset`, `request-password-reset`. Outros 8 arquivos (44 testes, 27 com a guarda) fazem `return` sem `SUPABASE_URL`, variável que o passo não define (`ci.yml:182-188`): contam como **aprovados**. Ex.: `voip-sla-report/__tests__/index.test.ts`, 6 de 6.
- **50 de 100 edges sem arquivo de teste na pasta**, entre elas `sip-config`, `turn-credentials`, `eventos-despachante`, `dialer-pacing-tick`, `login-attempt`, `redact-sensitive-audio`, `voip-trunks-manage`, `webhook-handler`, `sync-crm-queue`.
- **4 testes SQL não rodam em CI nenhum** pelo sufixo: `cron_jobs_manutencao_test`, `etapa_248…`, `etapa_329_rls_subselect_auth_uid_test`, `etapa_330_policies_identicas_test`. Só o 248 está justificado em `supabase/tests/README.md`.
- **SQL que não pode falhar.** 11 dos arquivos com sufixo certo não têm `raise exception`/`assert`. O pior é `role_source_of_truth_rls_test.sql`: declara "qualquer linha retornada é violação", mas é um `SELECT` cujo resultado o runner joga fora (`run-rls-tests.sh:121`, `>/dev/null`). O portão da fonte de verdade dos papéis **não protege nada**.
- 30 dos 87 arquivos trocam de papel ou injetam claims; os demais 57 conferem catálogo, função ou domínio. Legítimo, mas o nome `_rls_test` superestima a cobertura de RLS.
- E2E pula em silêncio sem credencial (`tests/e2e/helpers/skipGuard.ts`); as asserções logadas são rasas (`legado/calls.spec.ts`: "não está em /login"). Nenhum E2E completa uma ligação simulada. No CI de 23/12 rodaram: 32 aprovados e 3 pulados.
- 9 `expect(true).toBe(true)` e 2 arquivos que leem o código-fonte como texto (`accessibility-improvements`, `performance-optimizations`). 305 de 422 arquivos usam `vi.mock`.
- Piso de cobertura: linhas 54, funções 43, ramos 40, instruções 53. Medido no CI de 23/12: 60,79% das instruções, 45,58% dos ramos, 49,44% das funções e 62,29% das linhas.

**Regras críticas**

| Regra | Teste que roda | Falta |
|---|---|---|
| Discagem / horário | ✅ lib, tela e SQL | HTTP da edge `check-calling-hours` nunca roda |
| DNC | ✅ lib e auditoria de remoção | edge `check-dnc` nunca roda |
| Papel e rota | ✅ | `role_source_of_truth` sem efeito |
| Senha SIP | ⚠️ cifra (`sip-secret_test.ts`) | `sip-config`: quem pode receber a senha |
| Barramento | ✅ contrato e SQL | `eventos-despachante` como handler |
| Reset de senha / bloqueio | ⚠️ SQL e tela | edges de reset ignoradas; `login-attempt` sem teste |
| Gravação / redação | ⚠️ tela, retenção | `redact-sensitive-audio` |

**Checklist:** ✅ unitário · ✅ RLS real · ⚠️ integração de edge · ⚠️ E2E · ❌ carga · ⚠️ contrato (só barramento) · ⚠️ cobertura · ✅ fixtures (`seed-rls-fixtures.sh`) · ⚠️ determinismo (`performance.spec.ts:21-25` mede relógio)

**Gaps para 10/10:** nenhum teste verde sem executar; edges críticas testadas; 70% ou mais no caminho crítico; E2E de ligação com SIP falso; carga do discador.

**Ações corretivas**
1. **Portões SQL que falham de verdade** — P1 · impacto alto · esforço P. Aceite: divergência semeada deixa o job vermelho.
```sql
do $$ declare v text; begin
  select string_agg(categoria || ': ' || objeto, E'\n') into v from ( /* consulta atual */ ) q;
  if v is not null then raise exception 'FALHA fonte de papel: %', v; end if;
end $$;
```
   Mover as sondas de medição para `supabase/sondas/`; renomear 329, 330 e `cron_jobs_manutencao`; fazer o runner reprovar arquivo sem `raise exception`.
2. **Testar os handlers de edge sem rede** — P1 · esforço M. O padrão já existe (`_shared/__tests__/capture-handler.ts`; 35 arquivos importam `index.ts`). Ordem: `sip-config`, `turn-credentials`, `check-dnc`, `check-calling-hours`, `login-attempt`, resets, `eventos-despachante`, `dialer-pacing-tick`. Trocar o `return` silencioso por `ignore:` e reprovar se houver ignorado não listado.
3. **E2E sem credencial reprova no CI** — P1 · esforço P · após existir staging: `if (process.env.CI && !hasAdminCredentials()) throw new Error('credencial E2E ausente')`.
4. **Subir o piso por pasta** — P2 · esforço M: `thresholds: { 'src/lib/**': { lines: 80, branches: 70 }, ... }`.
5. **E2E de ligação** com servidor SIP/WebSocket falso — P2 · esforço G. **Carga** do `claim_next_dialer_contact` em banco descartável — P3 · esforço M.

---

## 20. Operações (processo)

**Justificativa.** Para um dono e agentes, o fluxo escrito é bom: branch, PR, um commit por mudança, causa e evidência. Na prática, 740 dos 741 commits desde 20/11 seguem a convenção. O problema é que quase tudo depende de disciplina, e as rotinas que exigem ação do dono (chaves, backup) não têm data.

**Evidências**
- ✅ Convenção de commit: 1 fora do padrão em 741 (`git log --since=2026-11-20`), sem hook que a cobre. Só 9 sem número de PR; em dezembro, 1 (`41ad67fa`).
- ✅ Dependabot para npm e actions, semanal, agrupado — `.github/dependabot.yml`.
- ❌ Dependabot usa `package-ecosystem: npm` num repositório que só tem `bun.lock`. Nos bumps `473f1db5` e `3d119cdc` só o `package.json` mudou. Origem do Achado 5.
- ❌ `AGENTS.md:95-100`: sem branch protection, agente mergeia sem aprovação. Uma única identidade assina 319 commits de dezembro: não dá para distinguir agente de dono na auditoria. **Corrigido em 25/12:** a regra `protecao-main`, ativa desde 28/11, exige PR e duas verificações, com desvio permitido ao administrador; o `AGENTS.md` está desatualizado.
- ❌ Sem CODEOWNERS, template de PR ou de issue, LICENSE.
- ❌ Rotação da `service_role` pedida como crítica em 16/08 (`ESTADO_ATUAL.md:57,307`), em 21/11 (`docs/pendencias/_achados.md:17`), em 05/12 (`auditoria-pendencias-2026-12-05.md:249`) e em 24/12 ainda "aguardando o dono" (branch `claude/chore-chaves-api-supabase-261224-1545`). **Quatro meses** sem prazo nem responsável.
- ⚠️ Backlog espalhado em arquivos (`docs/pendencias`, `docs/qa/05-PROGRESSO.md`, `docs/audits/pendencias-2026-07.md`), não em issues.
- ⚠️ O mesmo incidente (token 401) foi dado como resolvido em 11/12 (`auditoria-pendencias-2026-12-05.md:166`) e voltou em 20/12 sem alarme.

**Checklist:** ✅ fluxo git escrito · ❌ revisão independente · ⚠️ deploy · ❌ hotfix documentado · ❌ registro de incidentes · ⚠️ backlog · ⚠️ dependências · ❌ rotina de segurança · ⚠️ troubleshooting · ❌ comunicação de mudança aos usuários

**Gaps para 10/10:** regra no servidor em vez de na disciplina; revisão por outro agente; rotina mensal de segurança; backlog único; registro de incidente.

**Ações corretivas**
1. **Completar a proteção da `main`** — P1 · impacto alto · esforço P · tornar `Banco descartavel • apply + RLS` obrigatório e limitar o desvio do administrador a emergência. Aceite: merge com CI vermelho recusado.
2. **Dependabot com `package-ecosystem: bun`** — P1 · esforço P · confirmar na documentação do GitHub o suporte ao formato do lock. Aceite: PR de bump altera `bun.lock`.
3. **Rotina mensal com issue automática** — P2 · esforço P: rotação, restauração ensaiada, advisors, audit, tokens que vencem.
4. **CODEOWNERS para `supabase/migrations/`, `.github/`, `vercel.json` e template de PR** (causa, prova, reversão) — P2 · esforço P.
5. **`docs/incidents/` com o 401 do token e a chave vazada como dois primeiros registros** — P2 · esforço P.
6. **Identidade própria para agentes** (GitHub App) — P3 · esforço M.

---

## Contribuição para 15 (qualidade) e 16 (segurança)

**15**
- Lint ativo com regras próprias (parse numérico, acessibilidade como erro), mas `eslint .` sem `--max-warnings` e `no-explicit-any` como aviso — `eslint.config.js:13`. 6 regras do React Compiler desligadas com justificativa.
- `supabase/**` fora do ESLint (`eslint.config.js`, bloco `ignores`): 100 edges sem lint, só `deno check` e guards.
- Sem Prettier no CI, sem pre-commit (`.husky` e `commitlint` removidos em `340b826b` e `a87f9b93`).
- `tsconfig.json` estrito, porém `include: ["src"]`: `tests/`, `scripts/` e configs não são verificados. `@eslint/js` 8.57.1 com ESLint 10 no manifesto.
- `lovable-tagger`, `vite`, `tailwindcss` e `postcss` em `dependencies`, embora `vite.config.ts` afirme que o primeiro é `devDependency`.

**16 — segredos.** Varredura de todos os blobs de todas as refs com script próprio (não versionado; imprime só metadados, nunca o valor).
- **Árvore atual:** nenhum JWT `service_role`, nenhuma senha de banco. Há 2 chaves `anon` em 2 migrations (`20260723114001…:17,56`, do projeto antigo; `20261114090557…:16,48`, do oficial). São públicas por desenho; saem de circulação quando as legadas forem desligadas.
- **Histórico:** Achado 1. As "10 strings de conexão" citadas em `ESTADO_ATUAL.md:56` são, no que pude confirmar, **8 scripts com a mesma senha literal**; os demais que citam senha fazem login de usuário.
- Falsos positivos descartados: chaves AWS/GitHub/Slack/PEM em `src/lib/__tests__/` são fixtures; `postgres:postgres` é o banco descartável.
- `.env` versionado até `18f69487` continha só chaves `anon` (3 projetos).
- `deno test`/`deno cache` com `--no-lock` (`ci.yml:161,188`) e `deno check` sem lock congelado: o `deno.lock` de 256 KB não protege nada e a origem `esm.sh` não é verificada.

**Higiene**
- `tsconfig.tsbuildinfo` versionado e fora do `.gitignore`, parado em 04/12, ainda lista arquivos do Bitrix. Remover com `git rm --cached` e ignorar.
- `.promo-tarefas.lock`: correto (hash por arquivo da cópia vendor, conferido no CI).
- `inventario/estado/`: parado em 15/12 (`banco.json` `medido_em`; `edges.json` 101 edges contra 100). O run de segunda 21/12 não produziu commit, coerente com o 401 iniciado em 20/12.
- `SYSTEM_FEATURES.md`: 190 linhas marcadas como prontas; cabeçalho de histórico correto, melhor sair da raiz.
- `docs/resgate-bd-docker/`, `scripts/fix-get-call-volume-stats.sql`, `scripts/check-migrations.mjs`: candidatos a remoção.

---

## Achados mais graves

### 1. P0 — Chave `service_role` e senha do Postgres de produção no histórico público, sem registro de rotação
**Condição.** Quem clonar o repositório obtém uma chave que ignora toda a RLS e a senha do usuário `postgres` do banco `cfmlmcdyjuotqobjapng`. Se ainda valerem, dão leitura e escrita totais.
**Prova.** JWT `role=service_role`, `iat` 24/07/2026, `exp` 2100485414 (jul/2036), em **7** arquivos, entre agosto e novembro de 2026: `scripts/check-data.mjs:2`, `test-api-direct.mjs:4`, `test-auth-flow.mjs:33`, `test-authenticated-queries.mjs:7`, `test-call-volume-rpc.mjs:3`, `test-dashboard-rpcs.mjs:3`, `test-validate-ip.mjs:42`. Senha literal, a mesma em **8** arquivos nos mesmos commits: `apply-call-volume-fix.mjs:11`, `check-cfmlmc-db.mjs:8`, `check-rls.mjs:8`, `clean-hold-events.mjs:8`, `cleanup-and-count.mjs:8`, `fix-user-profile.mjs:8`, `inspect-schema.mjs:8`, `test-rls-access.mjs:11`. Os commits são ancestrais de `origin/main`.
**Tentativa de refutar.** Decodifiquei o papel (não é `anon`); o ref é o de `config.toml:1`; procurei registro de rotação em docs, mem, migrations e branches: só pedidos pendentes, o último de 24/12, que diz que as chaves legadas ainda não foram desligadas. **NÃO VERIFICADO:** se a chave e a senha ainda autenticam (não testei). Trate como válidas.
**Correção.** (a) Trocar a senha do Postgres no painel e atualizar `SUPABASE_DB_URL`; o runbook de 24/12 **não cobre isso**. (b) Seguir esse runbook e desligar as chaves legadas. (c) Revisar `auth.users` e `user_roles` desde 05/08 em busca de conta estranha. O bloqueio de envio de segredo já está ligado (conferido em 25/12). Reescrever o histórico não substitui a troca. Antes de (b), confirmar que nenhuma senha de tronco depende da `service_role` como chave de cifra (alerta em `docs/qa/04-PLANO.md:496`; hoje há senhas no Vault).
**Aceite.** Chamada com a chave antiga devolve 401; login com a senha antiga falha; data registrada.

### 2. P0 — Testes destrutivos rodam no banco de produção a cada PR de banco e toda segunda
**Condição.** Qualquer PR em `supabase/migrations/**` ou `supabase/tests/**` executa, com o usuário `postgres` de produção e antes de revisão, os 83 `*_rls_test.sql` (`migrations.yml:55-59,285-313`). Entre eles:
- `etapa_243…:13-15`: `drop table public.audit_logs / client_errors / conversations cascade`, recria e insere 150 mil linhas;
- `user_roles_ultimo_admin…:31-34`: desliga o gatilho do último admin e faz `delete from user_roles` e `user_profiles` sem filtro;
- `calling_hours_fail_closed…:33`: desativa todas as janelas legais;
- `etapa_242…:32-48`: derruba índices e insere 200 mil linhas em `call_quality_metrics`;
- `etapa_224…:135-148`: **grava de verdade** (via `dblink`) campanha `active` com 8 telefones; se falhar no meio, a limpeza das linhas 208-214 não roda.

**Impacto.** O que separa a produção da perda dessas tabelas é um `begin`/`rollback` por arquivo. Um `begin;` apagado numa edição, ou um `commit;` numa migration incluída por `\ir`, torna o drop definitivo, sem backup comprovado. Mesmo dando certo, o `drop` mantém trava exclusiva: consultas a auditoria e conversas esperam. E uma PR pode executar SQL arbitrário em produção sem aprovação.
**Prova de que acontece.** `CTX/supabase/stats.md:235`: o `insert` de 200 mil linhas da etapa 242 rodou **13 vezes** em produção, 10,9 s em média, 2,6 milhões de linhas. As estatísticas são zeradas aos domingos 04:00 (cron `weekly-pgss-reset`), logo 13 execuções em cerca de 5 dias. `call_quality_metrics` tem 0 linhas e 21,9 MB de índice inchado (`stats.md:18`).
**Tentativa de refutar.** As transações existem e nada indica perda até hoje; as duas migrations incluídas não têm `COMMIT`; o `README` dos testes fala em banco do zero, mas o próprio `migrations.yml` diz produção e o banco confirma. A execução do `drop` da 243 foi confirmada no log de 23/12. PR de fork não recebe o secret.
**Correção.** Remover o passo de produção; o `banco-descartavel` já roda a mesma suíte.
```yaml
on:
  workflow_dispatch: {...}
  schedule: [{cron: '0 12 * * 1'}]     # sem pull_request
# apagar o step "Testes de RLS"; em produção, só sondas de leitura:
#   PGOPTIONS='-c default_transaction_read_only=on' psql "$SUPABASE_DB_URL_LEITURA" -f supabase/sondas/x.sql
```
Trava extra no topo dos testes que escrevem: `select current_setting('hello.descartavel')::boolean;`, definida só pelo runner descartável. Depois, `reindex table concurrently public.call_quality_metrics;`.
**Aceite.** Nenhum workflow de PR lê `SUPABASE_DB_URL`; contagem dessa query em produção para de crescer.

### 3. P0 — Token de deploy com 401 desde 20/12: edges mergeadas não foram publicadas
**Confirmado em 25/12:** o workflow `Deploy edge functions` falhou em `770beee8` (21/12) e `db822651` (23/12), este com `Invalid access token` no log. A última execução com sucesso é de 20/12, em `221b397`.
**Condição.** Desde 20/12 entre 13:10 e 14:16 UTC a Management API recusa o `SUPABASE_ACCESS_TOKEN`. Depois disso entraram na `main` `a3303e7e` (20/12, barramento → Champions), `770beee8` (21/12, **21 edges** trocadas de OpenRouter para DeepSeek) e `db822651` (23/12, `sync-crm-queue` sem Bitrix).
**Impacto se confirmado.** Produção segue com IA antiga, e `sync-crm-queue`, chamada a cada 5 min, ainda tenta a edge do Bitrix.
**Tentativa de refutar.** O snapshot usa o mesmo nome de secret do deploy; se o secret estivesse ausente, a coleta diria "pulado" e não 401 (`snapshot.py:962`). O inventário semanal, que também depende dele, não gerou commit em 21/12. **Pode ser falso** se as edges foram publicadas por outro caminho.
**Conferir.** Runs de `Deploy edge functions` desses três commits; versão publicada de `analyze-call` e `sync-crm-queue`; se `bitrix-api` ainda está publicada.
**Correção.** Token novo, `workflow_dispatch` com a lista das edges, e passo diário que falhe alto se a API responder 401 (hoje `contexto.yml:257-263` só avisa).

### 4. P1 — A CSP de produção bloqueia o softphone
**Condição.** O navegador conecta em `wss://<servidor SIP>:8089/ws` (`src/hooks/useSipCall.ts:177,183`), mas `connect-src` só libera `'self'`, `*.supabase.co`, Google Fonts e pwnedpasswords (`vercel.json`, chave `Content-Security-Policy`). O registro do ramal é recusado pelo próprio navegador.
**Tentativa de refutar.** É a política bloqueante, não a Report-Only; o único WebSocket do front é esse; não há proxy. Hoje fica **mascarado**, porque o provedor também não abre a porta 8089 (`docs/agentes/telefonia-voip.md:223-226`). Quando ele liberar, a ligação continuará falhando.
**Correção.** Acrescentar o host exato: `connect-src … wss://<host-sip>:8089`. `check-csp.mjs` passa a exigir a origem do SIP, e um E2E abre o softphone sob a CSP.
**Aceite.** Conexão chega ao servidor sem erro de CSP no console.

### 5. P1 — `bun.lock` não corresponde ao `package.json`; o audit confere versões que não vão ao ar
**Prova.** 5 divergências: `vite` (^8.4.4 × ^7.3.8 no lock, resolvido 7.3.8), `eslint` (^10.17.0 × ^9.39.0), `@hookform/resolvers` (^7 × ^5), `@types/node` (^26 × ^22), `typescript-eslint` (8.76.0 × 8.75.0). Última mudança do lock: 22/12 (`11dc7b94`); `#918`, `#919` e `#927` não o atualizaram.
**Impacto.** `bun install` sem congelar resolve na hora: CI e Vercel podem montar versões diferentes, com transitivas não revisadas. O job `security` não instala nada antes do `bun audit` (`ci.yml:228-235`), logo examina o lock antigo.
**Tentativa de refutar.** Comparei a seção `workspaces` do lock com o manifesto. Não verifiquei se o Bun congela sozinho em ambiente de CI (nesse caso o install falharia; os merges recentes sugerem que não).
**Correção.** Regerar e commitar o lock; `bun install --frozen-lockfile` no CI, no job de audit e em `vercel.json:2`; Dependabot no ecossistema `bun`.
**Aceite.** PR que altera só o `package.json` falha.

### 6. P1 — Sem backup documentado, externo ou testado
Ver dimensão 8. A edge `database-backup` só conta linhas. Refutação tentada: busca no repositório e no retrato; PITR/backup diário do plano Supabase é **NÃO VERIFICADO** (API de gestão em 401). Agrava os achados 1 e 2.

### 7. P1 — Portões verdes que não testam
`role_source_of_truth_rls_test.sql` nunca reprova; 20 testes de edge (DNC, horário legal, reset de senha) são ignorados e outros 27 retornam cedo como aprovados; metade das edges sem teste. Refutação: os mesmos temas têm cobertura em lib e SQL, o que reduz a gravidade para DNC e horário, mas não para `sip-config`, `turn-credentials` e `login-attempt`.

### 8. P1 — Nada no servidor separa uma PR da produção
Sem `environment` com aprovação, secrets no nível do repositório, deploy de edge sem esperar o CI e com desvio da regra da `main` liberado ao administrador (conferido em 25/12).
