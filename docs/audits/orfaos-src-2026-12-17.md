# Órfãos em `src/` — varredura por alcançabilidade

**Medido em 2026-12-17**, contra o checkout deste repositório em `main` = `fc67e495`
("fix(banco): auditoria e gravacoes deixam de ser apagadas por idade (#889)").
Cada número traz o comando que o produziu. **Onde não consegui medir, está escrito
"NÃO VERIFICADO" e o motivo.**

**Pergunta da auditoria:** existe em `src/` algum módulo criado/extraído e nunca ligado ao
sistema — o padrão "o arquivo existe e nada o consome"?

**Resposta: não.** Zero arquivos na categoria A (feature perdida). Os 25 órfãos encontrados
são boilerplate do template shadcn, duplicatas de módulos vivos, mock de teste e barrels de
re-export. Nenhuma tela, rota, hook de produto ou serviço ficou de fora do sistema.

---

## 1. Método

**ÓRFÃO** = arquivo de `src/` **com `export`** e inalcançável a partir das entradas do bundle.
Inclui ilhas (órfão importado só por órfão) e arquivo usado só por teste/story.
Re-export em `index` (barrel) **não** conta como uso.

Entrada única do bundle: `src/main.tsx` — é o único arquivo de `src/` citado em `index.html:32`
(`<script type="module" src="/src/main.tsx">`). `vite.config.ts`, `vitest.config.ts`,
`playwright.config.ts` e `tailwind.config.ts` não citam nenhum outro arquivo de `src/` como entrada.

O grafo resolve: alias `@/` (`tsconfig.json:15-16` e `vite.config.ts:55-57`), caminhos relativos,
`import()` dinâmico (as 96 páginas entram por `lazy(() => import(...))` em
`src/routes/protectedRoutes.tsx`), `export … from` e os 10 barrels de `src/**/index.ts`.

Três ferramentas independentes, para que o número não dependa de uma só:

```bash
# 1) grafo próprio (regex de especificadores + BFS a partir de src/main.tsx)
node scan.mjs

# 2) conferência com o resolver TS real
npx madge@8 --extensions ts,tsx --ts-config tsconfig.json --json src

# 3) conferência com knip (arquivos e exports)
npx knip@5 --config knip.json --include files,exports,types,nsExports,nsTypes

# 4) prova de que "importado" == "usado"
bun run type-check
```

O item 4 importa: `tsconfig.json:13` tem `noUnusedLocals: true` e o `type-check` passa limpo neste
commit. Logo, todo `import` em `src/` tem o símbolo de fato referenciado — "alcançável" aqui não é
só "importado", é "usado".

## 2. Números

| Número | Valor | Comando / evidência |
| --- | --- | --- |
| Arquivos `.ts`/`.tsx` em `src/` | 1.215 | `git ls-files src \| grep -cE '\.tsx?$'` |
| Alcançáveis de `src/main.tsx` | 768 | `scan.mjs` (madge: 769, contando a própria entrada) |
| Inalcançáveis | 447 | `scan.mjs` |
| …destes, arquivos de teste/spec/story | 423 | `scan.mjs` |
| …destes 423, **com `export`** | 1 (`src/test/__mocks__/supabase.ts`) | `scan.mjs` |
| **Órfãos com `export`** | **25** | 24 fora de teste + 1 mock de teste |
| Arquivos alcançáveis **só** por re-export em `index` | **0** | `scan.mjs` (BFS com aresta de barrel desligada) |
| Páginas em `src/pages/` | 96 | `ls src/pages/*.tsx \| wc -l` |
| Páginas sem rota registrada | **0** | laço de `grep "pages/$n\""` em `src/routes/*.tsx` |
| Rotas protegidas / públicas | 98 / 12 | `grep -c "path:" src/routes/protectedRoutes.tsx src/routes/publicRoutes.tsx` |
| Rotas registradas sem nenhum link | **0** | diff de `path:` contra todo `to=`/`navigate(`/`href=`/`url:` de `src/` |
| Rotas registradas sem entrada de menu | **0** | diff contra os 96 `url:` de `AppSidebar.tsx`, `CommandPalette.tsx`, `MobileBottomNav.tsx` |
| Especificadores de import não resolvidos | 0 | `scan.mjs` |

Por categoria: **A = 0 · B = 4 · C = 11 · D = 10**.

Por pasta:

```
src                     total=1   A=0 B=0 C=0 D=1
src/components/ui       total=14  A=0 B=4 C=10 D=0
src/data                total=1   A=0 B=0 C=1 D=0
src/hooks/auth          total=1   A=0 B=0 C=0 D=1
src/lib/audit           total=1   A=0 B=0 C=0 D=1
src/lib/dialer          total=1   A=0 B=0 C=0 D=1
src/lib/mfa             total=1   A=0 B=0 C=0 D=1
src/lib/notifications   total=1   A=0 B=0 C=0 D=1
src/lib/password        total=1   A=0 B=0 C=0 D=1
src/lib/session         total=1   A=0 B=0 C=0 D=1
src/lib/validation      total=1   A=0 B=0 C=0 D=1
src/test/__mocks__      total=1   A=0 B=0 C=0 D=1
```

