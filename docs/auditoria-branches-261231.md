# Auditoria de branches remotas: 31/12/2026

**Medido em:** 31/12/2026, 11:46 UTC. **D** = `origin/main` = `5e4038d0edeacd18457b5121d2790afc8a76d2f2`, árvore `f3381ce5`.

**Comandos:** `git ls-remote --heads origin`; por branch, `git rev-list --count D..B` (passo 1) e `git merge-tree --write-tree D B` (passo 2). Resíduo = `git diff --stat D <árvore mesclada>`. PRs = `gh api repos/adm01-debug/Hello_V3/pulls?state=all` (1053 lidas).

**Resultado:** 9 branches além da `main`. 1 excluída, 2 mantidas, 6 ativas. Nenhuma pendência portada.

## Tabela

ATIVA = commit nas últimas 24 h: não foi tocada, e o resíduo está só registrado.

| Branch | SHA da ponta | Último commit (UTC), autor | Frente/atrás | PRs | Veredito | Prova |
|---|---|---|---|---|---|---|
| `copilot/fix-migration-orfa-261215-2000` | `a7232152199db03fa2076abe31f00fc5f4678da8` | 22/12 20:29, Copilot App | 1/118 | #921 (fechada nesta auditoria) | **EXCLUÍDA** | Resíduo de 1 arquivo, incorporado e obsoleto (detalhe abaixo) |
| `automation/inventario-estado` | `1e6727a65ba7d279f450c826f59e7c4a43f65ac5` | 28/12 10:26, github-actions[bot] | 1/84 | #973, #887, #880, #861, #848, #27, #23 (todas mergeadas) | **MANTIDA** (robô) | Conteúdo já incorporado (detalhe abaixo); é a branch de trabalho de `inventario-estado-semanal.yml:118` |
| `dependabot/npm_and_yarn/eslint/js-10.0.1` | `26eef9a302c52002a30ee7f123c6202056a974d6` | 30/12 17:22, dependabot[bot] | 1/60 | #938 (fechada sem merge) | **MANTIDA** (robô, e com menos de 24 h) | Resíduo: `package.json`, `@eslint/js` 8.57.1 para 10.0.1 |
| `computador_local` | `d162079f33179937f00cc8a113c7367786408c49` | 31/12 10:01, adm01-debug | 0/9 | nenhuma | **ATIVA** | Passo 1 = 0: nada além da `main` |
| `contexto` | `411d2457d520a5e2bbc10892fdacaf440a5022f9` | 31/12 11:40, contexto[bot] | 218/4461 | nenhuma | **ATIVA** | Histórico próprio (`merge-tree` rc=128). Gerada pelo `contexto.yml` a cada 10 min; não é para mesclar |
| `copilot/fix-mobile-e-404-261231-1310` | `64448f43aaba46f8246004e3eb9a150e7a1426ce` | 31/12 11:41, Copilot App | 2/0 | #1049 (aberta) | **ATIVA** | Resíduo: `NotFound.tsx`, `PredictiveDialer.tsx`, `tailwind.config.ts` (+9/-6) |
| `copilot/fix-padding-404-261231-1830` | `64448f43aaba46f8246004e3eb9a150e7a1426ce` | 31/12 11:41, Copilot App | 2/0 | nenhuma | **ATIVA** | Mesma ponta da #1049 |
| `res-1049` | `64448f43aaba46f8246004e3eb9a150e7a1426ce` | 31/12 11:41, Copilot App | 2/0 | nenhuma | **ATIVA** | Mesma ponta da #1049 |
| `copilot/fix-papeis-e-carga-261231-1900` | `941fa25b3b79e561fdac9e2abb098ef00334d5f6` | 31/12 11:46, Copilot App | 2/0 | #1055 (aberta) | **ATIVA** | Resíduo: `useAlertHistory.ts`, `useExecutiveDashboard.ts`, `AlertHistory.tsx`, `Index.tsx` (+52/-28). A ponta mudou de `3be0e7ef` durante a auditoria |
| `claude/docs-auditoria-branches-261231-1147` | ponta na PR deste relatório | 31/12, esta sessão | 1/0 | a PR deste relatório | **EXCLUÍDA** após o merge | Só traz este arquivo |

## Provas em detalhe

### `copilot/fix-migration-orfa-261215-2000`: excluída

Resíduo: `supabase/migrations/20261123030000_hold_time_from_events.sql` (47 linhas).

