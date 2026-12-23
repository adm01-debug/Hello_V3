# PADRÃO-ALVO — Design system do Hello V3

> Decidido em 23/12/2026 sobre o commit `3d119cd` da `main`. Números de uso medidos por script sobre `src/**/*.{ts,tsx}` (sem testes) e sobre as 109 telas renderizadas localmente com dados fictícios.
> Regra de decisão: vence o valor que já predomina no código. Só muda o que é preciso para ficar consistente ou legível.

O documento tem duas partes. A **Parte A** é regra comum e serve para os outros sistemas da casa. A **Parte B** é só deste sistema (cores e identidade, que não mudam de cara).

---

# Parte A — Regra comum (reaproveitável)

## A1. Tela aprovada

Uma tela só está pronta quando, em 375, 1366 e 1920 px, com nome de 80 caracteres, valor de 9 dígitos, lista vazia, 1 item e centenas de itens:

1. não há área morta (sem função);
2. nada estoura, corta, sobrepõe ou gera rolagem lateral;
3. o maior elemento é o mais importante para a tarefa.

## A2. Trabalho × vitrine

| Classe | Rotas | Corpo | Título de página | Teto |
|---|---|---|---|---|
| **Trabalho** | todas as rotas de `src/routes/protectedRoutes.tsx` | 14 px | 24 px | 28 px em número de destaque |
| **Vitrine** | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/unauthorized`, `/landing`, `/pricing`, `/vs/3cplus`, `/status`, `/marketplace`, `/chat-widget` | 16 px | 36 px | 48 px (só o título principal de `/landing`) |

Em tela de trabalho o tamanho **não cresce com a largura**: `sm:text-3xl`, `md:text-4xl` e parecidos saem.

## A3. Escala de texto — 7 papéis

| Papel | Classe | Tamanho / linha | Peso | Tracking | Uso |
|---|---|---|---|---|---|
| Apoio | `text-xs` | 12 / 16 | 400 | 0 | data, legenda, rótulo de gráfico, badge |
| Rótulo | **`text-label`** (novo) | 12 / 16 | 600 | 0,02em | cabeçalho de tabela, rótulo de número, grupo do menu |
| Corpo | `text-sm` | 14 / 20 | 400 | 0 | texto, célula, campo, botão, item de menu |
| Seção | `text-base font-semibold` | 16 / 24 | 600 | 0 | título de card, de modal e de seção |
| Página | `text-2xl font-semibold` | 24 / 32 | 600 | −0,01em | título de página (um por tela) |
| Número | **`text-metric`** (novo) | 28 / 32 | 600 | −0,01em, `tabular-nums` | número de destaque |
| Vitrine | `text-4xl font-bold` | 36 / 40 (`text-5xl`, 48 / 52, só em `/landing`) | 700 | −0,02em | só vitrine |

São as classes que o código já usa (`text-xs`, `text-sm`, `text-base` e `text-2xl` somam 2.153 dos 2.672 usos). Só dois papéis são novos. Saem de tela de trabalho: `text-lg`, `text-xl`, `text-3xl`, `text-4xl`, `text-5xl` e todo `text-[Npx]`.

* Nada abaixo de 12 px. Saem `text-[8px]`, `text-[9px]`, `text-[10px]`, `text-[11px]` e `text-2xs`.
* Campo de digitação: 16 px abaixo de 768 px, 14 px acima.
* Pesos: 400, 500, 600, 700. `font-bold` (700) só em vitrine e no número de destaque de alerta.
* `h1`, `h2` e `h3` sem classe passam a valer 24, 16 e 14 px, e não mais 48, 30 e 24.
* `uppercase` só junto de `text-label`.
* Leitura longa (resumo de IA, artigo, transcrição): máximo `max-w-prose` (65 caracteres).

## A4. Fontes

| Papel | Família | Pesos | Onde |
|---|---|---|---|
| Interface | Inter | 400, 500, 600, 700 | tudo |
| Marca | Space Grotesk | 600, 700 | `h1` de página e títulos de vitrine |
| Código | JetBrains Mono | 400 | identificador, IP, URL, trecho técnico. **Não** em telefone, hora ou número de painel |
| Logotipo | Orbitron | 700 | só o nome do produto no menu e no login |

De 4 famílias e 18 pesos carregados para 4 famílias e 8 pesos.

## A5. Espaço

Grade de 4 px. Escala: **4, 8, 12, 16, 24, 32, 48, 64** (`1, 2, 3, 4, 6, 8, 12, 16`).

| Lugar | Valor | Classe |
|---|---|---|
| Padding da página | 16 no celular, 24 no notebook e acima | `px-4 md:px-6 py-6` |
| Entre seções | 24 | `space-y-6` |
| Entre cards da mesma grade | 16 | `gap-4` |
| Padding de card e modal | 16 (card), 24 (modal) | `p-4`, `p-6` |
| Entre título do card e conteúdo | 12 | `space-y-3` |
| Entre campos de formulário | 16 | `space-y-4` |
| Entre rótulo e campo | 8 | `space-y-2` |
| Ícone e texto | 8 | `gap-2` |

Exceção aceita: 2 e 6 px (`0.5`, `1.5`) dentro de badge, menu e controle compacto em `src/components/ui/`.

## A6. Largura útil

| Tipo de tela | Largura máxima |
|---|---|
| Lista, tabela, painel, conversa | **1600 px** (`max-w-[100rem]`), alinhada ao menu |
| Formulário e configuração | **896 px** (`max-w-4xl`), centralizada, uma coluna |
| Leitura | 65 caracteres |

A mesma largura em todas as telas do mesmo tipo. Hoje o limite é um só: `container max-w-7xl` (`src/components/layout/AppLayout.tsx:105`), 1280 px, que sobra dos dois lados em 1920.

## A7. Forma

| Item | Valores |
|---|---|
| Raio | `sm` 8 (badge retangular, item de menu) · `md` 10 (botão, campo, aba) · `lg` 12 (card, modal, painel) · `full` (avatar, pílula) |
| Sombra | `soft-sm` (card) · `soft-md` (menu, popover) · `soft-lg` (modal, painel flutuante) |
| Brilho | um só, `shadow-focus-glow`, para item ativo e chamada em andamento. Nenhum em card, badge ou botão comum |
| Borda | 1 px, `border-border`; controle usa `border-input` |
| Camadas | `z-sticky` 20 · `z-header` 30 · `z-floating` 40 · `z-modal` 50 · `z-toast` 60 |
| Movimento | 150 ms (cor), 200 ms (entrada), curva `ease-out`. Nada se desloca ao passar o mouse. Tudo desliga em `prefers-reduced-motion` |

## A8. Controles

| Tamanho | Altura | Uso |
|---|---|---|
| `xs` (novo) e `icon-sm` | 32 | ação em linha de tabela, controle compacto |
| `sm` | 36 | filtros e barra de ferramentas |
| `default` | 40 | formulário, ação principal, campo e seletor |

É a escala que já predomina: nas telas medidas há 533 botões de 36, 489 de 40 e 359 de 32. Saem 24, 28, 44 e 48 px (exceto o `lg` de 44 px nas páginas públicas, teclado de discagem e botões de atender e encerrar, que ficam em 56).

* Campo, seletor e botão na mesma linha têm a mesma altura.
* No celular todo controle tem 44 px de área de toque (`max-md:min-h-11`).
* Botão só com ícone: 32 px com ícone de 16 px. Alvo mínimo 24 × 24.
* Hierarquia: `default` (uma por tela), `outline`, `ghost`, `destructive`. As variantes `neon`, `gradient`, `premium` e `glass` saem.
* Foco: anel de 2 px `ring-ring` com 2 px de afastamento, igual em todos. No tema claro, `--ring` passa de `185 100% 45%` (1,62:1) para `185 100% 25%`.
* Ícone ao lado de texto 16 px; ícone de cabeçalho de página 20 px; ícone de estado vazio 24 px.

## A9. Blocos

* **Cabeçalho de página:** sempre `NeonPageHeader` — título, uma linha de descrição, ações à direita. Altura até 72 px.
* **Card:** padding 16, título 16 px, cards da mesma fileira com a mesma altura.
* **Número de destaque:** um componente só (`StatsCard`). Rótulo 12 px, número 28 px, variação 12 px. Altura até 96 px.
* **Faixa compacta de números** (vários indicadores secundários na mesma linha): `text-2xl font-semibold tabular-nums` (24 px). O número principal da tela usa `text-metric` (28 px).
* **Tabela:** linha de 40 px (56 quando há duas linhas de texto), cabeçalho de 36 px fixo, texto à esquerda, número à direita com `tabular-nums`, truncamento com dica, 8 linhas visíveis em 1366 × 768, paginação única.
* **Formulário:** uma coluna, rótulo sempre visível, erro abaixo do campo dizendo como corrigir, obrigatório marcado com `*`, máscara brasileira em CNPJ, CPF, CEP, telefone e dinheiro.
* **Imagem e avatar:** proporção travada (`aspect-square` ou `aspect-video`) com `object-cover`; nunca esticada.
* **Modal:** 480 px (confirmação), 640 px (formulário), 896 px (detalhe); altura máxima `85vh` com rolagem interna e rodapé visível.

## A10. Estados e retorno

* Toda busca tem carregando (esqueleto do formato final), vazio (`EmptyState` com a próxima ação) e erro (`EmptyErrorState`, de `src/components/ui/empty-state.tsx`, com "Tentar novamente"). Erro nunca aparece como zero ou como vazio.
* Toda ação confirma sucesso ou falha por uma biblioteca só de aviso (`sonner`).
* Ação destrutiva abre `AlertDialog` citando o nome do item, com botão vermelho e verbo ("Excluir contato").
* Estado nunca só por cor: cor + ícone ou texto.
* Aba, filtro e busca ficam na URL, então voltar devolve a pessoa ao mesmo filtro e à mesma rolagem.
* Trilha a partir do segundo nível, com o mesmo nome do menu. O item do menu da tela atual fica marcado.
* Modal fecha no Esc e devolve o foco ao botão que o abriu.

## A11. Texto

pt-BR. Só a primeira letra maiúscula ("Histórico de chamadas"). Verbo no botão. Data `dd/mm/aaaa`, hora `HH:mm`, `R$ 1.234,56`, `12,4%`.

---

# Parte B — Próprio deste sistema (identidade preservada)

O ciano elétrico sobre fundo azul-noite, os cinco temas de cor e o menu escuro **ficam**. O que muda é só a legibilidade.

## B1. Primitivo → semântico

| Primitivo (HSL) | Semântico | Claro | Escuro |
|---|---|---|---|
| azul-noite 5 / névoa 95 | `--background` | mantém `230 25% 95%` | mantém `232 35% 5%` |
| azul-noite 9 / branco | `--card` | mantém | mantém |
| cinza-azulado | `--muted-foreground` | mantém `230 12% 44%` | `230 10% 48%` → **`230 12% 58%`** |
| ciano | `--primary` (fundo) | mantém `185 100% 45%` | mantém `185 100% 50%` |
| ciano escuro | **`--primary-text`** (novo) | **`185 100% 25%`** | `185 100% 50%` |
| verde | `--success` / `--success-foreground` | fundo mantém; texto sobre ele branco → **`160 100% 6%`** | idem |
| verde escuro | **`--success-text`** (novo) | **`160 100% 24%`** | `160 100% 45%` |
| âmbar | **`--warning-text`** (novo) | **`38 100% 29%`** | `45 100% 55%` |
| vermelho | `--destructive` (fundo) | `350 90% 55%` → **`350 85% 48%`** | `350 85% 55%` → **`350 85% 48%`** |
| vermelho texto | **`--destructive-text`** (novo) | **`350 85% 44%`** | **`350 85% 62%`** |
| azul | `--info` (fundo) | mantém `220 100% 55%` | `220 100% 60%` → **`220 100% 55%`** |
| azul texto | **`--info-text`** (novo) | **`220 100% 50%`** | **`220 100% 64%`** |
| linha de controle | `--input` | `230 15% 88%` → **`230 15% 56%`** | `232 20% 15%` → **`232 20% 45%`** |
| divisória | `--border` | mantém (decorativa) | mantém (decorativa) |
| menu | `--sidebar-foreground` | mantém `230 15% 65%` | `230 15% 55%` → **`230 15% 62%`** |

**Como aplicar sem tocar nas telas:** em `tailwind.config.ts`, `theme.extend.textColor` aponta `primary`, `success`, `warning`, `destructive` e `info` para os tokens `-text`. `text-primary` passa a usar o tom legível; `bg-primary` continua igual.

Texto suave com transparência (`text-muted-foreground/40`, `/60`, `/70`) sai: mesmo com o novo valor fica abaixo de 4,5:1.

## B2. Temas de cor (skins)

| Tema | `--primary-text` claro | `--primary-text` escuro | `--primary-foreground` |
|---|---|---|---|
| Padrão (ciano) | `185 100% 25%` | igual a `--primary` | mantém escuro |
| Midnight | `240 90% 60%` | `240 90% 72%` | branco no claro; no escuro `--primary` vai a `240 90% 64%` |
| Ocean | `192 95% 29%` | igual a `--primary` | branco → `232 35% 5%` no claro |
| Sunset | `15 95% 39%` | igual a `--primary` | branco → `232 35% 5%` no claro |
| Forest | `130 80% 27%` | igual a `--primary` | branco → `232 35% 5%` no claro |

## B3. Vocabulário

| Conceito | Termo único | Sai |
|---|---|---|
| pessoa que atende | **Agente** | operador, atendente |
| contato telefônico | **Chamada** | ligação, call |
| número interno | **Ramal** | extensão, extension |
| tela de números | **Painel** | dashboard |
| espera durante a chamada | **Em espera** | hold |
| fila | **Fila** | queue |
| conversas | **Caixa de entrada** | inbox |
| ligar de volta para o cliente | **Retorno** | callback |
| linha da operadora | **Linha VoIP** | trunk, tronco |
| perfil de acesso | **Papel** | role |
| resultado de uma pessoa | **Desempenho** | performance |
| prêmio de gamificação | **Conquista** | badge |
| venda em andamento | **Negócio** | deal, oportunidade |
| regras e leis | **Conformidade** | compliance |
| login sem senha | **Passkey** | chave de acesso |
| orientação ao vivo do supervisor | **Orientação do supervisor** | whisper |

Os nomes de menu continuam no mesmo lugar e na mesma ordem. Só trocam os que estão em inglês ou repetidos.

---

# Tabela de migração — valor atual → token

## Tamanho de texto (2.672 usos de classe, 17 valores)

| Hoje | Usos | Vira |
|---|---:|---|
| `text-xs` | 968 | mantém (apoio, 12) |
| `text-sm` | 891 | mantém (corpo, 14) |
| `text-base` | 60 | mantém (seção, 16) |
| `text-2xl` | 234 | mantém em título de página (24); em número de destaque → `text-metric` |
| `text-lg` | 102 | `text-base font-semibold` |
| `text-xl` | 31 | `text-base font-semibold` |
| `text-3xl` | 116 | título de página → `text-2xl font-semibold`; número → `text-metric` |
| `text-4xl` | 21 | trabalho → `text-metric`; vitrine → mantém |
| `text-5xl`, `text-6xl` | 4 | trabalho → `text-metric`; vitrine → `text-4xl` (`text-5xl` só no título de `/landing`) |
| `text-[10px]` | 176 | `text-xs` |
| `text-[11px]` | 37 | `text-xs` |
| `text-[9px]`, `text-[8px]`, `text-2xs` | 30 | `text-xs` |
| `text-[15px]`, `text-[0.8rem]` | 2 | `text-sm`, `text-xs` |
| `sm:text-3xl`, `md:text-4xl` e outros que crescem | 23 | tamanho fixo em trabalho |
| `CardTitle` sem classe (24 px) | 197 de 370 | 16 px pelo componente |

## Peso e família

| Hoje | Usos | Vira |
|---|---:|---|
| `font-medium` | 453 | mantém |
| `font-semibold` | 193 | mantém |
| `font-bold` | 396 | `font-semibold` em trabalho |
| `font-mono` | 230 | só identificador técnico; número → `tabular-nums` |
| `text-display` (Orbitron) | 13 | `text-metric` ou `text-2xl`; Orbitron só no logotipo |
| `uppercase` | 114 | `text-label uppercase` ou caixa normal |

## Cor

| Hoje | Usos | Vira |
|---|---:|---|
| `text-emerald-*`, `text-green-*` | 32 | `text-success` |
| `text-amber-*`, `text-yellow-*` | 28 | `text-warning` |
| `text-red-*` | 11 | `text-destructive` |
| `text-blue-*`, `text-cyan-*` | 3 | `text-info` |
| `text-purple-*`, `text-pink-*` | 4 | `text-accent-foreground` |
| `text-gray-*` | 2 | `text-muted-foreground` |
| paleta crua, total | 125 (57 valores, 35 arquivos) | 0, exceto as amostras do seletor de temas (`ThemeToggle`) e a cor do metal das medalhas (`AchievementCelebration`) |
| `white` / `black` em classe | 85 | `text-primary-foreground`, `bg-background`, `border-border`; película de modal fica em `bg-black/60` |
| hsl, rgb e hex no código | 68 (17 arquivos) | `hsl(var(--chart-1..5))` ou token semântico |

Busca: `grep -rnE "(text|bg|border)-(slate|gray|zinc|red|orange|amber|yellow|green|emerald|cyan|sky|blue|indigo|violet|purple|pink|rose)-[0-9]+" src --include=*.tsx`

## Forma e movimento

| Hoje | Usos | Vira |
|---|---:|---|
| `rounded-lg` | 298 | mantém (card, modal) |
| `rounded-full` | 198 | mantém (avatar, pílula) |
| `rounded-md` | 105 | mantém (controle) |
| `rounded` | 60 | `rounded-sm` |
| `rounded-sm` | 28 | mantém |
| `rounded-xl`, `rounded-2xl`, `rounded-3xl` | 50 | `rounded-lg` |
| `shadow-[...]` arbitrária e outras | 195 (107 valores) | `shadow-soft-sm`, `shadow-soft-md`, `shadow-soft-lg` ou nenhuma |
| `duration-300`, `duration-500` | 32 | `duration-200` |
| `duration-75`, `duration-150` | 2 | `duration-150` |
| `z-50` | 22 | modal → `z-modal`; barra do celular e painel flutuante → `z-floating` |
| `z-40`, `z-[100]` | 3 | `z-header`, `z-toast` |

## Espaço e controles

| Hoje | Usos | Vira |
|---|---:|---|
| 1, 2, 3, 4, 6, 8, 12, 16 | 5.694 de 6.048 (94,1%) | mantém |
| 0.5, 1.5, 2.5, 3.5 | 276 | valor vizinho da escala, exceto dentro de `src/components/ui/` |
| 5, 7, 9, 10 e outros | 73 | 4, 6, 8 ou 12 |
| valor arbitrário | 5 | mantém só `env(safe-area-inset-bottom)` |
| botão de 24, 26, 28, 44 e 48 px | ver etapa dos botões | 32, 36 ou 40 |
| ícone `h-3`, `h-3.5` ao lado de texto | 414 | `h-4 w-4` (12 px só dentro de selo) |
| ícone `h-5 w-5` ao lado de texto | 293 | `h-4 w-4`; 20 px só em cabeçalho de página |


---

# Referências de proporção

Servem de régua, não de cópia.

| Produto | O que foi conferido | Fonte |
|---|---|---|
| Zendesk (Garden) | Escala 10, 12, **14**, 18, 22, 26, 36 px; alturas de linha 16, 20, 24, 28, 32, 44. O maior tamanho do sistema é 36. | pacote [`@zendeskgarden/react-theming` 9.16.1](https://www.npmjs.com/package/@zendeskgarden/react-theming), arquivo `elements/theme/index.js` |
| Zendesk | Interface em 14 px com linha de 20 px e semibold para ênfase | [UI design fundamentals](https://developer.zendesk.com/documentation/apps/app-design-guidelines/ui-design-fundamentals/) |
| Zendesk (tabelas) | Três densidades; número quantitativo à direita; linha com avatar começa em 52 px (padrão) e 60 px (grande) | [Tables: basic formatting](https://garden.zendesk.com/patterns/tables/basic-formatting) |
| Twilio (Paste, base do Flex) | Escala 10, 12, **14**, 16, 18, 20, 24, 28, 32, 40, 48 px, com tamanhos `display` separados | [font-size.yml](https://github.com/twilio-labs/paste/blob/main/packages/paste-design-tokens/tokens/aliases/font-size.yml) |
| Genesys Cloud | Detalhe de fila numa tela só: interações à esquerda, contagem de agentes no alto à direita, tabela de agentes embaixo; filtros aplicados viram etiquetas; filtro salvo entra no endereço da página | [Queues Activity Detail view](https://help.genesys.cloud/articles/queues-activity-detail-view/) |