As três ferramentas devolveram **a mesma lista de 24 arquivos fora de teste**, arquivo por arquivo
(knip devolve 16 porque, com os testes ignorados por configuração, ele não conta como órfão os 7
arquivos importados só por teste nem o `.d.ts` sem `export`).

## 3. Rotas sem link ou sem menu

Nenhuma. As 98 rotas protegidas têm entrada em `AppSidebar.tsx` / `CommandPalette.tsx` /
`MobileBottomNav.tsx`, com uma exceção que é intencional:

- `/call-history` não tem entrada de menu porque é um alias de redirect para `/history`
  (`src/routes/CallHistoryAlias.tsx:7-10`), montado para os links que `src/pages/CallLibrary.tsx:164`
  constrói como `/call-history?session=...`.
- `/*` é o catch-all de 404.

## 4. Os 25 órfãos

Legenda: **A** feature perdida · **B** duplicata/substituído · **C** morto · **D** intencional.

| Arquivo | Cat. | Evidência | Destino |
| --- | --- | --- | --- |
| `src/components/ui/animations.tsx` | B | `199049d8 2025-12-25 frontend: add animation library (#229)`. Wrapper de `framer-motion` (`AnimatedDiv` + variantes); o padrão vivo importa `motion` direto — `src/components/contacts/ContactCard.tsx:1`, `src/components/voice/overlay/VoiceOrb.tsx:1` (8 arquivos) | só relatório |
| `src/components/ui/breadcrumb.tsx` | B | `bebc3a20 template: new_style_vite_react_shadcn_ts`. Substituído por `src/components/ui/breadcrumb-nav.tsx`, vivo em `src/components/layout/AppLayout.tsx:11-12` | só relatório |
| `src/components/ui/chart.tsx` | B | template shadcn. Substituído pelo uso direto de `recharts` em 33 arquivos (ex.: `src/components/security-alerts/AlertsDailyChart.tsx`) | só relatório |
| `src/components/ui/use-toast.ts` | B | template shadcn. 3 linhas de re-export puro de `@/hooks/use-toast`; a versão viva é `src/hooks/use-toast.ts` | só relatório |
| `src/components/ui/aspect-ratio.tsx` | C | template shadcn; `@radix-ui/react-aspect-ratio` não é importado por nenhum outro arquivo de `src/` | só relatório |
| `src/components/ui/carousel.tsx` | C | template shadcn; `embla-carousel-react` só é importado por ele | só relatório |
| `src/components/ui/context-menu.tsx` | C | template shadcn; `@radix-ui/react-context-menu` só é importado por ele | só relatório |
| `src/components/ui/drawer.tsx` | C | template shadcn; `vaul` só é importado por ele | só relatório |
| `src/components/ui/hover-card.tsx` | C | template shadcn; `@radix-ui/react-hover-card` só é importado por ele | só relatório |
| `src/components/ui/input-otp.tsx` | C | template shadcn; `input-otp` só é importado por ele | só relatório |
| `src/components/ui/menubar.tsx` | C | template shadcn; `@radix-ui/react-menubar` só é importado por ele | só relatório |
| `src/components/ui/navigation-menu.tsx` | C | template shadcn; `@radix-ui/react-navigation-menu` só é importado por ele | só relatório |
| `src/components/ui/resizable.tsx` | C | template shadcn; `react-resizable-panels` só é importado por ele | só relatório |
| `src/components/ui/pagination.tsx` | C | template shadcn. A paginação viva é no hook, com `range`/offset e "carregar mais" (`src/hooks/useContacts.ts:117`, `src/hooks/useAccounts.ts:50`) — não há UI de número de página | só relatório |
| `src/data/mockData.ts` | C | `d1c5a630 2025-12-22`. 311 linhas de dados fictícios; único consumidor é `src/lib/__tests__/mock-data-integrity.test.ts`. Ligar violaria `AGENTS.md` ("sem mock, hardcode ou TODO" e "Proibido painel decorativo") | só relatório |
| `src/hooks/auth/index.ts` | D | `2c017505 2026-04-04 Refactored auth hooks`. Barrel; os submódulos são vivos e importados direto | só relatório |
| `src/lib/audit/index.ts` | D | `ccd6518c 2026-03-15`. Barrel; submódulos vivos | só relatório |
| `src/lib/mfa/index.ts` | D | `ccd6518c 2026-03-15`. Barrel; submódulos vivos | só relatório |
| `src/lib/notifications/index.ts` | D | `4bdb8ffe 2026-03-15`. Barrel; submódulos vivos | só relatório |
| `src/lib/password/index.ts` | D | `ccd6518c 2026-03-15`. Barrel; submódulos vivos | só relatório |
| `src/lib/session/index.ts` | D | `ccd6518c 2026-03-15`. Barrel; submódulos vivos | só relatório |
| `src/lib/validation/index.ts` | D | `61ef91ee 2026-04-04 Add Zod runtime validation`. Barrel; submódulos vivos | só relatório |
| `src/lib/dialer/predictive-pace.ts` | D | `0905720f 2026-07-23`. O próprio arquivo, linhas 1-4: "Port TS puro da função SQL `calculate_predictive_pace` para permitir property-based testing" | só relatório |
| `src/test/__mocks__/supabase.ts` | D | `2e3331ec 2026-03-15 Implement test suite scaffolding`. Mock do cliente Supabase para a suíte | só relatório |
| `src/vite-env.d.ts` | D | Não tem `export`: pela definição acima não é órfão. Diretiva `/// <reference types="vite/client" />`, consumida pelo `tsc` via `tsconfig.json include:["src"]` | só relatório |

