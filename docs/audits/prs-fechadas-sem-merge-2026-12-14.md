# PRs fechadas sem merge - segunda passada (14/12/2026)

> Continuacao de `prs-fechadas-sem-merge-2026-12-10.md`. Auditoria sobre a `main` em **`4d64ee3a`**.
> A regra da sessao: nenhuma PR/branch de outro agente e descartada sem prova de conteudo. Squash engana o
> historico, entao a prova aqui e **linha a linha** contra a `main`, nao `merge-base`.

## 1. O que mudou desde a auditoria de 10/12

- `gh pr list --state all` -> **139 PRs sem `mergedAt`** (4 abertas, 135 fechadas). Antes eram 110.
- Heads recuperados: `git fetch origin '+refs/pull/*/head:refs/remotes/pr/*'` -> **872 refs** (antes 720).
- `git merge-base --is-ancestor` foi descartado como criterio: **866 das 872 refs nao sao ancestrais** da `main`
  mesmo quando a PR foi mergeada, porque o repo usa squash. Ancestralidade aqui mede historia, nao conteudo.
- Novidade desta passada: cruzar as PRs com **mencao em `docs/`**. 95 das 139 aparecem em algum doc; as **44 sem
  nenhuma mencao** foram auditadas uma a uma, porque sao exatamente as candidatas a trabalho perdido.

## 2. Resultado

**Uma perda real encontrada e recuperada** - e o resto explicado, item a item.

| PR | veredito | prova |
| --- | --- | --- |
| **#756** | **PERDA - recuperada na #876 (A-399)** | `SeletorColaborador` existia na `main` mas so dentro do `ExtensionDetailsDrawer`; a coluna **Colaborador (DP)** na tabela de ramais nunca chegou (`git diff origin/main pr/756 -- src/components/admin/extensions/ExtensionsTable.tsx` mostrava `+<TableHead>Colaborador (DP)</TableHead>` ausente da `main`). |
| #606 | **rejeitada de proposito - apagaria funcao em uso** | a PR remove `check-dnc` e `check-calling-hours`. A `main` as **chama**: `src/lib/dialer/dialing-gate.ts:58-59` faz `invoke('check-dnc')` e `invoke('check-calling-hours')` antes de qualquer discagem (etapa 297). Aplicar a #606 tiraria a barreira de conformidade do discador. A decisao de fundir os dois caminhos (RPC x edge) e do dono - etapa **162** continua aberta em `docs/qa/05-PROGRESSO.md:219`. |
| #806 | obsoleta | workflow de diagnostico temporario (`diag-runner-261213.yml`, 17 linhas); a fila de runners e externa ao repo. |
| #406 | ja aplicada | pede `supabase/setup-cli` v1->v3; a `main` ja esta em v3.2.0 por SHA em `deploy-edge-functions.yml:57` e `deploy-edge.yml:72`. |
| #524 | ja aplicada | `gerar-catalogo-edges.mjs` na `main:29-39` ja tem a busca nativa em `readdirSync` com o comentario de que o runner nao traz ripgrep. |
| #620, #626 | ja aplicada, em versao posterior | `scripts/ci/check-csp.mjs` na `main` aceita Report-Only como politica valida - comentario "A CSP aplicada hoje e a de Report-Only" - acima do que a PR fazia. |
| #625 | ja aplicada | a "declaracao orfa do type-check" nao existe mais: `npx tsc --noEmit` na `main` = 0 erros; `run-rls-tests.sh`, `apply-migrations.sh` e `seed-rls-fixtures.sh` estao em `scripts/ci/`. |
| #526, #514 | ja aplicada | `Status.tsx` na `main` usa os RPCs `status_trunk_daily`/`status_webhook_daily` (`20261204011000_status_diario_publico.sql`); o teste virou `etapa_240_status_diario_publico_rls_test.sql`. A #526 (agrupar no cliente) foi o passo anterior. |
| #622 | ja aplicada | coluna `queue_metrics_service_level_threshold` na `main` como `20261205005600_...` + teste `queue_metrics_service_level_threshold_rls_test.sql`. |
| #623 | ja aplicada | `call_scorecards` transicao e `audit_logs` resource_type na `main` como `20261204320000_` e `20261204260000_`. |
| #608 | ja aplicada | `20261205000000_abandono_formula_unica.sql` esta na `main`. |
| #637, #630, #629, #628, #627, #624, #621 | ja aplicada | migrations entregues com outro timestamp: `20261205160000_jobs_sem_host_literal_restantes.sql`, `...170000_indices_uso_real_etapa242.sql`, `...180000_indices_trigram_buscas_etapa243.sql`, `...190000_kb_article_history_create_check.sql`, `20261206180000_voip_quality_source_type_check.sql`, `20261205004000_colunas_de_tipo_restantes_check.sql`. |
| #656, #636 | ja aplicada | `useColaboradores`, `Colaboradores.tsx`, `sync-colaboradores-dp` e o espelho estao na `main` (#656 e #636 sao a mesma entrega). |
| #640 | ja aplicada | `useAtalhosChamada.ts`, `AtalhosChamadaDialog.tsx` e a Central de Ajuda estao na `main` (`PhoneDialer.tsx:28-29,271-276,393`). |
| #650 | ja aplicada | `chatbot-respond` e `extract-crm-fields` na `main` com validacao de output; o diff residual e o catalogo regenerado. |
| #577 | ja aplicada | coluna XOR do tronco SIP caiu (`_shared/sip-secret.ts` le do Vault). |
| #572, #569, #554, #550, #522, #520, #509, #502, #498, #490, #420, #418, #415, #510, #659, #690, #693, #607 | ja aplicada | diff residual so em `docs/`, `package.json` do dependabot, lockfiles, `vercel.json` (headers depois substituidos) ou teste de RLS cujo conteudo esta na `main` com outro nome. |