- **Incorporado de outra forma:** o mesmo SQL está em `docs/banco/aplicadas-sem-arquivo/20261123030000_hold_time_from_events.sql` (#954, `824ada7b`). O `diff` sem comentários, linhas vazias e CR não mostra diferença. O comentário de reconciliação tem equivalente no `README.md` da mesma pasta.
- **Obsoleto:** `supabase/migrations/20261128170000_hold_time_from_events.sql` refaz a função e cobre também INSERT e DELETE. `scripts/ci/check-migrations.mjs:58-64` reprova a volta do arquivo, porque ela destravaria a integração do Supabase, que reaplicaria migrations antigas na produção. O plano já dizia "o caminho é fechar sem merge" (`docs/plano-execucao-2026-12-25/etapas/00-preparacao.md:12`).
- **Banco:** a consulta direta foi negada (API 401, MCP sem permissão). A evidência é o retrato do banco oficial na branch `contexto`, gerado em 31/12 às 11:12 UTC: a versão `20261123030000` está no livro (`docs/contexto/supabase/migrations.md:248`) e os três gatilhos da `20261128170000` estão ativos em `hold_events` (`snapshot.json:73409-73431`).
- **Restaurar:** `git push origin a7232152199db03fa2076abe31f00fc5f4678da8:refs/heads/copilot/fix-migration-orfa-261215-2000`. O commit continua em `refs/pull/921/head`.

### `automation/inventario-estado`: mantida

- `banco.json` e `rotas.json`: blobs iguais aos da `main` (`19f6d59d` e `29ae2634`).
- `edges.json`: o blob da branch (`c66bc7af`) é o que entrou na #973 (`18e9f77a`). Depois, `31aaa2c1` (#989) o trocou por uma medição mais nova. É a causa do conflito no passo 2.
- Não há nada a portar. Fica porque é de robô e o workflow a recria com `push --force`.

## Anotado, fora do escopo

- `AGENTS.md` diz que `delete_branch_on_merge` é `false` e que a `main` não tem proteção. Hoje a API responde `delete_branch_on_merge: true` e `protected: true`.
- Três branches apontam para o mesmo commit da #1049. Quando ela entrar e passarem 24 h, `copilot/fix-padding-404-261231-1830` e `res-1049` devem cair no passo 1 ou 2.

## Varredura dos descartes

**Medido em:** 31/12/2026, 12:50 UTC, contra a `main` em `b8d68ec2`. Pergunta: algum trabalho de outro agente, mesmo parcial, foi descartado sem entrar na `main`?

**Universo, 571 pontas:** 163 PRs fechadas sem merge (`gh api repos/adm01-debug/Hello_V3/pulls?state=closed`), 47 branches apagadas cuja ponta não é a de nenhuma PR e 361 pontas sobrescritas por `push --force` (`gh api repos/adm01-debug/Hello_V3/activity`). As 407 que já não tinham ref no clone foram recuperadas do GitHub: nenhuma foi destruída.

**Método:** cada linha de código acrescentada foi procurada na árvore da `main` e em todo o histórico dela. Em 401 pontas não falta nenhuma. As outras 170 foram lidas, inclusive os itens `C` da F1 em `docs/garimpo/INVENTARIO.md`.

**Resultado: dois trabalhos perdidos.**

| Trabalho | Onde estava | O que faltava na `main` | Resgate |
|---|---|---|---|
| Reserva e teto do dia na IA | `claude/feat-ia-com-reserva-nas-13-261227-1350` (`48ebf637`), `...-nas-avaliacoes-261227-1430` (`6ac5cfac`), `...-analise-261227-1430` (`7d373568`, contém as outras) | 16 funções chamando só a DeepSeek, sem reserva nem teto | #1064 |
| Atalho "Ligar a uma pessoa" | #951, resgatada pela metade na #1023 | O item no menu e no detalhe do ramal | #1065 |

**Correção sobre a branch excluída acima:** em 27/12 o coordenador pediu na #921 "em rascunho, ramo intacto. Não entra antes do meu aviso", e a auditoria não citou isso. O descarte continua certo, porque o plano de 31/12 manda fechar a PR sem merge e o SQL está em `docs/banco/aplicadas-sem-arquivo/`. O comando de restauração está na seção dela.

**Funções que sumiram da `main` desde 20/12:** só remoções decididas e documentadas (#908, #923, #983, #989, #1013).