B, C e D ficam só no relatório: nada foi deletado, refatorado ou renomeado.

## 5. Um nível abaixo: exports vivos que ninguém consome

A definição de órfão acima é por **arquivo**. Para não deixar escapar o caso "o arquivo é vivo mas
o símbolo nunca foi ligado", rodei também `knip --include exports,types`: **119 exports e 39 tipos**
sem consumidor. A grande maioria é sub-export de primitivo shadcn
(`SidebarMenuSub`, `SelectGroup`, `DialogPortal`, 12 variantes de `skeleton-loader.tsx`),
constante exportada só para teste, ou `type`/`interface` consumido por inferência.

Três merecem registro, porque são código de produto que nunca foi ligado. **Não são órfãos pela
definição desta auditoria** (vivem em arquivos alcançáveis) e **não foram tocados** — ligar qualquer
um deles é decisão de produto, não de engenharia:

1. `useColaborador(origemId)` — `src/hooks/useColaboradores.ts:47`, documentado como
   "Cargo e departamento de um colaborador pelo id do DP, **para usar em badges**". Nenhum
   componente o importa; o badge nunca apareceu. O arquivo é vivo por `useColaboradores`
   (`src/pages/Colaboradores.tsx:15`) e `useEstadoEspelhoColaboradores`.
2. `getBreakerState()` — `src/lib/bitrix/circuit-breaker.ts:44`, "Estado atual (leitura)".
   O breaker funciona (`src/hooks/useBitrix.ts:17` importa `shouldShortCircuit`/`recordFailure`),
   mas o estado nunca é exibido: não há indicador de circuito aberto na tela de integração Bitrix.
3. `useGlobalShortcuts` / `useFocusTrap` / `useKeyboardNavigation` —
   `src/components/ui/keyboard-navigation.tsx:138,164,16`. Do arquivo, só `SkipLink` é consumido
   (`src/components/layout/AppLayout.tsx:13`). Os atalhos globais existem como hook e nunca foram
   montados; quem faz esse papel hoje é `src/components/layout/CommandPalette.tsx`.

## 6. NÃO VERIFICADO

- **Banco (RLS, tabelas, colunas).** `AGENTS.md`: não há MCP de SQL para `cfmlmcdyjuotqobjapng`
  nesta sessão e a rede do ambiente de nuvem bloqueia o host. Nenhum veredito de banco foi emitido
  — não foi necessário, porque nenhum item A existia para ligar.
- **Deploy / tela funcionando com request real.** Nada foi deployado: nenhum arquivo de `src/` foi
  alterado. Soma-se a isso que, por `AGENTS.md`, há duas trilhas de publicação (Lovable e o projeto
  Vercel `hello-v3`) e qual serve produção é NÃO VERIFICADO.
- **Suíte de testes.** Não rodei `npx vitest run`: nenhum arquivo de código foi tocado, então não
  havia alvo. Só `bun run type-check` foi executado (passou limpo).
- **`animations.tsx` ter sido substituído por decisão.** A leitura de que o uso direto de `motion`
  substituiu o wrapper é inferência de uso (8 arquivos importam direto, 0 importam o wrapper). Não
  achei ADR nem doc registrando a decisão.
- **Componentes "meio ligados"** — alcançáveis mas sem dado real — estão fora desta medição, que é
  por alcançabilidade. `ESTADO_ATUAL.md` §3 R3/R4 aponta 6 painéis fabricados que são alcançáveis e
  por isso não aparecem aqui.

## 7. O que já tinha sido resolvido antes desta auditoria

`ESTADO_ATUAL.md` (histórico, 2026-08-16) item 5 registrava o caso mais grave desse padrão: "os 17
módulos de `src/lib/security/` só são importados por um barrel que ninguém importa". **A pasta
`src/lib/security/` não existe mais neste commit** (`ls src/lib/security` → não encontrado;
0 arquivos no grafo do madge), então o achado está encerrado.

## Como reproduzir

```bash
bun install --frozen-lockfile
bun run type-check
npx madge@8 --extensions ts,tsx --ts-config tsconfig.json --json src > madge.json
npx knip@5 --include files,exports,types   # com entry=src/main.tsx e project=src/**/*.{ts,tsx}

# páginas sem rota
for p in src/pages/*.tsx; do n=$(basename "$p" .tsx); \
  grep -q "pages/$n\"" src/routes/protectedRoutes.tsx src/routes/publicRoutes.tsx || echo "$p"; done

# um órfão na mão: nenhuma linha = nenhum importador
grep -rn "ui/carousel" src --include='*.ts' --include='*.tsx' | grep -v '^src/components/ui/carousel'
```