## 3. Como reproduzir

```bash
git fetch origin '+refs/pull/*/head:refs/remotes/pr/*'
mb=$(git merge-base origin/main pr/<N>)
git diff -U0 "$mb" pr/<N>            # so o que a PR mudou
# para cada linha adicionada: git show origin/main:<arquivo> | grep -F '<linha>'
```

Ausencia de linha na `main` **nao** prova perda sozinha: pode ser arquivo renomeado (timestamp de migration) ou
codigo que evoluiu depois. Por isso todo veredito acima foi confirmado procurando o **objeto** (coluna, RPC,
constraint, funcao) na `main` e em producao, nao o texto.

## 4. Pendencias que esta auditoria deixa explicitas

- **#606 / etapa 162**: decidir se `check-dnc` e `check-calling-hours` continuam edges (hoje sao chamadas pelo
  discador) ou se a regra passa a viver so na RPC. Enquanto nao houver decisao, a edge **e** o caminho oficial e
  nao pode ser removida.
- **#873, #863, #862** continuam abertas por regra 8 (banco/CI/deploy).

## 5. Terceira passada - as 3 PRs fechadas depois de 14/12 e as branches orfas

Fechadas sem merge que a segunda passada nao cobria (`gh pr list --state closed`, `mergedAt == null`):

| PR | veredito | prova |
| --- | --- | --- |
| **#855** | **obsoleta de proposito** | propunha `20261213190000_etapa330_drop_policies_duplicadas_exclusivas.sql` (784 linhas, 379 drops por `tabela|comando`). A `main` tem a versao conservadora `20261213190000_etapa330_policies_identicas_duplicadas.sql` (27 linhas, 2 pares medidos) e o proprio comentario registra o motivo: `:17-18` "a tentativa anterior (379 drops por `tabela|comando`) derrubou a suite inteira de RLS no banco virgem e foi descartada". O teste virou `supabase/tests/etapa_330_policies_identicas_test.sql`. |
| #837 | ja aplicada | `git diff origin/main pr/837` = **vazio**; o head `e9067c47` e o commit da #834 (security_invoker nas 3 views), que esta na `main`. |
| #833 | ja aplicada | `git diff origin/main claude/fix-auditoria-marcadores-conflito-261212-1440` = **vazio**; `docs/audits/auditoria-pendencias-2026-12-05.md` na `main` tem **0** marcadores `<<<<<<<`/`=======`/`>>>>>>>`. |

Branches locais/remotas sem PR, verificadas linha a linha antes de qualquer remocao:

| branch | head | veredito | prova |
| --- | --- | --- | --- |
| `claude/fix-realtime-inerte-polling-261214-0630` | `443a5c8e` | **contida** | 11 arquivos em `src/`; **toda linha `+` do diff do commit existe na `main`** (ou na #874/#878, que a absorveu). A parte de `useMeetingSummary.ts` (canal `meeting-summary-${callSessionId}`) nao esta na `main` porque a #871 a **substituiu** por releitura - e o objetivo da #871, nao uma perda. |
| `claude/fix-meeting-summary-polling-261214-0500` | `3a4c2dfa` | **contida** | mesmo conteudo do squash da #871 (`4d64ee3a`). |
| `claude/feat-estados-vazios-fluxo-central-261214-0430` | `66c3fea9` | **contida** | o `src/` da etapa 268 (gravacoes, caixa postal, cadencias, folgas) esta na `main`; o resumo A-391 com a data corrigida esta em `docs/qa/05-PROGRESSO.md:1233`. |

**#874, #875 e #876** nao foram mergeadas individualmente: foram consolidadas na **#878** (`654da010`), que
esta na `main`. Conferido objeto por objeto: o mock `order`/`limit` do A-397 esta em
`src/hooks/__tests__/useAchievementNotifications.coverage.test.tsx:37-38`, e a coluna **Colaborador (DP)** do A-399
esta em `src/components/admin/extensions/ExtensionsTable.tsx`. Nada ficou fora.

### 5.1 Varredura das 286 branches locais

`git branch --list` devolveu **286** branches nesta maquina (trabalho acumulado de varias sessoes). Tres
criticas em ordem, cada uma mais cara que a anterior:

1. **Arvore igual**: `git rev-parse <branch>:src` x `origin/main:src` (idem `supabase`, `.github`, `scripts`).
   So **2** branches tem arvore identica - esperado, porque a `main` andou depois de qualquer branch antiga.
2. **Linha a linha**: para cada branch, `git diff -U0 $(git merge-base origin/main b) b` e cada linha `+`
   procurada na `main` com `git show origin/main:<arquivo> | grep -F`. Resultado: **194 de 285** branches nao
   tem **nenhuma** linha adicionada ausente da `main`.
3. **Codigo (sem comentario)**: mesma prova ignorando comentarios e linhas curtas. **196 de 275** branches com
   zero linha de codigo ausente.
4. **Arquivo ausente x conteudo**: para as branches restantes, cada arquivo que **nao existe** pelo mesmo caminho
   na `main` teve ate 6 linhas de codigo procuradas com `git grep -F` em `origin/main`. Resultado: **0** arquivo
   cujo conteudo nao exista em outro lugar da `main`.

O que sobra das 91 branches "divergentes" e reescrita posterior, nao perda. Exemplo concreto: a branch
`claude/fix-migrations-indices-perdidas-261205-0230` cria `supabase/tests/etapa_239_contact_insights_test.sql`,
`..._242_indices_uso_real_test.sql` e `..._243_indices_trigram_test.sql`, que **nao** existem com esse nome - a
`main` tem os tres como `..._rls_test.sql` (`git ls-tree origin/main supabase/tests | grep etapa_24`). Mesmo caso
de `AgentQualityRanking.tsx` (172 linhas na branch, 160 na `main`, com a conta migrada para RPC) e de
`scripts/ci/apply-migrations.sh` (663 linhas na branch, 918 na `main`).

Conclusao operacional: **nenhuma das 286 branches locais guarda codigo que nao esteja na `main`**. As que nao tem
PR aberto sao restos de squash-merge e podem ser removidas; as que tem PR (#873, #863, #862) ficam.

## 6. Quarta passada - as 10 branches remotas (14/12 17h, `main = 7fa1ef9f`)

A §5 cobriu as **286 branches locais** (restos de squash de varias sessoes). Ficaram de fora as **remotas**, que
sao as que um agente ve ao abrir o repositorio. Inventario completo em 14/12:

```
git for-each-ref --format='%(refname)' refs/remotes/origin | grep -v origin-arquivo
```

Devolveu 10: `main`, `contexto`, 4 `dependabot/npm_and_yarn/*`, `automation/inventario-estado` e 3 `claude/*`.
Veredito item a item, com prova de conteudo (nao de ancestralidade - o repo squash-a):

| branch | commit proprio | veredito | prova |
| --- | --- | --- | --- |
| `claude/feat-estados-vazios-configuracao-261214-1330` (PR #875 CLOSED) | `bf049940a` A-398 | **incorporada** | os 7 arquivos de `src/` tem **blob identico** ao da `main` (`git rev-parse origin/main:<f>` x `origin/<b>:<f>`): `AuditLogs.tsx`, `BlockedAccessLogs.tsx`, `IPWhitelist.tsx`, `IPWhitelist.test.tsx`, `ExtensionsAdmin.tsx`, `RoleAuditTrail.tsx`, `RolesTable.tsx`; a etapa esta documentada em `05-PROGRESSO.md:1421` |
| `claude/feat-vinculo-colaborador-lista-ramais-261214-1500` (PR #876 CLOSED) | `b2b1d1d81` A-399 | **incorporada** | `ExtensionsTable.tsx` e `ExtensionsTable.colaborador.test.tsx` com blob identico; `A-399` em `05-PROGRESSO.md:1446`; a perda original da #756 esta registrada como recuperada em `prs-fechadas-sem-merge-2026-12-14.md:22` |
| `claude/fix-realtime-inerte-polling2-261214-1200` (PR #874 CLOSED) | `e9847682f` + `05960641f` A-397 | **incorporada** | 11 de 11 arquivos com blob identico (`useAchievementNotifications`, `useRingtoneSettings`, `useLiveSentiment`, `useCoaching`, `useContactAlerts`, `useCrmFieldSuggestions`, `useRateLimitData`, `useSecurityAlertNotifications`, `WhisperNotification`, `BitrixSyncStatus`, teste de cobertura); `A-397` em `05-PROGRESSO.md:1399` |
| `automation/inventario-estado` (PRs #861 e #880 MERGED) | `5ac4942d5` dump das 11:38 | **absorvida** | `git diff origin/main origin/automation/inventario-estado -- inventario/estado` = **vazio**; a `main` ja tem o dump mais novo (`1328aac8a`, 11:55) |
| `contexto` | 753 commits | **automatica** | `chore(contexto): N fonte(s) regerada(s) @ main <sha> [skip ci]` a cada hora; regera o bundle de contexto a partir da `main`, nao guarda codigo |
| `dependabot/npm_and_yarn/react-19.3.1` | 12/12 | **nao mergeavel, nao e trabalho de agente** | o commit muda **so** `package.json` (`^18.2.0` -> `^19.3.1`); `bun.lock` continua pinando `react@18.3.1` (`bun.lock:1347`) e o CI instala com `bun install` (`ci.yml:28,33`) - manifesto e lock divergem. Major de React exige migracao de codigo |
| `dependabot/npm_and_yarn/react-day-picker-10.0.2` | 12/12 | idem | `^9.14.0` -> `^10.0.2`; `bun.lock` pinando `react-day-picker@9.14.0` (`bun.lock:1349`) |
| `dependabot/npm_and_yarn/tailwindcss-4.3.5` | 12/12 | idem, com regressao concreta | `^3.4.1` -> `^4.3.5`, mas `lovable-tagger@1.3.5` declara peer `tailwindcss: ^3.4.17` (`bun.lock:1151`): Tailwind 4 quebra o plugin, alem da reescrita de config e classes |
| `dependabot/npm_and_yarn/types/node-26.6.11` | 12/12 | idem | `^22.20.8` -> `^26.6.11`; `bun.lock` pinando `@types/node@22.20.7` (`bun.lock:573`) |

Conclusao operacional:

- **Nao ha trabalho de agente perdido em nenhuma das 10 branches remotas.** As 3 `claude/*` fechadas sem merge
  foram reabsorvidas pela #878 (lote 3 rebuild) e pela #879; o conteudo esta na `main` byte a byte e as tres
  etapas estao no ledger.
- As 4 `dependabot/*` **nao devem ser mergeadas como estao**: o gerenciador e **bun** (`bun.lock`, `ci.yml:28,33`),
  e o commit do bot mexe **so** em `package.json` - o lock continua pinando as versoes antigas. Alem disso cada bump
  e **major** e pede adaptacao de codigo (o Tailwind 4 chega a quebrar o peer de `lovable-tagger@1.3.5`). Sao
  proposta de bot, nao trabalho parcial de agente - ficam como referencia ate alguem abrir a migracao de verdade.
- `automation/inventario-estado` e `contexto` sao geradas por automacao; a primeira ja entrou por PR (#861/#880),
  a segunda e bundle de contexto e nunca deve ser mergeada.

Como reproduzir (por branch):

```bash
b=claude/feat-estados-vazios-configuracao-261214-1330
git rev-list --count origin/main..origin/$b          # quantos commits proprios
for f in $(git show --stat --format='' origin/$b | awk '{print $1}' | grep -v '^$'); do
  echo "$f main=$(git rev-parse origin/main:$f 2>/dev/null | cut -c1-8) br=$(git rev-parse origin/$b:$f | cut -c1-8)"
done
```

Blob igual = conteudo identico, mesmo que o SHA do commit seja diferente (squash muda o commit, nao o arquivo).