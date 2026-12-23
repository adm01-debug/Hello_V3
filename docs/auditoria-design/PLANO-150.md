# PLANO DE REFINAMENTO — 150 ETAPAS — Hello V3

- **Data:** 23/12/2026 · **Base:** `main` em `3d119cd` · **Regras citadas:** `PADRAO-ALVO.md` · **Provas e números:** `AUDITORIA.md`
- Cada etapa é um pull request que pode ser publicado sozinho, respeitando "Depende de".
- As linhas citadas valem para o commit acima. Se o arquivo mudou, procure pelo trecho descrito, não pelo número.
- Medidas em px vieram do navegador com dados simulados. Etapa com a marca NÃO VERIFICADO VISUALMENTE foi confirmada só no código: abra a tela antes de mudar.
- Ao concluir, troque `[ ]` por `[x]` e refaça a medição da seção 3.1 da `AUDITORIA.md` ao fim da onda.

# Índice por onda

| Onda | Tema | Etapas | Quantidade |
|---:|---|---|---:|
| 1 | Quebras de design | E001 a E024 | 24 |
| 2 | Fundação (escala e tokens) | E025 a E036 | 12 |
| 3 | Fontes e proporções globais | E037 a E044 | 8 |
| 4 | Componentes base | E045 a E065 | 21 |
| 5 | Telas das tarefas frequentes | E066 a E087 | 22 |
| 6 | Demais telas | E088 a E114 | 27 |
| 7 | Estados e retorno | E115 a E128 | 14 |
| 8 | Navegação e acessibilidade | E129 a E140 | 12 |
| 9 | Responsivo, textos e formatos | E141 a E147 | 7 |
| 10 | Blindagem | E148 a E150 | 3 |
| | **Total** | | **150** |

Por tipo: Correção 65, Ajuste 51, Padronização 34. Por impacto: alto 101, médio 46, baixo 3. Por esforço: pequeno 67, médio 44, grande 39.

# As 15 primeiras, se só der para fazer 15

Escolhidas por peso da tarefa, impacto e esforço, na ordem de execução. As dependências já estão dentro da lista.

| # | Etapa | Por que agora |
|---:|---|---|
| 1 | E003 — Prender a altura da Caixa de entrada para a resposta ficar à vista | Responder cliente é tarefa de todo dia e hoje o campo some da tela. |
| 2 | E010 — Fazer o cabeçalho das telas quebrar em duas linhas no celular | Uma receita só devolve ao celular os botões que saem da borda em várias telas. |
| 3 | E009 — Devolver o respiro entre blocos nas 25 páginas do NeonPageLayout | Uma linha de código tira o aspecto colado de 25 páginas. |
| 4 | E015 — Desfazer a sobreposição das colunas do quadro de Oportunidades | O quadro de vendas está ilegível no notebook. |
| 5 | E004 — Desfazer cortes e sobreposição do Discador | É a tela inicial do sistema. |
| 6 | E025 — Fixar os títulos base em 24, 16 e 14 px e criar text-label e text-metric | Base de tudo: fixa os tamanhos que as outras etapas usam. |
| 7 | E026 — Clarear o texto de apoio no tema escuro | Deixa legível o texto de apoio no tema padrão, em todas as telas. |
| 8 | E027 — Criar as cores de texto legíveis e aplicá-las às classes de texto | Faz o mesmo para quem usa o tema claro. |
| 9 | E039 — Fixar o título das páginas do NeonPageHeader em 24 px | Títulos menores liberam altura em todas as páginas do cabeçalho padrão. |
| 10 | E047 — Alinhar os botões às alturas 32, 36 e 40 | Iguala os botões e cria o tamanho que cabe dentro da tabela; a próxima depende dela. |
| 11 | E052 — Compactar as linhas das tabelas para 40 px | Mais registros por tela em todas as tabelas. |
| 12 | E115 — Separar falha de vazio nas telas de operação | Falha deixa de parecer lista vazia nas telas mais usadas. |
| 13 | E058 — Pintar de vermelho toda confirmação de exclusão | Prepara a confirmação única de exclusão. |
| 14 | E125 — Pedir confirmação antes de excluir em operação e gestão | Acaba com o apagar em um clique na operação e na gestão. |
| 15 | E129 — Corrigir os atalhos da barra inferior do celular | Os atalhos do celular passam a abrir a tela certa. |

# Lista rápida

| Etapa | Título | Onda | Impacto | Esforço | Depende de |
|---|---|---:|---|---|---|
| E001 | Encaixar os filtros de "Chamadas ativas" e as grades do Dashboard | 1 | A | P | — |
| E002 | Fazer o cabeçalho do Softphone caber no cartão | 1 | A | P | — |
| E003 | Prender a altura da Caixa de entrada para a resposta ficar à vista | 1 | A | P | — |
| E004 | Desfazer cortes e sobreposição do Discador | 1 | A | M | — |
| E005 | Fazer os controles da chamada ativa caberem no celular | 1 | A | P | — |
| E006 | Impedir que a análise ao vivo cubra a tela do celular | 1 | M | P | — |
| E007 | Tirar o aviso do supervisor de cima da barra e dos números no celular | 1 | M | P | — |
| E008 | Tirar o selo "Instável" de cima do botão Voltar no celular | 1 | A | P | — |
| E009 | Devolver o respiro entre blocos nas 25 páginas do NeonPageLayout | 1 | A | M | — |
| E010 | Fazer o cabeçalho das telas quebrar em duas linhas no celular | 1 | A | G | — |
| E011 | Fazer as abas rolarem de lado em vez de vazar | 1 | A | M | — |
| E012 | Tirar o recuo duplo das páginas que somam p-6 ao container | 1 | M | G | — |
| E013 | Limitar a altura e a margem dos modais no celular e no notebook | 1 | A | P | — |
| E014 | Refazer o calendário para a versão instalada, em português | 1 | A | M | — |
| E015 | Desfazer a sobreposição das colunas do quadro de Oportunidades | 1 | A | P | — |
| E016 | Recolocar "Remover" dentro do cartão do turno na Escala | 1 | A | P | — |
| E017 | Tirar o conteúdo de Suporte de dentro das abas e tornar as 7 abas legíveis | 1 | A | P | E011 |
| E018 | Fazer a lista de Alertas de Segurança aparecer | 1 | A | P | — |
| E019 | Mostrar a mensagem inteira no Histórico de Alertas | 1 | A | P | — |
| E020 | Mostrar o nome de quem participa dos Grupos de Toque | 1 | A | P | — |
| E021 | Fazer os valores em reais caberem no Impacto Financeiro | 1 | A | P | — |
| E022 | Desenhar o ícone das conquistas e conter nomes longos no Ranking | 1 | A | M | — |
| E023 | Conter nomes longos nos Resumos de Reuniões e nos Battle Cards | 1 | A | P | — |
| E024 | Conter o histórico de trocas de turno e os índices da Saúde do Banco | 1 | M | P | — |
| E025 | Fixar os títulos base em 24, 16 e 14 px e criar text-label e text-metric | 2 | A | M | — |
| E026 | Clarear o texto de apoio no tema escuro | 2 | A | G | — |
| E027 | Criar as cores de texto legíveis e aplicá-las às classes de texto | 2 | A | M | — |
| E028 | Escurecer o texto sobre o verde e os fundos vermelho e azul | 2 | A | P | — |
| E029 | Dar borda visível a campos, listas e chaves | 2 | A | P | — |
| E030 | Corrigir o contraste dos temas Midnight, Ocean, Sunset e Forest | 2 | M | P | E027 |
| E031 | Devolver o anel de foco para quem navega pelo teclado | 2 | A | P | — |
| E032 | Desligar todas as animações para quem pede menos movimento | 2 | M | M | — |
| E033 | Reduzir o brilho neon a um só e as sombras a três | 2 | A | G | E025 |
| E034 | Dar a cada tipo de tela a mesma largura útil | 2 | A | G | E012 |
| E035 | Nomear as camadas da tela e prender os painéis flutuantes à janela | 2 | A | G | — |
| E036 | Apagar estilos, animações e classes que nenhuma tela usa | 2 | B | G | E033 |
| E037 | Carregar só as fontes e os pesos que o sistema usa | 3 | M | P | — |
| E038 | Deixar a Orbitron só no nome do produto | 3 | M | M | E025 |
| E039 | Fixar o título das páginas do NeonPageHeader em 24 px | 3 | M | P | — |
| E040 | Trocar os cabeçalhos manuais restantes pelo NeonPageHeader | 3 | A | G | E010, E039 |
| E041 | Subir para 12 px todo texto menor que isso | 3 | A | G | E025 |
| E042 | Eliminar os degraus de 18 e 20 px das telas de trabalho | 3 | M | G | E025 |
| E043 | Padronizar em 16 px o ícone ao lado de texto | 3 | M | G | — |
| E044 | Usar JetBrains Mono só em código e identificador técnico | 3 | M | G | — |
| E045 | Reduzir o título do card para 16 px e o respiro para 16 px | 4 | A | G | E025, E033 |
| E046 | Usar um só cartão de indicador em todas as telas | 4 | A | G | E025, E045 |
| E047 | Alinhar os botões às alturas 32, 36 e 40 | 4 | M | G | — |
| E048 | Usar o estado de carregamento que o botão já tem | 4 | M | G | — |
| E049 | Igualar foco, dica e mouse em campo, lista e texto longo | 4 | M | P | E029, E031 |
| E050 | Mostrar o erro no próprio campo | 4 | A | P | — |
| E051 | Usar letra de 16 px nos campos no celular | 4 | A | G | — |
| E052 | Compactar as linhas das tabelas para 40 px | 4 | A | G | E025, E047 |
| E053 | Fixar o cabeçalho das tabelas longas | 4 | A | M | E035, E052 |
| E054 | Migrar as 9 tabelas escritas à mão para o componente Table | 4 | M | M | E052, E053 |
| E055 | Alinhar à direita os números das tabelas | 4 | M | M | E052 |
| E056 | Igualar modal, confirmação e painel lateral | 4 | M | P | E013, E033, E042 |
| E057 | Dar área de toque ao X de fechar e soltar a busca rápida dele | 4 | M | P | — |
| E058 | Pintar de vermelho toda confirmação de exclusão | 4 | M | M | — |
| E059 | Reunir cores e nomes de status num selo só | 4 | A | G | — |
| E060 | Trocar as buscas feitas à mão pelo SearchInput | 4 | M | G | — |
| E061 | Trocar a paleta solta pelas cores do tema | 4 | M | G | E027 |
| E062 | Usar as cores do tema nos gráficos | 4 | M | P | — |
| E063 | Manter um só bloco de carregamento e acertar o do gráfico | 4 | B | P | — |
| E064 | Afinar a barra de progresso e anunciar o percentual | 4 | M | M | — |
| E065 | Deixar um só sistema de avisos, no tema escolhido | 4 | M | P | — |
| E066 | Subir as chamadas recentes no Discador e encurtar a página | 5 | A | P | E004 |
| E067 | Encurtar o Dashboard e acalmar os alertas | 5 | A | M | E046 |
| E068 | Fazer o botão Ligar caber na primeira tela de Chamadas | 5 | A | M | E002 |
| E069 | Dar foco e rótulo legível a Atender, Recusar e Encerrar | 5 | A | P | — |
| E070 | Compactar os cartões de Contatos e deixar Ligar visível | 5 | A | P | E045 |
| E071 | Mostrar mais chamadas por tela no Histórico e encaixá-las no celular | 5 | A | M | E025 |
| E072 | Alternar entre lista e conversa na Caixa de entrada no celular | 5 | A | P | E003 |
| E073 | Usar a altura da tela em Retornos e destacar Ligar | 5 | A | M | E011, E040 |
| E074 | Encaixar e compactar os recados do Correio de Voz | 5 | A | P | — |
| E075 | Mostrar os números da fila antes das metas em Métricas de Fila | 5 | A | M | E025, E046 |
| E076 | Compactar o cartão em Filas de Atendimento e baixar o peso de "Remover" | 5 | A | P | — |
| E077 | Trazer a lista para a primeira tela na Central de Alertas | 5 | A | M | — |
| E078 | Mostrar mais gravações por tela e manter o tocador à vista em Gravações | 5 | A | M | E012, E035, E052 |
| E079 | Dar mais altura à lista de Chamadas Ativas no painel do supervisor | 5 | M | P | — |
| E080 | Deixar a semana da Escala legível no celular | 5 | A | P | — |
| E081 | Compactar a tabela do Painel de Ramais | 5 | A | M | E011, E012, E052 |
| E082 | Empilhar dados e ações de cada linha em Linhas VoIP no celular | 5 | A | P | — |
| E083 | Subir a lista de papéis e trocar o selo clicável por interruptor em Papéis | 5 | A | M | E060 |
| E084 | Pôr Aprovar e Rejeitar lado a lado nos pedidos de senha | 5 | A | M | — |
| E085 | Subir a tabela da Auditoria e mostrar 8 linhas sem rolar | 5 | A | M | E053, E060 |
| E086 | Priorizar a lista nos Alertas de Segurança | 5 | A | M | E012, E018, E059 |
| E087 | Usar um só campo de e-mail no Login e fazê-lo caber na tela | 5 | A | M | — |
| E088 | Conter os cartões de ramal e mostrar o nome inteiro no Painel BLF | 6 | A | P | — |
| E089 | Conter os cartões e mostrar o nome inteiro na vaga do Estacionamento | 6 | A | P | — |
| E090 | Conter as campanhas e preencher a faixa vazia no Discador Preditivo | 6 | A | P | — |
| E091 | Dar ordem e peso aos indicadores do Painel Executivo | 6 | A | G | E046 |
| E092 | Trazer o Ranking Completo para o começo da tela | 6 | A | P | — |
| E093 | Fazer a tabela de Alertas de Espera caber na primeira tela | 6 | A | M | E052 |
| E094 | Encurtar a tela de Alertas de Fila | 6 | A | P | E010 |
| E095 | Mostrar a Carteira na primeira tela de Contas | 6 | A | M | E025 |
| E096 | Encurtar os cartões de Trackers e de Cadências | 6 | A | M | — |
| E097 | Compactar as Regras de Roteamento e separar textos e botões no celular | 6 | M | P | — |
| E098 | Trazer as políticas de SLA para a primeira tela | 6 | A | P | — |
| E099 | Mostrar mais linhas em Violações de SLA | 6 | A | M | E009, E052 |
| E100 | Mostrar mais avaliações por tela em Avaliações | 6 | A | P | E052 |
| E101 | Fazer a lista de sinais do Agent Assist ocupar todo o cartão | 6 | M | P | — |
| E102 | Abrir o primeiro resumo ao entrar nos Resumos de Reuniões | 6 | M | P | — |
| E103 | Alinhar a lista e o quadro no Desenho de Fluxos de Chamada | 6 | M | P | — |
| E104 | Reduzir a nota e equilibrar os blocos da Central de Segurança | 6 | M | P | — |
| E105 | Mostrar a lista de acessos bloqueados antes dos gráficos | 6 | A | P | — |
| E106 | Subir as tabelas do Limite de Requisições para a primeira tela | 6 | A | P | E060 |
| E107 | Compactar a tabela de números bloqueados do Compliance | 6 | A | P | E011, E052 |
| E108 | Mostrar o estado atual da rede no alto do Diagnóstico de Rede | 6 | A | M | E025 |
| E109 | Mostrar os registros antes do gráfico na Auditoria de Segurança | 6 | A | P | E053 |
| E110 | Mostrar preço e botão dos Planos sem rolar a página | 6 | A | P | E025 |
| E111 | Caber o comparativo e os 90 dias de status na tela do celular | 6 | A | P | — |
| E112 | Caber botões e listas no celular nas telas de IA e ferramentas | 6 | A | M | E010, E011 |
| E113 | Caber botões e cartões no celular nas telas de segurança | 6 | A | M | E010, E011 |
| E114 | Caber botões e listas no celular nas telas de administração | 6 | M | M | E010, E011 |
| E115 | Separar falha de vazio nas telas de operação | 7 | A | G | — |
| E116 | Separar falha de vazio nos painéis de gestão | 7 | A | G | — |
| E117 | Separar falha de vazio nas telas de CRM e atendimento | 7 | A | G | — |
| E118 | Separar falha de vazio nas telas de IA e ferramentas | 7 | A | G | — |
| E119 | Separar falha de vazio nas telas de segurança | 7 | A | G | — |
| E120 | Separar falha de vazio nas telas de administração | 7 | A | G | — |
| E121 | Trocar as listas vazias em texto solto pelo EmptyState | 7 | M | G | E115, E116, E117, E118, E119, E120 |
| E122 | Trocar "undefined" e "NaN" por "—" no Ritmo automático | 7 | A | P | — |
| E123 | Mostrar o resultado certo das chamadas perdidas e dos faxes | 7 | A | P | — |
| E124 | Trocar as janelas do navegador pela confirmação do sistema | 7 | A | M | E047, E058 |
| E125 | Pedir confirmação antes de excluir em operação e gestão | 7 | A | M | E058 |
| E126 | Pedir confirmação antes de excluir em CRM, escala, IA e fluxos | 7 | A | M | E058 |
| E127 | Pedir confirmação nas ações de segurança e administração | 7 | A | M | E027, E058 |
| E128 | Dizer o que falhou e o que fazer nos avisos de erro | 7 | A | G | — |
| E129 | Corrigir os atalhos da barra inferior do celular | 8 | A | P | — |
| E130 | Mostrar na busca rápida só as telas que a pessoa pode abrir | 8 | A | M | — |
| E131 | Pôr na trilha do topo os mesmos nomes do menu | 8 | M | P | E130 |
| E132 | Dar busca de telas no celular e mostrar o atalho certo | 8 | M | P | — |
| E133 | Tornar legíveis os títulos de grupo e o papel no menu lateral | 8 | M | P | E025, E026, E027 |
| E134 | Manter o item do menu marcado nas subpáginas | 8 | B | P | E130 |
| E135 | Dar tamanho e foco à estrela de favorito do menu | 8 | M | P | E027 |
| E136 | Ampliar a área de toque de caixas, chaves e itens de lista | 8 | M | P | — |
| E137 | Dar rótulo aos campos dos formulários de criação | 8 | A | G | — |
| E138 | Dar nome às chaves, lixeiras e caixas de seleção | 8 | M | G | E137 |
| E139 | Abrir cartões e linhas clicáveis pelo teclado | 8 | M | M | — |
| E140 | Guardar aba e filtros no endereço da página | 8 | M | G | — |
| E141 | Colocar os acentos que faltam e corrigir texto corrompido | 9 | M | G | — |
| E142 | Traduzir situação, prioridade e gravidade que aparecem em inglês | 9 | A | G | E059 |
| E143 | Mostrar porcentagem, média e dinheiro no formato brasileiro | 9 | A | G | — |
| E144 | Usar o mesmo nome de tela no menu, na busca, na trilha e no título | 9 | A | G | E130, E131 |
| E145 | Trocar os termos em inglês do dia a dia por um termo só | 9 | M | G | E144 |
| E146 | Traduzir a página de endereço não encontrado e os botões de fechar | 9 | M | P | — |
| E147 | Usar só a primeira letra maiúscula em títulos, abas e botões | 9 | M | G | — |
| E148 | Barrar no lint tamanho, cor e espaço fora do padrão | 10 | A | M | E025 |
| E149 | Criar a página de referência do padrão visual, só para desenvolvimento | 10 | M | M | E025, E027, E047 |
| E150 | Medir as telas no CI: rolagem lateral, título e contraste | 10 | A | M | E001, E002, E010, E011, E017, E026, E027, E040, E073 |

# Etapas

## Onda 1 — Quebras de design

### E001 — Encaixar os filtros de "Chamadas ativas" e as grades do Dashboard

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** Em 375 px a coluna de blocos do Dashboard chega a 650 px, e o filtro de agente termina em 625 px, fora da tela; em 1366 px ele passa 78 px da borda do cartão.
- **Usuário percebe:** Os filtros e os cartões do painel aparecem inteiros, no celular e no computador.
- **Evidência:** `src/components/dashboard/ActiveCallsRealtime.tsx:50`, `src/components/dashboard/ActiveCallsRealtime.tsx:65`, `src/components/dashboard/ActiveCallsRealtime.tsx:68`, `src/pages/Index.tsx:117`, `src/pages/Index.tsx:139`, `src/pages/Index.tsx:148`, `src/pages/Index.tsx:159`, `src/pages/Index.tsx:168` (1 cabeçalho e 5 grades)
- **Mudança:** Em `src/components/dashboard/ActiveCallsRealtime.tsx`: `:50` `flex items-center justify-between` → `flex flex-wrap items-center justify-between gap-3`; `:65` `flex items-center gap-2` → `flex flex-wrap items-center gap-2`. As larguras dos dois filtros (`:67` e `:68`) ficam como estão. Em `src/pages/Index.tsx`: acrescentar `grid-cols-1` às 5 grades que só definem colunas para telas maiores, nas linhas `:117`, `:139`, `:148`, `:159` e `:168` (exemplo: `grid gap-6` → `grid grid-cols-1 gap-6`). A grade da `:122` já tem `grid-cols-1` e não muda. Sem isso a coluna cresce até a largura do conteúdo. Regra: PADRAO-ALVO, A6 (nada passa da largura da tela).
- **Arquivos:** `src/components/dashboard/ActiveCallsRealtime.tsx`, `src/pages/Index.tsx`
- **Aceite:** `grep -c "flex items-center justify-between\"" src/components/dashboard/ActiveCallsRealtime.tsx` devolve 0 (hoje 1). Em 375, 1366 e 1920 px, na tela `/dashboard`, os dois filtros de "Chamadas Ativas" ficam dentro do cartão; em 375 px todo cartão termina em 343 px.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E002 — Fazer o cabeçalho do Softphone caber no cartão

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** O cabeçalho do Softphone mede 551 px dentro de 446 px: o botão de atalhos fica 104 px fora do cartão em 1366 px e 245 px em 375 px, e o aviso vermelho perde a borda direita.
- **Usuário percebe:** O botão de atalhos, o estado da linha e os avisos do telefone aparecem inteiros.
- **Evidência:** `src/components/calls/UnifiedSoftphone.tsx:294`, `src/components/calls/UnifiedSoftphone.tsx:335`, `src/components/calls/UnifiedSoftphone.tsx:344`, `src/components/calls/UnifiedSoftphone.tsx:358`, `src/components/calls/UnifiedSoftphone.tsx:292`, `src/components/ui/alert.tsx:7` (1 cabeçalho e 2 avisos)
- **Mudança:** Em `src/components/calls/UnifiedSoftphone.tsx`: `:294` `flex items-center justify-between` → `flex flex-wrap items-center justify-between gap-2`; `:344` e `:358` `m-4 mb-0` → `mx-4 mt-4 mb-0 w-auto`, porque a base do aviso (`src/components/ui/alert.tsx:7`) é `w-full` e soma com a margem. O selo de conexão da `:333` fica no cabeçalho: um teste do projeto cobra a presença dele. Não mudar a ordem dos itens. Regra: PADRAO-ALVO, A5 (16 px de respiro no cartão).
- **Arquivos:** `src/components/calls/UnifiedSoftphone.tsx`
- **Aceite:** `grep -c "m-4 mb-0" src/components/calls/UnifiedSoftphone.tsx` devolve 0 (hoje 2). Em 375 e 1366 px, na tela `/calls`, o botão "Atalhos de teclado" e o aviso vermelho aparecem inteiros dentro do cartão. O teste `npx vitest run src/components/calls/__tests__/UnifiedSoftphone.falhas.test.tsx` continua passando.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E003 — Prender a altura da Caixa de entrada para a resposta ficar à vista

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** Em 1366 x 768 a lista e a conversa terminam em 1426 px, mas a grade termina em 726 px: o campo de resposta fica no fim, 700 px abaixo da grade e fora da tela.
- **Usuário percebe:** A pessoa lê a conversa e responde sem procurar o campo de texto no fim da página.
- **Evidência:** `src/pages/Inbox.tsx:125`, `src/pages/Inbox.tsx:127`, `src/pages/Inbox.tsx:165`, `src/pages/Inbox.tsx:230`, `src/pages/Inbox.tsx:347` (1 grade, 2 cartões e 2 áreas de rolagem)
- **Mudança:** Em `src/pages/Inbox.tsx`: `:125` `grid grid-cols-12 gap-4 h-[calc(100vh-220px)]` → `grid grid-cols-12 gap-4 lg:h-[calc(100vh-220px)] lg:grid-rows-[minmax(0,1fr)]`; `:127` (cartão da lista) acrescentar `min-h-0 overflow-hidden max-lg:h-[50dvh]`; `:230` (cartão da conversa) acrescentar `min-h-0 overflow-hidden max-lg:h-[70dvh]`; `:165` `flex-1` → `min-h-0 flex-1 [&>[data-radix-scroll-area-viewport]>div]:!block`; `:347` `flex-1 p-4` → `min-h-0 flex-1 p-4 [&>[data-radix-scroll-area-viewport]>div]:!block`. Usar altura fixa, nunca `max-h`: com `max-h` a área de rolagem não rola. Regra: PADRAO-ALVO, A6.
- **Arquivos:** `src/pages/Inbox.tsx`
- **Aceite:** `grep -c "min-h-0" src/pages/Inbox.tsx` devolve 4 (hoje 0). Em 1366 x 768 e 1920 x 1080, na tela `/inbox` com uma conversa aberta, o campo de resposta e o botão Enviar aparecem sem rolar a página, e a lista rola dentro do cartão. Em 375 x 812 o cartão da conversa cabe inteiro na tela.
- **Impacto:** A · **Esforço:** P · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E004 — Desfazer cortes e sobreposição do Discador

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** Em 375 x 812 o botão Ligar (728 a 792 px) fica atrás da barra inferior (a partir de 757 px), a bolha de voz de 64 px cobre o botão de apagar favorito e "Fila Comercial" mostra 77 de 95 px.
- **Usuário percebe:** No celular o botão Ligar fica livre, os nomes aparecem inteiros e nada tampa os favoritos.
- **Evidência:** `src/pages/PhoneDialer.tsx:387`, `src/pages/PhoneDialer.tsx:389`, `src/pages/PhoneDialer.tsx:302`, `src/components/dialer/phone/PhoneQuickAccess.tsx:82`, `src/components/dialer/phone/PhoneQuickAccess.tsx:111`, `src/components/dialer/phone/PhoneQuickAccess.tsx:325`, `src/components/dialer/phone/PhoneFrame.tsx:21`, `src/components/dialer/phone/PhoneDialpad.tsx:49` (1 bolha, 1 botão coberto e 1 lista com cortes)
- **Mudança:** `PhoneDialer.tsx:387` `bottom-6 right-6` → `bottom-[4.5rem] right-1 md:hidden`; `:389` `size={64}` → `size={44}`. Em `PhoneQuickAccess.tsx`: `:82` `pr-1` → `pr-1 max-md:pr-6`; `:111` `items-center justify-between gap-3` → `flex-col items-start gap-0 sm:flex-row sm:items-center sm:justify-between sm:gap-3`; `:325` `<ScrollArea className="min-h-0 flex-1 pr-2">` → `<div className="min-h-0 flex-1 overflow-y-auto pr-2">` e fechar com `</div>` na `:346`; por último, apagar o import de `ScrollArea` na `:4`, que fica sem uso e reprova o type-check. `PhoneFrame.tsx:21` `min-h-[620px]` → `min-h-0 md:min-h-[620px]`. Em `PhoneDialpad.tsx`: `:31` `text-3xl` e `sm:text-4xl` → só `text-2xl`; teclas da `:49` `h-16` → `h-14`; botão Ligar da `:83` `h-16 w-16` → `h-14 w-14`. Regras: PADRAO-ALVO, A3 e A8 (teclado e Ligar em 56 px).
- **Arquivos:** `src/pages/PhoneDialer.tsx`, `src/components/dialer/phone/PhoneQuickAccess.tsx`, `src/components/dialer/phone/PhoneFrame.tsx`, `src/components/dialer/phone/PhoneDialpad.tsx`
- **Aceite:** `grep -c "bottom-6 right-6" src/pages/PhoneDialer.tsx` devolve 0 (hoje 1). Em 375 x 812, na tela `/`, o botão Ligar aparece inteiro acima da barra inferior, a bolha de voz não toca a estrela nem o botão de apagar dos favoritos, e "Fila Comercial" aparece inteiro. Em 768, 1366 e 1920 px a bolha não aparece e "Assistente de voz" segue no topo.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E005 — Fazer os controles da chamada ativa caberem no celular

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** A barra da chamada põe os dados do cliente e 6 botões numa única linha sem quebra: em 375 px sobram 327 px para um conteúdo estimado em mais de 600 px.
- **Usuário percebe:** No celular, silenciar, pôr em espera e encerrar ficam sempre ao alcance do dedo.
- **Evidência:** `src/components/calls/ActiveCallBar.tsx:222`, `src/components/calls/ActiveCallBar.tsx:234`, `src/components/calls/ActiveCallBar.tsx:236`, `src/components/calls/ActiveCallBar.tsx:291`, `src/components/calls/ActiveCallBar.tsx:293`, `src/components/calls/ActiveCallBar.tsx:320`, `src/components/calls/ActiveCallBar.tsx:322`, `src/components/calls/ActiveCallBar.tsx:353` (6 botões e 2 divisores) **NÃO VERIFICADO VISUALMENTE.**
- **Mudança:** Em `src/components/calls/ActiveCallBar.tsx`: `:222` `px-6` → `px-4 md:px-6`; `:234` → `flex flex-wrap items-center justify-between gap-3`; `:236` acrescentar `min-w-0`; `:291` → `flex flex-wrap items-center gap-2 max-md:w-full`. Nos botões Transcrição (`:293`) e IA (`:307`), envolver só o texto em `<span className="max-md:sr-only">` e acrescentar `max-md:h-11 max-md:w-11 max-md:p-0`. Divisores `:320` e `:351`: acrescentar `max-md:hidden`. Microfone (`:322`), espera (`:331`) e voz (`:340`): acrescentar `max-md:h-11 max-md:w-11`. Encerrar (`:353`): `gap-2` → `gap-2 max-md:h-11 max-md:flex-1`. A ordem dos botões não muda e não há menu novo. Regra: PADRAO-ALVO, A8 (toque de 44 px no celular).
- **Arquivos:** `src/components/calls/ActiveCallBar.tsx`
- **Aceite:** `grep -c "flex-wrap" src/components/calls/ActiveCallBar.tsx` devolve 2 (hoje 0). Com uma chamada ativa, em 375 px, os 6 botões aparecem inteiros e "Encerrar" ocupa o resto da linha; em 768 e 1366 px nenhum botão passa da borda direita.
- **Impacto:** A · **Esforço:** P · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E006 — Impedir que a análise ao vivo cubra a tela do celular

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** O painel de análise ao vivo tem 420 px fixos (320 px recolhido) numa tela de 375 px e fica a 16 px do rodapé, por cima da barra inferior de cerca de 55 px.
- **Usuário percebe:** Durante a chamada, a análise cabe na tela do celular e a navegação continua livre.
- **Evidência:** `src/components/ai/LiveCallAnalysis.tsx:73`, `src/components/ai/LiveCallAnalysis.tsx:74`, `src/components/ai/LiveCallAnalysis.tsx:101`, `src/components/ai/LiveCallAnalysis.tsx:106`, `src/components/layout/MobileBottomNav.tsx:19` (1 painel flutuante) **NÃO VERIFICADO VISUALMENTE.**
- **Mudança:** Em `src/components/ai/LiveCallAnalysis.tsx`: `:73` `fixed bottom-4 right-4 z-50` → `fixed bottom-20 right-4 z-50 md:bottom-4`; `:74` `w-[420px]` → `w-[calc(100vw-2rem)] md:w-[420px]` e `w-[320px]` → `w-[calc(100vw-2rem)] md:w-[320px]`; botões das `:101` e `:106` `h-7 w-7` → `h-8 w-8 max-md:h-11 max-md:w-11`. O modo embutido (`inline`) não muda. Regra: PADRAO-ALVO, A8 (28 px sai; 32 px no computador e 44 px no toque).
- **Arquivos:** `src/components/ai/LiveCallAnalysis.tsx`
- **Aceite:** `grep -c "fixed bottom-4 right-4" src/components/ai/LiveCallAnalysis.tsx` devolve 0 (hoje 1). Em 375 px, com chamada ativa e a análise aberta pelo botão IA, o painel fica com 16 px de margem dos dois lados e a barra inferior aparece inteira. Em 1366 px ele continua com 420 px no canto.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E007 — Tirar o aviso do supervisor de cima da barra e dos números no celular

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** O aviso do supervisor fica a 16 px do rodapé, na mesma camada da barra inferior de cerca de 55 px, e cobre a barra e os números em 375 px.
- **Usuário percebe:** A mensagem do supervisor aparece logo acima da navegação, sem tampar nada importante.
- **Evidência:** `src/components/agent/WhisperNotification.tsx:188`, `src/components/agent/WhisperNotification.tsx:189`, `src/components/layout/MobileBottomNav.tsx:19`, `src/pages/Index.tsx:183` (1 aviso flutuante)
- **Mudança:** Em `src/components/agent/WhisperNotification.tsx`: `:188` `fixed bottom-4 right-4 z-50 animate-fade-in` → `fixed inset-x-4 bottom-20 z-50 animate-fade-in md:inset-x-auto md:bottom-4 md:right-4`; `:189` `w-80` → `w-full md:w-80`. O `bottom-20` (80 px) deixa a barra inferior livre com 24 px de folga. Texto, botões e comportamento do aviso não mudam. Regra: PADRAO-ALVO, A7 (painel flutuante não cobre a navegação).
- **Arquivos:** `src/components/agent/WhisperNotification.tsx`
- **Aceite:** `grep -c "fixed bottom-4 right-4" src/components/agent/WhisperNotification.tsx` devolve 0 (hoje 1). Em 375 px, na tela `/dashboard` com um aviso aberto, a barra inferior aparece inteira e o aviso tem 16 px de margem dos dois lados. Em 1366 px ele continua no canto inferior direito com 320 px.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E008 — Tirar o selo "Instável" de cima do botão Voltar no celular

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** Em 375 px o selo de rede, com texto de 10 px piscando, cobre o botão Voltar na barra do topo.
- **Usuário percebe:** O botão Voltar fica visível e fácil de tocar, e o aviso de rede fica discreto.
- **Evidência:** `src/components/network/NetworkStatusIndicator.tsx:44`, `src/components/network/NetworkStatusIndicator.tsx:45`, `src/components/network/NetworkStatusIndicator.tsx:46`, `src/components/network/NetworkStatusIndicator.tsx:51`, `src/components/layout/AppLayout.tsx:63`, `src/components/layout/AppLayout.tsx:91` (1 selo, em todas as telas internas)
- **Mudança:** Em `src/components/network/NetworkStatusIndicator.tsx`: `:44` `gap-1.5 px-2.5 py-1 text-[10px] uppercase font-bold tracking-wider` → `shrink-0 gap-1.5 px-1.5 py-1 text-xs font-medium md:px-2.5`; `:45` e `:46`: apagar as duas linhas (piscar e sombras com cor fixa); a cor do selo já vem da variante. `:51` `{getLabel()}` → `<span className="max-md:sr-only">{getLabel()}</span>`: no celular fica só o ícone, e o leitor de tela continua lendo o estado. `src/components/layout/AppLayout.tsx` não muda. Regra: PADRAO-ALVO, A3 (nada abaixo de 12 px) e B1 (cor só por token).
- **Arquivos:** `src/components/network/NetworkStatusIndicator.tsx`
- **Aceite:** `grep -c "rgba(" src/components/network/NetworkStatusIndicator.tsx` devolve 0 (hoje 2). Em 375 px com rede instável, em `/contacts`, o botão Voltar aparece inteiro e recebe toque, e o selo mostra só o ícone, sem piscar. Em 1366 px o texto do selo continua visível.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E009 — Devolver o respiro entre blocos nas 25 páginas do NeonPageLayout

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** Nas 25 páginas que usam o NeonPageLayout o espaço entre o cabeçalho e os blocos é de 0 px (16 ou 24 px só onde há margem própria), porque a regra de espaço está no elemento errado.
- **Usuário percebe:** As telas respiram: cada bloco fica separado do outro com a mesma distância.
- **Evidência:** `src/components/layout/NeonPageLayout.tsx:13`, `src/components/layout/NeonPageLayout.tsx:17`, `src/pages/Deals.tsx:126`, `src/pages/AgentAssist.tsx:46`, `src/pages/Knowledge.tsx:115`, `src/pages/SlaViolations.tsx:90`, `src/pages/admin/DataExport.tsx:42`, `src/pages/admin/DataExport.tsx:81` (25 páginas, 1 componente)
- **Mudança:** Em `src/components/layout/NeonPageLayout.tsx`, mover a classe: `:13` `space-y-6 relative` → `relative`; `:17` `<div className="relative">` → `<div className="relative space-y-6">`. Não deixar nas duas, senão o topo ganha 24 px. Depois, tirar a margem própria dos filhos diretos da página, que perde o efeito. Tirar `mb-4` ou `mb-6` em: `AgentAssist:46`, `BattleCards:171`, `FinancialImpact:97`, `Knowledge:115`, `MeetingSummaries:60` e `:79`, `SLAPolicies:67` e `:84`, `SlaViolations:90`, `:111` e `:164`, `admin/DataExport:42`. Tirar `mt-6` em `ExternalRecordingsImport:95` e `:103`, e `mt-4` em `SlaViolations:326` (todos em `src/pages/`). Em `admin/DataExport.tsx:81`, envolver o título "Histórico" e a lista em `<section className="space-y-3">` e tirar o `mb-3` do título. Regra: PADRAO-ALVO, A5 (24 px entre seções, 12 px entre título e conteúdo).
- **Arquivos:** `src/components/layout/NeonPageLayout.tsx`, `src/pages/AgentAssist.tsx`, `src/pages/BattleCards.tsx`, `src/pages/ExternalRecordingsImport.tsx`, `src/pages/FinancialImpact.tsx`, `src/pages/Knowledge.tsx`, `src/pages/MeetingSummaries.tsx`, `src/pages/SLAPolicies.tsx`, `src/pages/SlaViolations.tsx`, `src/pages/admin/DataExport.tsx`
- **Aceite:** `grep -c "relative space-y-6" src/components/layout/NeonPageLayout.tsx` devolve 1 (hoje 0). Em 1366 px, em `/deals`, `/knowledge` e `/skills`, há 24 px entre o cabeçalho e o primeiro bloco e entre os blocos seguintes.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E010 — Fazer o cabeçalho das telas quebrar em duas linhas no celular

- **Onda:** 1 Quebras de design
- **Tipo:** Padronização
- **Problema:** Em 36 páginas o título e os botões dividem uma linha que não quebra: em 375 px os botões chegam a 509 px em Contatos, 486 px em Linhas VoIP e 433 px em Oportunidades.
- **Usuário percebe:** No celular, o título fica em cima e os botões logo abaixo, todos visíveis.
- **Evidência:** `src/pages/Contacts.tsx:210`, `src/pages/admin/VoipTrunksAdmin.tsx:75`, `src/pages/Deals.tsx:87`, `src/pages/Accounts.tsx:46`, `src/pages/Permissions.tsx:169`, `src/pages/VoiceSecurity.tsx:37`, `src/pages/AuditLogs.tsx:126`, `src/components/layout/NeonPageHeader.tsx:15` (36 páginas)
- **Mudança:** Receita única, para as 36 páginas de `arquivos`: trocar o bloco `<div className="flex items-center justify-between">` (ou `items-start`) que contém o `<h1>` por `<NeonPageHeader title description icon actions />`, de `src/components/layout/NeonPageHeader.tsx`, que já quebra em duas linhas (`:15`). Texto do `<h1>` → `title`, sem o ícone; o `<p>` abaixo → `description`; ícone do título → `icon`, com `h-5 w-5`; tudo que está à direita, na mesma ordem → `actions` (botões, selos e janelas com o próprio botão de abrir). Sem nada à direita (`AIAssistant.tsx:15`), não passar `actions`. Nenhum texto ou ação muda. Para achar os blocos: `grep -rnE -A4 "flex items-(center|start) justify-between" src/pages`, só os que têm `<h1`. Fazer em 3 commits de 12 páginas. Regra: PADRAO-ALVO, A9 (cabeçalho sempre `NeonPageHeader`).
- **Arquivos:** `src/pages/AIAssistant.tsx`, `src/pages/Accounts.tsx`, `src/pages/AlertHistory.tsx`, `src/pages/AuditLogs.tsx`, `src/pages/BlockedAccessLogs.tsx`, `src/pages/Cadences.tsx`, `src/pages/CallFlowDesigner.tsx`, `src/pages/ContactInsights.tsx`, `src/pages/Contacts.tsx`, `src/pages/Deals.tsx`, `src/pages/HoldAlertSettings.tsx`, `src/pages/HoldMetrics.tsx`, `src/pages/IPWhitelist.tsx`, `src/pages/LDAPSync.tsx`, `src/pages/MultiDeviceRing.tsx`, `src/pages/NotificationCenter.tsx`, `src/pages/NumberPorting.tsx`, `src/pages/ObservabilityDashboard.tsx`, `src/pages/Permissions.tsx`, `src/pages/QRProvisioning.tsx`, `src/pages/QueueMetricsAlertSettings.tsx`, `src/pages/RateLimitDashboard.tsx`, `src/pages/Recordings.tsx`, `src/pages/Roles.tsx`, `src/pages/SecurityDashboard.tsx`, `src/pages/SecurityMonitoring.tsx`, `src/pages/SecurityReport.tsx`, `src/pages/Trackers.tsx`, `src/pages/TwoFactorAuth.tsx`, `src/pages/VideoConference.tsx`, `src/pages/VirtualFax.tsx`, `src/pages/VoiceSecurity.tsx`, `src/pages/Voicemail.tsx`, `src/pages/admin/DatabaseHealth.tsx`, `src/pages/admin/SecurityAuditDashboard.tsx`, `src/pages/admin/VoipTrunksAdmin.tsx`
- **Aceite:** `grep -L "<NeonPageHeader" src/pages/{AIAssistant,Accounts,AlertHistory,AuditLogs,BlockedAccessLogs,Cadences,CallFlowDesigner,ContactInsights,Contacts,Deals,HoldAlertSettings,HoldMetrics,IPWhitelist,LDAPSync,MultiDeviceRing,NotificationCenter,NumberPorting,ObservabilityDashboard,Permissions,QRProvisioning,QueueMetricsAlertSettings,RateLimitDashboard,Recordings,Roles,SecurityDashboard,SecurityMonitoring,SecurityReport,Trackers,TwoFactorAuth,VideoConference,VirtualFax,VoiceSecurity,Voicemail,admin/DatabaseHealth,admin/SecurityAuditDashboard,admin/VoipTrunksAdmin}.tsx` não lista nenhum arquivo (hoje lista os 36). Em 375 px, em `/contacts`, `/admin/voip-trunks` e `/deals`, todos os botões do topo aparecem inteiros, abaixo do título.
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E011 — Fazer as abas rolarem de lado em vez de vazar

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** Em 375 px as barras de abas passam da tela: 876 px em Observabilidade, 597 px na Escala e 418 px em Contatos, sem rolagem para chegar às últimas abas.
- **Usuário percebe:** No celular a pessoa desliza as abas com o dedo e chega a todas elas.
- **Evidência:** `src/components/ui/tabs.tsx:15`, `src/components/ui/tabs.tsx:30`, `src/pages/Compliance.tsx:30`, `src/pages/OutboundCompliance.tsx:40`, `src/pages/admin/ExtensionsAdmin.tsx:86`, `src/components/callbacks/ScheduledCallbacksList.tsx:196`, `src/components/admin/extensions/ExtensionDetailsDrawer.tsx:65`, `src/components/contacts/ContactDetailSheet.tsx:101` (1 componente e 6 usos em grade)
- **Mudança:** `src/components/ui/tabs.tsx:15` `inline-flex h-10 items-center justify-center` → `inline-flex h-10 max-w-full items-center justify-start overflow-x-auto scrollbar-thin`; `:30` acrescentar `shrink-0` ao começo da classe da aba. As barras em grade de várias linhas seriam cortadas pela altura de 40 px, então mudam junto: `Compliance.tsx:30` → `flex w-full lg:inline-grid lg:w-auto lg:grid-cols-7`; `OutboundCompliance.tsx:40` → `flex w-full lg:inline-grid lg:w-auto lg:grid-cols-4`; `ExtensionsAdmin.tsx:86` `grid grid-cols-2 md:grid-cols-4 w-full md:w-auto` → `flex w-full md:grid md:w-auto md:grid-cols-4`; `ScheduledCallbacksList.tsx:196` e `ContactDetailSheet.tsx:101` → `flex w-full md:grid md:grid-cols-4`; `ExtensionDetailsDrawer.tsx:65` → `flex w-full md:grid md:grid-cols-5`. Outras classes dessas linhas ficam. Regra: PADRAO-ALVO, A6.
- **Arquivos:** `src/components/ui/tabs.tsx`, `src/pages/Compliance.tsx`, `src/pages/OutboundCompliance.tsx`, `src/pages/admin/ExtensionsAdmin.tsx`, `src/components/callbacks/ScheduledCallbacksList.tsx`, `src/components/admin/extensions/ExtensionDetailsDrawer.tsx`, `src/components/contacts/ContactDetailSheet.tsx`
- **Aceite:** `grep -c "overflow-x-auto" src/components/ui/tabs.tsx` devolve 1 (hoje 0). Em 375 px, em `/observability`, `/scheduling`, `/contacts` e `/compliance`, a barra de abas termina dentro da tela e desliza até a última aba. Em 1366 px, `/compliance` mostra as 7 abas inteiras em uma linha.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E012 — Tirar o recuo duplo das páginas que somam p-6 ao container

- **Onda:** 1 Quebras de design
- **Tipo:** Padronização
- **Problema:** Em 35 páginas o recuo da página soma com o do layout: em 375 px o conteúdo começa em 56 px em vez de 32 px, e sobram 263 px de largura útil.
- **Usuário percebe:** As telas ganham largura e começam todas no mesmo ponto, sem salto ao trocar de página.
- **Evidência:** `src/components/layout/AppLayout.tsx:105`, `src/pages/AuditLogs.tsx:125`, `src/pages/Voicemail.tsx:85`, `src/pages/Compliance.tsx:16`, `src/pages/BlfBoard.tsx:19`, `src/pages/ExecutiveDashboard.tsx:46`, `src/pages/admin/SecurityAlerts.tsx:157`, `src/pages/admin/ExtensionsAdmin.tsx:48` (35 páginas, 37 linhas)
- **Mudança:** Receita única: na primeira `<div>` da página, apagar `container mx-auto`, `p-4`, `p-6`, `py-6` e `md:p-6`, e manter o resto. Exemplos: `container mx-auto p-6 space-y-6` → `space-y-6`; `space-y-6 p-4 md:p-6` → `space-y-6`; em `admin/SecurityAlerts.tsx:157` sobra `space-y-6 max-w-6xl`; em `admin/ExtensionsAdmin.tsx:48` sobra `space-y-6 pb-24 relative overflow-hidden`. `ExecutiveDashboard.tsx` tem três linhas (`:46`, `:54` e `:66`): na `:46` sobra `flex items-center justify-center min-h-[400px]`; na `:54` sobra uma `<div>` sem classe. O recuo passa a vir só de `src/components/layout/AppLayout.tsx:105`. Para achar as linhas, usar o comando do aceite com `-n` no lugar de `-l`. Não mexer em páginas públicas (Landing, Login, Onboarding, Status). Regra: PADRAO-ALVO, A5 e A6.
- **Arquivos:** `src/pages/Alerts.tsx`, `src/pages/AuditLogs.tsx`, `src/pages/BlfBoard.tsx`, `src/pages/CallFlowDesigner.tsx`, `src/pages/CallPark.tsx`, `src/pages/Coaching.tsx`, `src/pages/Compliance.tsx`, `src/pages/ConcurrencyConflicts.tsx`, `src/pages/ExecutiveDashboard.tsx`, `src/pages/GeoBlocking.tsx`, `src/pages/HoldAlerts.tsx`, `src/pages/HoldMetrics.tsx`, `src/pages/HotDesking.tsx`, `src/pages/IPWhitelist.tsx`, `src/pages/NumberPorting.tsx`, `src/pages/OutboundCompliance.tsx`, `src/pages/PasswordResetApproval.tsx`, `src/pages/PredictiveDialer.tsx`, `src/pages/Recordings.tsx`, `src/pages/Scorecards.tsx`, `src/pages/TollFreeNumbers.tsx`, `src/pages/TopicDetection.tsx`, `src/pages/TranslationCenter.tsx`, `src/pages/VideoConference.tsx`, `src/pages/VirtualFax.tsx`, `src/pages/VoiceSecurity.tsx`, `src/pages/Voicemail.tsx`, `src/pages/admin/ClientErrors.tsx`, `src/pages/admin/DatabaseHealth.tsx`, `src/pages/admin/ExtensionsAdmin.tsx`, `src/pages/admin/SecurityAlerts.tsx`, `src/pages/admin/SecurityAuditDashboard.tsx`, `src/pages/admin/SloDashboard.tsx`, `src/pages/admin/VoiceQuality.tsx`, `src/pages/admin/WebhookHealth.tsx`
- **Aceite:** `grep -rlE "^ {4,6}<div className=.(container mx-auto )?(space-y-6 )?py?-[46][ \"]" src/pages` não lista nenhum arquivo (hoje lista 35). Em 375 px, em `/voicemail` e `/compliance`, o conteúdo começa em 32 px, igual a `/contacts`.
- **Impacto:** M · **Esforço:** G · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E013 — Limitar a altura e a margem dos modais no celular e no notebook

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** Em 375 px os modais ocupam 375 px e encostam nas duas bordas; "Nova regra" ocupa 802 dos 812 px de altura, sem rolagem.
- **Usuário percebe:** As janelas têm margem em volta e rolam por dentro, então o botão de salvar fica sempre alcançável.
- **Evidência:** `src/components/ui/dialog.tsx:39`, `src/components/ui/alert-dialog.tsx:37`, `src/pages/RoutingRules.tsx:109`, `src/components/renewals/RenewalDialog.tsx:163`, `src/components/contacts/CreateContactDialog.tsx:103`, `src/components/dialer/CreateCampaignDialog.tsx:105`, `src/pages/SLAPolicies.tsx:158` (2 componentes; 54 de 65 modais sem altura máxima)
- **Mudança:** Só nos dois componentes base: `src/components/ui/dialog.tsx:39` e `src/components/ui/alert-dialog.tsx:37`, trocar `grid w-full max-w-lg` por `grid max-h-[85vh] w-[calc(100vw-2rem)] max-w-lg overflow-y-auto`. No fim da classe, `sm:rounded-xl` (dialog) e `sm:rounded-lg` (alert-dialog) → `rounded-lg`, porque agora há margem em volta também no celular. Nenhum uso precisa mudar: quem define `max-w-*`, `max-h-*` ou `overflow-*` próprios continua valendo. Regra: PADRAO-ALVO, A7 (raio 12 px) e A9 (altura máxima 85vh com rolagem interna).
- **Arquivos:** `src/components/ui/dialog.tsx`, `src/components/ui/alert-dialog.tsx`
- **Aceite:** `grep -L "max-h-" src/components/ui/dialog.tsx src/components/ui/alert-dialog.tsx` não lista nenhum arquivo (hoje lista os 2). Em 375 x 812, "Nova regra" em `/routing-rules` abre com 16 px de margem de cada lado, no máximo 690 px de altura, e rola até o botão de salvar.
- **Impacto:** A · **Esforço:** P · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E014 — Refazer o calendário para a versão instalada, em português

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** O calendário usa nomes de estilo da versão 8, mas a instalada é a 9: 16 chaves são ignoradas, e o dia escolhido, as setas e os dias da semana ficam sem estilo; 4 dos 5 usos abrem em inglês.
- **Usuário percebe:** O calendário aparece arrumado, em português, com o dia escolhido bem marcado.
- **Evidência:** `src/components/ui/calendar.tsx:18`, `src/components/ui/calendar.tsx:21`, `src/components/ui/calendar.tsx:29`, `src/components/ui/calendar.tsx:34`, `package.json:71`, `src/pages/AlertHistory.tsx:100`, `src/pages/CallHistory.tsx:151`, `src/components/hold-alerts/HoldAlertsFilters.tsx:48` (1 componente, 5 usos)
- **Mudança:** Em `src/components/ui/calendar.tsx`: importar `ptBR` de `react-day-picker/locale`, usar `locale = ptBR` na `:10` e repassar ao `DayPicker`. Chaves das `:16-41` → `months` `relative flex flex-col gap-4 sm:flex-row`; `month` `space-y-4`; `month_caption` `flex h-8 items-center justify-center`; `nav` `absolute inset-x-0 top-0 flex justify-between`; `button_previous` e `button_next` botão `outline` `h-8 w-8 p-0`; `month_grid` `w-full`; `weekdays` `flex`; `weekday` `w-9 text-xs font-normal text-muted-foreground`; `week` `mt-2 flex w-full`; `day` `h-9 w-9 p-0 text-center`; `day_button` botão `ghost` `h-9 w-9 p-0 font-normal`; `selected` `[&>button]:bg-primary [&>button]:text-primary-foreground`; `range_middle` `[&>button]:!bg-accent [&>button]:!text-accent-foreground`; `today` `[&>button]:border [&>button]:border-primary`; `outside` e `disabled` `opacity-50`; `hidden` `invisible`. Em `AlertHistory.tsx:100`, tirar `locale={ptBR}` do calendário. Regra: PADRAO-ALVO, A8.
- **Arquivos:** `src/components/ui/calendar.tsx`, `src/pages/AlertHistory.tsx`
- **Aceite:** `grep -cE -e nav_button -e head_cell -e day_selected src/components/ui/calendar.tsx` devolve 0 (hoje 5) e `grep -c ptBR src/components/ui/calendar.tsx` devolve 2 (hoje 0). Em 1366 px, em `/alert-history` e `/call-history` (período personalizado), o mês e os dias da semana estão em português, as setas ficam nos dois cantos do topo e o dia escolhido tem fundo na cor principal.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E015 — Desfazer a sobreposição das colunas do quadro de Oportunidades

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** Em 1366 px as 6 colunas do quadro têm 220 px de largura mínima e só 161 px de espaço cada uma: cada coluna cobre 43 px da seguinte.
- **Usuário percebe:** As colunas do quadro ficam lado a lado e a pessoa desliza para ver as últimas.
- **Evidência:** `src/pages/Deals.tsx:126`, `src/pages/Deals.tsx:128`, `src/hooks/useDeals.ts:32` (6 colunas)
- **Mudança:** Em `src/pages/Deals.tsx`: `:126` `grid gap-4 md:grid-cols-3 lg:grid-cols-6 overflow-x-auto` → `grid grid-cols-1 gap-4 overflow-x-auto pb-2 md:grid-cols-[repeat(6,minmax(220px,1fr))]`; `:128` `min-w-[220px]` → `min-w-0`. A largura mínima passa para a grade, e o quadro rola de lado dentro da própria área. No celular as etapas continuam empilhadas. Ordem e nome das etapas não mudam. Regra: PADRAO-ALVO, A5 (16 px entre cartões).
- **Arquivos:** `src/pages/Deals.tsx`
- **Aceite:** `grep -c "min-w-\[220px\]" src/pages/Deals.tsx` devolve 0 (hoje 1). Em 1366 px, em `/deals`, as colunas têm 220 px ou mais, 16 px entre elas e nenhuma sobreposição; o quadro desliza até "Perdida". Em 375 px as 6 etapas ficam uma abaixo da outra.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E016 — Recolocar "Remover" dentro do cartão do turno na Escala

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** Em 1366 px o botão "Remover" termina em 470 px e o cartão do turno em 429 px: ele passa 41 px e cai sobre o "Editar" do dia seguinte.
- **Usuário percebe:** Cada turno mostra os próprios botões, sem risco de clicar no turno do dia ao lado.
- **Evidência:** `src/pages/Scheduling.tsx:168`, `src/pages/Scheduling.tsx:184`, `src/pages/Scheduling.tsx:185`, `src/pages/Scheduling.tsx:186`, `src/pages/Scheduling.tsx:188`, `src/components/ui/button.tsx:45` (2 botões por turno da grade)
- **Mudança:** Em `src/pages/Scheduling.tsx`: `:184` `flex gap-1` → `flex justify-end gap-1`; `:185-187` → botão só com o ícone `Pencil` (`h-4 w-4`), `variant="ghost" size="icon-sm"`, com `aria-label` e `title` iguais a "Editar turno de {s.agent_name}"; `:188` → botão só com o ícone `Trash2` (`h-4 w-4`, importar de `lucide-react`), `variant="ghost" size="icon-sm" className="text-destructive"`, com `aria-label` e `title` iguais a "Remover turno de {s.agent_name}". As ações dos cliques não mudam. O tamanho `icon-sm` (32 px) já existe em `src/components/ui/button.tsx:45`: dois botões e o espaço somam 68 px e cabem no menor cartão, de 97 px. Regra: PADRAO-ALVO, A8 (24 e 28 px saem).
- **Arquivos:** `src/pages/Scheduling.tsx`
- **Aceite:** `grep -c "icon-sm" src/pages/Scheduling.tsx` devolve 2 (hoje 0). Em 375, 1366 e 1920 px, na Grade Semanal de `/scheduling`, os ícones de editar e remover ficam dentro do próprio cartão do turno, e o nome da ação aparece ao parar o mouse em cima.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E017 — Tirar o conteúdo de Suporte de dentro das abas e tornar as 7 abas legíveis

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** Em 375 px, 5 das 7 abas de Configurações têm texto maior que a própria caixa, e o conteúdo de Suporte está dentro da barra de abas, que tem 40 px de altura.
- **Usuário percebe:** As 7 abas ficam legíveis no celular e a aba Suporte abre como as outras.
- **Evidência:** `src/pages/Settings.tsx:183`, `src/pages/Settings.tsx:184`, `src/pages/Settings.tsx:189`, `src/pages/Settings.tsx:226`, `src/pages/Settings.tsx:251`, `src/pages/Settings.tsx:253` (7 abas e 1 bloco fora do lugar)
- **Mudança:** Em `src/pages/Settings.tsx`: recortar o bloco `<TabsContent value="support">` inteiro (`:189-226`) e colar logo depois de `</TabsList>` (`:251`), antes do conteúdo de Perfil (`:253`), sem mudar nada dentro dele. Na `:183` `grid w-full max-w-4xl grid-cols-7` → `flex w-full max-w-4xl md:grid md:grid-cols-7`. No celular as abas passam a deslizar de lado, com a regra que a E011 põe no componente base. A ordem das abas não muda. Regra: PADRAO-ALVO, A6.
- **Arquivos:** `src/pages/Settings.tsx`
- **Aceite:** `grep -c "max-w-4xl grid-cols-7" src/pages/Settings.tsx` devolve 0 (hoje 1). Em 375 px, em `/settings`, cada aba mostra o texto inteiro e a barra desliza até a última; ao tocar em Suporte, o conteúdo aparece abaixo da barra. Em 1366 px as 7 abas ficam em uma linha.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** E011
- **Status:** [ ]

### E018 — Fazer a lista de Alertas de Segurança aparecer

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** A lista de Alertas de Segurança tem 0 px de altura em 375 e 1366 px, então nenhum dos 12 alertas do período aparece.
- **Usuário percebe:** A tela mostra os alertas de segurança, e basta clicar em um para ver os detalhes.
- **Evidência:** `src/components/security-alerts/VirtualTimeline.tsx:105`, `src/components/security-alerts/VirtualTimeline.tsx:106` (1 lista)
- **Mudança:** Em `src/components/security-alerts/VirtualTimeline.tsx:106`: `contain: "strict"` → `contain: "content"`. O valor atual manda ignorar o tamanho do conteúdo e, como a caixa só tem altura máxima (`:105`, `max-h-[70vh]`), ela fica com altura zero. Com `content`, a caixa cresce até 70% da tela e rola por dentro: conferido no navegador, com 14 linhas montadas. A `:105` não muda. Regra: PADRAO-ALVO, A10 (a lista mostra os dados quando há dados).
- **Arquivos:** `src/components/security-alerts/VirtualTimeline.tsx`
- **Aceite:** `grep -c "strict" src/components/security-alerts/VirtualTimeline.tsx` devolve 0 (hoje 1). Em 375 e 1366 px, em `/admin/security-alerts` com 12 alertas no período, a lista aparece com pelo menos 5 alertas visíveis e rola por dentro; clicar em um abre os detalhes.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E019 — Mostrar a mensagem inteira no Histórico de Alertas

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** A mensagem do alerta é cortada na borda do cartão: a linha mede 536 px em 261 px no celular e 1721 px em 996 px no computador, com textos longos.
- **Usuário percebe:** A pessoa lê o alerta completo na própria lista, sem abrir nada.
- **Evidência:** `src/pages/AlertHistory.tsx:108`, `src/pages/AlertHistory.tsx:115`, `src/pages/AlertHistory.tsx:116`, `src/pages/AlertHistory.tsx:117` (1 lista)
- **Mudança:** Em `src/pages/AlertHistory.tsx`: `:108` `h-[400px]` → `h-[400px] [&>[data-radix-scroll-area-viewport]>div]:!block`, que devolve a largura certa às linhas; `:116` `flex items-center gap-2 mb-1` → `flex flex-wrap items-center gap-2 mb-1`, e no título `font-medium truncate` → `min-w-0 break-words font-medium`; `:117` `text-sm text-muted-foreground truncate` → `text-sm text-muted-foreground break-words`. A lista continua com 400 px e rolagem própria. Regra: PADRAO-ALVO, A3 (corpo em 14 px).
- **Arquivos:** `src/pages/AlertHistory.tsx`
- **Aceite:** `grep -c "truncate" src/pages/AlertHistory.tsx` devolve 0 (hoje 2). Em 375 e 1366 px, em `/alert-history`, a mensagem de cada alerta aparece inteira, em quantas linhas precisar, e os selos ficam dentro do cartão.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E020 — Mostrar o nome de quem participa dos Grupos de Toque

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** O nome do participante tem 0 px em 375 px e 112 px em 1366 px, para textos de até 135 px; com nomes longos a página chega a 1006 px no celular.
- **Usuário percebe:** O nome de cada participante aparece inteiro, com os controles logo abaixo.
- **Evidência:** `src/components/ringgroups/RingGroupCard.tsx:161`, `src/components/ringgroups/RingGroupCard.tsx:171`, `src/components/ringgroups/RingGroupCard.tsx:191`, `src/components/ringgroups/RingGroupCard.tsx:97`, `src/components/ringgroups/RingGroupCard.tsx:132`, `src/pages/RingGroups.tsx:166` (todos os participantes de todos os grupos)
- **Mudança:** Em `src/components/ringgroups/RingGroupCard.tsx`: `:161` `min-w-0 flex-1 truncate text-sm` → `w-full truncate text-sm`, com `title` igual ao nome do agente, para o nome ocupar a primeira linha e os controles a segunda; `:171` `h-8 w-20` → `h-8 w-14`; `:191-223` trocar o fragmento `<>` que envolve os três botões por `<div className="ml-auto flex items-center gap-1">`. Nas `:97` (nome do grupo) e `:132` (destino sem resposta), acrescentar `title` com o texto completo. Em `src/pages/RingGroups.tsx:166`: `grid gap-4 md:grid-cols-2` → `grid grid-cols-1 gap-4 md:grid-cols-2`. Ordem e função dos controles não mudam. Regra: PADRAO-ALVO, A8 (controle de 32 px).
- **Arquivos:** `src/components/ringgroups/RingGroupCard.tsx`, `src/pages/RingGroups.tsx`
- **Aceite:** `grep -c "min-w-0 flex-1 truncate" src/components/ringgroups/RingGroupCard.tsx` devolve 0 (hoje 1). Em 375 e 1366 px, em `/ring-groups`, "1. Ana Paula Ferreira" aparece inteiro. Em 1366 px os controles cabem em uma linha abaixo do nome; em 375 px a página não rola de lado.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E021 — Fazer os valores em reais caberem no Impacto Financeiro

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** Cada valor tem 116 px úteis em 375 px e 130 px em 1366 px; "R$ 726,41" já usa quase tudo e um valor de milhões precisa de cerca de 185 px.
- **Usuário percebe:** Valores altos aparecem inteiros, sem escrever por cima do cartão vizinho.
- **Evidência:** `src/pages/FinancialImpact.tsx:97`, `src/pages/FinancialImpact.tsx:108`, `src/pages/FinancialImpact.tsx:113`, `src/pages/FinancialImpact.tsx:119` (6 indicadores)
- **Mudança:** Em `src/pages/FinancialImpact.tsx`: `:97` `grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3` → `grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3`; `:108` acrescentar `min-w-0` ao cartão; `:119` `text-2xl font-bold` → `text-2xl font-semibold tabular-nums`; `:113` `text-[11px]` → `text-xs`. Os 6 indicadores ficam em duas linhas de três no computador, na mesma ordem, com 307 px úteis em 1366 px e 277 px em 375 px. O valor continua exato, sem abreviar. Regra: PADRAO-ALVO, A3 (faixa compacta de números em `text-2xl font-semibold tabular-nums`; nada abaixo de 12 px).
- **Arquivos:** `src/pages/FinancialImpact.tsx`
- **Aceite:** `grep -c "lg:grid-cols-6" src/pages/FinancialImpact.tsx` devolve 0 (hoje 1). Em 375 e 1366 px, em `/financial-impact`, uma receita de R$ 1.234.567,89 aparece inteira, em uma linha, dentro do cartão.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E022 — Desenhar o ícone das conquistas e conter nomes longos no Ranking

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** A conquista escreve a palavra do ícone ("phone", "trophy") em 24 px no lugar do desenho, e com nomes longos o Ranking chega a 1086 px de largura em 375 px.
- **Usuário percebe:** Cada conquista mostra seu desenho e seu nome, e o pódio cabe na tela do celular.
- **Evidência:** `src/components/gamification/BadgeCard.tsx:29`, `src/components/gamification/BadgeCard.tsx:30`, `src/components/gamification/BadgeCard.tsx:26`, `src/components/gamification/BadgesShowcase.tsx:89`, `supabase/migrations/20251224023654_29935900-12bb-4c40-bb31-a061340c76eb.sql:74`, `src/components/ranking/AgentPodium.tsx:25`, `src/components/ranking/AgentPodium.tsx:32`, `src/components/ranking/AgentSummaryStats.tsx:17` (12 conquistas, 3 lugares do pódio e 4 números)
- **Mudança:** `BadgeCard.tsx:29`: trocar o texto por um ícone `h-6 w-6` do `lucide-react`, com o mapa phone → Phone, star → Star, award → Award, trophy → Trophy, crown → Crown, smile → Smile, clock → Clock, zap → Zap, medal → Medal; nome desconhecido → Award. `:30-34`: mostrar o nome sempre, `mt-1 w-full text-center text-xs line-clamp-2 break-words`; `:26` `opacity-40` → `opacity-60`. `BadgesShowcase.tsx:57` e `:89` `grid-cols-4 sm:grid-cols-6 md:grid-cols-8` → `grid-cols-3 sm:grid-cols-4 md:grid-cols-6`. `AgentPodium.tsx`: `:25` `gap-4` → `gap-2 sm:gap-4`; colunas `:27`, `:39` e `:51` acrescentar `min-w-0 max-w-32 flex-1`; nomes `:32`, `:44` e `:56` acrescentar `w-full break-words line-clamp-2`; degraus `:34`, `:46` e `:58` `w-24`, `w-28` e `w-20` → `w-full`. `AgentSummaryStats.tsx:17` → `grid grid-cols-2 gap-4 md:grid-cols-4 [&>*]:min-w-0`. Regra: PADRAO-ALVO, A3.
- **Arquivos:** `src/components/gamification/BadgeCard.tsx`, `src/components/gamification/BadgesShowcase.tsx`, `src/components/ranking/AgentPodium.tsx`, `src/components/ranking/AgentSummaryStats.tsx`
- **Aceite:** `grep -c "{badge.icon}" src/components/gamification/BadgeCard.tsx` devolve 0 (hoje 1). Em 375 e 1366 px, em `/gamification`, cada conquista mostra um desenho e o nome embaixo, sem palavras em inglês. Em 375 px, em `/ranking`, os três lugares do pódio cabem no cartão e a página não rola de lado.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E023 — Conter nomes longos nos Resumos de Reuniões e nos Battle Cards

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** Com nomes longos o item da lista de Resumos passa 228 px do cartão em 1366 px, e a página de Battle Cards chega a 23.652 px de altura.
- **Usuário percebe:** As listas ficam curtas e alinhadas, com a data e os avisos sempre visíveis.
- **Evidência:** `src/pages/MeetingSummaries.tsx:100`, `src/pages/MeetingSummaries.tsx:141`, `src/pages/MeetingSummaries.tsx:142`, `src/pages/MeetingSummaries.tsx:143`, `src/pages/BattleCards.tsx:206`, `src/pages/BattleCards.tsx:212`, `src/pages/BattleCards.tsx:214`, `src/pages/BattleCards.tsx:218` (2 telas)
- **Mudança:** Em `src/pages/MeetingSummaries.tsx`: `:100` acrescentar `[&>[data-radix-scroll-area-viewport]>div]:!block`; `:141` `text-[10px]` → `gap-2 text-xs`; `:142` `<span>` → `<span className="min-w-0 truncate">`; `:143` `<span>` → `<span className="shrink-0">`. Em `src/pages/BattleCards.tsx`: `:206` `font-bold text-lg` → `min-w-0 break-words line-clamp-2 text-base font-semibold`; `:212` acrescentar `line-clamp-2 break-words`; `:214` mostrar só as 6 primeiras palavras (`kws.slice(0, 6)`), cada selo com `max-w-full` e o texto em `<span className="truncate">`, e, se houver mais, um selo `variant="outline"` com "+N" (N = quantas faltam); `:218` "talking points" → "pontos a destacar". Regra: PADRAO-ALVO, A3 (título de card em `text-base font-semibold`; nada abaixo de 12 px).
- **Arquivos:** `src/pages/MeetingSummaries.tsx`, `src/pages/BattleCards.tsx`
- **Aceite:** `grep -c "talking points" src/pages/BattleCards.tsx` devolve 0 (hoje 1) e `grep -c "text-\[10px\]" src/pages/MeetingSummaries.tsx` devolve 2 (hoje 3). Com nomes longos, em 375 e 1366 px, cada item de `/meeting-summaries` termina dentro do cartão com a data visível, e em `/battle-cards` nenhum cartão mostra mais de 6 palavras e o selo "+N".
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E024 — Conter o histórico de trocas de turno e os índices da Saúde do Banco

- **Onda:** 1 Quebras de design
- **Tipo:** Correção
- **Problema:** Com textos longos, em 1366 px, o conteúdo chega a 1838 px nas Trocas de Turno e a 1666 px na Saúde do Banco, para uma área de 1110 px.
- **Usuário percebe:** As duas telas cabem na largura do monitor, mesmo com nomes e motivos compridos.
- **Evidência:** `src/pages/ShiftSwapSuggestions.tsx:60`, `src/pages/ShiftSwapSuggestions.tsx:93`, `src/pages/ShiftSwapSuggestions.tsx:104`, `src/pages/admin/database-health/IdleIndexesCard.tsx:35`, `src/pages/admin/database-health/IdleIndexesCard.tsx:43`, `src/pages/admin/database-health/DropAuditCard.tsx:30`, `src/pages/admin/database-health/DropAuditCard.tsx:38`, `src/pages/admin/database-health/BloatCard.tsx:29` (2 telas, 4 listas)
- **Mudança:** Em `src/pages/ShiftSwapSuggestions.tsx`: `:60` `grid gap-3` → `grid grid-cols-1 gap-3`; `:93` `grid gap-2` → `grid grid-cols-1 gap-2`; `:104` acrescentar `title={s.reason}`. Em `src/pages/admin/database-health/`: nas linhas `IdleIndexesCard.tsx:35`, `DropAuditCard.tsx:30` e `BloatCard.tsx:29`, `flex items-center justify-between` → `flex flex-wrap items-center justify-between gap-x-3 gap-y-2 [overflow-wrap:anywhere]` (tirar o `gap-3` antigo); no bloco da direita, `IdleIndexesCard.tsx:43` e `DropAuditCard.tsx:38`, `flex items-center gap-2 shrink-0` → `flex min-w-0 flex-wrap items-center gap-2`; nos nomes, `IdleIndexesCard.tsx:38` e `DropAuditCard.tsx:33`, tirar `truncate`; em `BloatCard.tsx:31` `<div>` → `<div className="min-w-0">`. Regra: PADRAO-ALVO, A6.
- **Arquivos:** `src/pages/ShiftSwapSuggestions.tsx`, `src/pages/admin/database-health/IdleIndexesCard.tsx`, `src/pages/admin/database-health/DropAuditCard.tsx`, `src/pages/admin/database-health/BloatCard.tsx`
- **Aceite:** `grep -L "flex-wrap" src/pages/admin/database-health/IdleIndexesCard.tsx src/pages/admin/database-health/DropAuditCard.tsx src/pages/admin/database-health/BloatCard.tsx` não lista nenhum arquivo (hoje lista os 3). Em 1366 px, com textos longos, `/shift-swap-suggestions` e `/admin/database-health` não rolam de lado, e o nome do índice aparece inteiro.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

## Onda 2 — Fundação (escala e tokens)

### E025 — Fixar os títulos base em 24, 16 e 14 px e criar text-label e text-metric

- **Onda:** 2 Fundação (escala e tokens)
- **Tipo:** Padronização
- **Problema:** Título sem tamanho próprio cresce com a tela: em 1366 px o h1 chega a 48 px, o h2 a 30 px e o h3 a 24 px, e isso atinge 32 títulos do sistema.
- **Usuário percebe:** Os títulos ficam do mesmo tamanho em todas as telas, e o que importa se destaca.
- **Evidência:** `src/index.css:334`, `src/index.css:337`, `src/index.css:338`, `src/index.css:339`, `src/lib/utils.ts:4`, `src/pages/LDAPSync.tsx:24`, `src/pages/QRProvisioning.tsx:114`, `src/pages/marketing/Landing.tsx:280` (2 h1, 6 h2 e 24 h3 sem tamanho próprio)
- **Mudança:** Em `src/index.css`: `:334` `font-bold` → `font-semibold`; `:337` → `h1 { @apply text-2xl; }`; `:338` → `h2 { @apply text-base; }`; `:339` → `h3 { @apply text-sm; }`. No `@layer utilities`, ao lado de `.text-display`, criar `.text-label` (12 px, linha 16 px, peso 600, espaço 0.02em) e `.text-metric` (28 px, linha 32 px, peso 600, espaço -0.01em, `font-variant-numeric: tabular-nums`). Em `src/lib/utils.ts`, trocar `twMerge` por `extendTailwindMerge({ extend: { classGroups: { "font-size": [{ text: ["label", "metric"] }] } } })`: sem isso, `cn("text-label text-muted-foreground")` apaga o `text-label`. Em `src/pages/marketing/Landing.tsx:280` e `:307`, acrescentar `text-xl md:text-2xl` para a página pública não mudar. Regra: PADRAO-ALVO, A3 (h1 24, h2 16, h3 14).
- **Arquivos:** `src/index.css`, `src/lib/utils.ts`, `src/pages/marketing/Landing.tsx`
- **Aceite:** `grep -cE "^ +h[123] \{.*:text-" src/index.css` devolve 0 (hoje 3) e `grep -cE -e "\.text-label" -e "\.text-metric" src/index.css` devolve 2 (hoje 0). Em 1366 e 375 px, os títulos de seção de `/voice-security` têm 16 px.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E026 — Clarear o texto de apoio no tema escuro

- **Onda:** 2 Fundação (escala e tokens)
- **Tipo:** Ajuste
- **Problema:** No tema escuro o texto de apoio tem contraste de 3,93:1 sobre o card e 4,18:1 sobre o fundo, abaixo do mínimo de 4,5:1.
- **Usuário percebe:** Datas, legendas e descrições ficam fáceis de ler no tema escuro, sem forçar a vista.
- **Evidência:** `src/index.css:122`, `src/index.css:152`, `src/pages/Contacts.tsx:315`, `src/components/calls/live-transcription/TranscriptList.tsx:129`, `src/components/ui/input.tsx:8`, `src/components/layout/AppLayout.tsx:83` (cerca de 1.720 usos de text-muted-foreground; 35 com transparência, em 25 arquivos)
- **Mudança:** 1) src/index.css:122, bloco .dark: `--muted-foreground: 230 10% 48%` → `230 12% 58%` (PADRAO-ALVO B1; passa a 5,55:1 no card e 5,9:1 no fundo). O tema claro fica como está. 2) src/index.css:152: `--sidebar-foreground: 230 15% 55%` → `230 15% 62%`. 3) Tirar a transparência do texto de apoio: em todo resultado da busca `text-muted-foreground/NN`, apagar o `/NN` (vale também para `placeholder:` e `hover:`). Exemplos: Contacts.tsx:315, 320 e 328; TranscriptList.tsx:129 e 138; input.tsx:8. Nenhuma outra classe muda.
- **Arquivos:** `src/index.css`, `src/**/*.tsx que contenham text-muted-foreground/NN (25 arquivos)`
- **Aceite:** `grep -c -- '--muted-foreground: 230 12% 58%' src/index.css` mostra 1 (hoje 0); `grep -rnE 'text-muted-foreground/[0-9]' src --include=*.tsx` não mostra nada (hoje 35 linhas).
- **Impacto:** A · **Esforço:** G · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E027 — Criar as cores de texto legíveis e aplicá-las às classes de texto

- **Onda:** 2 Fundação (escala e tokens)
- **Tipo:** Padronização
- **Problema:** No tema claro o texto colorido fica entre 1,45:1 (amarelo) e 4,05:1 (vermelho) no card e no fundo, porque texto e fundo usam a mesma cor.
- **Usuário percebe:** Valores, links e avisos coloridos ficam nítidos no tema claro.
- **Evidência:** `src/index.css:20`, `src/index.css:40`, `src/index.css:44`, `src/index.css:36`, `tailwind.config.ts:34`, `src/components/ui/badge.tsx:32`, `src/components/layout/AppSidebar.tsx:343`, `src/components/auth/LoginBranding.tsx:30` (cerca de 1.350 usos de text-primary, success, warning, destructive e info)
- **Mudança:** 1) src/index.css, claro e .dark: criar `--primary-text`, `--success-text`, `--warning-text`, `--destructive-text` e `--info-text` com os valores da tabela B1. Nos 8 blocos .skin-*, pôr `--primary-text: var(--primary)` até a E030. 2) tailwind.config.ts, theme.extend: `textColor` na forma de objeto, `primary: { DEFAULT: "hsl(var(--primary-text))", hover: "hsl(var(--primary-text))" }` e igual (só DEFAULT) para success, warning, destructive e info; `call: { hold: "hsl(var(--warning-text))" }`. Texto simples no lugar do objeto apagaria text-primary-foreground. 3) Painéis sempre escuros mantêm a cor viva: AppSidebar.tsx:245 e 343, LoginBranding.tsx:26, 30 e 59, VoiceAssistantDialog.tsx:435, 438 e 517 trocam `text-X` por `text-[hsl(var(--X))]`, mantendo a opacidade. Cores de fundo não mudam.
- **Arquivos:** `src/index.css`, `tailwind.config.ts`, `src/components/layout/AppSidebar.tsx`, `src/components/auth/LoginBranding.tsx`, `src/components/voice/VoiceAssistantDialog.tsx`
- **Aceite:** `grep -c -- '-text: ' src/index.css` mostra 10 ou mais (hoje 0) e `grep -c 'primary-text' tailwind.config.ts` mostra 1 ou mais (hoje 0). Em 1366 px, tema claro, /dashboard: texto colorido sobre o card mede 4,5:1 ou mais e o menu lateral mantém as cores vivas.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E028 — Escurecer o texto sobre o verde e os fundos vermelho e azul

- **Onda:** 2 Fundação (escala e tokens)
- **Tipo:** Ajuste
- **Problema:** O texto branco sobre verde tem contraste de 2,10:1 no claro e 1,65:1 no escuro; sobre vermelho fica em 4,05:1 e 4,14:1.
- **Usuário percebe:** Selos e botões verdes, vermelhos e azuis ficam legíveis de relance.
- **Evidência:** `src/index.css:41`, `src/index.css:132`, `src/index.css:36`, `src/index.css:127`, `src/index.css:139`, `src/components/ai/CallSimulation.tsx:121`, `src/components/auth/PasskeyManager.tsx:132`, `src/components/calls/ActiveCallsIndicator.tsx:138` (12 usos de text-success-foreground em 10 arquivos, mais os fundos vermelho e azul de todo o sistema)
- **Mudança:** Valores da tabela B1 em src/index.css. `--success-foreground: 0 0% 100%` → `160 100% 6%` nas linhas 41 e 132 (8,31:1 e 10,58:1). `--destructive` → `350 85% 48%` nas linhas 36 e 127 (4,79:1 com texto branco). `--info` da linha 139: `220 100% 60%` → `220 100% 55%` (4,79:1). O branco fixo de ActiveCallsIndicator.tsx:138 não usa o token: trocar `text-white` pelo par do fundo (`text-success-foreground` no verde, `text-warning-foreground` no amarelo). As demais telas acompanham o token, sem edição.
- **Arquivos:** `src/index.css`, `src/components/calls/ActiveCallsIndicator.tsx`
- **Aceite:** `grep -c -- '--success-foreground: 0 0% 100%' src/index.css` mostra 0 (hoje 2) e `grep -c -- '--destructive: 350 85% 48%' src/index.css` mostra 2 (hoje 0).
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E029 — Dar borda visível a campos, listas e chaves

- **Onda:** 2 Fundação (escala e tokens)
- **Tipo:** Ajuste
- **Problema:** A borda dos campos tem contraste de 1,35:1 no card claro e 1,16:1 no escuro, contra o mínimo de 3:1, e a chave desligada quase some.
- **Usuário percebe:** Dá para ver onde clicar para digitar e quais chaves estão desligadas.
- **Evidência:** `src/index.css:56`, `src/index.css:147`, `src/components/ui/input.tsx:12`, `src/components/ui/switch.tsx:12`, `src/components/ui/select.tsx:20`, `src/components/ui/textarea.tsx:11`, `src/components/ui/button.tsx:17` (8 componentes usam o token; chegam a 252 campos, 132 listas, 38 textos longos e 65 chaves)
- **Mudança:** 1) src/index.css (tabela B1): `--input: 230 15% 88%` → `230 15% 56%` na linha 56 e `232 20% 15%` → `232 20% 45%` na linha 147 (3,70:1 e 3,16:1 no card). 2) Com a borda mais forte, o efeito do mouse atual ficaria mais fraco que o repouso. Corrigir: input.tsx:12 `hover:border-muted-foreground/30` → `hover:border-muted-foreground`; button.tsx:17 `hover:border-primary/25` → `hover:border-muted-foreground`. Nada muda no tamanho dos controles.
- **Arquivos:** `src/index.css`, `src/components/ui/input.tsx`, `src/components/ui/button.tsx`
- **Aceite:** `grep -c -- '--input: 230 15% 56%' src/index.css` mostra 1 (hoje 0), `grep -c -- '--input: 232 20% 45%' src/index.css` mostra 1 (hoje 0) e `grep -c 'hover:border-muted-foreground/30' src/components/ui/input.tsx` mostra 0 (hoje 1).
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E030 — Corrigir o contraste dos temas Midnight, Ocean, Sunset e Forest

- **Onda:** 2 Fundação (escala e tokens)
- **Tipo:** Ajuste
- **Problema:** O texto do botão principal tem contraste de 1,70:1 a 3,29:1 em Ocean, Sunset e Forest, e o texto colorido no card claro fica entre 2,42:1 e 3,29:1.
- **Usuário percebe:** Quem usa outro tema de cor lê botões e links tão bem quanto no tema padrão.
- **Evidência:** `src/index.css:221`, `src/index.css:254`, `src/index.css:287`, `src/index.css:203`, `src/index.css:220`, `src/index.css:253`, `src/index.css:286`, `src/index.css:227` (4 temas alternativos, 8 blocos de cor; o quinto tema (padrão) é tratado na E027)
- **Mudança:** Só em src/index.css, com a tabela B2. 1) `--primary-foreground: 0 0% 100%` → `232 35% 5%` nas linhas 221, 254 e 287; Midnight (188) continua branco. 2) Midnight escuro: `--primary` da linha 203 `240 90% 68%` → `240 90% 64%`; hover (204) → `240 90% 69%`. 3) `--primary-text` no bloco claro: Midnight `240 90% 60%`, Ocean `192 95% 29%`, Sunset `15 95% 39%`, Forest `130 80% 27%`; no bloco escuro: Midnight `240 90% 72%`, os outros três `var(--primary)`. Isso substitui o valor provisório da E027. 4) No bloco claro dos quatro, `--ring` recebe o mesmo valor do `--primary-text` (linhas 194, 227, 260 e 293), para o foco também aparecer.
- **Arquivos:** `src/index.css`
- **Aceite:** `grep -c -- '--primary-foreground: 0 0% 100%' src/index.css` mostra 1, só o Midnight (hoje 4). Em 1366 px, /settings, com cada tema no claro e no escuro: o texto do botão principal mede 4,5:1 ou mais.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** E027
- **Status:** [ ]

### E031 — Devolver o anel de foco para quem navega pelo teclado

- **Onda:** 2 Fundação (escala e tokens)
- **Tipo:** Correção
- **Problema:** A regra geral de foco pede um anel de 2 px, mas a sombra declarada na linha seguinte o apaga: 52 links e 25 dos 33 botões nativos ficam só com um halo fraco.
- **Usuário percebe:** Ao usar a tecla Tab, dá para ver sempre em que item se está.
- **Evidência:** `src/index.css:344`, `src/index.css:343`, `src/index.css:58`, `src/components/ui/accordion.tsx:25`, `src/components/ui/breadcrumb-nav.tsx:97` (52 links e 25 botões nativos sem foco próprio dependem desta regra)
- **Mudança:** src/index.css, regra `:focus-visible`: 1) apagar a linha 344 (`box-shadow: 0 0 12px hsl(var(--ring) / 0.3)`), que disputa a mesma propriedade do anel e vence; 2) linha 343: `ring-ring/60` → `ring-ring`, a mesma receita do Button e do PADRAO-ALVO A8 (2 px com 2 px de afastamento); 3) linha 58, tema claro: `--ring: 185 100% 45%` → `185 100% 25%`, igual ao `--primary-text`, porque o ciano atual tem 1,62:1 sobre o fundo claro e o foco exige 3:1. O tema escuro não muda.
- **Arquivos:** `src/index.css`
- **Aceite:** `grep -c 'box-shadow: 0 0 12px hsl(var(--ring)' src/index.css` mostra 0 (hoje 1). Em 1366 px, /contacts, nos dois temas: ao andar com Tab pelo caminho de navegação e pelos cards, cada link mostra um anel contínuo de 2 px.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E032 — Desligar todas as animações para quem pede menos movimento

- **Onda:** 2 Fundação (escala e tokens)
- **Tipo:** Correção
- **Problema:** O ajuste de menos movimento do aparelho desliga só classes próprias; continuam rodando 62 pulsos, 5 ondas, 2 saltos e 24 repetições infinitas do assistente de voz.
- **Usuário percebe:** Quem sente incômodo com movimento usa o sistema com a tela parada.
- **Evidência:** `src/index.css:751`, `src/components/blf/BlfLampCard.tsx:13`, `src/components/supervisor/panel/PanelHeader.tsx:18`, `src/components/voice/overlay/VoiceOrb.tsx:32`, `src/components/voice/overlay/VoiceVisualEffects.tsx:57`, `src/components/voice/VoiceAssistantOrb.tsx:28`, `src/hooks/useAnimatedCounter.ts:19` (24 repetições infinitas em 4 arquivos; nenhum uso de useReducedMotion no código)
- **Mudança:** 1) src/index.css, dentro do bloco da linha 751, acrescentar: `*, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }` e, abaixo, `.animate-spin { animation-duration: 1s !important; animation-iteration-count: infinite !important; }`, porque o giro informa que algo está carregando. 2) VoiceOrb.tsx, VoiceVisualEffects.tsx, VoiceAssistantDialog.tsx e VoiceAssistantOrb.tsx: `const reduce = useReducedMotion()` (framer-motion) e `repeat: Infinity` → `repeat: reduce ? 0 : Infinity`. 3) useAnimatedCounter.ts: quando `window.matchMedia("(prefers-reduced-motion: reduce)").matches`, gravar o valor final direto. Não pôr MotionConfig no App.tsx: traria a biblioteca de volta ao carregamento inicial.
- **Arquivos:** `src/index.css`, `src/components/voice/overlay/VoiceOrb.tsx`, `src/components/voice/overlay/VoiceVisualEffects.tsx`, `src/components/voice/VoiceAssistantDialog.tsx`, `src/components/voice/VoiceAssistantOrb.tsx`, `src/hooks/useAnimatedCounter.ts`
- **Aceite:** `grep -c 'animation-iteration-count: 1' src/index.css` mostra 1 (hoje 0) e `grep -L 'useReducedMotion' src/components/voice/overlay/VoiceOrb.tsx src/components/voice/overlay/VoiceVisualEffects.tsx src/components/voice/VoiceAssistantDialog.tsx src/components/voice/VoiceAssistantOrb.tsx` não lista nada (hoje lista os 4).
- **Impacto:** M · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E033 — Reduzir o brilho neon a um só e as sombras a três

- **Onda:** 2 Fundação (escala e tokens)
- **Tipo:** Padronização
- **Problema:** Há 131 linhas com brilho escrito à mão em 46 arquivos, até em card, selo e botão comum, então nada se destaca.
- **Usuário percebe:** O brilho passa a indicar só o item ativo e a chamada em andamento, e a tela fica mais calma.
- **Evidência:** `src/components/ui/button.tsx:15`, `src/components/ui/badge.tsx:19`, `src/components/ui/card.tsx:24`, `src/components/dashboard/StatsCard.tsx:58`, `src/pages/Contacts.tsx:221`, `src/components/contacts/ContactCard.tsx:58`, `src/components/layout/AppSidebar.tsx:217`, `tailwind.config.ts:122` (131 linhas com brilho manual; 105 em 38 arquivos fora da vitrine)
- **Mudança:** 1) tailwind.config.ts:122, boxShadow (A7): manter soft-sm, soft-md e soft-lg; criar `"focus-glow": "0 0 16px hsl(var(--primary) / 0.35)"`; apontar DEFAULT e sm para `var(--shadow-sm)`, md para `var(--shadow-md)`, lg, xl e 2xl para `var(--shadow-lg)`; apagar soft-xl, glow-* e neon*. 2) src/lib/utils.ts: no `extendTailwindMerge` criado na E025, acrescentar o grupo `shadow` com soft-sm, soft-md, soft-lg e focus-glow. 3) Em cada resultado da busca do aceite, apagar a sombra de card, selo, botão, ícone e campo; modal → `shadow-soft-lg`; menu → `shadow-soft-md`; item ativo do menu (AppSidebar.tsx:217) e chamada em andamento → `shadow-focus-glow`. 4) Apagar o brilho de MobileBottomNav.tsx:44, `animate-glow-pulse` (Index.tsx:81) e `glow-primary` (OnboardingWizard.tsx:116). Login, cadastro e páginas públicas ficam como estão. 5) dashboard-integration.test.ts:117-120 procura `hsl(var(--primary)` e `hsl(var(--success)` em StatsCard.tsx, que só existem nas sombras apagadas: trocar por `text-primary` e `text-success`.
- **Arquivos:** `tailwind.config.ts`, `src/lib/utils.ts`, `src/**/*.tsx com shadow-[...0_0_N...] (38 arquivos fora da vitrine)`, `src/lib/__tests__/dashboard-integration.test.ts`
- **Aceite:** `grep -rnE 'shadow-\[[^]]*0_0_[1-9]' src --include=*.tsx --exclude-dir=marketing --exclude=Login.tsx --exclude=Register.tsx --exclude=LoginBranding.tsx --exclude=Status.tsx --exclude=Marketplace.tsx` não mostra nada (hoje 105 linhas).
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** E025
- **Status:** [ ]

### E034 — Dar a cada tipo de tela a mesma largura útil

- **Onda:** 2 Fundação (escala e tokens)
- **Tipo:** Padronização
- **Problema:** Em 1920 px o conteúdo ocupa 1280 dos 1664 px livres (77%), e formulários usam a mesma largura das listas.
- **Usuário percebe:** Em telas grandes as tabelas mostram mais colunas, e os formulários ficam numa coluna fácil de seguir.
- **Evidência:** `src/components/layout/AppLayout.tsx:105`, `tailwind.config.ts:11`, `src/pages/Settings.tsx:172`, `src/pages/ObservabilityDashboard.tsx:100`, `src/pages/Permissions.tsx:168`, `src/pages/Roles.tsx:34`, `src/pages/SecurityDashboard.tsx:52` (1 moldura vale para as 97 telas internas; 31 linhas em src/pages repetem container)
- **Mudança:** 1) AppLayout.tsx:105: `container max-w-7xl py-6` → `w-full max-w-[100rem] px-4 py-6 md:px-6` (A5 e A6: 1600 px, alinhado ao menu, sem mx-auto). 2) Páginas internas que ainda têm `container` na raiz depois da E012: trocar a classe inteira por `space-y-6`. São ObservabilityDashboard:100, RateLimitDashboard:31, SecurityDashboard:52, Roles:34 e Permissions:168. Em admin/SecurityAlerts:157, a E012 deixa `space-y-6 max-w-6xl`: tirar `max-w-6xl`. 3) Telas de formulário e configuração: raiz `mx-auto w-full max-w-4xl space-y-6` (896 px), mantendo `relative` ou `animate-fade-in` onde houver, em Settings:172, HoldAlertSettings:103, QueueMetricsAlertSettings:38, TwoFactorAuth:146, Passkeys:15, SessionManagement:95 e Onboarding:90.
- **Arquivos:** `src/components/layout/AppLayout.tsx`, `src/pages/**/*.tsx com className="container (exceto marketing, Status e Marketplace)`, `src/pages/admin/SecurityAlerts.tsx`, `src/pages/Settings.tsx`, `src/pages/HoldAlertSettings.tsx`, `src/pages/QueueMetricsAlertSettings.tsx`, `src/pages/TwoFactorAuth.tsx`, `src/pages/Passkeys.tsx`, `src/pages/SessionManagement.tsx`, `src/pages/Onboarding.tsx`
- **Aceite:** `grep -rn 'className="container' src/pages --include=*.tsx --exclude-dir=marketing --exclude=Status.tsx --exclude=Marketplace.tsx` não mostra nada (hoje 31 linhas) e `grep -c 'max-w-7xl' src/components/layout/AppLayout.tsx` mostra 0 (hoje 1). Em 1920 px, /contacts usa cerca de 1600 px e /settings fica centralizada com 896 px.
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** E012
- **Status:** [ ]

### E035 — Nomear as camadas da tela e prender os painéis flutuantes à janela

- **Onda:** 2 Fundação (escala e tokens)
- **Tipo:** Correção
- **Problema:** Barra do celular, painéis flutuantes e modais dividem a camada 50 (22 usos), e a animação de entrada da página faz elementos fixos se prenderem ao fim da página.
- **Usuário percebe:** Avisos e botões flutuantes ficam sempre à vista, e as janelas abrem por cima de tudo.
- **Evidência:** `src/index.css:724`, `src/components/layout/MobileBottomNav.tsx:19`, `src/components/layout/AppLayout.tsx:58`, `src/components/admin/extensions/BulkActionsBar.tsx:19`, `src/pages/PhoneDialer.tsx:387`, `src/components/ui/dialog.tsx:39`, `src/components/ui/toast.tsx:17`, `src/components/ai/LiveCallAnalysis.tsx:73` (31 usos de camada em 5 valores; 22 no valor 50)
- **Mudança:** 1) tailwind.config.ts, theme.extend.zIndex (A7): sticky 20, header 30, floating 40, modal 50, toast 60. 2) Trocar z-40, z-50 e z-[100]: cabeçalho (AppLayout:58, MarketingLayout:38) → `z-header`; MobileBottomNav:19, LiveCallAnalysis:73, BulkActionsBar:19, WhisperNotification:188, BargeInNotification:100, BattleCardAlert:63 e PhoneDialer:387 → `z-floating`; dialog, alert-dialog, sheet, popover, select, dropdown-menu, tooltip e VoiceAssistantDialog:297 → `z-modal`; toast:17, NavigationProgress:21, AchievementCelebration:60 e atalho de pular (index.css:349) → `z-toast`; SortableWidget:36 → `z-sticky`. z-10 e z-20 locais ficam. 3) index.css:724: na regra .page-enter, `both` → `backwards`; hoje o efeito final fica preso à página e desloca todo elemento fixo.
- **Arquivos:** `tailwind.config.ts`, `src/index.css`, `src/**/*.tsx com z-40, z-50 ou z-[100] (20 arquivos)`
- **Aceite:** `grep -rnE -e '[^a-z-]z-[45]0[ "]' -e 'z-\[100\]' src --include=*.tsx` não mostra nada (hoje 24 linhas) e `grep -A2 '\.page-enter {' src/index.css` mostra backwards (hoje both). Em 1366 px, /admin/extensions, com ramais selecionados e a página no topo: a barra de ações aparece a 24 px do rodapé da janela.
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E036 — Apagar estilos, animações e classes que nenhuma tela usa

- **Onda:** 2 Fundação (escala e tokens)
- **Tipo:** Padronização
- **Problema:** Das 62 classes próprias do CSS, 42 não têm nenhum uso, e 28 linhas de tela citam classes que não existem.
- **Usuário percebe:** A tela não muda agora; os próximos ajustes de aparência passam a valer igual em todas as telas.
- **Evidência:** `src/index.css:752`, `src/index.css:753`, `tailwind.config.ts:28`, `tailwind.config.ts:205`, `src/pages/NetworkDiagnostics.tsx:200`, `src/components/network/VoipHealthScoreCard.tsx:75`, `src/components/ui/VirtualList.tsx:38` (42 de 62 classes sem uso; 26 usos de glass-card, 2 de shadow-elegant e outros nomes inexistentes)
- **Mudança:** 1) src/index.css, apagar: glass-dark, card-elevated, card-interactive, neon-border, section-header, section-title, section-description, status-dot-busy, -away e -offline, metric-*, data-table-*, glow-* sem uso, gradient-* sem uso, border-neon-animated, hover-lift, -scale, -glow e -neon, text-gradient-warm, text-neon, text-balance, divider-label, animate-pulse-slow, -shimmer, -count, -slide-up e -bounce-in, com as animações só delas. Manter `status-dot`, usada por status-dot-online. Antes de apagar cada nome, `grep -rnw NOME src --include=*.tsx` precisa vir vazio. 2) tailwind.config.ts, apagar: spacing 4.5, 18, 88 e 128; animações das linhas 205 a 218 sem uso; durações 250, 350 e 400; curvas bounce-in e smooth-out. 3) Tirar das telas glass-card, shadow-elegant, shadow-neon-glow e scrollbar-thumb-*; nada muda no visual, pois não existem.
- **Arquivos:** `src/index.css`, `tailwind.config.ts`, `src/pages/NetworkDiagnostics.tsx`, `src/pages/Index.tsx`, `src/components/ui/VirtualList.tsx`, `src/components/network/*.tsx com glass-card (12 arquivos)`
- **Aceite:** `grep -rnE -e 'glass-card' -e 'shadow-elegant' -e 'shadow-neon-glow' -e 'scrollbar-thumb' src --include=*.tsx` não mostra nada (hoje 28 linhas) e `grep -nE -e '[.]hover-lift' -e '[.]glow-success' -e '[.]card-elevated' -e '[.]divider-label' -e '[.]metric-value' src/index.css` não mostra nada (hoje 10 linhas).
- **Impacto:** B · **Esforço:** G · **Risco:** M
- **Depende de:** E033
- **Status:** [ ]

## Onda 3 — Fontes e proporções globais

### E037 — Carregar só as fontes e os pesos que o sistema usa

- **Onda:** 3 Fontes e proporções globais
- **Tipo:** Ajuste
- **Problema:** A folha de estilo pede 4 famílias com 18 pesos por @import, que só começa a baixar depois do CSS; o padrão usa 8 pesos.
- **Usuário percebe:** A tela abre com a letra certa mais cedo, com menos troca visível de fonte.
- **Evidência:** `src/index.css:1`, `tailwind.config.ts:18`, `tailwind.config.ts:19`, `tailwind.config.ts:20` (18 pesos pedidos: Space Grotesk 4, Inter 5, JetBrains Mono 3, Orbitron 6)
- **Mudança:** 1) Apagar a linha 1 de src/index.css. 2) index.html, dentro de head: `<link rel="preconnect" href="https://fonts.googleapis.com">`, `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>` e `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400&family=Orbitron:wght@700&family=Space+Grotesk:wght@600;700&display=swap">` (PADRAO-ALVO A4). A política de segurança do vercel.json já libera os dois endereços; não mexer nela.
- **Arquivos:** `src/index.css`, `index.html`
- **Aceite:** `grep -c 'fonts.googleapis.com' src/index.css` mostra 0 (hoje 1) e `grep -c 'fonts.googleapis.com/css2' index.html` mostra 1 (hoje 0). Em 1366 px, /login e /dashboard: títulos e textos seguem nas mesmas famílias.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E038 — Deixar a Orbitron só no nome do produto

- **Onda:** 3 Fontes e proporções globais
- **Tipo:** Padronização
- **Problema:** A fonte do logotipo aparece em 13 lugares, 9 deles em números, títulos de tela e formulários.
- **Usuário percebe:** Os números e títulos ficam mais fáceis de ler, e o nome do produto ganha destaque próprio.
- **Evidência:** `src/index.css:585`, `src/components/dashboard/StatsCard.tsx:90`, `src/components/admin/extensions/StatCard.tsx:28`, `src/components/admin/extensions/ExtensionDetailsDrawer.tsx:41`, `src/components/network/SlaReportCards.tsx:118`, `src/pages/NetworkDiagnostics.tsx:162`, `src/pages/admin/ExtensionsAdmin.tsx:54`, `src/pages/Login.tsx:131` (13 usos de text-display; ficam 4)
- **Mudança:** 1) Números: StatsCard.tsx:90 `text-2xl font-bold tracking-tight tabular-nums text-display` → `text-metric`; admin/extensions/StatCard.tsx:28 `text-3xl font-bold mt-1 text-display` → `mt-1 text-metric`. 2) Títulos: apagar só a palavra `text-display` em ExtensionDetailsDrawer:41, SlaReportCards:118, NetworkDiagnostics:162, ExtensionsAdmin:54, Login:131, Register:89 e LoginBranding:36. 3) Ficam com a Orbitron: AppSidebar:327, LoginBranding:29, Login:126 e Register:81. 4) tailwind.config.ts:20: tirar "Orbitron" da lista display. 5) ConcurrencyConflicts.tsx:38: apagar `font-orbitron`, que não existe.
- **Arquivos:** `src/components/dashboard/StatsCard.tsx`, `src/components/admin/extensions/StatCard.tsx`, `src/components/admin/extensions/ExtensionDetailsDrawer.tsx`, `src/components/network/SlaReportCards.tsx`, `src/pages/NetworkDiagnostics.tsx`, `src/pages/admin/ExtensionsAdmin.tsx`, `src/pages/Login.tsx`, `src/pages/Register.tsx`, `src/components/auth/LoginBranding.tsx`, `src/pages/ConcurrencyConflicts.tsx`, `tailwind.config.ts`
- **Aceite:** `grep -rnw 'text-display' src --include=*.tsx` mostra 4 linhas, todas com o nome do produto (hoje 13), e `grep -c 'Orbitron' tailwind.config.ts` mostra 0 (hoje 1).
- **Impacto:** M · **Esforço:** M · **Risco:** B
- **Depende de:** E025
- **Status:** [ ]

### E039 — Fixar o título das páginas do NeonPageHeader em 24 px

- **Onda:** 3 Fontes e proporções globais
- **Tipo:** Ajuste
- **Problema:** O título cresce de 24 para 30 px a partir de 640 px de largura e vem com um ícone de 40 px, em 19 páginas.
- **Usuário percebe:** O título fica do mesmo tamanho em toda página e sobra mais espaço para o conteúdo.
- **Evidência:** `src/components/layout/NeonPageHeader.tsx:18`, `src/components/layout/NeonPageHeader.tsx:20` (19 páginas usam o componente)
- **Mudança:** NeonPageHeader.tsx:18: `text-2xl sm:text-3xl font-bold tracking-tight text-gradient` → `text-2xl font-semibold tracking-tight text-foreground` (A3, título de página 24 px). Linha 20: tirar a caixa do ícone, `flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0 shadow-[...]` → `shrink-0 text-primary [&_svg]:h-5 [&_svg]:w-5` (A8, ícone de cabeçalho 20 px). A linha 20 fixa o tamanho para todas as páginas; nenhuma delas precisa mudar.
- **Arquivos:** `src/components/layout/NeonPageHeader.tsx`
- **Aceite:** `grep -c 'sm:text-3xl' src/components/layout/NeonPageHeader.tsx` mostra 0 (hoje 1). Em 1366 px, /skills e /inbox: título de 24 px e cabeçalho com até 72 px de altura.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E040 — Trocar os cabeçalhos manuais restantes pelo NeonPageHeader

- **Onda:** 3 Fontes e proporções globais
- **Tipo:** Padronização
- **Problema:** Ainda há 74 títulos de página montados à mão, com 24, 30 ou 48 px, e /coaching e /dialer não têm título principal.
- **Usuário percebe:** Toda tela começa igual: título, uma linha de explicação e botões à direita.
- **Evidência:** `src/pages/Deals.tsx:89`, `src/pages/HoldMetrics.tsx:32`, `src/pages/Voicemail.tsx:88`, `src/pages/LDAPSync.tsx:24`, `src/pages/QRProvisioning.tsx:114`, `src/components/security-alerts/AlertsHeader.tsx:53`, `src/components/coaching/CoachingPanel.tsx:124`, `src/components/dialer/PredictiveDialerPanel.tsx:147` (73 títulos em src/pages (a E010 já troca parte) e 1 em AlertsHeader; 2 telas sem h1)
- **Mudança:** Receita: o bloco com ícone, h1, descrição e botões → `<NeonPageHeader title="..." description="..." icon={<Icone />} actions={<>botões</>} badge={selo, se houver} />`. Textos, botões e ordem ficam iguais; `title` recebe só texto. Achar todos com a busca do aceite. O que não muda: vitrine, NotFound e Onboarding. /dialer: PredictiveDialerPanel.tsx:145 a 153 vira NeonPageHeader com os botões atuais em actions. /coaching: pôr em Coaching.tsx, antes do CoachingCopilotCard, `<NeonPageHeader title="Coaching" description="Recomendações e planos de melhoria por agente" icon={<Brain />} />`; em CoachingPanel.tsx:122 a 125 apagar o ícone de 32 px e trocar o h2 por `<h2 className="text-base font-semibold">Recomendações</h2>`. A ordem dos blocos não muda.
- **Arquivos:** `src/pages/**/*.tsx com <h1`, `src/components/security-alerts/AlertsHeader.tsx`, `src/components/coaching/CoachingPanel.tsx`, `src/components/dialer/PredictiveDialerPanel.tsx`
- **Aceite:** `grep -rn '<h1' src/pages src/components/security-alerts --include=*.tsx --exclude-dir=marketing --exclude=Login.tsx --exclude=Register.tsx --exclude=ForgotPassword.tsx --exclude=ResetPassword.tsx --exclude=VerifyEmail.tsx --exclude=Unauthorized.tsx --exclude=LoginBranding.tsx --exclude=Marketplace.tsx --exclude=Status.tsx --exclude=NotFound.tsx --exclude=Onboarding.tsx` não mostra nada (hoje 74 linhas). Em 1366 px, /coaching e /dialer mostram um título de 24 px no topo.
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** E010, E039
- **Status:** [ ]

### E041 — Subir para 12 px todo texto menor que isso

- **Onda:** 3 Fontes e proporções globais
- **Tipo:** Ajuste
- **Problema:** Há 243 linhas com texto de 8 a 11 px, mais 29 eixos de gráfico com 10 ou 11 px.
- **Usuário percebe:** Selos, contadores e legendas ficam legíveis sem aproximar o rosto da tela.
- **Evidência:** `src/components/ui/badge.tsx:48`, `src/components/layout/AppSidebar.tsx:343`, `src/components/layout/MobileBottomNav.tsx:31`, `src/components/dashboard/SystemIntegrityDashboard.tsx:41`, `src/components/security-alerts/WebhookHistoryEntryRow.tsx:107`, `src/components/network/RecommendationInsightsCard.tsx:190`, `src/components/security-alerts/AlertsDailyChart.tsx:36`, `src/components/queue/QueueRealtimeCharts.tsx:22` (10 px: 176; 11 px: 37; 9 px: 25; 8 px: 4; text-2xs: 1; mais 29 eixos de gráfico)
- **Mudança:** Receita única (A3, nada abaixo de 12 px): `text-[8px]`, `text-[9px]`, `text-[10px]`, `text-[11px]` e `text-2xs` → `text-xs`. Se a mesma linha tiver `uppercase` com negrito (grupos do menu, AppSidebar:343), usar `text-label` e tirar `tracking-*` e `font-bold`. Eixos: `fontSize` 10 ou 11 → 12. Apagar a entrada "2xs" em tailwind.config.ts:23. Onde o texto maior não couber: contador de altura fixa (`h-4`) passa a `h-5 min-w-5`; nos mapas de calor (RecommendationInsightsCard:190 e QualityHeatmap:98) mostrar a hora só de 3 em 3, com `whitespace-nowrap`. As palavras não mudam nesta etapa.
- **Arquivos:** `src/**/*.tsx com text-[8px] a text-[11px] ou text-2xs (102 arquivos)`, `src/**/*.tsx com fontSize 10 ou 11`, `tailwind.config.ts`
- **Aceite:** `grep -rnE -e 'text-\[[89]px\]' -e 'text-\[1[01]px\]' -e 'text-2xs' src --include=*.tsx` não mostra nada (hoje 243 linhas) e `grep -rnE 'fontSize[:=][ {]*1[01][^0-9]' src --include=*.tsx` não mostra nada (hoje 29).
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** E025
- **Status:** [ ]

### E042 — Eliminar os degraus de 18 e 20 px das telas de trabalho

- **Onda:** 3 Fontes e proporções globais
- **Tipo:** Padronização
- **Problema:** Títulos e números usam 18 ou 20 px em 115 linhas de telas de trabalho, tamanhos vizinhos que confundem o que é título.
- **Usuário percebe:** Fica claro o que é título, número e texto em qualquer tela.
- **Evidência:** `src/components/ui/dialog.tsx:78`, `src/components/ui/empty-state.tsx:178`, `src/components/dashboard/GoalViolationsHistory.tsx:29`, `src/components/ranking/AgentPodium.tsx:29`, `src/pages/HoldMetrics.tsx:70`, `src/pages/Calls.tsx:74`, `src/pages/admin/ExtensionsAdmin.tsx:172` (115 linhas fora da vitrine (133 usos no total))
- **Mudança:** Receita por papel (A3), aplicada a cada resultado da busca do aceite. Título de card, modal, seção ou estado vazio (h2, h3, CardTitle, DialogTitle, SheetTitle): `text-lg` ou `text-xl` → `text-base font-semibold`. Número sozinho dentro de faixa ou lista: → `text-2xl font-semibold tabular-nums`. Número que é o valor principal de um card: → `text-metric`. Nome de pessoa, telefone digitado ou frase: → `text-base`. Emoji ou símbolo solto: → `text-2xl`. Versões com largura (`sm:text-xl`, `md:text-lg`) são apagadas. Começar por ui/dialog, ui/alert-dialog:60, ui/sheet:84 e ui/empty-state, que valem para todo o sistema.
- **Arquivos:** `src/**/*.tsx com text-lg ou text-xl, fora da vitrine`
- **Aceite:** `grep -rnw -e 'text-lg' -e 'text-xl' src --include=*.tsx --exclude-dir=marketing --exclude=Login.tsx --exclude=Register.tsx --exclude=ForgotPassword.tsx --exclude=ResetPassword.tsx --exclude=VerifyEmail.tsx --exclude=Unauthorized.tsx --exclude=LoginBranding.tsx --exclude=Marketplace.tsx --exclude=Status.tsx` não mostra nada (hoje 115 linhas).
- **Impacto:** M · **Esforço:** G · **Risco:** B
- **Depende de:** E025
- **Status:** [ ]

### E043 — Padronizar em 16 px o ícone ao lado de texto

- **Onda:** 3 Fontes e proporções globais
- **Tipo:** Padronização
- **Problema:** Ícones ao lado de texto aparecem com 12, 14, 16 e 20 px: são 457 de 12 ou 14 px, só 97 deles em selo.
- **Usuário percebe:** Ícones e textos ficam alinhados e com o mesmo peso em todas as telas.
- **Evidência:** `src/components/calls/ActiveCallsIndicator.tsx:159`, `src/components/notifications/UnifiedNotificationDropdown.tsx:80`, `src/components/call-history/CallDetailDialog.tsx:47`, `src/pages/Cadences.tsx:320`, `src/components/dialer/PredictiveDialerPanel.tsx:176`, `src/components/queue/QueueMetricsCards.tsx:100` (12 px: 349; 14 px: 108; 246 fora de selo e de botão, em 101 arquivos; cerca de 120 de 20 px em título de card)
- **Mudança:** Receita (A8). 1) `h-3.5 w-3.5` → `h-4 w-4` em todo lugar, menos dentro de `<Badge>`, onde vira `h-3 w-3`. 2) `h-3 w-3` → `h-4 w-4`, menos dentro de `<Badge>` ou de pílula com `rounded-full` e `text-xs`, que ficam em 12 px. 3) `h-5 w-5` dentro de `<CardTitle>` → `h-4 w-4`. Ficam em 20 px o ícone do NeonPageHeader, da barra do celular e dos botões redondos da chamada. Dentro de `<Button>` o componente já força 16 px (button.tsx:10); trocar a classe só para não enganar quem lê. Vão entre ícone e texto: `gap-2`; `mr-1` e `gap-1` junto de ícone de 16 px → `gap-2`.
- **Arquivos:** `src/**/*.tsx com h-3 w-3, h-3.5 w-3.5 ou h-5 w-5 em CardTitle (164 arquivos têm 12 ou 14 px, contando os selos, que ficam)`
- **Aceite:** `grep -rn 'h-3.5 w-3.5' src --include=*.tsx` não mostra nada (hoje 104 linhas). Em 1366 px, /cadences e /dialer: todo ícone ao lado de texto fora de selo mede 16 x 16.
- **Impacto:** M · **Esforço:** G · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E044 — Usar JetBrains Mono só em código e identificador técnico

- **Onda:** 3 Fontes e proporções globais
- **Tipo:** Padronização
- **Problema:** Das 226 linhas com a letra de código, 128 são telefone, hora, duração, nota ou contagem.
- **Usuário percebe:** Telefones, tempos e números usam a mesma letra do resto da tela e continuam alinhados.
- **Evidência:** `src/components/contacts/ContactCard.tsx:162`, `src/components/dashboard/RecentCalls.tsx:107`, `src/components/calls/softphone/ActiveCallDisplay.tsx:113`, `src/components/network/VoipHealthScoreCard.tsx:130`, `src/components/network/AgentQualityRanking.tsx:142`, `src/components/network/QualityAlertsCard.tsx:142`, `src/pages/NetworkDiagnostics.tsx:314`, `src/pages/TollFreeNumbers.tsx:59` (226 linhas em 99 arquivos: 128 trocam (56 arquivos), 98 ficam)
- **Mudança:** Receita (A4): em telefone, ramal, vaga, data, hora, duração, nota, percentual, contagem e nome de status, `font-mono` → `tabular-nums` (se já houver tabular-nums, só apagar font-mono). Fica `font-mono` em IP, URL, rota, nome de tabela, índice ou função, id de sessão ou registro, código HTTP, JSON, regra em texto, nome de arquivo, tecla de atalho, chave e código de verificação. Pastas em que tudo troca: blf, park, contacts, callbacks, dashboard, executive, dialer/phone e calls (menos AtalhosChamadaDialog:12). Em network ficam só QualityForecastCard:184, RecommendationHistoryDrawer:189 e QualityAlertsSummaryCard:98. Em pages trocam NetworkDiagnostics (menos 239), SlaViolations:210 e 291, BlockedAccessLogs:232, OutboundCompliance:147, SLAPolicies:95, 140 e 144, SecurityMonitoring:162 e 220, TollFreeNumbers:59 e CronHealthCard:68.
- **Arquivos:** `src/components/{blf,park,contacts,callbacks,dashboard,executive,network,calls,dialer}/**/*.tsx`, `src/components/compliance/{dnc/DNCTable,ConsentHistoryViewer,calling-hours/RegionsTable}.tsx`, `src/components/admin/extensions/*.tsx`, `src/components/admin/webhook-health/HealthHeatmap.tsx (linha 43)`, `src/components/security-alerts/AlertsHeader.tsx (linha 125)`, `src/components/recordings/TranscriptionDialog.tsx`, `src/components/notifications/UnifiedNotificationDropdown.tsx`, `src/components/settings/BitrixSyncStatus.tsx (linha 298)`, `src/pages/ (lista na mudança)`
- **Aceite:** `grep -rn 'font-mono' src/components/calls src/components/contacts src/components/callbacks src/components/blf src/components/park src/components/dashboard src/components/dialer/phone src/components/executive --include=*.tsx` mostra 1 linha, a tecla de atalho (hoje 29), e `grep -rn 'font-mono' src/components/network --include=*.tsx` mostra 3 (hoje 63).
- **Impacto:** M · **Esforço:** G · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

## Onda 4 — Componentes base

### E045 — Reduzir o título do card para 16 px e o respiro para 16 px

- **Onda:** 4 Componentes base
- **Tipo:** Padronização
- **Problema:** O card nasce com 24 px de respiro e título de 24 px, igual ao título da página; 197 dos 370 títulos ficam assim.
- **Usuário percebe:** Cabe mais informação por tela e o título da página volta a ser o maior.
- **Evidência:** `src/components/ui/card.tsx:8`, `src/components/ui/card.tsx:12`, `src/components/ui/card.tsx:14`, `src/components/ui/card.tsx:61`, `src/components/ui/card.tsx:68`, `src/components/ui/card.tsx:82`, `src/components/ui/card.tsx:89`, `src/components/admin/voip/TrunkMetricsTab.tsx:77` (197 de 370 títulos sem tamanho próprio; 43 conteúdos com pt-6 e 14 com p-6 escritos na tela)
- **Mudança:** src/components/ui/card.tsx (A7 e A9): linha 8 `rounded-xl` → `rounded-lg`; linha 12 `shadow-sm` → `shadow-soft-sm`; linhas 14 e 25 apagar `hover:-translate-y-0.5` e o deslocamento equivalente; linha 61 `p-6` → `p-4`; linha 68 `text-2xl font-semibold leading-none tracking-tight` → `text-base font-semibold leading-6`; linhas 82 e 89 `p-6 pt-0` → `p-4 pt-0`. Nas telas: `<CardContent className="pt-6"` → `pt-4` (43 usos) e `p-6` em CardContent → `p-4` (14 usos), para o espaço ficar igual dos quatro lados. Número dentro de CardTitle (TrunkMetricsTab:77, 85 e 93) mantém classe própria, trocando `text-3xl` por `text-metric`. Títulos com `text-sm` ou `text-lg` próprios não são tratados aqui.
- **Arquivos:** `src/components/ui/card.tsx`, `src/components/admin/voip/TrunkMetricsTab.tsx`, `src/**/*.tsx com CardContent pt-6 ou p-6`
- **Aceite:** `grep -nE -e 'text-2xl' -e 'p-6' -e 'rounded-xl' -e 'translate-y' src/components/ui/card.tsx` não mostra nada (hoje 7 linhas). Em 1366 px, /executive: título de card com 16 px e 16 px de respiro nos quatro lados.
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** E025, E033
- **Status:** [ ]

### E046 — Usar um só cartão de indicador em todas as telas

- **Onda:** 4 Componentes base
- **Tipo:** Padronização
- **Problema:** Há 18 versões de cartão de indicador, com número de 16, 18, 20, 24, 30 e 36 px e respiro de 10 a 24 px.
- **Usuário percebe:** Os números importantes têm sempre o mesmo tamanho e lugar, e cabem mais na primeira tela.
- **Evidência:** `src/components/dashboard/StatsCard.tsx:80`, `src/components/queue/QueueMetricsCards.tsx:33`, `src/components/executive/KPICards.tsx:25`, `src/components/security-alerts/KpiStrip.tsx:31`, `src/components/alerts/AlertStatsCards.tsx:21`, `src/components/hold-alerts/HoldAlertStatsCards.tsx:27`, `src/pages/call-analytics/KpiCards.tsx:22`, `src/components/supervisor/panel/QueueMetricsGrid.tsx:31` (18 versões: 12 cartões e 6 mini-indicadores dentro de card)
- **Mudança:** Evoluir o StatsCard existente (A9). Medidas: `p-4`, rótulo `text-label text-muted-foreground` sem maiúsculas, ícone `h-4 w-4` sem caixa à direita do rótulo, número `text-metric`, variação e legenda em `text-xs` na linha do número, até 96 px. Sem `hover:-translate-y-1` nem brilho. Propriedades: title, value, icon, change, changeLabel, hint, tone (substitui glowColor), footer (barra de progresso) e `compact` (sem card, número `text-2xl font-semibold tabular-nums`). Trocar por ele: StatCard de extensions, KpiStrip, webhook-health/KpiCards, QueueMetricsCards, AlertStatsCards, HoldAlertStatsCards, call-analytics/KpiCards, KPICards, RoleStatsCards, MetricCard (PredictiveDialer:159) e KpiCard (TranslationCenter:166). Com `compact`: QueueMetricsGrid, OutboundComplianceCard:71, ConversationIntelligenceCard:148, ForecastCard:62, AgentAssistDashboardCard:104 e ExecutiveSummaryDialog:160. Textos e ordem ficam iguais.
- **Arquivos:** `src/components/dashboard/StatsCard.tsx`, `src/components/admin/extensions/StatCard.tsx`, `src/components/security-alerts/KpiStrip.tsx`, `src/components/admin/webhook-health/KpiCards.tsx`, `src/components/queue/QueueMetricsCards.tsx`, `src/components/alerts/AlertStatsCards.tsx`, `src/components/hold-alerts/HoldAlertStatsCards.tsx`, `src/pages/call-analytics/KpiCards.tsx`, `src/components/executive/KPICards.tsx`, `src/pages/roles/RoleStatsCards.tsx`, `src/pages/PredictiveDialer.tsx`, `src/pages/TranslationCenter.tsx`, `src/components/supervisor/panel/QueueMetricsGrid.tsx`, `src/components/executive/OutboundComplianceCard.tsx`, `src/components/executive/ConversationIntelligenceCard.tsx`, `src/components/executive/ForecastCard.tsx`, `src/components/executive/AgentAssistDashboardCard.tsx`, `src/components/network/ExecutiveSummaryDialog.tsx`
- **Aceite:** `grep -rnE -e 'text-3xl' -e 'text-4xl' src/components/queue/QueueMetricsCards.tsx src/components/executive/KPICards.tsx src/components/admin/extensions/StatCard.tsx` não mostra nada (hoje 20 linhas). Em 1366 px, /queue-dashboard, /executive e /alerts: número de 28 px e cartão com até 96 px de altura (mais a barra, quando houver).
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** E025, E045
- **Status:** [ ]

### E047 — Alinhar os botões às alturas 32, 36 e 40

- **Onda:** 4 Componentes base
- **Tipo:** Padronização
- **Problema:** A escala do botão é 36, 40, 44 e 48 px, sem 32 px com texto; por isso 128 botões forçam na tela 20, 24, 28 ou 32 px.
- **Usuário percebe:** Botões pequenos ficam mais fáceis de acertar e alinhados com campos e filtros.
- **Evidência:** `src/components/ui/button.tsx:10`, `src/components/ui/button.tsx:41`, `src/components/ui/button.tsx:42`, `src/components/ui/button.tsx:43`, `src/components/ui/button.tsx:46`, `src/components/calls/CrmSuggestionsCard.tsx:83`, `src/components/security-alerts/WebhookConfigDialog.tsx:241`, `src/components/ai/CallSimulation.tsx:185` (128 de 778 botões, em 68 arquivos: 50 com h-7, 43 com h-8, 27 com h-6, 8 com h-5)
- **Mudança:** 1) button.tsx (A7 e A8): canto da linha 10 `rounded-lg` → `rounded-md`; criar `xs: "h-8 px-3 text-xs"`; sm (41) → `h-9 px-3 text-sm`; tirar `rounded-*` dos tamanhos; apagar `xl` e `icon-lg`, sem uso; `lg` fica em 44 px só para as páginas públicas. 2) Nas telas, botão com `h-5` a `h-8`: com texto → `size="xs"`; só com ícone → `size="icon-sm"`; apagar da classe `h-*`, `w-*`, `px-*` e `text-*`. 3) `size="lg"` em tela de trabalho sai: CallSimulation:185 e 190 → padrão; Inbox:417 → `size="icon"`. 4) Recordings:61 (`h-12 w-12`) → `size="icon"`. 5) Apagar de button.tsx as variantes `gradient`, `neon`, `premium` e `glass` (A8), depois de trocar os 6 usos: BitrixIntegration:181 `premium` → `default`; WidgetLibrary:69 `premium` → `outline`; Alerts:27 e CallHistory:79 `neon` → `outline`; Index:97 `isEditing ? 'premium' : 'glass'` → `isEditing ? 'default' : 'outline'`; Index:107 `glass` → `outline`. As variantes de mesmo nome do Card e do Badge não entram aqui. Ficam como estão o teclado (DialpadTab), os controles redondos da chamada (ActiveCallDisplay) e DialerControlPanel:89 e 98.
- **Arquivos:** `src/components/ui/button.tsx`, `src/components/ai/CallSimulation.tsx`, `src/pages/Inbox.tsx`, `src/pages/Recordings.tsx`, `src/components/settings/BitrixIntegration.tsx`, `src/components/dashboard/WidgetLibrary.tsx`, `src/pages/Alerts.tsx`, `src/pages/CallHistory.tsx`, `src/pages/Index.tsx`, `src/**/*.tsx com Button e h-5 a h-8 na classe (68 arquivos)`
- **Aceite:** `grep -rnE '<Button[^>]*h-[5-8][ "]' src --include=*.tsx` não mostra nada (hoje 55 linhas; os outros 73 botões têm as propriedades em várias linhas e seguem a mesma receita), `grep -c 'xs: "h-8' src/components/ui/button.tsx` mostra 1 (hoje 0) e `grep -cE '^ *(gradient|neon|premium|glass):' src/components/ui/button.tsx` mostra 0 (hoje 4). Em 1366 px, /contacts: nenhum botão mede menos de 32 px.
- **Impacto:** M · **Esforço:** G · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E048 — Usar o estado de carregamento que o botão já tem

- **Onda:** 4 Componentes base
- **Tipo:** Padronização
- **Problema:** O botão já sabe travar o clique e mostrar o giro, mas nenhuma tela usa isso: 71 botões montam o giro à mão, em 56 arquivos.
- **Usuário percebe:** Ao salvar, o botão trava e mostra o giro sempre do mesmo jeito, sem risco de clique duplo.
- **Evidência:** `src/components/ui/button.tsx:60`, `src/components/ui/button.tsx:79`, `src/components/ui/button.tsx:84`, `src/components/contacts/CreateContactDialog.tsx:227`, `src/components/auth/ReauthDialog.tsx:149`, `src/components/dialer/AddContactsDialog.tsx:236`, `src/pages/VoiceSecurity.tsx:67` (0 usos de loading; 71 botões com Loader2 em 56 arquivos)
- **Mudança:** Receita para cada `<Loader2 className="... animate-spin">` dentro de `<Button>`: 1) `{salvando && <Loader2 .../>} Salvar` → `<Button loading={salvando}>Salvar</Button>`; 2) `{salvando ? <Loader2 .../> : <Save .../>} Salvar` → `loading={salvando} leftIcon={<Save className="h-4 w-4" />}`; 3) botão só com ícone → `loading={salvando}` e `{!salvando && <Icone />}`; 4) tirar `salvando` do `disabled`, porque loading já trava. O texto que muda ("Salvando...") fica. Tirar o import de Loader2 quando sobrar. Não mexer nos 33 botões de atualizar em que o próprio ícone de setas gira, nem em `<Button asChild>`, que ignora loading.
- **Arquivos:** `src/components/contacts/CreateContactDialog.tsx`, `src/components/auth/ReauthDialog.tsx`, `src/components/dialer/AddContactsDialog.tsx`, `src/pages/VoiceSecurity.tsx`, `src/**/*.tsx com Loader2 dentro de Button (56 arquivos)`
- **Aceite:** `grep -rnE '<Loader2 className="[^"]*mr-2[^"]*animate-spin' src --include=*.tsx` não mostra nada (hoje 28 linhas) e `grep -c 'animate-spin' src/components/contacts/CreateContactDialog.tsx` mostra 0 (hoje 1). Em 1366 px, /contacts, ao criar contato: o botão trava e mostra um giro só.
- **Impacto:** M · **Esforço:** G · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E049 — Igualar foco, dica e mouse em campo, lista e texto longo

- **Onda:** 4 Componentes base
- **Tipo:** Padronização
- **Problema:** O campo tem anel de foco com 40% da cor e sem afastamento, enquanto lista e texto longo usam a cor cheia com 2 px; e 54 listas vazias parecem preenchidas.
- **Usuário percebe:** O campo ativo se destaca sempre do mesmo jeito, e dá para ver quais listas faltam preencher.
- **Evidência:** `src/components/ui/input.tsx:12`, `src/components/ui/input.tsx:13`, `src/components/ui/input.tsx:8`, `src/components/ui/select.tsx:20`, `src/components/ui/textarea.tsx:11`, `src/components/ui/toggle.tsx:9` (252 campos, 132 listas (54 com dica) e 38 textos longos)
- **Mudança:** Alvo A8, a mesma receita do Button. input.tsx:12, 13 e 14: `focus-visible:ring-ring/40`, `ring-primary/30` e `ring-ring/30` com `ring-offset-0` → `focus-visible:ring-ring focus-visible:ring-offset-2`. input.tsx:8: `placeholder:text-muted-foreground` sem transparência (se a E026 já trocou, só conferir). select.tsx:20: `placeholder:text-muted-foreground` → `data-[placeholder]:text-muted-foreground`; `focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2` → as mesmas com `focus-visible:`; acrescentar `transition-colors hover:border-muted-foreground`. textarea.tsx:11: acrescentar `transition-colors hover:border-muted-foreground`. O botão e as abas já seguem a receita e não mudam.
- **Arquivos:** `src/components/ui/input.tsx`, `src/components/ui/select.tsx`, `src/components/ui/textarea.tsx`
- **Aceite:** `grep -nE -e 'ring-ring/' -e 'ring-offset-0' src/components/ui/input.tsx` não mostra nada (hoje 3 linhas), `grep -nE -e ' focus:ring' -e ' placeholder:text' src/components/ui/select.tsx` não mostra nada (hoje 1) e `grep -c 'hover:border-muted-foreground' src/components/ui/textarea.tsx` mostra 1 (hoje 0).
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** E029, E031
- **Status:** [ ]

### E050 — Mostrar o erro no próprio campo

- **Onda:** 4 Componentes base
- **Tipo:** Correção
- **Problema:** Os formulários marcam o campo com erro em 13 pontos do código, mas nenhum dos três componentes de campo muda de aparência; só o texto abaixo fica vermelho.
- **Usuário percebe:** O campo que precisa de correção fica com a borda vermelha e é encontrado na hora.
- **Evidência:** `src/components/ui/form.tsx:95`, `src/components/ui/input.tsx:12`, `src/components/ui/textarea.tsx:11`, `src/components/ui/select.tsx:20`, `src/components/security-alerts/WebhookConfigDialog.tsx:127`, `src/components/compliance/calling-hours/RegionFormDialog.tsx:103` (13 marcações de erro: 1 no formulário comum, 5 em WebhookConfigDialog e 7 em RegionFormDialog)
- **Mudança:** Acrescentar em input.tsx (texto base da linha 8), textarea.tsx:11 e select.tsx:20 as mesmas duas classes: `aria-[invalid=true]:border-destructive aria-[invalid=true]:focus-visible:ring-destructive`. Como o input tem variantes com `hover:border-*`, incluir também `aria-[invalid=true]:hover:border-destructive`, para o vermelho não sumir com o mouse. As telas não mudam: form.tsx:95 e os dois formulários citados já informam o erro. A mensagem abaixo do campo continua.
- **Arquivos:** `src/components/ui/input.tsx`, `src/components/ui/textarea.tsx`, `src/components/ui/select.tsx`
- **Aceite:** `grep -L 'aria-\[invalid' src/components/ui/input.tsx src/components/ui/textarea.tsx src/components/ui/select.tsx` não lista nada (hoje lista os 3). Em 1366 px, no cadastro de região dos horários de chamada, salvar vazio deixa os campos obrigatórios com borda vermelha.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E051 — Usar letra de 16 px nos campos no celular

- **Onda:** 4 Componentes base
- **Tipo:** Correção
- **Problema:** Em 375 px, 171 dos 177 campos medidos têm letra de 14 px, e abaixo de 16 px o iPhone amplia a tela sozinho ao tocar no campo.
- **Usuário percebe:** Ao tocar num campo no celular, a tela fica parada e o texto digitado aparece maior.
- **Evidência:** `src/components/ui/input.tsx:8`, `src/components/ui/select.tsx:20`, `src/components/ui/textarea.tsx:11`, `src/components/ui/command.tsx:47`, `src/components/dialer/phone/DeviceNameSetting.tsx:27`, `src/components/calls/CrmSuggestionsCard.tsx:132`, `src/pages/Inbox.tsx:337`, `src/components/translation/LiveTranslationPanel.tsx:84` (254 Input, 132 SelectTrigger e 38 Textarea; 29 deles com tamanho próprio menor)
- **Mudança:** Regra A3 (campo: 16 px abaixo de 768 px, 14 px acima). 1) Na classe base de input.tsx:8, select.tsx:20, textarea.tsx:11 e command.tsx:47: "text-sm" → "text-base md:text-sm" (o "file:text-sm" do input fica). O SearchInput herda do Input. 2) Tirar text-xs, text-sm e text-[11px] do className destes campos, porque a classe da tela anula a base: Input em WebhookSecretsCard:284, CrmSuggestionsCard:132, TranscriptList:78, DialerControlPanel:135, DeviceNameSetting:27, RoleAuditTrail:209; SelectTrigger em MeetingSummaryCard:167, AudioOutputSelector:58, TranscriptList:87 e 97, RecommendationHistoryDrawer:111, 119 e 129, AlertsTrendChart:170 e 180, Skills:174, Deals:149, RoleAuditTrail:217; Textarea em AICallAnalysis:261, MeetingSummaryCard:206, AddContactsDialog:291, Knowledge:217, RoutingRules:158 e 175, Inbox:337. 3) Nos campos sem componente (LiveTranslationPanel:84, VoiceAssistantDialog:503, SurveysPanel:79 e 101), trocar o tamanho por "text-base md:text-sm".
- **Arquivos:** `src/components/ui/input.tsx`, `src/components/ui/select.tsx`, `src/components/ui/textarea.tsx`, `src/components/ui/command.tsx`, `20 arquivos de tela listados na mudança`
- **Aceite:** `grep -c "text-base md:text-sm" src/components/ui/input.tsx src/components/ui/select.tsx src/components/ui/textarea.tsx src/components/ui/command.tsx` retorna 1 em cada (hoje 0 nos quatro). Em 375 px, em /inbox, /deals e /contacts, todo campo tem letra de 16 px; em 1366 px, 14 px.
- **Impacto:** A · **Esforço:** G · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E052 — Compactar as linhas das tabelas para 40 px

- **Onda:** 4 Componentes base
- **Tipo:** Ajuste
- **Problema:** Em 1366x768 nenhuma das 34 tabelas medidas mostra 8 linhas, porque a linha mais comum tem 73 px de altura.
- **Usuário percebe:** Cabem quase o dobro de linhas na tela, com menos rolagem.
- **Evidência:** `src/components/ui/table.tsx:67`, `src/components/ui/table.tsx:56`, `src/components/ui/table.tsx:42`, `src/pages/Recordings.tsx:123`, `src/pages/GeoBlocking.tsx:102`, `src/pages/Scorecards.tsx:252`, `src/components/compliance/dnc/DNCTable.tsx:94` (273 células e 258 cabeçalhos em 44 tabelas (33 arquivos); 26 botões de 36 ou 40 px dentro de linha)
- **Mudança:** Padrão A9 (linha 40, cabeçalho 36). table.tsx:67: "p-4" → "h-10 px-4 py-2". :56: "h-12 px-4 … font-semibold text-xs uppercase tracking-wider" → "h-9 px-4 … text-label uppercase". :42: deixar só "hover:bg-muted/30", sem "hover:shadow-[inset_0_0_20px…]" (se a E033 já tirou, só conferir). Para o botão não esticar a linha, os que ficam dentro de célula vão a 32 px (A8): size="icon" → size="icon-sm" em WebhookSecretsCard:197, 210, 219, 228; DNCTable:94; RegionsTable:108, 116; HoldAlertsTable:109; Recordings:123, 126, 129, 130; GeoBlocking:102; IPWhitelist:132, 187; RolesTable:73. size="sm" → size="xs" (criado na E047) em RedactionLogCard:150; RateLimitDashboard:106, 134; Scorecards:252, 257; PasswordResetApproval:184, 192; IPWhitelist:158; ClientErrors:172; SecurityAuditDashboard:307. No celular esses botões ganham "max-md:h-11" (e "max-md:w-11" nos de ícone).
- **Arquivos:** `src/components/ui/table.tsx`, `15 arquivos de tabela listados na mudança`
- **Aceite:** `grep -cE -e "h-12 px-4" -e "p-4 align-middle" -e "hover:shadow" src/components/ui/table.tsx` retorna 0 (hoje 3). Em 1366 px, em /recordings e /geo-blocking, linha de uma só linha de texto mede de 40 a 48 px.
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** E025, E047
- **Status:** [ ]

### E053 — Fixar o cabeçalho das tabelas longas

- **Onda:** 4 Componentes base
- **Tipo:** Ajuste
- **Problema:** O cabeçalho some ao rolar em todas as 44 tabelas, porque nenhuma tem cabeçalho fixo nem altura máxima.
- **Usuário percebe:** O nome de cada coluna continua à vista enquanto a lista rola.
- **Evidência:** `src/components/ui/table.tsx:7`, `src/components/ui/table.tsx:56`, `src/pages/AuditLogs.tsx:243`, `src/pages/TopicDetection.tsx:284`, `src/components/compliance/HolidaysManager.tsx:126`, `src/components/compliance/DNCImportLogs.tsx:43`, `src/pages/admin/SecurityAuditDashboard.tsx:280`, `src/pages/SecurityMonitoring.tsx:214` (44 tabelas em 33 arquivos, 0 com cabeçalho fixo; 8 com rolagem dupla em 7 arquivos)
- **Mudança:** 1) table.tsx:7: "relative w-full overflow-auto scrollbar-thin" → somar "md:max-h-[calc(100dvh-12rem)]". O fixo só funciona com altura máxima no contêiner que rola; tabela curta não muda. 2) table.tsx:56: somar "sticky top-0 z-sticky bg-card shadow-[inset_0_-1px_0_hsl(var(--border))]" (z-sticky é a camada 20 do A7, criada na E035; a sombra substitui a borda, que não acompanha o cabeçalho fixo). 3) Tirar o <ScrollArea className="h-[500px]"> em volta da tabela, que anularia o fixo, e manter o conteúdo: ConsentHistoryViewer:37, DNCImportLogs:43, HolidaysManager:126, AuditLogs:243, TopicDetection:284, SecurityMonitoring:214, SecurityAuditDashboard:280 e 325. Em SecurityMonitoring, os das linhas 110 e 142 não envolvem tabela e ficam. Apagar o import de ScrollArea onde sobrar sem uso.
- **Arquivos:** `src/components/ui/table.tsx`, `src/components/compliance/ConsentHistoryViewer.tsx`, `src/components/compliance/DNCImportLogs.tsx`, `src/components/compliance/HolidaysManager.tsx`, `src/pages/AuditLogs.tsx`, `src/pages/TopicDetection.tsx`, `src/pages/SecurityMonitoring.tsx`, `src/pages/admin/SecurityAuditDashboard.tsx`
- **Aceite:** `grep -c "sticky top-0" src/components/ui/table.tsx` retorna 1 (hoje 0). Em 1366x768, em /audit-logs com 20 linhas ou mais, rolar até o fim mantém o cabeçalho visível e há uma só barra de rolagem na tabela.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** E035, E052
- **Status:** [ ]

### E054 — Migrar as 9 tabelas escritas à mão para o componente Table

- **Onda:** 4 Componentes base
- **Tipo:** Padronização
- **Problema:** Nove listagens usam <table> escrita à mão, com altura, cabeçalho e alinhamento diferentes das outras 44 tabelas.
- **Usuário percebe:** Todas as listas passam a ter a mesma cara, com números alinhados e cabeçalho fixo.
- **Evidência:** `src/components/executive/RealtimeQualityDashboard.tsx:153`, `src/components/financial/AgentFinancialLeaderboard.tsx:59`, `src/components/network/AgentQualityRanking.tsx:117`, `src/components/network/QualityAlertsCard.tsx:127`, `src/pages/NetworkDiagnostics.tsx:298`, `src/pages/Skills.tsx:151`, `src/pages/ConcurrencyConflicts.tsx:201`, `src/pages/Colaboradores.tsx:149` (9 listagens em 9 arquivos (a nona é TopTablesCard.tsx:21))
- **Mudança:** Receita única: <table> → <Table>, <thead> → <TableHeader>, <tbody> → <TableBody>, <tr> → <TableRow>, <th> → <TableHead>, <td> → <TableCell>, importados de @/components/ui/table. Tirar das tags as classes de tamanho e borda (w-full, text-sm, p-2, py-2, py-3, border-b) e o <div className="overflow-x-auto"> de fora, porque o componente já rola. Manter larguras, onClick e chaves. Números com "text-right tabular-nums" no título e na célula: NetworkDiagnostics MOS, Jitter, Loss e RTT (:304-307 e :317-320); QualityAlertsCard MOS, Slope, Jitter e RTT (:132-135 e :148-151); as 4 colunas de número de AgentQualityRanking (:142-149); MOS de RealtimeQualityDashboard. Em AgentQualityRanking, o SortHeader (:85-94) passa a devolver <TableHead> com o mesmo clique. Em Skills:175, o seletor h-7 vai a h-8. Ficam de fora HealthHeatmap (mapa de calor) e as 2 tabelas de vitrine.
- **Arquivos:** `src/components/executive/RealtimeQualityDashboard.tsx`, `src/components/financial/AgentFinancialLeaderboard.tsx`, `src/components/network/AgentQualityRanking.tsx`, `src/components/network/QualityAlertsCard.tsx`, `src/pages/NetworkDiagnostics.tsx`, `src/pages/Skills.tsx`, `src/pages/ConcurrencyConflicts.tsx`, `src/pages/Colaboradores.tsx`, `src/pages/admin/database-health/TopTablesCard.tsx`
- **Aceite:** `grep -rl "<table" src/pages src/components --include=*.tsx --exclude-dir=ui --exclude-dir=marketing --exclude=HealthHeatmap.tsx` não lista nada (hoje lista 9 arquivos).
- **Impacto:** M · **Esforço:** M · **Risco:** B
- **Depende de:** E052, E053
- **Status:** [ ]

### E055 — Alinhar à direita os números das tabelas

- **Onda:** 4 Componentes base
- **Tipo:** Ajuste
- **Problema:** Em 13 arquivos, 41 colunas de número ficam à esquerda ou ao centro, e os valores não se comparam na vertical.
- **Usuário percebe:** Os números ficam um embaixo do outro, fáceis de comparar.
- **Evidência:** `src/components/ranking/AgentRankingTable.tsx:50`, `src/components/ranking/AgentRankingTable.tsx:48`, `src/components/ranking/AgentRankingTable.tsx:21`, `src/pages/admin/VoiceQuality.tsx:119`, `src/pages/admin/VoiceQuality.tsx:130`, `src/pages/RateLimitDashboard.tsx:97`, `src/components/executive/VoipInfrastructureTab.tsx:102`, `src/pages/SlaViolations.tsx:183` (41 colunas em 13 arquivos)
- **Mudança:** Receita: "text-right tabular-nums" no <TableHead> e no <TableCell> da mesma coluna; bloco flex dentro da célula ganha "justify-end". Colunas (título; célula): ExtensionsTable 55, 58, 59 (92, 110, 115); LDAPLogsTab 29-33 (50-60); VoipInfrastructureTab 102-104 (118-130); AgentRankingTable 50-54 (69-87); DNCImportLogs 49-52 (71-80); HoldAlertsTable 61 (93-98); TopicDetection 289-290 (302-307); RateLimitDashboard 97, 120, 148 (103, 126-127, 153-155); Scorecards 228 (240); SlaViolations 183, 261 (210, 291); Recordings, Duração, Participantes e Tamanho, 109-110 (117-119); OutboundCompliance 191-192 (210-215); VoiceQuality 119-122 (130-133). Em AgentRankingTable: "Rank" → "Posição" (:48); tirar o selo em volta de Chamadas (:69) e Pontuação (:84); medalhas :21 "h-6 w-6 text-gray-400" → "h-4 w-4 text-muted-foreground" e :22 "h-6 w-6 text-amber-600 dark:text-amber-400" → "h-4 w-4 text-warning".
- **Arquivos:** `src/components/admin/extensions/ExtensionsTable.tsx`, `src/components/admin/ldap/LDAPLogsTab.tsx`, `src/components/compliance/DNCImportLogs.tsx`, `src/components/executive/VoipInfrastructureTab.tsx`, `src/components/hold-alerts/HoldAlertsTable.tsx`, `src/components/ranking/AgentRankingTable.tsx`, `src/pages/TopicDetection.tsx`, `src/pages/RateLimitDashboard.tsx`, `src/pages/Scorecards.tsx`, `src/pages/SlaViolations.tsx`, `src/pages/Recordings.tsx`, `src/pages/OutboundCompliance.tsx`, `src/pages/admin/VoiceQuality.tsx`
- **Aceite:** `grep -LF "text-right tabular-nums" src/components/admin/extensions/ExtensionsTable.tsx src/components/admin/ldap/LDAPLogsTab.tsx src/components/compliance/DNCImportLogs.tsx src/components/executive/VoipInfrastructureTab.tsx src/components/hold-alerts/HoldAlertsTable.tsx src/components/ranking/AgentRankingTable.tsx src/pages/TopicDetection.tsx src/pages/RateLimitDashboard.tsx src/pages/Scorecards.tsx src/pages/SlaViolations.tsx src/pages/Recordings.tsx src/pages/OutboundCompliance.tsx src/pages/admin/VoiceQuality.tsx` não lista nenhum arquivo (hoje lista os 13). Em 1366 px, em /ranking, o título e os valores de cada coluna de número terminam na mesma linha vertical.
- **Impacto:** M · **Esforço:** M · **Risco:** B
- **Depende de:** E052
- **Status:** [ ]

### E056 — Igualar modal, confirmação e painel lateral

- **Onda:** 4 Componentes base
- **Tipo:** Padronização
- **Problema:** As três janelas do sistema usam 2 películas, 2 fundos, 2 cantos e 3 sombras diferentes, em 86 usos.
- **Usuário percebe:** Toda janela que abre tem o mesmo fundo, o mesmo canto e os botões no mesmo lugar.
- **Evidência:** `src/components/ui/dialog.tsx:22`, `src/components/ui/dialog.tsx:40`, `src/components/ui/dialog.tsx:47`, `src/components/ui/dialog.tsx:78`, `src/components/ui/alert-dialog.tsx:19`, `src/components/ui/alert-dialog.tsx:37`, `src/components/ui/sheet.tsx:22`, `src/components/ui/sheet.tsx:32` (64 modais, 15 confirmações e 7 painéis laterais, corrigidos em 3 arquivos)
- **Mudança:** Padrão A5 e A7. Película: dialog:22 "bg-black/60 backdrop-blur-sm", alert-dialog:19 e sheet:22 "bg-black/80" → "bg-black/60" nos três. Superfície: dialog:40 "bg-card/95 backdrop-blur-xl", alert-dialog:37 e sheet:32 "bg-background" → "bg-card". Sombra: "shadow-lg" de alert-dialog:37 e sheet:32 → "shadow-soft-lg"; a do dialog já mudou na E033. O canto "rounded-lg" vem da E013 e o título de 16 px, da E042. O padding de 24 px fica. Cabeçalho (alert-dialog:47, sheet:71): "space-y-2" → "space-y-1.5". Rodapé (dialog:68, alert-dialog:52, sheet:76): "sm:space-x-2" → "gap-2", para os botões não colarem no celular. alert-dialog:86: tirar "mt-2 sm:mt-0" do Cancelar.
- **Arquivos:** `src/components/ui/dialog.tsx`, `src/components/ui/alert-dialog.tsx`, `src/components/ui/sheet.tsx`
- **Aceite:** `grep -cE -e "bg-black/80" -e "sm:space-x-2" -e "text-lg" -e "bg-background " src/components/ui/dialog.tsx src/components/ui/alert-dialog.tsx src/components/ui/sheet.tsx` retorna 0 nos três (hoje todos têm ao menos 1). Em 375 px, os botões do rodapé ficam empilhados com 8 px entre eles.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** E013, E033, E042
- **Status:** [ ]

### E057 — Dar área de toque ao X de fechar e soltar a busca rápida dele

- **Onda:** 4 Componentes base
- **Tipo:** Correção
- **Problema:** O X de fechar tem 16 px de área clicável em modal e painel lateral, e na busca rápida ele divide a linha com o campo de digitar.
- **Usuário percebe:** Fechar uma janela exige menos mira, no mouse e no dedo.
- **Evidência:** `src/components/ui/dialog.tsx:53`, `src/components/ui/dialog.tsx:54`, `src/components/ui/sheet.tsx:60`, `src/components/ui/sheet.tsx:61`, `src/components/ui/command.tsx:29`, `src/components/ui/command.tsx:42`, `src/components/layout/CommandPalette.tsx:167` (2 componentes, 71 janelas; 1 busca rápida sem título para leitor de tela)
- **Mudança:** Padrão A8 (botão só com ícone: 32 px, 44 px no celular). dialog:53-54 e sheet:60-61: "absolute right-4 top-4 rounded-sm …" → "absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-md max-md:h-11 max-md:w-11 …", com "focus-visible:" no lugar de "focus:"; o ícone segue em 16 px. DialogHeader (dialog:63) e SheetHeader (sheet:71): somar "px-8 sm:pl-0 sm:pr-8", para título longo não passar por baixo do X. Busca rápida: em command.tsx:42, "px-3" → "pl-3 pr-12"; dentro do DialogContent de command.tsx:29, antes do <Command>, incluir <DialogTitle className="sr-only">Buscar no sistema</DialogTitle>. O texto "Close" do botão é da E146.
- **Arquivos:** `src/components/ui/dialog.tsx`, `src/components/ui/sheet.tsx`, `src/components/ui/command.tsx`
- **Aceite:** `grep -c "right-4 top-4" src/components/ui/dialog.tsx src/components/ui/sheet.tsx` retorna 0 nos dois (hoje 1 e 1). `grep -c "DialogTitle" src/components/ui/command.tsx` retorna ao menos 2 (hoje 0). Em 375 px, o X mede 44x44 px e não cobre o título nem o campo da busca rápida.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E058 — Pintar de vermelho toda confirmação de exclusão

- **Onda:** 4 Componentes base
- **Tipo:** Correção
- **Problema:** Em 6 das 13 confirmações de exclusão, o botão que apaga tem a mesma cor de qualquer botão de confirmar.
- **Usuário percebe:** Quem vai apagar algo percebe pela cor antes de clicar.
- **Evidência:** `src/components/ui/alert-dialog.tsx:76`, `src/components/admin/webhook-health/WebhookSecretsCard.tsx:333`, `src/pages/CallPark.tsx:219`, `src/pages/Trackers.tsx:175`, `src/pages/RingGroups.tsx:215`, `src/pages/CallQueues.tsx:218`, `src/pages/Cadences.tsx:515`, `src/components/compliance/HolidaysManager.tsx:173` (13 exclusões: 6 sem vermelho e 7 com vermelho escrito à mão)
- **Mudança:** 1) alert-dialog.tsx: importar o tipo, `import { type VariantProps } from "class-variance-authority";`. Em :72-76, AlertDialogAction passa a aceitar a propriedade variant (somar `& VariantProps<typeof buttonVariants>` ao tipo das propriedades e ler `variant` junto de `className`) e "cn(buttonVariants(), className)" → "cn(buttonVariants({ variant }), className)". 2) Incluir variant="destructive", como primeira propriedade, nas 6 sem cor: WebhookSecretsCard:333, CallPark:219, Trackers:175, RingGroups:215, CallQueues:218, Cadences:515. 3) Nas 7 pintadas à mão, trocar className="bg-destructive text-destructive-foreground hover:bg-destructive/90" por variant="destructive", também como primeira propriedade: PasskeyManager:301, HolidaysManager:173, DNCTable:107, PredictiveDialerPanel:250, Voicemail:201, CallFlowDesigner:339, SuccessPlans:122. Não mudam: AnomalyDetectionCard:297 (Aplicar) e SessionManagement:172 (Encerrar), que não apagam nada.
- **Arquivos:** `src/components/ui/alert-dialog.tsx`, `src/components/admin/webhook-health/WebhookSecretsCard.tsx`, `src/pages/CallPark.tsx`, `src/pages/Trackers.tsx`, `src/pages/RingGroups.tsx`, `src/pages/CallQueues.tsx`, `src/pages/Cadences.tsx`, `src/components/auth/PasskeyManager.tsx`, `src/components/compliance/HolidaysManager.tsx`, `src/components/compliance/dnc/DNCTable.tsx`, `src/components/dialer/PredictiveDialerPanel.tsx`, `src/pages/Voicemail.tsx`, `src/pages/CallFlowDesigner.tsx`, `src/pages/SuccessPlans.tsx`
- **Aceite:** `grep -c "buttonVariants(), className" src/components/ui/alert-dialog.tsx` retorna 0 (hoje 1). `grep -rlzP "<AlertDialogAction\s+variant=.destructive." src --include=*.tsx` lista 13 arquivos (hoje nenhum). Em /trackers, o botão que confirma a exclusão é vermelho.
- **Impacto:** M · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E059 — Reunir cores e nomes de status num selo só

- **Onda:** 4 Componentes base
- **Tipo:** Padronização
- **Problema:** A cor de gravidade é decidida em 7 funções diferentes, e em uma delas o alerta crítico sai verde.
- **Usuário percebe:** Crítico, aviso e informativo têm sempre a mesma cor e o mesmo nome em qualquer tela.
- **Evidência:** `src/components/contacts/ContactAlertsDropdown.tsx:67`, `src/components/contacts/ContactAlertsDropdown.tsx:70`, `src/components/alerts/CallAlertsList.tsx:38`, `src/pages/AlertHistory.tsx:31`, `src/pages/SecurityMonitoring.tsx:43`, `src/components/call-history/CallSessionsList.tsx:24`, `src/components/call-history/CallDetailDialog.tsx:40`, `src/components/ui/badge.tsx:19` (7 funções de gravidade, 2 de sentimento e 66 de 500 selos com fundo pintado à mão)
- **Mudança:** 1) Criar src/components/ui/status-badge.tsx: <StatusBadge tipo="gravidade" ou "sentimento" ou "prioridade" valor={…} />, sempre com ícone de 12 px e texto. 2) Em src/lib/labels.ts, o mapa único valor → nome e variante do Badge. Gravidade: critical Crítico e error Erro (subtle-destructive), warning Aviso (subtle-warning), info Informativo (subtle-info), success Resolvido (subtle-success). Sentimento: positive Positivo (subtle-success), neutral Neutro (secondary), negative Negativo (subtle-destructive). Prioridade: urgent Urgente (subtle-destructive), high Alta (subtle-warning), normal Normal e low Baixa (secondary). Valor fora do mapa: secondary com o próprio texto. 3) Apagar as funções e usar o selo em AlertHistory:31, SecurityDashboard:29, SecurityMonitoring:43, UnifiedNotificationDropdown:246, ContactAlertsDropdown:67, CallAlertsList:38, ContactAlertsList:39, CallDetailDialog:40, CallSessionsList:24 e ScheduledCallbacksList:125 e 140. 4) Selos com fundo à mão (<Badge className="bg-…">): trocar pela variante subtle-* da mesma cor. 5) Em badge.tsx:19-44, apagar as variantes outline-success, outline-warning, outline-destructive e outline-info.
- **Arquivos:** `src/components/ui/status-badge.tsx (novo)`, `src/lib/labels.ts`, `src/components/ui/badge.tsx`, `as 10 telas da mudança`, `busca: grep -rnE "<Badge[^>]*bg-" src --include=*.tsx`
- **Aceite:** `grep -rnE -e "(const|function) getSeverity(Badge|Color)" -e "(const|function) getSentimentBadge" src --include=*.tsx` não lista nada (hoje 9 linhas). No menu de alertas de contato, o alerta crítico aparece vermelho com o texto "Crítico".
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E060 — Trocar as buscas feitas à mão pelo SearchInput

- **Onda:** 4 Componentes base
- **Tipo:** Padronização
- **Problema:** Existem 26 buscas montadas à mão contra 5 com o componente pronto, e só estas têm botão de limpar e a tecla Esc.
- **Usuário percebe:** Toda busca tem a mesma lupa, um X para limpar e aceita a tecla Esc.
- **Evidência:** `src/components/ui/search-input.tsx:94`, `src/components/ui/search-input.tsx:123`, `src/pages/CallLibrary.tsx:118`, `src/pages/AuditLogs.tsx:202`, `src/pages/RingGroups.tsx:129`, `src/components/compliance/DNCListManager.tsx:79`, `src/components/admin/extensions/ExtensionsFilters.tsx:25`, `src/pages/Inbox.tsx:129` (26 buscas manuais em 26 arquivos, mais 1 sem lupa em Inbox.tsx)
- **Mudança:** 1) search-input.tsx:108: somar "[&::-webkit-search-cancel-button]:hidden", que tira o segundo X do Chrome; :123: "h-7 w-7" → "h-8 w-8" e :125 "h-3.5 w-3.5" → "h-4 w-4". 2) Nos 26 arquivos: <div className="relative"><Search className="absolute…"/><Input className="pl-9" value onChange={(e) => setX(e.target.value)}/></div> → <SearchInput value={x} onValueChange={setX} placeholder="…" ariaLabel="Buscar …" />. Largura (w-48, w-56, flex-1) vai em wrapperClassName; h-8, pl-7 e text-xs saem. Quem faz mais de uma coisa ao digitar mantém tudo, como ClientErrors:91: onValueChange={(v) => { setRouteFilter(v); setPage(0); }}. 3) Inbox:129, busca sem lupa, recebe a mesma troca. Apagar os imports de Search e Input que sobrarem. Textos e filtros não mudam.
- **Arquivos:** `src/components/ui/search-input.tsx`, `src/pages/Inbox.tsx`, `src/components/admin/extensions/ExtensionsFilters.tsx`, `src/components/observability/SecurityRlsTab.tsx`, `src/components/compliance/DNCListManager.tsx`, `src/components/recordings/TranscriptionDialog.tsx`, `src/components/calls/live-transcription/TranscriptList.tsx`, `src/components/hold-alerts/HoldAlertsFilters.tsx`, `src/components/call-history/CallDetailDialog.tsx`, `src/components/dialer/AddContactsDialog.tsx`, `src/pages/CallLibrary.tsx`, `src/pages/AuditLogs.tsx`, `src/pages/TopicDetection.tsx`, `src/pages/RateLimitDashboard.tsx`, `src/pages/Knowledge.tsx`, `src/pages/NotificationCenter.tsx`, `src/pages/AlertHistory.tsx`, `src/pages/BlockedAccessLogs.tsx`, `src/pages/Colaboradores.tsx`, `src/pages/Roles.tsx`, `src/pages/RingGroups.tsx`, `src/pages/Accounts.tsx`, `src/pages/CallQueues.tsx`, `src/pages/BlfBoard.tsx`, `src/pages/BattleCards.tsx`, `src/pages/admin/ClientErrors.tsx`, `src/pages/admin/database-health/IndexUsageCard.tsx`, `src/pages/roles/RoleAuditTrail.tsx`
- **Aceite:** `grep -rlzP "<Search\s[^>]*absolute" src/pages src/components --include=*.tsx --exclude-dir=ui` não lista nada (hoje 26 arquivos). Em /audit-logs, digitar na busca mostra um só X, e Esc limpa o texto.
- **Impacto:** M · **Esforço:** G · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E061 — Trocar a paleta solta pelas cores do tema

- **Onda:** 4 Componentes base
- **Tipo:** Padronização
- **Problema:** Há 105 usos de cor fixa da paleta em 32 arquivos de tela, que não acompanham o tema claro nem os 5 temas de cor.
- **Usuário percebe:** Verde, amarelo e vermelho passam a ser os mesmos em todas as telas e continuam legíveis no tema claro.
- **Evidência:** `src/components/executive/VoipInfrastructureTab.tsx:13`, `src/components/executive/VoipInfrastructureTab.tsx:20`, `src/components/observability/constants.tsx:16`, `src/components/observability/constants.tsx:22`, `src/pages/ObservabilityDashboard.tsx:113`, `src/pages/SecurityMonitoring.tsx:164`, `src/components/executive/ForecastCard.tsx:64`, `src/pages/Renewals.tsx:116` (125 usos em 35 arquivos; 105 em 32 entram nesta etapa)
- **Mudança:** Trocar pela tabela de migração "Cor" do PADRAO-ALVO, mantendo a transparência (/10, /20…): emerald e green → success; amber, yellow e orange → warning; red → destructive; blue e cyan → info; purple e pink → text-accent-foreground; gray → muted-foreground. Valem text-, bg-, border-, ring-. O par "text-emerald-600 dark:text-emerald-400" vira só "text-success", e "bg-emerald-50 border-emerald-200" vira "bg-success/10 border-success/20". Maiores: VoipInfrastructureTab (16), observability/constants (10), ObservabilityDashboard (9), SecurityMonitoring (6), DNCImportLogs (5). Os outros 27 saem do comando do aceite. Selo com fundo à mão que ainda existir usa a variante subtle-* da E059. Ficam de fora: ThemeToggle:16-20 (amostras dos 5 temas), AchievementCelebration:8-18 (cor do metal da medalha) e ui/toast.tsx, que a E065 apaga.
- **Arquivos:** `src/components/compliance/ConsentHistoryViewer.tsx`, `src/components/compliance/DNCImportLogs.tsx`, `src/components/contacts/ContactAlertsDropdown.tsx`, `src/components/executive/CustomerSuccessCard.tsx`, `src/components/executive/DashboardCharts.tsx`, `src/components/executive/DealPipelineTrendCard.tsx`, `src/components/executive/ForecastCard.tsx`, `src/components/executive/GoalsComparisonSection.tsx`, `src/components/executive/KPICards.tsx`, `src/components/executive/TrendIndicator.tsx`, `src/components/executive/VoipInfrastructureTab.tsx`, `src/components/gamification/WeeklyRanking.tsx`, `src/components/notification-center/constants.ts`, `src/components/observability/ErrorsTab.tsx`, `src/components/observability/SecurityRlsTab.tsx`, `src/components/observability/constants.tsx`, `src/components/ranking/AgentRankingTable.tsx`, `src/components/security-alerts/WebhookConfigDialog.tsx`, `src/pages/Colaboradores.tsx`, `src/pages/ContactInsights.tsx`, `src/pages/ExecutiveDashboard.tsx`, `src/pages/GeoBlocking.tsx`, `src/pages/HotDesking.tsx`, `src/pages/NumberPorting.tsx`, `src/pages/ObservabilityDashboard.tsx`, `src/pages/OutboundCompliance.tsx`, `src/pages/PasswordResetApproval.tsx`, `src/pages/Renewals.tsx`, `src/pages/SecurityMonitoring.tsx`, `src/pages/SuccessPlans.tsx`, `src/pages/TopicDetection.tsx`, `src/pages/VirtualFax.tsx`
- **Aceite:** `grep -rlE "(text|bg|border|ring|from|to|via|shadow)-(red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-[0-9]" src/pages src/components --include=*.tsx --include=*.ts --exclude-dir=ui --exclude-dir=__tests__ --exclude=ThemeToggle.tsx --exclude=AchievementCelebration.tsx` não lista nada (hoje 32 arquivos).
- **Impacto:** M · **Esforço:** G · **Risco:** B
- **Depende de:** E027
- **Status:** [ ]

### E062 — Usar as cores do tema nos gráficos

- **Onda:** 4 Componentes base
- **Tipo:** Padronização
- **Problema:** Cinco arquivos de gráfico têm 25 cores escritas à mão, que ficam iguais mesmo quando a pessoa troca o tema.
- **Usuário percebe:** Os gráficos acompanham o tema escolhido, e a mesma cor quer dizer a mesma coisa em todos.
- **Evidência:** `src/components/alerts/AlertsTrendChart.tsx:123`, `src/components/alerts/AlertsTrendChart.tsx:127`, `src/components/alerts/AlertsTrendChart.tsx:269`, `src/components/dashboard/HoldTrendChart.tsx:180`, `src/components/dashboard/HoldTrendChart.tsx:212`, `src/components/executive/DashboardCharts.tsx:143`, `src/hooks/useContactInsights.ts:58`, `src/hooks/useAgentRanking.ts:44` (25 cores fixas em 5 arquivos)
- **Mudança:** AlertsTrendChart:123, 206, 207 e 269: "hsl(45, 93%, 47%)" → "hsl(var(--warning))"; :127 → "hsl(var(--chart-2))". HoldTrendChart:180, 181, 212 e 230: "hsl(142, 76%, 36%)" → "hsl(var(--success))". DashboardCharts:143 (Tempo Total) → "hsl(var(--call-hold))", :144 (Eventos) → "hsl(var(--chart-2))", :145 (Média) → "hsl(var(--chart-1))", para as três barras não serem o mesmo laranja. useContactInsights:58-67: positive, high e estabelecido → "hsl(var(--success))"; medium e em_desenvolvimento → "hsl(var(--warning))"; negative e low → "hsl(var(--destructive))"; neutral → "hsl(var(--muted-foreground))" (neutro é cinza na E059); novo → "hsl(var(--info))"; vip → "hsl(var(--chart-2))". useAgentRanking:44-46: → "hsl(var(--info))", "hsl(var(--foreground))" e "hsl(var(--muted-foreground))", distintas das 5 já usadas.
- **Arquivos:** `src/components/alerts/AlertsTrendChart.tsx`, `src/components/dashboard/HoldTrendChart.tsx`, `src/components/executive/DashboardCharts.tsx`, `src/hooks/useContactInsights.ts`, `src/hooks/useAgentRanking.ts`
- **Aceite:** `grep -nE -e "hsl\([0-9]" -e "#[0-9a-fA-F]{6}" src/components/alerts/AlertsTrendChart.tsx src/components/dashboard/HoldTrendChart.tsx src/components/executive/DashboardCharts.tsx src/hooks/useContactInsights.ts src/hooks/useAgentRanking.ts` não lista nada (hoje 25 linhas). Em /executive e /contacts/insights, os gráficos mantêm as mesmas séries e legendas.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E063 — Manter um só bloco de carregamento e acertar o do gráfico

- **Onda:** 4 Componentes base
- **Tipo:** Padronização
- **Problema:** Há dois componentes de espera com o mesmo nome e animações diferentes, e o segundo ignora a altura: as 14 barras do gráfico em espera saem todas com 16 px.
- **Usuário percebe:** A tela de espera se parece com a tela que vai abrir e anima igual em todo o sistema.
- **Evidência:** `src/components/ui/skeleton.tsx:4`, `src/components/ui/skeleton-loader.tsx:8`, `src/components/ui/skeleton-loader.tsx:59`, `src/components/ui/skeleton-loader.tsx:77`, `src/components/ui/skeleton-loader.tsx:88`, `src/components/ui/skeleton-loader.tsx:220`, `src/components/navigation/RouteSuspenseFallback.tsx:4` (69 arquivos usam skeleton.tsx; 1 usa skeleton-loader.tsx, só o SkeletonDashboard)
- **Mudança:** Tudo em skeleton-loader.tsx. 1) Apagar o Skeleton local (:3-15) e importar o de "@/components/ui/skeleton", que já repassa style; SkeletonProps fica só com className. 2) :88: "Math.random() * 60 + 40" → alturas fixas [55, 80, 65, 90, 70, 45, 75][i] em %, e o <div> pai de cada barra (:85) ganha "h-full", sem o que a porcentagem não tem base. 3) Tirar "animate-pulse hover:border-primary/20 transition-colors" de :59, porque as peças de dentro já animam. 4) "p-6" → "p-4" nos cartões de :59, :77 e nos dois do SkeletonDashboard; "gap-6" → "gap-4" nas grades dele; o canto rounded-lg já é o do A7. 5) Apagar os modelos que nenhuma tela chama: SkeletonText, SkeletonCard, SkeletonTable, SkeletonButton, SkeletonBadge, SkeletonInput, SkeletonAvatar e SkeletonCallCard. Ficam StatsCard, Chart, List e Dashboard.
- **Arquivos:** `src/components/ui/skeleton-loader.tsx`
- **Aceite:** `grep -cE -e "Math.random" -e "export function Skeleton\(" src/components/ui/skeleton-loader.tsx` retorna 0 (hoje 2). Ao abrir /dashboard com a rede lenta, as barras do gráfico em espera têm alturas diferentes e não mudam de um carregamento para outro.
- **Impacto:** B · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E064 — Afinar a barra de progresso e anunciar o percentual

- **Onda:** 4 Componentes base
- **Tipo:** Correção
- **Problema:** A barra nasce com 16 px, mas 29 dos 46 usos a reduzem para 8 px, e o leitor de tela não recebe o percentual em nenhum.
- **Usuário percebe:** As barras têm a mesma espessura, e quem usa leitor de tela ouve o percentual.
- **Evidência:** `src/components/ui/progress.tsx:9`, `src/components/ui/progress.tsx:12`, `src/components/ui/progress.tsx:13`, `src/components/ui/progress.tsx:17`, `src/components/scheduling/AdherencePanel.tsx:54`, `src/components/dialer/PredictiveDialerPanel.tsx:161`, `src/pages/SuccessPlans.tsx:137`, `src/pages/admin/SloDashboard.tsx:188` (46 barras em 30 arquivos: 29 com 8 px, 11 com 16 px, 6 com 4 ou 6 px; 0 com nome acessível)
- **Mudança:** progress.tsx: 1) :12 "relative h-4" → "relative h-2". 2) Calcular "const pct = Math.min(100, Math.max(0, value ?? 0))" e passar value={pct} ao Root, antes de {...props} (hoje o valor é retirado em :9 e não chega ao Root); :17 usa pct no translateX. 3) Root com aria-label padrão "Progresso", que a tela pode trocar. Nome específico nas 11 barras que hoje têm 16 px, com o texto do rótulo ao lado: AdherencePanel:54, QueueMetricsCards:58, QueueGoalsTab:63 (nome da meta), PredictiveDialerPanel:161 e 220 (nome da campanha), ContactInsights:110, SuccessPlans:137 (nome do plano), SloDashboard:188 e 216, KpiCards:57 e 63. As barras de 4 e 6 px ficam como estão.
- **Arquivos:** `src/components/ui/progress.tsx`, `src/components/scheduling/AdherencePanel.tsx`, `src/components/queue/QueueMetricsCards.tsx`, `src/components/queue/QueueGoalsTab.tsx`, `src/components/dialer/PredictiveDialerPanel.tsx`, `src/pages/ContactInsights.tsx`, `src/pages/SuccessPlans.tsx`, `src/pages/admin/SloDashboard.tsx`, `src/pages/call-analytics/KpiCards.tsx`
- **Aceite:** `grep -c "relative h-4" src/components/ui/progress.tsx` retorna 0 (hoje 1). `grep -c "value={pct}" src/components/ui/progress.tsx` retorna 1 (hoje 0). Em /success-plans, a barra mede 8 px de altura e tem o atributo aria-valuenow com o percentual.
- **Impacto:** M · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E065 — Deixar um só sistema de avisos, no tema escolhido

- **Onda:** 4 Componentes base
- **Tipo:** Correção
- **Problema:** O app monta dois sistemas de aviso e só um é usado; esse segue o tema do computador, e não o escolhido na tela.
- **Usuário percebe:** O aviso aparece claro ou escuro conforme o tema da tela, sempre no mesmo canto.
- **Evidência:** `src/components/ui/sonner.tsx:9`, `src/App.tsx:55`, `src/App.tsx:56`, `src/App.tsx:58`, `src/contexts/ThemeContext.tsx:20`, `src/components/ui/toaster.tsx:1`, `src/components/ui/toast.tsx:70` (2 sistemas montados; 229 arquivos usam o sonner e nenhuma tela usa o outro)
- **Mudança:** 1) sonner.tsx: importar useTheme de "@/contexts/ThemeContext" e, em :9, theme="system" → theme={theme}. 2) App.tsx: mover <Sonner /> da linha 56 para dentro do <ThemeProvider> (:58), como primeiro filho, porque hoje ele está fora e o useTheme falharia. 3) App.tsx: apagar o import da linha 1 e o <Toaster /> da linha 55. 4) Apagar ui/toaster.tsx, ui/toast.tsx, hooks/use-toast.ts e o teste hooks/__tests__/use-toast.coverage.test.tsx, que só testa o que sai. 5) Classe do aviso em sonner.tsx: "shadow-lg" → "shadow-soft-lg" (A7). Não mexer no package.json: a dependência sem uso pode sair em outra tarefa.
- **Arquivos:** `src/components/ui/sonner.tsx`, `src/App.tsx`, `src/components/ui/toaster.tsx`, `src/components/ui/toast.tsx`, `src/hooks/use-toast.ts`, `src/hooks/__tests__/use-toast.coverage.test.tsx`
- **Aceite:** `grep -rl "use-toast" src` não lista nada (hoje 2 arquivos). `grep -c "theme=.system." src/components/ui/sonner.tsx` retorna 0 (hoje 1). Com o computador no tema claro e o app no escuro, o aviso aparece escuro.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

## Onda 5 — Telas das tarefas frequentes

### E066 — Subir as chamadas recentes no Discador e encurtar a página

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Ajuste
- **Problema:** Em 1366x768, "Recentes" só começa a 1.646 px do topo, depois de 12 favoritos sem limite de altura e de 3 blocos de preferências.
- **Usuário percebe:** As últimas chamadas aparecem na primeira tela do Discador, sem rolar.
- **Evidência:** `src/components/dialer/phone/PhoneQuickAccess.tsx:262`, `src/components/dialer/phone/PhoneQuickAccess.tsx:312`, `src/components/dialer/phone/PhoneQuickAccess.tsx:314`, `src/components/dialer/phone/PhoneQuickAccess.tsx:316`, `src/components/dialer/phone/PhoneQuickAccess.tsx:318`, `src/components/dialer/phone/PhoneQuickAccess.tsx:325`, `src/components/dialer/phone/PhoneQuickAccess.tsx:164`, `src/components/dialer/phone/PhoneDialpad.tsx:56` (1 lista sem limite e 3 blocos de preferências antes de Recentes; página de 2.379 px)
- **Mudança:** PhoneQuickAccess.tsx: 1) :262 "space-y-3" → "max-h-64 space-y-3 overflow-y-auto pr-1". 2) Mover a seção Recentes (:318 até o fechamento) para antes de <RingtoneSettings /> (:312). Os três blocos de preferências continuam abertos, logo abaixo. 3) Em :318 tirar "min-h-0 flex-1" e, em :325, na <div> que a E004 deixou, "min-h-0 flex-1 overflow-y-auto pr-2" → "max-h-80 overflow-y-auto pr-2". 4) :164 estrela "h-9 w-9" → "h-8 w-8 max-md:h-11 max-md:w-11", igual às setas de ordem. PhoneDialpad.tsx:56, letras das teclas: "tracking-[0.2em]" → "tracking-wide"; o tamanho da letra é da E041 e a altura das teclas e do Ligar é da E004. Simulado no navegador: Recentes sobe para 600 px e a página cai para 1.513 px.
- **Arquivos:** `src/components/dialer/phone/PhoneQuickAccess.tsx`, `src/components/dialer/phone/PhoneDialpad.tsx`
- **Aceite:** Em /, a 1366x768, com 12 favoritos: o título "Recentes" aparece sem rolar (hoje a 1.646 px) e a página mede até 1.600 px. `grep -c "tracking-\[0.2em\]" src/components/dialer/phone/PhoneDialpad.tsx` retorna 0 (hoje 1).
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** E004
- **Status:** [ ]

### E067 — Encurtar o Dashboard e acalmar os alertas

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Ajuste
- **Problema:** Com 12 chamadas e 12 agentes, o Dashboard mede 4.116 px, porque duas listas crescem sem limite ao lado de cartões curtos, e cartões inteiros piscam.
- **Usuário percebe:** O Dashboard fica bem mais curto, e só o que é crítico chama a atenção.
- **Evidência:** `src/components/dashboard/ActiveCallsRealtime.tsx:81`, `src/components/dashboard/ActiveCallsRealtime.tsx:90`, `src/components/dashboard/ActiveCallsRealtime.tsx:92`, `src/components/dashboard/HoldTrendChart.tsx:171`, `src/components/dashboard/AgentsList.tsx:122`, `src/components/dashboard/AgentsList.tsx:13`, `src/components/dashboard/QueueStatus.tsx:51`, `src/pages/Index.tsx:80` (2 listas sem limite, 6 pontos que piscam em 3 cartões, 1 selo fixo, 2 sinais trocados)
- **Mudança:** Nenhum bloco muda de lugar nem sai. Altura: ActiveCallsRealtime:81 e AgentsList:122 "space-y-3" → "max-h-[360px] space-y-3 overflow-y-auto pr-1"; HoldTrendChart:171 "h-[200px]" → "h-[300px]", para o gráfico ocupar a altura do vizinho. Piscar: tirar "animate-pulse" de ActiveCallsRealtime:57, 90 e 92, de QueueStatus:51 e de AgentsList:83; no selo de ActiveCallsRealtime:103, manter só no caso crítico. Sinais trocados: AgentsList:13, agente offline "bg-destructive" → "bg-muted-foreground/40"; QueueStatus:85, em "Abandonadas", CheckCircle → PhoneMissed. Index.tsx:80-83: remover o selo "Ativo", que é texto fixo e não mede nada, e o import de Zap se sobrar. Simulado no navegador: a página cai de 4.116 para cerca de 2.480 px.
- **Arquivos:** `src/components/dashboard/ActiveCallsRealtime.tsx`, `src/components/dashboard/HoldTrendChart.tsx`, `src/components/dashboard/AgentsList.tsx`, `src/components/dashboard/QueueStatus.tsx`, `src/pages/Index.tsx`
- **Aceite:** Em /dashboard, a 1366x768, com 12 chamadas e 12 agentes, a página mede até 2.700 px (hoje 4.116). `grep -c "Status do sistema: ativo" src/pages/Index.tsx` retorna 0 (hoje 1). `grep -c "animate-pulse" src/components/dashboard/ActiveCallsRealtime.tsx` retorna 1 (hoje 4).
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E046
- **Status:** [ ]

### E068 — Fazer o botão Ligar caber na primeira tela de Chamadas

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Ajuste
- **Problema:** Em 1366x768, com o aviso de linha fora do ar, o botão "Ligar" termina a 932 px, 164 px abaixo do fim da tela.
- **Usuário percebe:** O botão Ligar fica à vista no notebook, mesmo quando há aviso da linha.
- **Evidência:** `src/components/calls/UnifiedSoftphone.tsx:358`, `src/components/calls/UnifiedSoftphone.tsx:282`, `src/components/calls/UnifiedSoftphone.tsx:292`, `src/components/calls/UnifiedSoftphone.tsx:395`, `src/components/calls/softphone/DialpadTab.tsx:33`, `src/components/calls/softphone/DialpadTab.tsx:40`, `src/components/calls/softphone/DialpadTab.tsx:126`, `src/pages/Calls.tsx:33` (1 aviso de 166 px, 5 folgas a reduzir, 2 textos com caminhos diferentes)
- **Mudança:** As teclas (h-14) e o Ligar (h-14) ficam em 56 px, como manda o A8; o ganho vem do que está em volta. 1) Aviso da linha (UnifiedSoftphone:357-368), de 166 para cerca de 54 px: "mx-4 mt-4 mb-0 w-auto" (valor da E002) → "mx-4 mt-3 px-3 py-2 w-auto", em uma fila só: ícone, título (text-sm font-semibold) com o texto em text-xs embaixo, e "Tentar agora" à direita (h-8, max-md:h-11). 2) Textos curtos: :282 → "Cadastre em Sistema › Linhas VoIP."; :281, :284 e :285 → "Nova tentativa em {segundos}s." ou "Reconectando.", com o detalhe do erro no title. 3) Calls.tsx:140: "Configure um trunk SIP em Configurações → VoIP para ativar" → "Cadastre a linha em Sistema › Linhas VoIP". 4) UnifiedSoftphone:293 "pb-3" → "px-4 py-3"; :395 "p-4" → "px-4 pb-4 pt-3"; :396 "mb-4" → "mb-3". 5) DialpadTab:33 "space-y-4" → "space-y-3"; :40 "h-12" → "h-10"; :126 "text-lg" → "text-base". 6) Calls.tsx:33: tirar "space-y-6", que abre 24 px vazios no topo. 7) UnifiedSoftphone:292: "mx-auto" → "mx-auto lg:mx-0", alinhado ao título.
- **Arquivos:** `src/components/calls/UnifiedSoftphone.tsx`, `src/components/calls/softphone/DialpadTab.tsx`, `src/pages/Calls.tsx`
- **Aceite:** Em /calls, a 1366x768, com o aviso de linha fora do ar visível, "Ligar" aparece inteiro sem rolar (hoje termina a 932 px) e cada tecla mede 56 px. `grep -cE "Configurações → (VoIP|Telefonia)" src/pages/Calls.tsx src/components/calls/UnifiedSoftphone.tsx` retorna 0 nos dois (hoje 1 e 1).
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E002
- **Status:** [ ]

### E069 — Dar foco e rótulo legível a Atender, Recusar e Encerrar

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Correção
- **Problema:** Os 8 rótulos sob os botões da chamada têm 10 px, e Atender, Recusar e Encerrar não mostram onde está o foco do teclado.
- **Usuário percebe:** Quem atende lê o que cada botão faz e vê qual está selecionado ao usar o teclado.
- **Evidência:** `src/components/dialer/phone/PhoneCallScreen.tsx:50`, `src/components/dialer/phone/PhoneCallScreen.tsx:87`, `src/components/dialer/phone/PhoneCallScreen.tsx:99`, `src/components/dialer/phone/PhoneCallScreen.tsx:83`, `src/components/dialer/phone/PhoneCallScreen.tsx:95`, `src/components/dialer/phone/PhoneCallScreen.tsx:131`, `src/components/dialer/phone/PhoneCallScreen.tsx:43` (3 estilos de 10 px que valem para 8 rótulos; 3 botões sem foco) **NÃO VERIFICADO VISUALMENTE.**
- **Mudança:** PhoneCallScreen.tsx. 1) Rótulos em :50, :87 e :99: tirar "uppercase tracking-widest text-muted-foreground" e deixar "text-xs font-medium text-foreground". 2) Foco: somar em :83 (Recusar), :95 (Atender) e :131 (Encerrar) "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background", o anel do A8; em :44, somar os dois "ring-offset", para ficar igual. 3) Encerrar (:131): tirar "uppercase tracking-widest" e deixar "text-sm font-semibold"; a altura de 56 px fica. 4) Atender, Recusar e os 6 controles (:43, :83, :95): "h-16 w-16" → "h-14 w-14", os 56 px do A8; o ícone h-7 de Atender e Recusar vai a h-6. Cores e ordem dos botões não mudam.
- **Arquivos:** `src/components/dialer/phone/PhoneCallScreen.tsx`
- **Aceite:** `grep -c "tracking-widest" src/components/dialer/phone/PhoneCallScreen.tsx` retorna 0 (hoje 4). `grep -c "focus-visible:ring-offset-2" src/components/dialer/phone/PhoneCallScreen.tsx` retorna 4 (hoje 0). Com uma chamada tocando em /, a tecla Tab mostra um anel em volta de Recusar e de Atender.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E070 — Compactar os cartões de Contatos e deixar Ligar visível

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Correção
- **Problema:** O botão "Ligar" do cartão é invisível até passar o mouse, deixa uma faixa vazia de 52 px, e só 3 contatos cabem inteiros em 1366x768.
- **Usuário percebe:** Ligar para um contato fica a um toque, e cabem 6 contatos inteiros na primeira tela.
- **Evidência:** `src/components/contacts/ContactCard.tsx:180`, `src/components/contacts/ContactCard.tsx:56`, `src/components/contacts/ContactCard.tsx:57`, `src/components/contacts/ContactCard.tsx:81`, `src/components/contacts/ContactCard.tsx:86`, `src/components/contacts/ContactCard.tsx:116`, `src/components/contacts/ContactCard.tsx:158` (1 cartão, repetido em toda a lista; alturas de 176 e 208 px na mesma fileira)
- **Mudança:** ContactCard.tsx. 1) :180: "mt-4 flex gap-2 opacity-0 transition-all duration-300 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0" → "mt-auto flex gap-2 pt-3"; Ligar (:182) e e-mail (:193) somam "max-md:h-11". 2) Mesma altura na fileira: :56 <motion.div className="h-full">; :57 Card soma "h-full"; :61 CardContent soma "flex h-full flex-col". 3) :158 "mt-4" → "mt-3". 4) Nome longo: somar "min-w-0" em :67, :79 e :80; :81 "font-semibold" → "min-w-0 truncate text-base font-semibold" com title={contact.name}; :117 soma "shrink-0". 5) Nomes acessíveis: :86 "Adicionar" ou "Remover ${contact.name} dos favoritos"; :116 "Mais opções de ${contact.name}". Abrir a ficha pelo teclado é da E139. Simulado no navegador: o cartão cai para 172 px, e cabem 6 inteiros.
- **Arquivos:** `src/components/contacts/ContactCard.tsx`
- **Aceite:** `grep -c "gap-2 opacity-0" src/components/contacts/ContactCard.tsx` retorna 0 (hoje 1). Em /contacts, a 1366x768, 6 contatos aparecem inteiros (hoje 3) e os cartões da mesma fileira têm a mesma altura, inclusive com nome de 80 letras. Em 375 px, "Ligar" aparece em todo cartão sem passar o mouse.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** E045
- **Status:** [ ]

### E071 — Mostrar mais chamadas por tela no Histórico e encaixá-las no celular

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Ajuste
- **Problema:** Só 3 chamadas cabem inteiras em 1366x768, com linhas de 86 px, e em 375 px a linha é cortada antes da data e da duração.
- **Usuário percebe:** Mais chamadas aparecem de uma vez, e no celular dá para ver quando foi e quanto durou cada uma.
- **Evidência:** `src/components/call-history/CallSessionsList.tsx:45`, `src/components/call-history/CallSessionsList.tsx:48`, `src/components/call-history/CallSessionsList.tsx:62`, `src/components/call-history/CallSessionsList.tsx:68`, `src/components/call-history/CallSessionsList.tsx:127`, `src/components/call-history/CallSessionsList.tsx:128`, `src/pages/CallHistory.tsx:96`, `src/pages/CallHistory.tsx:134` (1 linha repetida na lista, 3 números, 5 filtros em 4 colunas)
- **Mudança:** CallSessionsList.tsx: :45 "flex items-center justify-between … p-4 … mb-2" → "flex flex-col gap-2 … px-3 py-2 … mb-1 sm:flex-row sm:items-center sm:justify-between"; :48 soma "min-w-0" e :49 soma "shrink-0"; :62 → "min-w-0"; :63 e :68 somam "flex-wrap"; :64 "font-medium" → "min-w-0 truncate text-sm font-medium" com title; :68 "gap-3" → "gap-x-3"; :78 soma "shrink-0", e a data (:79) "text-right" → "flex gap-3 sm:block sm:text-right"; :127 {85} → {64}; :128 {500} → "max(360px, calc(100dvh - 24rem))"; :129 "pr-4" → "pr-2". CallHistory.tsx: :69 tirar "space-y-6", que abre 24 px vazios no topo; :96 "gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" → "grid-cols-3 gap-2 sm:gap-4"; :98, 104 e 110 "p-4" → "p-3 sm:p-4"; rótulos :99, 105 e 111 "text-xs uppercase tracking-wider" → "text-label", e :111 "Perdidas/Abandonadas" → "Perdidas", o mesmo nome desse número em /calls, com title "Perdidas e abandonadas"; :134 "lg:grid-cols-4" → "lg:grid-cols-5".
- **Arquivos:** `src/components/call-history/CallSessionsList.tsx`, `src/pages/CallHistory.tsx`
- **Aceite:** `grep -c "height={500}" src/components/call-history/CallSessionsList.tsx` retorna 0 (hoje 1). Em /history, a 1366x768, ao menos 5 chamadas aparecem inteiras (hoje 3). Em 375 px, nome, data e duração aparecem sem corte e os 3 números ficam na mesma fileira.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E025
- **Status:** [ ]

### E072 — Alternar entre lista e conversa na Caixa de entrada no celular

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Correção
- **Problema:** Em 375 px, a conversa abre a 1.442 px do topo, embaixo da lista inteira, e tocar num item não muda nada visível.
- **Usuário percebe:** No celular, tocar numa conversa abre a conversa, com um botão para voltar à lista.
- **Evidência:** `src/pages/Inbox.tsx:127`, `src/pages/Inbox.tsx:182`, `src/pages/Inbox.tsx:230`, `src/pages/Inbox.tsx:231`, `src/pages/Inbox.tsx:296`, `src/pages/Inbox.tsx:306` (2 colunas que viram pilha abaixo de 1.024 px)
- **Mudança:** Inbox.tsx. 1) :127: className → cn("col-span-12 lg:col-span-4 flex flex-col …", selected && "max-lg:hidden"). 2) :230: cn("col-span-12 lg:col-span-8 flex flex-col …", !selected && "max-lg:hidden"). 3) ConversationThread ganha a propriedade onVoltar, com onVoltar={() => setSelectedId(null)}. No começo do cabeçalho (:296): <Button variant="ghost" size="icon" className="lg:hidden h-11 w-11 shrink-0" aria-label="Voltar para a lista" onClick={onVoltar}><ArrowLeft className="h-4 w-4" /></Button>. 4) Em :296 somar "flex-wrap gap-2", para "Responder com IA" e "Resolver" caberem em 375 px. O rascunho fica como está ao voltar. A partir de 1.024 px, nada muda. A altura da área é da E003.
- **Arquivos:** `src/pages/Inbox.tsx`
- **Aceite:** `grep -c "max-lg:hidden" src/pages/Inbox.tsx` retorna 2 (hoje 0). Em /inbox, a 375 px: tocar numa conversa esconde a lista e mostra o cabeçalho e as mensagens no topo; "Voltar para a lista" devolve a lista. A 1366 px, lista e conversa seguem lado a lado.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** E003
- **Status:** [ ]

### E073 — Usar a altura da tela em Retornos e destacar Ligar

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Ajuste
- **Problema:** A lista de retornos fica numa caixa de 400 px que mostra 3 de 12, sob dois títulos iguais, e em 375 px o botão de agendar sai da tela.
- **Usuário percebe:** Mais retornos aparecem de uma vez, cada um com um botão "Ligar" com texto, também no celular.
- **Evidência:** `src/components/callbacks/ScheduledCallbacksList.tsx:212`, `src/components/callbacks/ScheduledCallbacksList.tsx:179`, `src/components/callbacks/ScheduledCallbacksList.tsx:176`, `src/components/callbacks/ScheduledCallbacksList.tsx:313`, `src/components/callbacks/ScheduledCallbacksList.tsx:324`, `src/components/callbacks/ScheduledCallbacksList.tsx:350`, `src/pages/Callbacks.tsx:10` (1 lista usada em 2 telas; 1 botão por retorno)
- **Mudança:** ScheduledCallbacksList.tsx ganha a propriedade naPagina (padrão false), e o Dashboard não muda de altura. Com naPagina: some o título de :178-179 e o <ScheduleCallbackDialog /> de :191 (os selos de atraso ficam); :212 "h-[400px] pr-4" → sem altura, e a lista rola com a página. Callbacks.tsx: <ScheduleCallbackDialog /> entra em actions do NeonPageHeader que a E040 põe no topo, e :14 passa naPagina. Nas duas telas: :176 soma "flex-wrap gap-3"; :226 "space-y-3" → "space-y-2"; o telefone (:313-316) entra como primeiro item da linha de :324, que vira "flex flex-wrap items-center gap-x-3 gap-y-1" (o retorno cai de 122 para 98 px). Ligar (:350-358): size="icon" variant="ghost" "h-8 w-8 …" → size="sm" variant="outline" "gap-2 max-md:h-11", com ícone de 16 px e o texto "Ligar"; o aria-label atual fica, porque há teste que o usa. As abas (:196) ficam com a E011.
- **Arquivos:** `src/components/callbacks/ScheduledCallbacksList.tsx`, `src/pages/Callbacks.tsx`
- **Aceite:** Em /callbacks, a 1366x768, ao menos 4 retornos aparecem inteiros (hoje 3), sem barra de rolagem dentro do cartão, e o título aparece uma vez. Em 375 px, o botão de agendar e o menu de cada retorno cabem na tela. `grep -c "naPagina" src/pages/Callbacks.tsx` retorna 1 (hoje 0).
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E011, E040
- **Status:** [ ]

### E074 — Encaixar e compactar os recados do Correio de Voz

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Correção
- **Problema:** Em 375 px, os botões de marcar e excluir vão de 383 a 422 px, fora da tela, e no notebook só 2 recados cabem inteiros.
- **Usuário percebe:** Dá para marcar e excluir recados pelo celular, e no computador aparecem o dobro de recados.
- **Evidência:** `src/pages/Voicemail.tsx:156`, `src/pages/Voicemail.tsx:161`, `src/pages/Voicemail.tsx:168`, `src/pages/Voicemail.tsx:180`, `src/pages/Voicemail.tsx:174`, `src/pages/Voicemail.tsx:154`, `src/pages/Voicemail.tsx:99` (1 cartão repetido por recado, 1 grade de 3 números)
- **Mudança:** Voicemail.tsx. Celular: :156 "flex-1" → "min-w-0 flex-1"; :161 e :168 somam "flex-wrap" (:168 "gap-3" → "gap-x-3 gap-y-1"); :162 soma "min-w-0 truncate"; :180 soma "shrink-0"; botões de :182 e :188 somam "max-md:h-11 max-md:w-11". Altura: :99 "grid-cols-1 sm:grid-cols-3 gap-4" → "grid-cols-3 gap-2 sm:gap-4", e em :101, 112 e 123 "p-4 … gap-4" → "p-3 … gap-3 sm:p-4", com o quadro do ícone "hidden sm:flex"; :143 "space-y-3" → "space-y-2"; :154 "p-4" → "px-4 py-3"; transcrição :174 "bg-muted/50 rounded-lg p-3 italic" → "line-clamp-2", com title do texto completo. Cartão de filtro em uso (:100, :111, :122): somar "border-primary" quando filter for o dele. Simulado no navegador: o recado cai de 130 para 98 px.
- **Arquivos:** `src/pages/Voicemail.tsx`
- **Aceite:** `grep -c "rounded-lg p-3 italic" src/pages/Voicemail.tsx` retorna 0 (hoje 1). Em /voicemail, a 1366x768, 4 recados aparecem inteiros (hoje 2). Em 375 px, os dois botões de cada recado ficam dentro do cartão, inclusive com nome de 80 letras.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E075 — Mostrar os números da fila antes das metas em Métricas de Fila

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Ajuste
- **Problema:** Quando uma meta falha, o quadro com as 12 metas ocupa 404 px no topo e empurra os números ao vivo para 652 px, na beira da primeira tela.
- **Usuário percebe:** O supervisor vê primeiro as chamadas em andamento e a espera, e logo abaixo só as metas com problema.
- **Evidência:** `src/pages/QueueMetricsDashboard.tsx:83`, `src/pages/QueueMetricsDashboard.tsx:90`, `src/pages/QueueMetricsDashboard.tsx:92`, `src/pages/QueueMetricsDashboard.tsx:96`, `src/pages/QueueMetricsDashboard.tsx:106`, `src/pages/QueueMetricsDashboard.tsx:22`, `src/components/queue/QueueMetricsCards.tsx:109`, `src/components/queue/QueueGoalsTab.tsx:55` (2 de 12 metas fora do alvo; 7 números de 30 ou 36 px nos cartões e 1 por meta na aba)
- **Mudança:** QueueMetricsDashboard.tsx: 1) Aba Dashboard na ordem QueueMetricsCards (:106), quadro de metas (:83-103), QueueRealtimeCharts (:107). 2) :90: goalStatuses → goalStatuses.filter((g) => g.status !== "ok"), título "Metas fora do alvo" e, à direita, <Button variant="ghost" size="sm" onClick={() => q.setActiveTab("goals")}>Ver as {q.goalStatuses.length} metas</Button>. 3) :22-24: "h-5 w-5" → "h-4 w-4 shrink-0". 4) :92 soma "gap-2"; :93 soma "min-w-0 truncate" com title={goal.name}; :96 "text-2xl font-bold" → "text-2xl font-semibold tabular-nums". QueueMetricsCards.tsx: :109, 116 e 123 "text-3xl font-bold" → "text-2xl font-semibold tabular-nums"; :104, 111 e 118 "p-4" → "p-3"; os 4 números de :33, 52, 67 e 88 usam o cartão da E046 (text-metric). QueueGoalsTab.tsx: :43 soma "min-w-0", o nome (:44) vai em <span className="truncate" title={goal.name}>, :46 soma "shrink-0" e :55 "text-4xl font-bold" → "text-metric".
- **Arquivos:** `src/pages/QueueMetricsDashboard.tsx`, `src/components/queue/QueueMetricsCards.tsx`, `src/components/queue/QueueGoalsTab.tsx`
- **Aceite:** `grep -cE "text-(3|4)xl" src/components/queue/QueueMetricsCards.tsx src/components/queue/QueueGoalsTab.tsx` retorna 0 nos dois (hoje 7 e 1). Em /queue-dashboard, a 1366x768, os 4 indicadores ao vivo aparecem inteiros e o quadro "Metas fora do alvo" começa na primeira tela. Com nome de meta de 80 letras, o ícone mede 16 px e os cartões da fileira têm a mesma altura.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E025, E046
- **Status:** [ ]

### E076 — Compactar o cartão em Filas de Atendimento e baixar o peso de "Remover"

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Ajuste
- **Problema:** Cada cartão mede cerca de 306px de altura em 1366x768, só 2 filas cabem inteiras, há 12 botões vermelhos cheios na página e em 375px o cartão vai até x=421.
- **Usuário percebe:** Mais filas cabem por tela, editar fica mais visível que apagar e, no celular, dá para ligar e desligar a fila.
- **Evidência:** `src/components/queues/QueueCard.tsx:37`, `src/components/queues/QueueCard.tsx:40`, `src/components/queues/QueueCard.tsx:61`, `src/components/queues/QueueCard.tsx:62`, `src/components/queues/QueueCard.tsx:104`, `src/components/queues/QueueCard.tsx:115`, `src/pages/CallQueues.tsx:139`, `src/pages/CallQueues.tsx:151` (12 cartões, 12 botões vermelhos cheios, 2 grades sem coluna definida)
- **Mudança:** CallQueues.tsx:139 e :151: `grid gap-4 md:grid-cols-2` → `grid grid-cols-1 gap-4 md:grid-cols-2`. QueueCard.tsx:37: tirar `opacity-70`; o selo "Inativa" já informa. :40: `truncate text-lg` → `truncate text-base font-semibold` com `title={queue.name}`. :61: `space-y-4` → `space-y-3`. :62: a grade de 4 colunas → `flex flex-wrap gap-x-4 gap-y-1 text-sm`. :65: "1 agente(s)" → "1 agente" ou "N agentes"; :97 igual para "habilidade". :73: "MoH ativo" / "Sem MoH" → "Com música" / "Sem música". :104: `flex justify-end gap-2` → `flex flex-wrap justify-end gap-2`. :115: `variant="destructive"` → `variant="ghost"` com `className="text-destructive"`, mantendo ícone, texto e a confirmação que já existe. Card em `p-4` (PADRAO-ALVO A8 e A9).
- **Arquivos:** `src/components/queues/QueueCard.tsx`, `src/pages/CallQueues.tsx`
- **Aceite:** `grep -c 'variant="destructive"' src/components/queues/QueueCard.tsx` retorna 0 (hoje 1). Em 1366x768, sem rolar, 4 filas aparecem inteiras. Em 375px, com nome de 80 letras, a chave e os 3 botões aparecem inteiros.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E077 — Trazer a lista para a primeira tela na Central de Alertas

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Ajuste
- **Problema:** Em 1366x768 as abas começam em y=1.008, depois de 4 cartões, um gráfico de 422px e um cartão só para 3 filtros, e em 375px os controles do gráfico vão até x=458.
- **Usuário percebe:** Quem abre Alertas já vê o que precisa resolver e, no celular, alcança todos os botões.
- **Evidência:** `src/pages/Alerts.tsx:41`, `src/pages/Alerts.tsx:44`, `src/pages/Alerts.tsx:106`, `src/components/alerts/AlertsTrendChart.tsx:146`, `src/components/alerts/AlertsTrendChart.tsx:197`, `src/components/alerts/ContactAlertsList.tsx:103`, `src/components/alerts/CallAlertsList.tsx:110` (1.755px de página; 2 listas com rolagem interna de 500px)
- **Mudança:** Nova ordem em Alerts.tsx: cabeçalho → cartões de número → abas → filtros → lista → gráfico. Mover `<AlertsTrendChart />` (:41) para depois de `</Tabs>`. Filtros (:44-104): tirar Card, título e rótulos visíveis; deixar os 3 Selects em `flex flex-wrap gap-2`, com `h-9` e `aria-label` (Severidade, Tipo, Status), logo abaixo da TabsList. AlertsTrendChart.tsx:146: `flex flex-row` → `flex flex-col gap-3 md:flex-row`; :193 e :197 `h-[300px]` → `h-[220px]`. ContactAlertsList.tsx:103 e CallAlertsList.tsx:110: trocar `<ScrollArea className="h-[500px]">` por `<div>`, porque o miolo do ScrollArea cresce com o texto e corta o cartão. Item: `flex items-start` → `flex flex-wrap items-start`; ações (ContactAlertsList.tsx:138, CallAlertsList.tsx:134) com `w-full justify-end sm:w-auto`. ContactAlertsList.tsx:62: + `flex-wrap gap-2`.
- **Arquivos:** `src/pages/Alerts.tsx`, `src/components/alerts/AlertsTrendChart.tsx`, `src/components/alerts/ContactAlertsList.tsx`, `src/components/alerts/CallAlertsList.tsx`
- **Aceite:** `grep -c 'h-\[500px\]' src/components/alerts/ContactAlertsList.tsx` retorna 0 (hoje 1). Em 1366x768, sem rolar, aparecem abas, filtros e o primeiro alerta inteiro. Em 375px a página não anda de lado e todos os botões do alerta ficam visíveis.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E078 — Mostrar mais gravações por tela e manter o tocador à vista em Gravações

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Ajuste
- **Problema:** Em 1366x768 cabem 4 gravações (linhas de 73px, tabela a partir de y=415), em 375px os botões de ouvir ficam em x=891 e o tocador fica no topo e some ao rolar.
- **Usuário percebe:** Mais gravações aparecem por tela, e dá para pausar de qualquer ponto da lista, também no celular.
- **Evidência:** `src/pages/Recordings.tsx:52`, `src/pages/Recordings.tsx:55`, `src/pages/Recordings.tsx:83`, `src/pages/Recordings.tsx:94`, `src/pages/Recordings.tsx:123`, `src/pages/Recordings.tsx:130` (4 linhas visíveis de 12 (meta 8); 4 botões de 40px por linha)
- **Mudança:** Recordings.tsx:52: no selo, tirar `px-4 py-2` e deixar o texto em `text-sm`. :83-91: tirar o Card da busca e pôr o SearchInput na linha do título da lista (:94), em `flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between`, com `w-full sm:w-80`. :123, :126, :129, :130: o tamanho é o da E052; ouvir em `variant="secondary"`; lixeira `text-muted-foreground hover:text-destructive`. Participantes, Tamanho e Conferência (título e célula): `hidden md:table-cell`; no celular, transcrever, baixar e excluir vão para uma segunda linha da mesma célula. Tocador (:55): renderizar com `createPortal(..., document.body)` e `fixed inset-x-4 bottom-20 z-floating md:bottom-4 md:left-auto md:w-[640px]`; :58 + `flex-wrap`; raiz com `pb-28` enquanto toca. Não usar `sticky` nem `fixed` sem portal: testado, os dois rolam junto com a página.
- **Arquivos:** `src/pages/Recordings.tsx`
- **Aceite:** `grep -c 'px-4 py-2' src/pages/Recordings.tsx` retorna 0 (hoje 1). Em 1366x768, sem rolar, há 8 gravações ou mais. Em 375px o botão de ouvir da primeira linha aparece sem rolar de lado. Ao tocar a última gravação, o tocador aparece no rodapé da tela.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** E012, E035, E052
- **Status:** [ ]

### E079 — Dar mais altura à lista de Chamadas Ativas no painel do supervisor

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Ajuste
- **Problema:** A lista usada para escolher qual chamada acompanhar tem 120px de altura fixa e mostra menos de 2 chamadas de cerca de 70px por vez, com 12 em andamento.
- **Usuário percebe:** O supervisor vê 4 chamadas de uma vez e escolhe mais rápido quem acompanhar.
- **Evidência:** `src/components/supervisor/panel/ActiveCallsList.tsx:21`, `src/components/supervisor/panel/ActiveCallsList.tsx:35`, `src/components/supervisor/SupervisorPanel.tsx:33`, `src/pages/Index.tsx:161` (120px visíveis de 832px de conteúdo com 12 chamadas)
- **Mudança:** ActiveCallsList.tsx:21: `<ScrollArea className="h-[120px]">` → `<div className="max-h-80 overflow-y-auto pr-1">` (320px) e remover o import de ScrollArea. Não usar `max-h-80` no próprio ScrollArea: a área interna usa `h-full` e, sem altura fixa, a lista fica cortada e sem rolagem. Com poucas chamadas a caixa encolhe até o conteúdo.
- **Arquivos:** `src/components/supervisor/panel/ActiveCallsList.tsx`
- **Aceite:** `grep -c 'h-\[120px\]' src/components/supervisor/panel/ActiveCallsList.tsx` retorna 0 (hoje 1). No /dashboard em 1366px, com 12 chamadas, 4 aparecem inteiras e a lista rola até a última.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E080 — Deixar a semana da Escala legível no celular

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Correção
- **Problema:** Em 375px os três botões da semana e "Novo Turno" vão até x=417 e cada dia da grade fica com 114px, apertando nome, horário e botões do turno.
- **Usuário percebe:** No celular dá para trocar de semana, criar turno e ler quem trabalha em cada dia.
- **Evidência:** `src/pages/Scheduling.tsx:136`, `src/pages/Scheduling.tsx:137`, `src/pages/Scheduling.tsx:148`, `src/pages/Scheduling.tsx:168`, `src/pages/Scheduling.tsx:181`, `src/pages/Scheduling.tsx:243` (1 barra de semana, 1 grade de 7 dias, 1 linha de folga)
- **Mudança:** Scheduling.tsx:136: `flex items-center justify-between` → `flex flex-wrap items-center justify-between gap-2`. :137: `flex gap-2` → `flex flex-wrap gap-2`. :168: `min-w-[800px]` → `min-w-[980px] md:min-w-[800px]`, o que dá 140px por dia no celular; a rolagem lateral continua só dentro do cartão (:167). :243: `flex items-center justify-between` → `flex flex-wrap items-center justify-between gap-3`, para o selo e os botões da folga descerem quando o nome for longo. As abas (:128) ficam com a E011 e os botões do turno com a E016.
- **Arquivos:** `src/pages/Scheduling.tsx`
- **Aceite:** Em 375px, em /scheduling, os 3 botões da semana e "Novo Turno" aparecem inteiros, cada dia tem 140px e só a grade rola de lado. `grep -c 'min-w-\[980px\]' src/pages/Scheduling.tsx` retorna 1 (hoje 0).
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E081 — Compactar a tabela do Painel de Ramais

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Ajuste
- **Problema:** Em 1366x768 cada linha tem 169px, só 1 ramal aparece e a tabela pede 1.131px onde cabem 946px, deixando score e ações fora da tela.
- **Usuário percebe:** O administrador vê e compara vários ramais de uma vez, com o menu de ações sempre à mão.
- **Evidência:** `src/components/admin/extensions/SeletorColaborador.tsx:72`, `src/components/admin/extensions/SeletorColaborador.tsx:85`, `src/components/admin/extensions/SeletorColaborador.tsx:107`, `src/components/admin/extensions/ExtensionsTable.tsx:82`, `src/components/admin/extensions/BulkActionsBar.tsx:19`, `src/pages/admin/ExtensionsAdmin.tsx:96`, `src/components/admin/extensions/BulkActionsBar.tsx:21` (169px por linha; 1 ramal visível; 11 colunas)
- **Mudança:** SeletorColaborador.tsx:72: `w-[220px]` → `w-[160px]`; :84-104: cargo e departamento em uma linha `max-w-[160px] truncate text-xs`, cada um no seu `<span>`, com o texto em `title`; o selo só para status diferente de ativo, na mesma linha; :107: aviso → ícone AlertTriangle com `title` e o texto em `sr-only` (os testes procuram esses textos). ExtensionsTable.tsx: células `px-2 py-1`; :82-83 nome e departamento `block max-w-[160px] truncate` com `title`; "Disp." → "Aparelhos". ExtensionsAdmin.tsx:96 → `flex flex-col gap-3 sm:flex-row sm:justify-between`. BulkActionsBar.tsx:19: abrir com `createPortal` no body, `bottom-20 md:bottom-6 max-w-[calc(100vw-2rem)]`; :21 + `flex-wrap`. Os cartões de número são da E046 e as abas, da E011.
- **Arquivos:** `src/components/admin/extensions/SeletorColaborador.tsx`, `src/components/admin/extensions/ExtensionsTable.tsx`, `src/components/admin/extensions/BulkActionsBar.tsx`, `src/pages/admin/ExtensionsAdmin.tsx`
- **Aceite:** Em 1366x768 a linha tem até 60px, 4 ramais ou mais aparecem inteiros e o menu de ações é visível sem rolar de lado. Em 375px a barra de seleção fica dentro da tela. `npx vitest run src/components/admin/extensions` continua passando.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** E011, E012, E052
- **Status:** [ ]

### E082 — Empilhar dados e ações de cada linha em Linhas VoIP no celular

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Correção
- **Problema:** Em 375px os botões da linha ficam por cima do nome e dos selos, e o aviso de capacidade pisca em letras maiúsculas.
- **Usuário percebe:** No celular fica claro de qual linha é cada botão, e o aviso de capacidade aparece sem piscar.
- **Evidência:** `src/pages/admin/VoipTrunksAdmin.tsx:124`, `src/pages/admin/VoipTrunksAdmin.tsx:131`, `src/pages/admin/VoipTrunksAdmin.tsx:160`, `src/pages/admin/VoipTrunksAdmin.tsx:169`, `src/pages/admin/VoipTrunksAdmin.tsx:176`, `src/pages/admin/VoipTrunksAdmin.tsx:163` (5 linhas VoIP; 2 avisos por linha; 4 botões por linha com 2 alturas)
- **Mudança:** VoipTrunksAdmin.tsx:124: `flex items-center justify-between` → `flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between`. :169: `shrink-0` → `flex-wrap lg:shrink-0`. :131: + `title={t.name}`. :160: → `text-xs font-medium text-destructive`, sem piscar, texto "Capacidade crítica". :163: → `text-xs font-medium`, texto "Latência alta: N ms". :176 e :179: `size="icon"` + `className="h-9 w-9"`, igual aos botões `sm` da mesma linha (A8). :99: aba "Trunks" → "Linhas". O cabeçalho é da E010, a letra mínima da E041 e a aba Métricas da E045.
- **Arquivos:** `src/pages/admin/VoipTrunksAdmin.tsx`
- **Aceite:** `grep -c 'CAPACIDADE CRÍTICA' src/pages/admin/VoipTrunksAdmin.tsx` retorna 0 (hoje 1). Em 375px o nome aparece nos 5 cartões, nada se sobrepõe e nenhum botão passa da borda. Em 1366px os 4 botões da linha têm a mesma altura.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E083 — Subir a lista de papéis e trocar o selo clicável por interruptor em Papéis

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Correção
- **Problema:** O selo Ativa/Inativa liga e desliga o acesso com um clique, sem parecer botão nem responder ao teclado (12 selos), e a tabela só começa em y=487, com 3 linhas visíveis.
- **Usuário percebe:** O administrador vê claramente onde liga e desliga um acesso, e mais pessoas aparecem na lista.
- **Evidência:** `src/pages/roles/RolesTable.tsx:60`, `src/pages/roles/RolesTable.tsx:62`, `src/pages/roles/RolesTable.tsx:63`, `src/pages/roles/RoleStatsCards.tsx:22`, `src/pages/Roles.tsx:57`, `src/pages/roles/RoleAuditTrail.tsx:286`, `src/pages/Roles.tsx:52` (12 selos clicáveis; 3 cartões em grade de 4 colunas; 3 linhas visíveis)
- **Mudança:** RolesTable.tsx:60-66: `<Badge onClick>` → `<div className="flex items-center gap-2"><Switch checked={role.is_active} onCheckedChange={() => onToggle(role.id, role.is_active)} aria-label={"Acesso ativo de " + (role.user_name ?? role.user_email)} /><span className="text-sm">Ativo ou Inativo</span></div>`. RoleStatsCards.tsx:22: `md:grid-cols-4` → `grid-cols-1 sm:grid-cols-3`, e `sm:grid-cols-4` só quando `papeis.length === 4`. Roles.tsx:52: → `flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between`; :57: largura da busca, no `wrapperClassName` da E060, `w-64` → `w-full sm:w-64`. RoleAuditTrail.tsx:286: `truncate` → `break-words`.
- **Arquivos:** `src/pages/roles/RolesTable.tsx`, `src/pages/roles/RoleStatsCards.tsx`, `src/pages/Roles.tsx`, `src/pages/roles/RoleAuditTrail.tsx`
- **Aceite:** `grep -c "cursor-pointer" src/pages/roles/RolesTable.tsx` retorna 0 (hoje 1). O interruptor recebe foco com Tab e muda com Espaço. Em 1366x768 os 3 cartões ocupam a largura toda e 5 linhas aparecem. Em 375px nenhum texto da auditoria é cortado.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** E060
- **Status:** [ ]

### E084 — Pôr Aprovar e Rejeitar lado a lado nos pedidos de senha

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Correção
- **Problema:** Em 1366px os 2 botões empilham e a linha chega a 105px; em 375px eles ficam em x=1064, só alcançáveis rolando a tabela.
- **Usuário percebe:** O administrador aprova ou recusa um pedido de senha sem procurar os botões, também no celular.
- **Evidência:** `src/pages/PasswordResetApproval.tsx:160`, `src/pages/PasswordResetApproval.tsx:176`, `src/pages/PasswordResetApproval.tsx:179`, `src/pages/PasswordResetApproval.tsx:183`, `src/pages/PasswordResetApproval.tsx:184`, `src/pages/PasswordResetApproval.tsx:192` (3 pedidos na tela; 2 botões por pedido; linha de 105px)
- **Mudança:** PasswordResetApproval.tsx:183: `text-right space-x-2` → `text-right` com os dois botões dentro de `<div className="inline-flex gap-2 whitespace-nowrap">`. :192-194: Rejeitar `variant="destructive"` → `variant="outline"` com `className="text-destructive"` (A8), para Aprovar ser a ação principal; o modal de rejeição continua. :176 e :179: `safeToLocaleString(x, "pt-BR")` → `safeFormatDatePtBR(x, "dd/MM/yyyy HH:mm")` e `whitespace-nowrap`. :160: a tabela fica em `<div className="hidden md:block">`; abaixo de md, a mesma lista vira cartões `rounded-lg border p-4 space-y-2` com e-mail, "Solicitado em", "Expira em", status e os 2 botões `flex-1 max-md:min-h-11`. Os botões chamam as mesmas funções nos dois formatos.
- **Arquivos:** `src/pages/PasswordResetApproval.tsx`
- **Aceite:** `grep -c "space-x-2" src/pages/PasswordResetApproval.tsx` retorna 0 (hoje 1). Em 1366px a linha tem até 60px, com os 2 botões lado a lado. Em 375px os 2 botões de cada pedido aparecem sem rolar de lado.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E085 — Subir a tabela da Auditoria e mostrar 8 linhas sem rolar

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Ajuste
- **Problema:** Em 1366x768 a primeira linha começa em y=585 e só 2 aparecem inteiras, enquanto um filtro não filtra nada e um cartão repete o total com o nome "Acessos Sensíveis".
- **Usuário percebe:** O que aconteceu no sistema aparece logo ao abrir, e todo filtro e número na tela passa a valer o que diz.
- **Evidência:** `src/pages/AuditLogs.tsx:108`, `src/pages/AuditLogs.tsx:121`, `src/pages/AuditLogs.tsx:143`, `src/pages/AuditLogs.tsx:172`, `src/pages/AuditLogs.tsx:191`, `src/pages/AuditLogs.tsx:204`, `src/pages/AuditLogs.tsx:222` (2 linhas visíveis de 12; 1 filtro sem efeito; 1 cartão repetido e 1 com nome errado)
- **Mudança:** AuditLogs.tsx:191-235: tirar o Card "Filtros" e pôr busca e Select de ação na linha do título "Registros (N)", em `flex flex-col gap-3 md:flex-row md:items-center md:justify-between`, com `h-9`. :222-232: remover o Select de recurso, o estado `resourceFilter` (:71), a lista `resourceLabels` (:36) e a constante de :108, porque o registro não tem esse campo. :177-187: remover o cartão "Acessos Sensíveis" e `sensitiveAccess` (:121); :143: `md:grid-cols-4` → `md:grid-cols-3`. :172: "Usuários Únicos" → "Origens", que é o que o valor conta. :204: → "Buscar por ID, origem ou detalhes...". A rolagem da tabela (:243) é da E053. :313: `colSpan={6}` → `colSpan={5}`.
- **Arquivos:** `src/pages/AuditLogs.tsx`
- **Aceite:** `grep -c -e "matchesResource" -e "sensitiveAccess" src/pages/AuditLogs.tsx` retorna 0 (hoje 4). Em 1366x768 a primeira linha começa acima de y=420 e 8 linhas aparecem sem rolar.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E053, E060
- **Status:** [ ]

### E086 — Priorizar a lista nos Alertas de Segurança

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Ajuste
- **Problema:** Em 1366x768 o cartão da lista só começa em y=878, abaixo de um gráfico de 350px, e a gravidade de cada alerta aparece em inglês.
- **Usuário percebe:** O alerta crítico aparece primeiro, com a gravidade em português.
- **Evidência:** `src/pages/admin/SecurityAlerts.tsx:194`, `src/pages/admin/SecurityAlerts.tsx:196`, `src/components/security-alerts/AlertsDailyChart.tsx:29`, `src/components/security-alerts/VirtualTimeline.tsx:208`, `src/components/security-alerts/AlertsFilterBar.tsx:83`, `src/components/security-alerts/PresetsMenu.tsx:37`, `src/components/security-alerts/AlertsHeader.tsx:58`, `src/components/security-alerts/AlertsTimelineCard.tsx:38` (gráfico de 350px antes da lista; 3 gravidades em inglês; 1 busca sem nome)
- **Mudança:** SecurityAlerts.tsx: mover `<AlertsDailyChart />` (:194) para depois de `<AlertsTimelineCard />`. AlertsHeader.tsx:58, na descrição do cabeçalho: "Timeline dos últimos 30 dias — categoria security" → "Alertas de segurança dos últimos 30 dias". AlertsDailyChart.tsx:29: `h-64` → `h-40`. AlertsTimelineCard.tsx:38: "Timeline" → "Alertas"; :49: tirar o emoji. VirtualTimeline.tsx:208: `{sev}` → nome do mapa de gravidade que a E059 cria em src/lib/labels.ts: "Crítico", "Aviso", "Informativo"; :162: "Fim da timeline" → "Fim da lista". AlertsFilterBar.tsx:83: Input + `aria-label="Buscar alertas"`; :88: tirar `size="sm"`, para ficar com os 40px dos campos. PresetsMenu.tsx:37 e :41: "Presets" → "Filtros salvos".
- **Arquivos:** `src/pages/admin/SecurityAlerts.tsx`, `src/components/security-alerts/AlertsHeader.tsx`, `src/components/security-alerts/AlertsDailyChart.tsx`, `src/components/security-alerts/AlertsTimelineCard.tsx`, `src/components/security-alerts/VirtualTimeline.tsx`, `src/components/security-alerts/AlertsFilterBar.tsx`, `src/components/security-alerts/PresetsMenu.tsx`
- **Aceite:** `grep -c '>{sev}<' src/components/security-alerts/VirtualTimeline.tsx` retorna 0 (hoje 1). Em 1366x768 o primeiro alerta começa acima de y=620.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E012, E018, E059
- **Status:** [ ]

### E087 — Usar um só campo de e-mail no Login e fazê-lo caber na tela

- **Onda:** 5 Telas das tarefas frequentes
- **Tipo:** Correção
- **Problema:** O login tem dois campos "Email", mede 866px numa tela de 768px e o botão "Entrar com Passkey" não reage quando o segundo campo está vazio.
- **Usuário percebe:** A pessoa digita o e-mail uma vez só e entra com senha ou chave de acesso, com tudo visível sem rolar.
- **Evidência:** `src/pages/Login.tsx:155`, `src/pages/Login.tsx:156`, `src/pages/Login.tsx:177`, `src/pages/Login.tsx:185`, `src/components/auth/PasskeyLogin.tsx:22`, `src/components/auth/PasskeyLogin.tsx:33`, `src/components/auth/PasskeyLogin.tsx:47`, `src/components/auth/PasskeyLogin.tsx:58` (2 campos iguais; 98px de excesso de altura; botões de 40 e 44px na mesma coluna)
- **Mudança:** PasskeyLogin.tsx: receber `email: string` e `onMissingEmail: () => void` no lugar de `showEmailField` (:10), do estado interno (:15) e do campo próprio (:31-45); só o Login usa o componente. :22: o `return` mudo → chamar `onMissingEmail()` e mostrar abaixo do botão, em `text-xs text-destructive` com `role="alert"`, "Informe seu e-mail para usar a passkey". :47: botão + `h-11`, igual ao do Google (Login.tsx:177). :58: "Entrar com Passkey" → "Entrar com passkey". Login.tsx:185: `<PasskeyLogin email={email} onMissingEmail={() => document.getElementById("email")?.focus()} onSuccess={...} />`. Login.tsx:155: "Email" → "E-mail". A aparência da tela não muda.
- **Arquivos:** `src/components/auth/PasskeyLogin.tsx`, `src/pages/Login.tsx`
- **Aceite:** `grep -c "passkey-email" src/components/auth/PasskeyLogin.tsx` retorna 0 (hoje 2). Em 1366x768 o /login mostra 1 campo de e-mail e não rola. Clicar em "Entrar com passkey" com o e-mail vazio leva o cursor ao campo e mostra a orientação.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

## Onda 6 — Demais telas

### E088 — Conter os cartões de ramal e mostrar o nome inteiro no Painel BLF

- **Onda:** 6 Demais telas
- **Tipo:** Correção
- **Problema:** Em 375px os cartões vão até x=682 e escondem o estado do ramal; em 1366px, com 4 colunas, sobram 88px para o nome e "Bruno Carvalho" (104px) sai cortado.
- **Usuário percebe:** Dá para ler o nome e ver se o ramal está ocupado, no computador e no celular.
- **Evidência:** `src/pages/BlfBoard.tsx:57`, `src/pages/BlfBoard.tsx:78`, `src/pages/BlfBoard.tsx:88`, `src/components/blf/BlfLampCard.tsx:88`, `src/components/blf/BlfLampCard.tsx:95`, `src/components/blf/BlfLampCard.tsx:100` (2 grades; 20 textos cortados em 1366px)
- **Mudança:** BlfBoard.tsx:78 e :88: `grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4` → `grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4`. BlfLampCard.tsx:88: + `title={lamp.name}`. BlfLampCard.tsx:95: tirar o Badge da linha do nome e pô-lo como primeiro item da linha de baixo (:101), com `text-xs`; essa linha passa a aparecer sempre, então a condição de :100 vale só para o detalhe e o tempo, não para o Badge. BlfBoard.tsx:57: tirar `size="sm"` dos filtros, para ficarem com os 40px da busca ao lado (A8).
- **Arquivos:** `src/pages/BlfBoard.tsx`, `src/components/blf/BlfLampCard.tsx`
- **Aceite:** `grep -c 'className="grid gap-3 sm' src/pages/BlfBoard.tsx` retorna 0 (hoje 2). Em 1366px "Bruno Carvalho" aparece inteiro. Em 375px o estado de cada ramal aparece sem rolar de lado.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E089 — Conter os cartões e mostrar o nome inteiro na vaga do Estacionamento

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** A vaga de 104px corta nomes comuns e, com órbita de nome de 80 letras, o cartão vai até x=833 no celular.
- **Usuário percebe:** O nome de quem está esperando na vaga aparece inteiro, e o cartão cabe no celular.
- **Evidência:** `src/pages/CallPark.tsx:129`, `src/pages/CallPark.tsx:140`, `src/components/park/ParkOrbitCard.tsx:57`, `src/components/park/ParkOrbitCard.tsx:61`, `src/components/park/ParkOrbitCard.tsx:110`, `src/components/park/ParkOrbitCard.tsx:142` (2 grades; 1 cartão repetido por órbita)
- **Mudança:** CallPark.tsx:129 e :140: `grid gap-4 lg:grid-cols-2` → `grid grid-cols-1 gap-4 lg:grid-cols-2`. ParkOrbitCard.tsx:57: `flex flex-wrap items-start` → `flex items-start`; :58: `min-w-0` → `min-w-0 flex-1`; :61: `truncate` → `min-w-0 truncate` com `title={orbit.name}`; :73 e :81: `size="icon"` → `size="icon-sm"`. :110: `grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4` → `grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-2`. :142: + `title` com o mesmo texto do contato. :55: tirar `opacity-70`; o selo "Inativa" já informa.
- **Arquivos:** `src/pages/CallPark.tsx`, `src/components/park/ParkOrbitCard.tsx`
- **Aceite:** `grep -c "lg:grid-cols-4" src/components/park/ParkOrbitCard.tsx` retorna 0 (hoje 1). Em 1366px um nome de 104px aparece inteiro na vaga. Em 375px, com órbita de 80 letras, a página não anda de lado.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E090 — Conter as campanhas e preencher a faixa vazia no Discador Preditivo

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** Sem campanha escolhida, o seletor ocupa 1 de 4 colunas e deixa 75% da linha vazia; em 375px os cartões vão até x=577 e o menu "..." sai da tela.
- **Usuário percebe:** As campanhas começam mais perto do topo e cabem inteiras no celular, com o menu à mão.
- **Evidência:** `src/components/dialer/PredictiveDialerPanel.tsx:156`, `src/components/dialer/PredictiveDialerPanel.tsx:157`, `src/components/dialer/PredictiveDialerPanel.tsx:214`, `src/components/dialer/PredictiveDialerPanel.tsx:217`, `src/components/dialer/PredictiveDialerPanel.tsx:218`, `src/components/dialer/PredictiveDialerPanel.tsx:222` (1 faixa com 3 colunas vazias; 1 linha só para o menu em cada cartão)
- **Mudança:** PredictiveDialerPanel.tsx:214: `grid gap-4 md:grid-cols-2 lg:grid-cols-3` → `grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3`. :156-159: extrair o Select para uma constante; sem campanha, mostrar só ele, sem Card, em `w-full sm:w-80` com `aria-label="Campanha ativa"`; com campanha, manter a grade atual de 4 cartões, com `grid-cols-1 md:grid-cols-4`. :218: h3 → `min-w-0 flex-1 truncate text-base font-semibold` com `title={c.name}`, e mover o DropdownMenu de :223-226 para o fim dessa linha, depois do selo; apagar o bloco `flex justify-end mt-3` (:222). :217: `pt-6` → `p-4`.
- **Arquivos:** `src/components/dialer/PredictiveDialerPanel.tsx`
- **Aceite:** `grep -c "flex justify-end mt-3" src/components/dialer/PredictiveDialerPanel.tsx` retorna 0 (hoje 1). Em 1366px, sem campanha, não há cartão isolado no topo. Em 375px, com nome longo, cada cartão e seu menu "..." cabem na tela.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E091 — Dar ordem e peso aos indicadores do Painel Executivo

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** A página mede 7.658px em 1366x768 (10 telas, 18 no celular), com 12 números de 30px iguais e 11 cartões de outros módulos antes dos gráficos, que só começam em y=3.845.
- **Usuário percebe:** O diretor vê primeiro os números principais e os gráficos de chamadas, numa página com quase metade da altura.
- **Evidência:** `src/pages/ExecutiveDashboard.tsx:99`, `src/pages/ExecutiveDashboard.tsx:113`, `src/components/executive/KPICards.tsx:25`, `src/components/executive/GoalsComparisonSection.tsx:32`, `src/components/executive/GoalsComparisonSection.tsx:74`, `src/components/executive/DashboardCharts.tsx:115`, `src/components/executive/OutboundComplianceCard.tsx:40`, `src/components/executive/VolumeForecastCard.tsx:32` (12 números de 30px; 11 cartões antes dos gráficos; metas por agente com 2.474px)
- **Mudança:** 1) ExecutiveDashboard.tsx: gráficos (:113-118) e TopAgentsChart (:120) sobem para depois de :97; os 11 cartões (:99-111) vão em `<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">`; metas ficam no fim. 2) KPICards.tsx: os 4 primeiros ficam no StatsCard normal da E046; os outros 8 passam à versão `compact` dele, com cada fileira de 4 dentro de um Card. 3) GoalsComparisonSection.tsx: ordenar pela menor porcentagem e mostrar 5 e "Ver todos (N)"; apagar a faixa :74-84 e o ícone de :57; nome `text-sm font-medium`. 4) DashboardCharts.tsx: `h-[300px]` → `h-[240px]`; :115 `return null` → cartão com "Nenhuma espera registrada no período"; :56 → "Satisfação e desempenho (7 dias)". 5) Grades internas `md:grid-cols-4` → `grid-cols-2 md:grid-cols-4 lg:grid-cols-2`; OutboundComplianceCard.tsx:40 + `flex-wrap gap-2`; VolumeForecastCard.tsx:32 → `grid-cols-1 sm:grid-cols-3`; ConversationIntelligenceCard.tsx:134 + `min-w-0`; AgentAssistDashboardCard.tsx:118 → `text-base line-clamp-2`.
- **Arquivos:** `src/pages/ExecutiveDashboard.tsx`, `src/components/executive/KPICards.tsx`, `src/components/executive/GoalsComparisonSection.tsx`, `src/components/executive/DashboardCharts.tsx`, `src/components/executive/OutboundComplianceCard.tsx`, `src/components/executive/VolumeForecastCard.tsx`, `src/components/executive/ConversationIntelligenceCard.tsx`, `src/components/executive/AgentAssistDashboardCard.tsx`, `src/components/executive/CustomerSuccessCard.tsx`, `src/components/executive/ForecastCard.tsx`
- **Aceite:** `grep -c "return null" src/components/executive/DashboardCharts.tsx` retorna 0 (hoje 1). Em 1366x768, com 12 agentes, "Volume de Chamadas" começa antes de y=800 e a página fica abaixo de 5.000px. Em 375px nada passa da borda dos cartões. Sem espera registrada, a grade continua com 4 gráficos.
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** E046
- **Status:** [ ]

### E092 — Trazer o Ranking Completo para o começo da tela

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** Em 1366x768 a primeira linha da tabela está em y=1.837 e nenhum dos 12 agentes aparece, porque antes vêm gráfico, pódio e metas.
- **Usuário percebe:** Quem abre Ranking vê o ranking na hora, sem rolar duas telas.
- **Evidência:** `src/pages/AgentRanking.tsx:87`, `src/pages/AgentRanking.tsx:88`, `src/pages/AgentRanking.tsx:91`, `src/components/ranking/PerformanceEvolutionChart.tsx:23`, `src/components/ranking/AgentPodium.tsx:28`, `src/components/ranking/AgentPodium.tsx:40`, `src/components/ranking/AgentPodium.tsx:43`, `src/components/ranking/AgentPodium.tsx:46` (0 linhas visíveis de 12; gráfico de 448px e pódio de 430px antes da tabela)
- **Mudança:** AgentRanking.tsx: nova ordem: resumo (:86) → `<AgentRankingTable />` (:91) → pódio e gráfico lado a lado → metas (:89) → conquistas (:94). Pódio e gráfico em `<div className="grid grid-cols-1 gap-4 lg:grid-cols-2 [&>*:only-child]:lg:col-span-2">`, porque cada um some quando não há dados e o que sobra ocupa a largura toda. PerformanceEvolutionChart.tsx:23: `h-[350px]` → `h-60` (240px). AgentPodium.tsx: avatares :28 `h-16 w-16`, :40 `h-20 w-20` e :52 `h-14 w-14` → `h-12 w-12` no 1º lugar e `h-10 w-10` nos outros; ícones :31, :43 e :55 → `h-5 w-5`; degraus :34 `h-20`, :46 `h-28` e :58 `h-14` → `h-12`, `h-16` e `h-8`; :47 `text-3xl` → `text-2xl`. Cores e desenho do pódio ficam iguais.
- **Arquivos:** `src/pages/AgentRanking.tsx`, `src/components/ranking/PerformanceEvolutionChart.tsx`, `src/components/ranking/AgentPodium.tsx`
- **Aceite:** `grep -c 'h-\[350px\]' src/components/ranking/PerformanceEvolutionChart.tsx` retorna 0 (hoje 1). Em 1366x768, sem rolar, aparecem o cabeçalho da tabela e 4 agentes ou mais. Em 375px a tabela vem logo depois do resumo.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E093 — Fazer a tabela de Alertas de Espera caber na primeira tela

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** Em 1366x768 a tabela começa em y=706, nenhuma linha de 93px aparece e ela pede 1.039px onde cabem 948px, escondendo o botão de marcar como lido.
- **Usuário percebe:** O supervisor vê os alertas ao abrir a tela e marca como lido sem rolar para o lado.
- **Evidência:** `src/components/hold-alerts/HoldAlertsFilters.tsx:30`, `src/components/hold-alerts/HoldAlertsFilters.tsx:107`, `src/components/hold-alerts/HoldAlertsTable.tsx:61`, `src/components/hold-alerts/HoldAlertsTable.tsx:88`, `src/components/hold-alerts/HoldAlertsTable.tsx:101`, `src/components/hold-alerts/HoldAlertStatsCards.tsx:20` (0 linhas visíveis de 12; 8 colunas)
- **Mudança:** HoldAlertStatsCards.tsx:20: `grid-cols-1` → `grid-cols-2`. HoldAlertsFilters.tsx: tirar Card e título (:29-35) e pôr tudo em `flex flex-wrap items-end gap-3`: datas `w-40`, gravidade `w-40`, busca `min-w-[200px] flex-1`; a caixa "Mostrar alertas lidos" (:107-118) entra no fim da mesma linha. HoldAlertsTable.tsx: juntar Status e Gravidade: a bolinha de não lido vai antes do selo de gravidade, com "Não lido" em `sr-only`, e a coluna Status (:56 e :72-78) sai; :61: "Tempo em Espera" → "Espera"; :88: `max-w-xs truncate` → `max-w-[220px] truncate` com `title={alert.message}`; :99-106: data em uma linha, `dd/MM/yyyy HH:mm` com `whitespace-nowrap`.
- **Arquivos:** `src/components/hold-alerts/HoldAlertStatsCards.tsx`, `src/components/hold-alerts/HoldAlertsFilters.tsx`, `src/components/hold-alerts/HoldAlertsTable.tsx`
- **Aceite:** `grep -c "Tempo em Espera" src/components/hold-alerts/HoldAlertsTable.tsx` retorna 0 (hoje 1). Em 1366x768, sem rolar para nenhum lado, aparecem 4 alertas ou mais com o botão de marcar como lido.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E052
- **Status:** [ ]

### E094 — Encurtar a tela de Alertas de Fila

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** Em 1366x768 a tela de Alertas de Fila tem 1.442px, com 6 cartões de largura total empilhados e uma frase que só repete o valor do intervalo.
- **Usuário percebe:** Os limites da fila aparecem com menos rolagem.
- **Evidência:** `src/pages/QueueMetricsAlertSettings.tsx:59`, `src/pages/QueueMetricsAlertSettings.tsx:60`, `src/components/queue-alerts/CheckIntervalCard.tsx:32`, `src/components/queue-alerts/CheckIntervalCard.tsx:37`, `src/components/queue-alerts/CheckIntervalCard.tsx:39`, `src/components/queue-alerts/StatusToggleCard.tsx:29`, `src/components/queue-alerts/StatusToggleCard.tsx:31` (1 tela; 6 cartões de largura total; 1 frase repetida)
- **Mudança:** QueueMetricsAlertSettings.tsx:59-60: StatusToggleCard e CheckIntervalCard dentro de `<div className="grid grid-cols-1 gap-4 md:grid-cols-2">`. StatusToggleCard.tsx:29 e :31: ícone + `shrink-0`. CheckIntervalCard.tsx:32: no selo, tirar `px-3 py-1` e deixar o texto em `text-sm`; :37-40: apagar a frase que repete o valor. O cartão de resumo do fim continua. O cabeçalho e o botão "Salvar Alterações" são da E010.
- **Arquivos:** `src/pages/QueueMetricsAlertSettings.tsx`, `src/components/queue-alerts/StatusToggleCard.tsx`, `src/components/queue-alerts/CheckIntervalCard.tsx`
- **Aceite:** `grep -c "As métricas são verificadas a cada" src/components/queue-alerts/CheckIntervalCard.tsx` retorna 0 (hoje 1). Em 1366x768, em /queue-metrics-settings, os 2 primeiros cartões ficam lado a lado e os 3 cartões de limite aparecem com no máximo meia tela de rolagem.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** E010
- **Status:** [ ]

### E095 — Mostrar a Carteira na primeira tela de Contas

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** Em 1366x768 os 12 sinais de risco ocupam 2.078px e empurram a Carteira para y=2.356; em 375px os controles da conta vão até x=628.
- **Usuário percebe:** A lista de clientes aparece logo ao abrir, com os 3 riscos mais graves acima dela.
- **Evidência:** `src/components/accounts/ChurnSignalsPanel.tsx:36`, `src/components/accounts/ChurnSignalsPanel.tsx:37`, `src/pages/Accounts.tsx:68`, `src/pages/Accounts.tsx:74`, `src/pages/Accounts.tsx:111`, `src/components/accounts/AccountJourneyControl.tsx:71` (12 sinais de cerca de 170px cada; página de 3.544px)
- **Mudança:** ChurnSignalsPanel.tsx:36: ordenar por gravidade (critical, high, medium, low), mantendo a data como desempate, e mostrar 3, com botão `variant="ghost" size="sm"` "Ver todos (N)" / "Ver menos". :37: trocar o Card interno por linha `border-b py-3 last:border-0`, com nome e selo na primeira linha e descrição e data em `text-sm` e `text-xs`; nota e "Resolver" ficam em `flex flex-wrap gap-2`, os dois com `h-9`. Accounts.tsx:111: `flex items-center gap-4 p-4` → `flex flex-wrap items-center gap-3 p-4`; :112: `flex-1` → `w-full sm:w-auto sm:flex-1 sm:min-w-[200px]`. AccountJourneyControl.tsx:71: `w-[180px]` → `w-full sm:w-[180px]`. Accounts.tsx:56, :60, :64 e :68: `text-3xl font-bold` → `text-metric`; em :68 + `truncate` e `title` com o valor inteiro.
- **Arquivos:** `src/components/accounts/ChurnSignalsPanel.tsx`, `src/pages/Accounts.tsx`, `src/components/accounts/AccountJourneyControl.tsx`
- **Aceite:** Em 1366x768, com 12 sinais, o título "Carteira" fica acima de y=900 (hoje 2.356) e só 3 sinais aparecem até clicar em "Ver todos (12)". Em 375px todos os controles de cada conta terminam dentro da tela.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E025
- **Status:** [ ]

### E096 — Encurtar os cartões de Trackers e de Cadências

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** Em 1366px o cartão de Trackers mede cerca de 900px e Cadências tem 91 botões de 40x40, com cartões que em 375px vão até x=520.
- **Usuário percebe:** Dá para comparar vários rastreadores e cadências sem rolar tanto, e no celular os botões ficam dentro da tela.
- **Evidência:** `src/pages/Trackers.tsx:52`, `src/pages/Trackers.tsx:58`, `src/pages/Trackers.tsx:113`, `src/pages/Trackers.tsx:152`, `src/pages/Cadences.tsx:254`, `src/pages/Cadences.tsx:350`, `src/pages/Cadences.tsx:368` (5 acertos por cartão em Trackers; 91 botões em Cadências; lista de inscritos sem limite)
- **Mudança:** Trackers.tsx:52: `slice(0, 5)` → 2 acertos, com botão "Ver mais" que abre até 5; :58: esconder o selo quando a palavra já está em `keywords` do cartão, senão `text-xs`; :59: `line-clamp-2` → `line-clamp-1` com `title`; :60: link + `inline-flex min-h-6 items-center`. :113: → `w-full sm:w-[170px]`; :152: + `grid-cols-1`; :157: nome em `line-clamp-2` com `title`. Cadences.tsx:254: → `grid grid-cols-1 gap-4 md:grid-cols-2`; :259: Card + `min-w-0`; :261: + `flex-wrap`; :262 e :352: + `title`. Os 10 `size="icon"` (:267 a :388) → `size="icon-sm"` com `max-md:h-11 max-md:w-11`; tirar `h-3` e `h-3.5` dos ícones. :350: mostrar 5 inscritos e "Ver todos (N)". :320: tirar `w-full`, `variant="outline"` → `variant="ghost"`.
- **Arquivos:** `src/pages/Trackers.tsx`, `src/pages/Cadences.tsx`
- **Aceite:** `grep -c 'size="icon"' src/pages/Cadences.tsx` retorna 0 (hoje 10). Em 1366px o cartão de Trackers tem até 400px, e o de Cadências com 3 passos e 5 inscritos, até 600px. Em 375px nenhuma das duas telas anda de lado. `npx vitest run src/pages/__tests__/Trackers.matches.test.tsx` passa.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E097 — Compactar as Regras de Roteamento e separar textos e botões no celular

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** Em 1366x768 só 5 regras aparecem, com nome em 24px, e em 375px o selo de prioridade fica por cima de "Editar" e da lixeira.
- **Usuário percebe:** Mais regras cabem por tela e, no celular, ninguém apaga uma regra tentando editar.
- **Evidência:** `src/pages/RoutingRules.tsx:64`, `src/pages/RoutingRules.tsx:67`, `src/pages/RoutingRules.tsx:69`, `src/pages/RoutingRules.tsx:70`, `src/pages/RoutingRules.tsx:71`, `src/pages/RoutingRules.tsx:80`, `src/pages/RoutingRules.tsx:81`, `src/pages/RoutingRules.tsx:82` (12 regras; 5 visíveis; cartões de cerca de 110px)
- **Mudança:** RoutingRules.tsx:67: → `flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between`. :69: → `flex flex-wrap items-center gap-2`, sem `mb-1`. :70: `font-semibold` → `min-w-0 break-words text-base font-semibold`. :71: o canal cru do banco ("all") → rótulo de um mapa único `CANAIS`, usado também no formulário (:133-138): "Todos os canais", "Voz", "WhatsApp", "E-mail", "Chat", "SMS". :79-83: descrição e contagem na mesma linha, `flex flex-wrap items-center gap-x-4 gap-y-1`, sem `mb-2`. :81: "Matches: 3" → "Aplicada 3 vezes". :82: → `safeFormatDatePtBR(r.last_matched_at, "dd/MM/yyyy HH:mm")`. :64: `space-y-3` → `space-y-2`. :66: `p-4` → `px-4 py-3`.
- **Arquivos:** `src/pages/RoutingRules.tsx`
- **Aceite:** `grep -c "Matches:" src/pages/RoutingRules.tsx` retorna 0 (hoje 1). Em 1366x768 aparecem 6 regras ou mais. Em 375px nenhum selo encosta nos botões da regra.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E098 — Trazer as políticas de SLA para a primeira tela

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** Em 1366x768 a caixa de violações ocupa 372px, com rolagem própria, e a primeira política só começa em y=672; em 375px "Editar" vai até x=425.
- **Usuário percebe:** As políticas aparecem logo ao abrir a tela, e no celular dá para editar cada uma.
- **Evidência:** `src/pages/SLAPolicies.tsx:49`, `src/pages/SLAPolicies.tsx:87`, `src/pages/SLAPolicies.tsx:100`, `src/pages/SLAPolicies.tsx:101`, `src/pages/SLAPolicies.tsx:102`, `src/pages/SLAPolicies.tsx:123`, `src/pages/SLAPolicies.tsx:125` (até 20 violações listadas antes das políticas; 12 políticas)
- **Mudança:** SLAPolicies.tsx:100-101: `space-y-1 max-h-64 overflow-y-auto` → `space-y-1`, e `slice(0, 20)` → `slice(0, 3)`; abaixo, `<Button asChild variant="link" size="sm"><Link to="/sla-violations">Ver todas as violações</Link></Button>` (a tela já existe e tem os mesmos papéis de acesso). :102: `justify-between` → `flex-wrap`, juntando código, canal, status e tempo à esquerda. :87: h2 `font-semibold` → `text-base font-semibold`; :126: h3 igual. :49: + `flex-wrap`. :123: → `flex flex-wrap items-start justify-between gap-3`; :124: `flex-1` → `min-w-0 flex-1 basis-64`; :125: + `flex-wrap`.
- **Arquivos:** `src/pages/SLAPolicies.tsx`
- **Aceite:** `grep -c "max-h-64" src/pages/SLAPolicies.tsx` retorna 0 (hoje 1). Em 1366x768 a primeira política começa acima de y=600 e a caixa de violações não rola por dentro. Em 375px "Nova política" e todos os "Editar" aparecem inteiros.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E099 — Mostrar mais linhas em Violações de SLA

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** Em 1366x768 a primeira linha da tabela começa em y=524, com 3 linhas de 69px visíveis, e em 375px a primeira só aparece em y=1.106.
- **Usuário percebe:** O supervisor vê o dobro de conversas atrasadas ao abrir a tela.
- **Evidência:** `src/pages/SlaViolations.tsx:90`, `src/pages/SlaViolations.tsx:95`, `src/pages/SlaViolations.tsx:99`, `src/pages/SlaViolations.tsx:103`, `src/pages/SlaViolations.tsx:107`, `src/pages/SlaViolations.tsx:111`, `src/pages/SlaViolations.tsx:165`, `src/pages/SlaViolations.tsx:192` (3 linhas visíveis de 12; 4 números de 30px; 2 tabelas)
- **Mudança:** SlaViolations.tsx:90: `grid-cols-1 md:grid-cols-4` → `grid-cols-2 md:grid-cols-4`; os 4 cartões `p-4` → `p-3`. :95, :99, :103 e :107: `text-3xl font-bold` → `text-2xl font-semibold tabular-nums` (faixa compacta). :111-161: tirar o Card dos filtros e deixá-los em `flex flex-wrap items-center gap-3`, acima das duas tabelas; tirar os rótulos visíveis e pôr `aria-label` "Período" e "Canal" nos SelectTrigger, com `h-9`; :113 e :128: `w-48` → `w-[calc(50%-6px)] sm:w-48`; :144 e :154: tirar `pb-2`. :165: `p-4` → `px-4 py-2`. :192 e :270: nome e telefone na mesma linha, telefone em `ml-2 text-xs`, com `whitespace-nowrap`; células das duas tabelas com `py-2`.
- **Arquivos:** `src/pages/SlaViolations.tsx`
- **Aceite:** `grep -c "text-3xl" src/pages/SlaViolations.tsx` retorna 0 (hoje 4). Em 1366x768, com 12 conversas em atraso, aparecem 6 linhas ou mais. Em 375px a primeira linha fica acima de y=800.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E009, E052
- **Status:** [ ]

### E100 — Mostrar mais avaliações por tela em Avaliações

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** Em 1366x768 só 4 avaliações aparecem (primeira em y=471, linhas de 69px) e em 375px a tabela vai até x=584, escondendo status e ação.
- **Usuário percebe:** Mais avaliações cabem por tela e, no celular, dá para ver o status e aprovar.
- **Evidência:** `src/pages/Scorecards.tsx:171`, `src/pages/Scorecards.tsx:190`, `src/pages/Scorecards.tsx:229`, `src/pages/Scorecards.tsx:239`, `src/pages/Scorecards.tsx:241`, `src/pages/Scorecards.tsx:244`, `src/pages/Scorecards.tsx:257` (4 linhas visíveis de 12)
- **Mudança:** Scorecards.tsx:171: `grid gap-3 md:grid-cols-3` → `grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_auto]`, para "Gerar" ficar do tamanho do texto. Tabela (:224): células com `px-3 py-1`, linha de cerca de 44px. :239: nome em `<span className="block max-w-[120px] truncate sm:max-w-[220px]" title={...}>`. :241: `whitespace-nowrap`, e `Number(s.total_score).toFixed(1)` → `toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })`, para a nota sair com vírgula; :242: a porcentagem + `hidden sm:inline`. Coluna Origem (:229 e :244): `hidden sm:table-cell`. :257: "Aprovar" com `variant="outline"`, igual a "Enviar" (:252); assim "Gerar" é o único botão cheio da tela (A8).
- **Arquivos:** `src/pages/Scorecards.tsx`
- **Aceite:** `grep -c "toFixed(1)" src/pages/Scorecards.tsx` retorna 0 (hoje 1). Em 1366x768 aparecem 7 avaliações ou mais. Em 375px o nome ocupa uma linha, e status e botão de ação aparecem sem rolar de lado.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** E052
- **Status:** [ ]

### E101 — Fazer a lista de sinais do Agent Assist ocupar todo o cartão

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** A lista de sinais tem altura fixa de 480 px dentro de um cartão de cerca de 852 px e deixa uns 300 px vazios embaixo.
- **Usuário percebe:** A lista de sinais ocupa o cartão inteiro e mostra mais conversas de uma vez.
- **Evidência:** `src/pages/AgentAssist.tsx:71`, `src/pages/AgentAssist.tsx:72`, `src/pages/AgentAssist.tsx:83`, `src/pages/AgentAssist.tsx:87`, `src/pages/AgentAssist.tsx:88`, `src/pages/AgentAssist.tsx:92` (1 lista com altura fixa, 1 tela)
- **Mudança:** AgentAssist.tsx:72: somar "flex flex-col" ao cartão. :83: "h-[480px] pr-2" → "h-[480px] pr-2 lg:h-0 lg:min-h-[480px] lg:flex-1", para a lista crescer até a altura da coluna ao lado. Linha do sinal: :87 somar "gap-2"; :88 somar "min-w-0 flex-wrap"; :92 (data) somar "shrink-0 whitespace-nowrap". A grade de :71 e a ordem dos blocos não mudam. No celular a lista continua com 480 px. Espaços seguem o A5 do PADRAO-ALVO.
- **Arquivos:** `src/pages/AgentAssist.tsx`
- **Aceite:** Em /agent-assist com 20 sinais ou mais, a 1366 e 1920 px: a sobra entre o fim da lista e a borda de baixo do cartão é de no máximo 24 px. `grep -c 'lg:flex-1' src/pages/AgentAssist.tsx` retorna 1 (hoje 0).
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E102 — Abrir o primeiro resumo ao entrar nos Resumos de Reuniões

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** Ao entrar, o painel direito é uma caixa vazia de 222 px ao lado de uma lista de 390 px, e só 2,5 dos 12 resumos aparecem em 1366 × 768.
- **Usuário percebe:** A tela já abre com um resumo pronto para ler e mais reuniões visíveis na lista.
- **Evidência:** `src/pages/MeetingSummaries.tsx:35`, `src/pages/MeetingSummaries.tsx:61`, `src/pages/MeetingSummaries.tsx:79`, `src/pages/MeetingSummaries.tsx:100`, `src/pages/MeetingSummaries.tsx:169`, `src/pages/MeetingSummaries.tsx:170`, `src/pages/MeetingSummaries.tsx:171` (1 tela; 3 cartões de número, 1 busca, 1 painel)
- **Mudança:** MeetingSummaries.tsx: depois de :35, criar "const activeId = selected ?? summaries[0]?.call_session_id ?? null" e usar activeId no destaque da lista e no MeetingSummaryCard. O clique continua trocando a seleção. Cartões de número (:61, :65, :71): p-4 → p-3 e número text-3xl → "text-2xl font-semibold tabular-nums" (faixa compacta, A9). Busca (:79): p-4 → p-3. Lista (:100): "h-[calc(100vh-380px)]" → "h-[calc(100vh-320px)]". Painel vazio, só quando não há nenhum resumo: :169 p-12 → p-6; ícone :170 "h-12 w-12" → "h-6 w-6"; :171 título em "text-base font-semibold".
- **Arquivos:** `src/pages/MeetingSummaries.tsx`
- **Aceite:** `grep -cE 'text-3xl|h-12 w-12' src/pages/MeetingSummaries.tsx` retorna 0 (hoje 4). Em 1366 × 768 com 12 resumos: o primeiro já aparece aberto à direita e pelo menos 3 itens da lista ficam inteiros.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E103 — Alinhar a lista e o quadro no Desenho de Fluxos de Chamada

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** A lista de fluxos chega a 1.035 px de altura e o quadro ao lado tem 400 px, o que deixa cerca de 650 px vazios à direita.
- **Usuário percebe:** O quadro do fluxo fica sempre à vista e já abre com o fluxo mais recente.
- **Evidência:** `src/pages/CallFlowDesigner.tsx:240`, `src/pages/CallFlowDesigner.tsx:272`, `src/pages/CallFlowDesigner.tsx:274`, `src/pages/CallFlowDesigner.tsx:307`, `src/pages/CallFlowDesigner.tsx:358`, `src/pages/CallFlowDesigner.tsx:360`, `src/pages/CallFlowDesigner.tsx:361`, `src/pages/CallFlowDesigner.tsx:362` (1 tela, 2 colunas)
- **Mudança:** CallFlowDesigner.tsx:240: "flows.find(f => f.id === selectedFlow)" → "flows.find(f => f.id === (selectedFlow ?? flows[0]?.id))"; o destaque da lista usa activeFlow?.id. :272 gap-6 → gap-4. :274 somar "lg:max-h-[calc(100vh-220px)] lg:overflow-y-auto lg:pr-1", para a lista rolar sozinha. :307 somar "lg:sticky lg:top-4 self-start". :358 "min-h-[400px]" → "min-h-[240px] lg:min-h-[calc(100vh-220px)]". Vazio: ícone :360 h-16 → "h-6 w-6"; :361 text-lg → "text-base font-semibold". Abrir o primeiro fluxo não grava nada: só a edição chama a gravação.
- **Arquivos:** `src/pages/CallFlowDesigner.tsx`
- **Aceite:** `grep -c 'min-h-\[400px\]' src/pages/CallFlowDesigner.tsx` retorna 0 (hoje 1). A 1366 e 1920 px com 12 fluxos: lista e quadro terminam com diferença de até 24 px e o primeiro fluxo aparece aberto.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E104 — Reduzir a nota e equilibrar os blocos da Central de Segurança

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** A página tem 1.316 px: a nota ocupa um círculo de 128 px e as recomendações têm 146 px ao lado de um cartão de 470 px.
- **Usuário percebe:** A nota, os números e os alertas de segurança cabem com bem menos rolagem.
- **Evidência:** `src/pages/SecurityDashboard.tsx:74`, `src/pages/SecurityDashboard.tsx:76`, `src/pages/SecurityDashboard.tsx:77`, `src/pages/SecurityDashboard.tsx:79`, `src/pages/SecurityDashboard.tsx:97`, `src/pages/SecurityDashboard.tsx:110`, `src/pages/SecurityDashboard.tsx:134` (8 linhas com tamanho acima do padrão, 1 tela)
- **Mudança:** SecurityDashboard.tsx:74 "flex items-center gap-8" → "flex flex-col sm:flex-row items-center gap-4 sm:gap-6". :76 "w-32 h-32 border-8" → "w-20 h-20 border-4". :77 text-4xl → "text-2xl font-semibold tabular-nums". :79 "h-10 w-10" → "h-6 w-6". :83 grade → "grid-cols-2 sm:grid-cols-4 w-full". Cartões :97, :100, :103 e :106: pt-6 → p-4, número text-3xl → "text-2xl font-semibold tabular-nums", ícone "h-10 w-10" → "h-5 w-5" (A8, A9). :110 "lg:grid-cols-2" → "lg:grid-cols-[1fr_2fr]". :134 trocar o ScrollArea h-[250px] por "div max-h-[250px] overflow-y-auto". O cabeçalho de :54 fica com a E010.
- **Arquivos:** `src/pages/SecurityDashboard.tsx`
- **Aceite:** `grep -cE 'text-4xl|w-32 h-32|h-10 w-10|gap-8' src/pages/SecurityDashboard.tsx` retorna 0 (hoje 8). A 1366 px: cada cartão de número tem até 96 px de altura.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E105 — Mostrar a lista de acessos bloqueados antes dos gráficos

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** A primeira linha da lista de bloqueios só aparece a 1.626 px do topo, depois de três gráficos, e um deles repete os dados do primeiro.
- **Usuário percebe:** A lista de quem foi bloqueado aparece logo no começo da tela.
- **Evidência:** `src/pages/BlockedAccessLogs.tsx:96`, `src/pages/BlockedAccessLogs.tsx:116`, `src/pages/BlockedAccessLogs.tsx:133`, `src/pages/BlockedAccessLogs.tsx:137`, `src/pages/BlockedAccessLogs.tsx:139` (3 gráficos antes da lista, 1 deles repetido)
- **Mudança:** BlockedAccessLogs.tsx: mover o cartão "Registros Detalhados" para logo depois dos cartões de número. Ordem final: números, registros, gráficos, motivos. Remover o cartão "Tendência Acumulada" (começa perto de :131, título em :133), que usa a mesma série dailyStats do primeiro gráfico, e tirar LineChart, Line e Legend do import de :9. Gráficos :96 e :116: "h-[300px]" → "h-[200px]". O cabeçalho fica com a E010.
- **Arquivos:** `src/pages/BlockedAccessLogs.tsx`
- **Aceite:** `grep -cE 'Tendência Acumulada|LineChart' src/pages/BlockedAccessLogs.tsx` retorna 0 (hoje 4). Em 1366 × 768 a primeira linha da lista aparece sem rolar.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E106 — Subir as tabelas do Limite de Requisições para a primeira tela

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** As tabelas começam a 1.101 px do topo e nenhuma linha aparece em 1366 × 768, porque um gráfico de 300 px vem antes.
- **Usuário percebe:** Os registros e os bloqueios aparecem assim que a tela abre.
- **Evidência:** `src/pages/RateLimitDashboard.tsx:39`, `src/pages/RateLimitDashboard.tsx:44`, `src/pages/RateLimitDashboard.tsx:63`, `src/pages/RateLimitDashboard.tsx:68`, `src/pages/RateLimitDashboard.tsx:78`, `src/pages/RateLimitDashboard.tsx:89` (1 gráfico e 4 cartões antes das 3 tabelas)
- **Mudança:** RateLimitDashboard.tsx: mover o cartão "Atividade de Requests" (começa em :60) para depois do bloco de abas que começa em :77-78. Gráfico :63 "h-[300px]" → "h-[180px]"; eixo :68 com width={56} e números curtos (1,2 mil). :39 botão Atualizar em variant="outline". Cartões :44 a :47: ícone "h-8 w-8" → "h-5 w-5 shrink-0", bloco de texto com min-w-0 (A8, A9). Cabeçalho das tabelas: "flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" e busca :89, no wrapperClassName da E060, "w-64" → "w-full sm:w-64". A barra de abas no celular fica com a E011.
- **Arquivos:** `src/pages/RateLimitDashboard.tsx`
- **Aceite:** `grep -cE 'h-8 w-8 text|h-\[300px\]' src/pages/RateLimitDashboard.tsx` retorna 0 (hoje 5). Em 1366 × 768 aparecem pelo menos 4 linhas da tabela sem rolar.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** E060
- **Status:** [ ]

### E107 — Compactar a tabela de números bloqueados do Compliance

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** Cada linha tem 153 px (493 px com nome longo), só uma aparece em 1366 × 768 e a lixeira fica fora da tela.
- **Usuário percebe:** Mais números bloqueados cabem por tela e o botão de remover fica sempre à vista.
- **Evidência:** `src/components/compliance/dnc/DNCTable.tsx:66`, `src/components/compliance/dnc/DNCTable.tsx:68`, `src/components/compliance/dnc/DNCTable.tsx:69`, `src/components/compliance/dnc/DNCStats.tsx:14`, `src/components/compliance/DNCListManager.tsx:58` (1 tabela, 3 cartões de número, 4 botões)
- **Mudança:** DNCTable.tsx:68 e :69 (texto livre sem corte): envolver em <span className="block max-w-[140px] truncate" title={valor}>. :66 etiqueta do motivo: "max-w-[180px] truncate whitespace-nowrap". A linha passa a ter 40 px, ou 56 com dois textos (A9). DNCStats.tsx:14 e os demais cartões: pt-6 → p-4, círculo p-3 → p-2, ícone h-6 → h-5. DNCListManager.tsx:58: "flex gap-2" → "flex flex-wrap gap-2", pois os 4 botões passam 258 px da tela no celular. As abas ficam com a E011 e o texto menor que 12 px com a E041.
- **Arquivos:** `src/components/compliance/dnc/DNCTable.tsx`, `src/components/compliance/dnc/DNCStats.tsx`, `src/components/compliance/DNCListManager.tsx`
- **Aceite:** `grep -cE 'p-3 rounded-full|pt-6' src/components/compliance/dnc/DNCStats.tsx` retorna 0 (hoje 6). Em 1366 × 768, com um nome de 80 caracteres: linha de até 56 px, 6 linhas ou mais visíveis e lixeira dentro da tela.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** E011, E052
- **Status:** [ ]

### E108 — Mostrar o estado atual da rede no alto do Diagnóstico de Rede

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** A página tem 7.139 px em 1366 (11.613 px no celular) e os três cartões do estado atual só começam a cerca de 3.550 px do topo, depois de 6 painéis.
- **Usuário percebe:** O estado da rede agora aparece primeiro; o histórico vem logo abaixo.
- **Evidência:** `src/pages/NetworkDiagnostics.tsx:181`, `src/pages/NetworkDiagnostics.tsx:198`, `src/pages/NetworkDiagnostics.tsx:221`, `src/pages/NetworkDiagnostics.tsx:268`, `src/components/network/VoipHealthScoreCard.tsx:130`, `src/components/network/SlaReportCards.tsx:130`, `src/components/network/RecommendationInsightsCard.tsx:124`, `src/components/network/QualityForecastCard.tsx:107` (8 números grandes nos cartões, 2 na página, 6 alturas de gráfico)
- **Mudança:** NetworkDiagnostics.tsx: mover o bloco dos três cartões (:198 a :242) para logo depois de VoipHealthScoreCard (:181). Números: VoipHealthScoreCard:130 text-5xl e :84 text-3xl → text-metric (28 px, criado na E025); SlaReportCards:130, :149, :167, RecommendationInsightsCard:124, :138, :150 e NetworkDiagnostics:221, :235: text-3xl → "text-2xl font-semibold tabular-nums". Gráficos de 260 e 280 → 200: NetworkDiagnostics:268, :272; QualityForecastCard:107, :135; CapacityForecastChart:92, :99. Celular: "flex-wrap" em QualityAlertsCard:99 e AnomalyDetectionCard:134; RecommendationInsightsCard:102 "flex-1" → "w-full sm:flex-1"; AnomalyDetectionCard:172 "flex-wrap sm:flex-nowrap"; QualityForecastCard:177 "flex-col sm:flex-row". O cabeçalho (:160 a :178) fica com a E040.
- **Arquivos:** `src/pages/NetworkDiagnostics.tsx`, `src/components/network/VoipHealthScoreCard.tsx`, `src/components/network/SlaReportCards.tsx`, `src/components/network/RecommendationInsightsCard.tsx`, `src/components/network/QualityForecastCard.tsx`, `src/components/network/CapacityForecastChart.tsx`, `src/components/network/QualityAlertsCard.tsx`, `src/components/network/AnomalyDetectionCard.tsx`
- **Aceite:** `grep -rnE 'text-(3|5)xl' src/components/network` não lista nada (hoje 8 linhas). A 1366 px os três cartões do estado atual vêm logo abaixo da nota de saúde. A 375 px a página não rola de lado.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E025
- **Status:** [ ]

### E109 — Mostrar os registros antes do gráfico na Auditoria de Segurança

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** A tabela começa a 855 px do topo, nenhuma linha aparece em 1366 × 768 e, a 375 px, só 213 dos 623 px da tabela são vistos.
- **Usuário percebe:** Os registros de segurança aparecem ao abrir a tela, também no celular.
- **Evidência:** `src/pages/admin/SecurityAuditDashboard.tsx:194`, `src/pages/admin/SecurityAuditDashboard.tsx:224`, `src/pages/admin/SecurityAuditDashboard.tsx:230`, `src/pages/admin/SecurityAuditDashboard.tsx:250`, `src/pages/admin/SecurityAuditDashboard.tsx:251`, `src/pages/admin/SecurityAuditDashboard.tsx:255` (1 gráfico antes da tabela; 6 linhas a ajustar)
- **Mudança:** SecurityAuditDashboard.tsx: mover o cartão de webhooks (:221 a :246) para depois do cartão dos registros. Gráfico :230 h-56 → h-44. Título :251 "Filtros de Auditoria" → "Registros de auditoria". Cartões de número: ícones "h-8 w-8" de :194, :203 e :212 → "h-5 w-5". Linha de filtros :250: "flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"; busca :255 "w-64" → "w-full sm:w-64". O cabeçalho fica com a E010 e a rolagem das tabelas (:280 e :325), com a E053.
- **Arquivos:** `src/pages/admin/SecurityAuditDashboard.tsx`
- **Aceite:** `grep -cE 'h-8 w-8|h-56|Filtros de Auditoria' src/pages/admin/SecurityAuditDashboard.tsx` retorna 0 (hoje 6). Em 1366 × 768 a primeira linha começa a até 480 px do topo. A 375 px dá para arrastar a tabela até a última coluna.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** E053
- **Status:** [ ]

### E110 — Mostrar preço e botão dos Planos sem rolar a página

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** Em 1366 × 768 os três botões de contratar ficam entre 847 e 891 px, ou seja, de 79 a 123 px abaixo da primeira tela.
- **Usuário percebe:** O visitante vê o preço e o botão de cada plano assim que abre a página.
- **Evidência:** `src/pages/marketing/Pricing.tsx:81`, `src/pages/marketing/Pricing.tsx:85`, `src/pages/marketing/Pricing.tsx:91`, `src/pages/marketing/Pricing.tsx:95`, `src/pages/marketing/Pricing.tsx:109`, `src/pages/marketing/Pricing.tsx:112`, `src/pages/marketing/Pricing.tsx:120` (3 cartões de plano)
- **Mudança:** Pricing.tsx: abertura :81 py-16 → py-8; :85 "text-4xl font-bold md:text-5xl" → "text-4xl font-bold" (36 px, padrão de vitrine). :91 pb-16 → pb-10. Cartões :95 p-8 → p-6. Preço :109 text-4xl → text-metric (28 px, criado na E025). Mover o botão de :120 para logo abaixo do preço e trocar mt-8 por mt-4. Lista de itens :112: "mt-6 flex-1 space-y-3" → "mt-4 flex-1 space-y-2". Textos, preços, cores e tabela comparativa não mudam.
- **Arquivos:** `src/pages/marketing/Pricing.tsx`
- **Aceite:** `grep -c 'md:text-5xl' src/pages/marketing/Pricing.tsx` retorna 0 (hoje 1). Em 1366 × 768 os três preços e os três botões aparecem inteiros sem rolar.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** E025
- **Status:** [ ]

### E111 — Caber o comparativo e os 90 dias de status na tela do celular

- **Onda:** 6 Demais telas
- **Tipo:** Correção
- **Problema:** A 375 px a coluna do concorrente perde 53 px sem poder rolar, e cerca de 31 dos 90 dias de status ficam escondidos.
- **Usuário percebe:** No celular o comparativo aparece inteiro e a barra mostra os 90 dias.
- **Evidência:** `src/pages/marketing/VsThreeCPlus.tsx:99`, `src/pages/marketing/VsThreeCPlus.tsx:104`, `src/pages/marketing/VsThreeCPlus.tsx:110`, `src/pages/marketing/VsThreeCPlus.tsx:129`, `src/pages/Status.tsx:199`, `src/pages/Status.tsx:204` (2 telas, 1 tabela e 1 barra por serviço)
- **Mudança:** VsThreeCPlus.tsx:99: "overflow-hidden" → "overflow-x-auto", como garantia. :104 e :110: "w-40 px-6" → "w-24 px-2 sm:w-40 sm:px-6". Células :129, :133 e :136: "px-6 py-3" → "px-3 py-3 sm:px-6". Status.tsx:199: "gap-[2px]" → "gap-px sm:gap-[2px]"; :204: "min-w-[3px]" → "min-w-0", para os 90 dias dividirem a largura que existe. Acima de 640 px nada muda.
- **Arquivos:** `src/pages/marketing/VsThreeCPlus.tsx`, `src/pages/Status.tsx`
- **Aceite:** `grep -c 'overflow-hidden rounded-2xl' src/pages/marketing/VsThreeCPlus.tsx` retorna 0 (hoje 1) e `grep -c 'min-w-\[3px\]' src/pages/Status.tsx` retorna 0 (hoje 1). A 375 px: as 3 colunas do comparativo e os 90 dias aparecem sem corte.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E112 — Caber botões e listas no celular nas telas de IA e ferramentas

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** A 375 px, botões e etiquetas terminam entre 392 e 569 px em quatro telas, fora da área visível.
- **Usuário percebe:** No celular todos os botões dessas telas ficam visíveis e tocáveis.
- **Evidência:** `src/components/coaching/CoachingPanel.tsx:129`, `src/components/coaching/CoachingPanel.tsx:131`, `src/components/coaching/CoachingCopilotCard.tsx:50`, `src/pages/TopicDetection.tsx:134`, `src/pages/TopicDetection.tsx:160`, `src/pages/TopicDetection.tsx:233`, `src/pages/VideoConference.tsx:174`, `src/pages/VirtualFax.tsx:100` (4 telas, 5 arquivos, 18 linhas)
- **Mudança:** Receita: linha com texto e botão que não cabe vira "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"; o texto ganha min-w-0; grupos de etiquetas e botões ganham flex-wrap; campo de largura fixa vira "w-full sm:w-48". CoachingPanel:129 e CoachingCopilotCard:50: empilhar no celular; CoachingPanel:131 "w-48" → "w-full sm:w-48". TopicDetection:134 e :233: empilhar; :135 min-w-0; :145 e :243 flex-wrap; :160 "grid-cols-1 sm:grid-cols-4" → "grid-cols-2 sm:grid-cols-4"; :276 "w-48" → "w-full sm:w-48". VideoConference:151 três colunas em todas as larguras; :174 empilhar; :175 min-w-0; :185 flex-wrap. VirtualFax:77 três colunas; :100 empilhar; :101 min-w-0; :111 flex-wrap. Cabeçalho e abas ficam com a E010 e a E011.
- **Arquivos:** `src/components/coaching/CoachingPanel.tsx`, `src/components/coaching/CoachingCopilotCard.tsx`, `src/pages/TopicDetection.tsx`, `src/pages/VideoConference.tsx`, `src/pages/VirtualFax.tsx`
- **Aceite:** A 375 × 812, em cada rota (/coaching, /topic-detection, /video-conference, /virtual-fax): `document.documentElement.scrollWidth` no console é no máximo 375 e nenhum botão termina depois de 375 px. Hoje falha.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E010, E011
- **Status:** [ ]

### E113 — Caber botões e cartões no celular nas telas de segurança

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** A 375 px, os botões de adicionar passkey (505 px), atualizar (521 px) e encerrar sessões (36 px a mais) passam da tela.
- **Usuário percebe:** No celular dá para ver e tocar todos os botões das telas de segurança.
- **Evidência:** `src/pages/SecurityReport.tsx:133`, `src/pages/SecurityMonitoring.tsx:83`, `src/pages/SecurityMonitoring.tsx:123`, `src/components/auth/PasskeyManager.tsx:126`, `src/components/auth/PasskeyManager.tsx:223`, `src/pages/SessionManagement.tsx:185`, `src/pages/IPWhitelist.tsx:95`, `src/pages/IPWhitelist.tsx:171` (6 telas, 5 arquivos, 10 linhas)
- **Mudança:** Receita: linha com texto e botão que não cabe vira "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"; o texto ganha min-w-0; grupos de etiquetas e botões ganham flex-wrap; campo de largura fixa vira "w-full sm:w-48". SecurityReport:133: "flex-wrap gap-2". SecurityMonitoring:83 "md:grid-cols-6" → "grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6"; :123 "flex flex-wrap sm:flex-nowrap items-center gap-3"; :129 shrink-0. PasskeyManager:126 empilhar; :223 somar "gap-3 min-w-0"; título :128 "Passkeys / Login Biométrico" → "Suas passkeys". SessionManagement:185 empilhar, com "space-y-0". IPWhitelist:95 empilhar; :171 "grid-cols-3" → "grid-cols-1 sm:grid-cols-3". Cabeçalhos ficam com a E010 e abas com a E011.
- **Arquivos:** `src/pages/SecurityReport.tsx`, `src/pages/SecurityMonitoring.tsx`, `src/components/auth/PasskeyManager.tsx`, `src/pages/SessionManagement.tsx`, `src/pages/IPWhitelist.tsx`
- **Aceite:** A 375 × 812, em cada rota (/security-report, /security-monitoring, /two-factor-auth, /passkeys, /sessions, /ip-whitelist): `document.documentElement.scrollWidth` no console é no máximo 375 e nenhum botão termina depois de 375 px. Hoje falha.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E010, E011
- **Status:** [ ]

### E114 — Caber botões e listas no celular nas telas de administração

- **Onda:** 6 Demais telas
- **Tipo:** Ajuste
- **Problema:** A 375 px, seis telas de administração têm grade, linha ou botão mais largo que a tela, e a página rola de lado.
- **Usuário percebe:** No celular as telas de administração cabem na largura e param de rolar de lado.
- **Evidência:** `src/pages/OutboundCompliance.tsx:71`, `src/pages/NumberPorting.tsx:93`, `src/pages/TollFreeNumbers.tsx:55`, `src/components/dashboard/SystemIntegrityDashboard.tsx:116`, `src/components/admin/webhook-health/EndpointList.tsx:52`, `src/pages/admin/ClientErrors.tsx:189`, `src/pages/admin/ClientErrors.tsx:193` (6 telas, 6 arquivos, 14 linhas)
- **Mudança:** Receita: linha com texto e botão que não cabe vira "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"; o texto ganha min-w-0; grupos de etiquetas e botões ganham flex-wrap; campo de largura fixa vira "w-full sm:w-48". OutboundCompliance:71 "grid gap-6 lg:grid-cols-3" → "grid grid-cols-1 gap-6 lg:grid-cols-3"; cartão :126 min-w-0. NumberPorting:93 gap-3; :94 min-w-0; ícone :95 e etiqueta shrink-0. TollFreeNumbers:55 gap-3; :56 min-w-0; :60 "flex-wrap gap-x-3 gap-y-1". SystemIntegrityDashboard:116 "grid-cols-2" → "grid-cols-1 sm:grid-cols-2 md:grid-cols-4"; :129 "flex-wrap gap-1". EndpointList:52 max-w-full; :55 "min-w-0 truncate". ClientErrors:189 empilhar; :193 "[&>button]:flex-1 sm:[&>button]:flex-none".
- **Arquivos:** `src/pages/OutboundCompliance.tsx`, `src/pages/NumberPorting.tsx`, `src/pages/TollFreeNumbers.tsx`, `src/components/dashboard/SystemIntegrityDashboard.tsx`, `src/components/admin/webhook-health/EndpointList.tsx`, `src/pages/admin/ClientErrors.tsx`
- **Aceite:** A 375 × 812, em cada rota (/outbound-compliance, /number-porting, /toll-free-numbers, /observability, /admin/webhook-health, /admin/client-errors): `document.documentElement.scrollWidth` no console é no máximo 375 e nenhum botão termina depois de 375 px. Hoje falha.
- **Impacto:** M · **Esforço:** M · **Risco:** B
- **Depende de:** E010, E011
- **Status:** [ ]

## Onda 7 — Estados e retorno

### E115 — Separar falha de vazio nas telas de operação

- **Onda:** 7 Estados e retorno
- **Tipo:** Correção
- **Problema:** Em 10 telas de operação a falha do servidor aparece como zero ou lista vazia, como "Sua agenda está vazia" em Contatos.
- **Usuário percebe:** Quando algo falha, a tela diz isso com clareza e oferece "Tentar novamente".
- **Evidência:** `src/pages/Index.tsx:132`, `src/components/dashboard/QueueStatus.tsx:11`, `src/pages/Calls.tsx:89`, `src/pages/Contacts.tsx:311`, `src/pages/Inbox.tsx:173`, `src/hooks/useScheduledCallbacks.ts:65`, `src/components/dialer/PredictiveDialerPanel.tsx:207`, `src/pages/Voicemail.tsx:93` (10 telas, 19 arquivos)
- **Mudança:** Receita (A10): 1) a consulta devolve isError (ou error guardado em estado) e refetch; 2) a ordem na tela é carregando, erro, vazio, dados; 3) no erro, <EmptyErrorState size="sm" title="Não foi possível carregar …" onRetry={refetch} /> de src/components/ui/empty-state.tsx, que traz "Tentar novamente"; 4) no erro, número vira "—", nunca 0; 5) "Carregando..." vira Skeleton no formato da lista. Pontos: Index:34 e :132 (": null" → erro); RecentCalls:20; AgentsList:93; QueueStatus:11 (hoje carrega para sempre); CallVolumeChart:9; Calls:89, :95, :101; Contacts:66 e :311 (o hook já devolve error); CallHistory:100, :106, :112; CallSessionsList:100 (passar onRetry); Inbox:67, :72, :173; useScheduledCallbacks:65 e ScheduledCallbacksList:217; usePredictiveDialer:95 e PredictiveDialerPanel:207; Voicemail:41 e :93; useContactInsights:71 e ContactInsights:64; useNotificationCenter:117 e NotificationList:42.
- **Arquivos:** `src/components/dashboard/RecentCalls.tsx`, `src/components/dashboard/AgentsList.tsx`, `src/components/dashboard/QueueStatus.tsx`, `src/components/dashboard/CallVolumeChart.tsx`, `src/pages/Contacts.tsx`, `src/pages/Inbox.tsx`, `src/pages/Voicemail.tsx`, `src/pages/ContactInsights.tsx`, `src/components/callbacks/ScheduledCallbacksList.tsx`, `src/components/dialer/PredictiveDialerPanel.tsx`, `src/components/notification-center/NotificationList.tsx`, `src/pages/Index.tsx`, `src/pages/Calls.tsx`, `src/pages/CallHistory.tsx`, `src/components/call-history/CallSessionsList.tsx`, `src/hooks/useScheduledCallbacks.ts`, `src/hooks/usePredictiveDialer.ts`, `src/hooks/useContactInsights.ts`, `src/components/notification-center/useNotificationCenter.ts`
- **Aceite:** `grep -L EmptyErrorState src/components/dashboard/RecentCalls.tsx src/components/dashboard/AgentsList.tsx src/components/dashboard/QueueStatus.tsx src/components/dashboard/CallVolumeChart.tsx src/pages/Contacts.tsx src/pages/Inbox.tsx src/pages/Voicemail.tsx src/pages/ContactInsights.tsx src/components/callbacks/ScheduledCallbacksList.tsx src/components/dialer/PredictiveDialerPanel.tsx src/components/notification-center/NotificationList.tsx` não lista nenhum arquivo (hoje lista 11). Com as chamadas a /rest/v1 e /functions/v1 bloqueadas no navegador, a 1366 px, cada uma das 10 telas mostra a frase de falha com "Tentar novamente" e nenhum número 0.
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E116 — Separar falha de vazio nos painéis de gestão

- **Onda:** 7 Estados e retorno
- **Tipo:** Correção
- **Problema:** Em 10 painéis de gestão a falha vira número zero, como "R$ 0,00" no Impacto Financeiro, igual a um período sem movimento.
- **Usuário percebe:** O gestor sabe quando um zero é real e quando os dados não carregaram.
- **Evidência:** `src/hooks/useCallAnalytics.ts:48`, `src/hooks/useAlerts.ts:101`, `src/pages/AlertHistory.tsx:110`, `src/pages/Reports.tsx:200`, `src/pages/Recordings.tsx:98`, `src/pages/HoldMetrics.tsx:93`, `src/pages/FinancialImpact.tsx:41`, `src/pages/CallQueues.tsx:129` (10 telas, 17 arquivos)
- **Mudança:** Receita (A10): 1) a consulta devolve isError (ou error guardado em estado) e refetch; 2) a ordem na tela é carregando, erro, vazio, dados; 3) no erro, <EmptyErrorState size="sm" title="Não foi possível carregar …" onRetry={refetch} /> de src/components/ui/empty-state.tsx, que traz "Tentar novamente"; 4) no erro, número vira "—", nunca 0; 5) "Carregando..." vira Skeleton no formato da lista. Pontos: useCallAnalytics:48; useAlerts:101 e :106; useAlertHistory:76 e AlertHistory:71, :87, :110; Reports:49, :52, :70, :200; useRecordings:72 e Recordings:98; useHoldMetrics:27, :103 e HoldMetrics:93; HoldAlerts:24 e HoldAlertsTable:46; FinancialImpact:35, :41; AgentFinancialLeaderboard:19, :55; CallQueues:129 (hoje mostra o erro e "Nenhuma fila" juntos: ficar só o erro); HoldAlertSettings:94 (manter o título; separar falha de "Nenhuma configuração salva ainda"). Filtro sem resultado ganha "Limpar filtros".
- **Arquivos:** `src/pages/CallAnalytics.tsx`, `src/pages/Alerts.tsx`, `src/pages/AlertHistory.tsx`, `src/pages/Reports.tsx`, `src/pages/Recordings.tsx`, `src/pages/HoldMetrics.tsx`, `src/pages/HoldAlerts.tsx`, `src/pages/FinancialImpact.tsx`, `src/pages/CallQueues.tsx`, `src/pages/HoldAlertSettings.tsx`, `src/components/financial/AgentFinancialLeaderboard.tsx`, `src/hooks/useCallAnalytics.ts`, `src/hooks/useAlerts.ts`, `src/hooks/useAlertHistory.ts`, `src/hooks/useRecordings.ts`, `src/hooks/useHoldMetrics.ts`, `src/components/hold-alerts/HoldAlertsTable.tsx`
- **Aceite:** `grep -L EmptyErrorState src/pages/CallAnalytics.tsx src/pages/Alerts.tsx src/pages/AlertHistory.tsx src/pages/Reports.tsx src/pages/Recordings.tsx src/pages/HoldMetrics.tsx src/pages/HoldAlerts.tsx src/pages/FinancialImpact.tsx src/pages/CallQueues.tsx src/pages/HoldAlertSettings.tsx src/components/financial/AgentFinancialLeaderboard.tsx` não lista nenhum arquivo (hoje lista 11). Com as chamadas a /rest/v1 e /functions/v1 bloqueadas no navegador, a 1366 px, cada um dos 10 painéis mostra a frase de falha com "Tentar novamente", e nenhum indicador mostra 0 ou R$ 0,00.
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E117 — Separar falha de vazio nas telas de CRM e atendimento

- **Onda:** 7 Estados e retorno
- **Tipo:** Correção
- **Problema:** Em 9 telas de CRM e atendimento a falha aparece como lista vazia, e a tela convida a criar o que talvez já exista.
- **Usuário percebe:** Ninguém recria por engano uma regra ou cadência que só não carregou.
- **Evidência:** `src/pages/Deals.tsx:124`, `src/pages/Accounts.tsx:107`, `src/pages/Cadences.tsx:245`, `src/pages/Renewals.tsx:112`, `src/pages/RoutingRules.tsx:62`, `src/pages/SLAPolicies.tsx:118`, `src/components/scheduling/AdherencePanel.tsx:27`, `src/pages/Skills.tsx:131` (9 telas, 17 arquivos)
- **Mudança:** Receita (A10): 1) a consulta devolve isError (ou error guardado em estado) e refetch; 2) a ordem na tela é carregando, erro, vazio, dados; 3) no erro, <EmptyErrorState size="sm" title="Não foi possível carregar …" onRetry={refetch} /> de src/components/ui/empty-state.tsx, que traz "Tentar novamente"; 4) no erro, número vira "—", nunca 0; 5) "Carregando..." vira Skeleton no formato da lista. Pontos: useDeals:63 e Deals:124, :136; useAccounts:90, useChurnRisk:38 e Accounts:105, :107; useCadences:74 e Cadences:245; useRenewals:37 e Renewals:112, :129; Knowledge:34, :149; RoutingRules:20, :62; SLAPolicies:20, :21, :118; useShifts:96 e Scheduling:176; AdherencePanel:27 (separar erro de "Sem dados"); useSkills:29 e Skills:31, :131. Vazio de verdade usa EmptyState com o botão de criar que a tela já tem: "Nova oportunidade", "Nova renovação", "Nova regra", "Nova política", "Novo Turno", "Nova Habilidade".
- **Arquivos:** `src/pages/Deals.tsx`, `src/pages/Accounts.tsx`, `src/pages/Cadences.tsx`, `src/pages/Renewals.tsx`, `src/pages/Knowledge.tsx`, `src/pages/RoutingRules.tsx`, `src/pages/SLAPolicies.tsx`, `src/pages/Scheduling.tsx`, `src/pages/Skills.tsx`, `src/components/scheduling/AdherencePanel.tsx`, `src/hooks/useDeals.ts`, `src/hooks/useAccounts.ts`, `src/hooks/useChurnRisk.ts`, `src/hooks/useCadences.ts`, `src/hooks/useRenewals.ts`, `src/hooks/useShifts.ts`, `src/hooks/useSkills.ts`
- **Aceite:** `grep -L EmptyErrorState src/pages/Deals.tsx src/pages/Accounts.tsx src/pages/Cadences.tsx src/pages/Renewals.tsx src/pages/Knowledge.tsx src/pages/RoutingRules.tsx src/pages/SLAPolicies.tsx src/pages/Scheduling.tsx src/pages/Skills.tsx src/components/scheduling/AdherencePanel.tsx` não lista nenhum arquivo (hoje lista 10). Com as chamadas a /rest/v1 e /functions/v1 bloqueadas no navegador, a 1366 px, cada uma das 9 telas mostra a frase de falha com "Tentar novamente" e não mostra convite para criar.
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E118 — Separar falha de vazio nas telas de IA e ferramentas

- **Onda:** 7 Estados e retorno
- **Tipo:** Correção
- **Problema:** Em 13 telas a falha vira "nenhum registro" ou valor inventado, como "Nenhum sinal de fraude registrado" ou idioma "Português".
- **Usuário percebe:** A tela mostra só o que foi medido e avisa quando não conseguiu ler ou salvar.
- **Evidência:** `src/components/coaching/CoachingPanel.tsx:237`, `src/pages/BattleCards.tsx:184`, `src/pages/MeetingSummaries.tsx:107`, `src/pages/Scorecards.tsx:217`, `src/pages/VoiceSecurity.tsx:151`, `src/pages/TranslationCenter.tsx:181`, `src/pages/HotDesking.tsx:88`, `src/pages/CallFlowDesigner.tsx:281` (13 telas, 16 arquivos)
- **Mudança:** Receita (A10): 1) a consulta devolve isError (ou error guardado em estado) e refetch; 2) a ordem na tela é carregando, erro, vazio, dados; 3) no erro, <EmptyErrorState size="sm" title="Não foi possível carregar …" onRetry={refetch} /> de src/components/ui/empty-state.tsx, que traz "Tentar novamente"; 4) no erro, número vira "—", nunca 0; 5) "Carregando..." vira Skeleton no formato da lista. Pontos: useCoaching:43, CoachingPanel:237, CoachingAssignmentsPanel:18; AgentAssist:20; BattleCards:52, :184; MeetingSummaries:37, :107; Scorecards:63, :217; TopicDetection:49, :62, :75; VoiceSecurity:26, :27, :151; TranslationCenter:53 e :181 ("return 'pt'" → null, com "—"); VideoConference:99; VirtualFax:24; HotDesking:17, :88; useMultiDeviceRing:77 e MultiDeviceRing:51, :62; CallFlowDesigner:183, :281. Gravação sem aviso ganha onError com toast.error e botão travado no envio: VideoConference:145, VirtualFax:71, HotDesking:26 e :41, CallFlowDesigner:195, :213, :228.
- **Arquivos:** `src/components/coaching/CoachingPanel.tsx`, `src/components/coaching/CoachingAssignmentsPanel.tsx`, `src/pages/AgentAssist.tsx`, `src/pages/BattleCards.tsx`, `src/pages/MeetingSummaries.tsx`, `src/pages/TopicDetection.tsx`, `src/pages/VoiceSecurity.tsx`, `src/pages/TranslationCenter.tsx`, `src/pages/VideoConference.tsx`, `src/pages/VirtualFax.tsx`, `src/pages/HotDesking.tsx`, `src/pages/MultiDeviceRing.tsx`, `src/pages/CallFlowDesigner.tsx`, `src/pages/Scorecards.tsx`, `src/hooks/useCoaching.ts`, `src/hooks/useMultiDeviceRing.ts`
- **Aceite:** `grep -L EmptyErrorState src/components/coaching/CoachingPanel.tsx src/components/coaching/CoachingAssignmentsPanel.tsx src/pages/AgentAssist.tsx src/pages/BattleCards.tsx src/pages/MeetingSummaries.tsx src/pages/TopicDetection.tsx src/pages/VoiceSecurity.tsx src/pages/TranslationCenter.tsx src/pages/VideoConference.tsx src/pages/VirtualFax.tsx src/pages/HotDesking.tsx src/pages/MultiDeviceRing.tsx src/pages/CallFlowDesigner.tsx` não lista nenhum arquivo (hoje lista 13). Com as chamadas a /rest/v1 e /functions/v1 bloqueadas no navegador, a 1366 px, cada uma das 13 telas mostra a frase de falha com "Tentar novamente"; o Centro de Tradução mostra "—" em idioma e tempo.
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E119 — Separar falha de vazio nas telas de segurança

- **Onda:** 7 Estados e retorno
- **Tipo:** Correção
- **Problema:** Em 12 telas de segurança a falha vira 0, "Inativo" ou lista vazia, e Permissões chega a mostrar "NaN%" quando não há dados.
- **Usuário percebe:** O responsável pela segurança deixa de receber um "tudo certo" falso quando a leitura falha.
- **Evidência:** `src/pages/SecurityDashboard.tsx:97`, `src/pages/SecurityDashboard.tsx:115`, `src/pages/SecurityReport.tsx:122`, `src/pages/SecurityMonitoring.tsx:195`, `src/hooks/useMFA.ts:46`, `src/hooks/useSessionManager.ts:121`, `src/pages/AuditLogs.tsx:94`, `src/pages/Permissions.tsx:287` (12 telas, 19 arquivos)
- **Mudança:** Receita (A10): 1) a consulta devolve isError (ou error guardado em estado) e refetch; 2) a ordem na tela é carregando, erro, vazio, dados; 3) no erro, <EmptyErrorState size="sm" title="Não foi possível carregar …" onRetry={refetch} /> de src/components/ui/empty-state.tsx, que traz "Tentar novamente"; 4) no erro, número vira "—", nunca 0; 5) "Carregando..." vira Skeleton no formato da lista. Pontos: SecurityDashboard:97, :100, :103 ("—" no erro) e :115 (não recomendar ativar a verificação em duas etapas quando há erro); SecurityReport:42, :56, :122, :123 (travar Exportar no erro); SecurityMonitoring:195, :213; useMFA:46, :70; useSessionManager:121; AuditLogs:94 e :313; useBlockedAccessLogs:91; useGeoBlocking:32, :41 e GeoBlocking:27; useRateLimitData:61; PasswordResetApproval:40, :122, :157; useRoles:43 e RoleAuditTrail:154; Permissions:76 e :287 → "total > 0 ? Math.round((count / total) * 100) : 0". O título fica visível durante a carga.
- **Arquivos:** `src/pages/SecurityReport.tsx`, `src/pages/TwoFactorAuth.tsx`, `src/pages/SessionManagement.tsx`, `src/pages/AuditLogs.tsx`, `src/pages/BlockedAccessLogs.tsx`, `src/pages/GeoBlocking.tsx`, `src/pages/RateLimitDashboard.tsx`, `src/pages/PasswordResetApproval.tsx`, `src/pages/Permissions.tsx`, `src/pages/Roles.tsx`, `src/pages/roles/RoleAuditTrail.tsx`, `src/pages/SecurityDashboard.tsx`, `src/pages/SecurityMonitoring.tsx`, `src/pages/roles/useRoles.ts`, `src/hooks/useMFA.ts`, `src/hooks/useSessionManager.ts`, `src/hooks/useBlockedAccessLogs.ts`, `src/hooks/useGeoBlocking.ts`, `src/hooks/useRateLimitData.ts`
- **Aceite:** `grep -L EmptyErrorState src/pages/SecurityReport.tsx src/pages/TwoFactorAuth.tsx src/pages/SessionManagement.tsx src/pages/AuditLogs.tsx src/pages/BlockedAccessLogs.tsx src/pages/GeoBlocking.tsx src/pages/RateLimitDashboard.tsx src/pages/PasswordResetApproval.tsx src/pages/Permissions.tsx src/pages/Roles.tsx src/pages/roles/RoleAuditTrail.tsx` não lista nenhum arquivo (hoje lista 11). Com as chamadas a /rest/v1 e /functions/v1 bloqueadas no navegador, a 1366 px, cada uma das 12 telas mostra a frase de falha com "Tentar novamente", sem 0, "Inativo" ou "NaN%".
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E120 — Separar falha de vazio nas telas de administração

- **Onda:** 7 Estados e retorno
- **Tipo:** Correção
- **Problema:** Em 14 telas de administração a falha vira 0 ou elogio, como "Nenhuma anomalia ativa" ou "0 tentativas".
- **Usuário percebe:** O administrador vê na hora o que não carregou e tenta de novo no próprio quadro.
- **Evidência:** `src/components/compliance/dnc/DNCTable.tsx:55`, `src/pages/OutboundCompliance.tsx:133`, `src/pages/TollFreeNumbers.tsx:34`, `src/components/network/SlaReportCards.tsx:107`, `src/components/network/AnomalyDetectionCard.tsx:159`, `src/pages/admin/VoipTrunksAdmin.tsx:50`, `src/pages/admin/database-health/ActivityCards.tsx:25`, `src/components/admin/webhook-health/KpiCards.tsx:17` (14 telas, 35 arquivos)
- **Mudança:** Receita (A10): 1) a consulta devolve isError (ou error guardado em estado) e refetch; 2) a ordem na tela é carregando, erro, vazio, dados; 3) no erro, <EmptyErrorState size="sm" title="Não foi possível carregar …" onRetry={refetch} /> de src/components/ui/empty-state.tsx, que traz "Tentar novamente"; 4) no erro, número vira "—", nunca 0; 5) "Carregando..." vira Skeleton no formato da lista. Pontos: useDNCCompliance:85, DNCTable:55 e as 5 abas do Compliance; OutboundCompliance:57, :133, :169; NumberPorting:22, :86; TollFreeNumbers:11, :34; SlaReportCards:107 ("return null" → erro) e os outros 4 cartões de rede; ConcurrencyConflicts:75 (no erro, só o erro); VoipTrunksAdmin:50, :116; SecurityAuditDashboard:111, :196; 6 cartões de database-health (isError e onRetry vêm de DatabaseHealth); SecurityAlerts:197; AlertsTimelineCard:49; useWebhookHealthData:50 e KpiCards:17, :31; ClientErrors:54 a :56, :131; VoiceQuality:25, :90, :98, :106; useExtensionsAdmin:13 e ExtensionsAdmin:80, :151.
- **Arquivos:** `src/components/compliance/dnc/DNCTable.tsx`, `src/components/compliance/CallingHoursConfig.tsx`, `src/components/compliance/ConsentHistoryViewer.tsx`, `src/components/compliance/DNCImportLogs.tsx`, `src/components/compliance/HolidaysManager.tsx`, `src/components/compliance/ComplianceRulesPanel.tsx`, `src/pages/OutboundCompliance.tsx`, `src/pages/NumberPorting.tsx`, `src/pages/TollFreeNumbers.tsx`, `src/pages/NetworkDiagnostics.tsx`, `src/pages/ConcurrencyConflicts.tsx`, `src/components/network/SlaReportCards.tsx`, `src/components/network/QualityAlertsCard.tsx`, `src/components/network/QualityHeatmap.tsx`, `src/components/network/AgentQualityRanking.tsx`, `src/components/network/AnomalyDetectionCard.tsx`, `src/pages/admin/VoipTrunksAdmin.tsx`, `src/pages/admin/SecurityAuditDashboard.tsx`, `src/pages/admin/SecurityAlerts.tsx`, `src/pages/admin/WebhookHealth.tsx`, `src/pages/admin/ClientErrors.tsx`, `src/pages/admin/VoiceQuality.tsx`, `src/pages/admin/ExtensionsAdmin.tsx`, `src/pages/admin/database-health/ActivityCards.tsx`, `src/pages/admin/database-health/BloatCard.tsx`, `src/pages/admin/database-health/IdleIndexesCard.tsx`, `src/pages/admin/database-health/CronHealthCard.tsx`, `src/pages/admin/database-health/DropAuditCard.tsx`, `src/pages/admin/database-health/TopTablesCard.tsx`, `src/pages/admin/DatabaseHealth.tsx`, `src/components/admin/webhook-health/KpiCards.tsx`, `src/components/security-alerts/AlertsTimelineCard.tsx`, `src/hooks/useDNCCompliance.ts`, `src/hooks/useWebhookHealthData.ts`, `src/hooks/useExtensionsAdmin.ts`
- **Aceite:** `grep -L EmptyErrorState src/components/compliance/dnc/DNCTable.tsx src/components/compliance/CallingHoursConfig.tsx src/components/compliance/ConsentHistoryViewer.tsx src/components/compliance/DNCImportLogs.tsx src/components/compliance/HolidaysManager.tsx src/components/compliance/ComplianceRulesPanel.tsx src/pages/OutboundCompliance.tsx src/pages/NumberPorting.tsx src/pages/TollFreeNumbers.tsx src/pages/NetworkDiagnostics.tsx src/pages/ConcurrencyConflicts.tsx src/components/network/SlaReportCards.tsx src/components/network/QualityAlertsCard.tsx src/components/network/QualityHeatmap.tsx src/components/network/AgentQualityRanking.tsx src/components/network/AnomalyDetectionCard.tsx src/pages/admin/VoipTrunksAdmin.tsx src/pages/admin/SecurityAuditDashboard.tsx src/pages/admin/SecurityAlerts.tsx src/pages/admin/WebhookHealth.tsx src/pages/admin/ClientErrors.tsx src/pages/admin/VoiceQuality.tsx src/pages/admin/ExtensionsAdmin.tsx src/pages/admin/database-health/ActivityCards.tsx src/pages/admin/database-health/BloatCard.tsx src/pages/admin/database-health/IdleIndexesCard.tsx src/pages/admin/database-health/CronHealthCard.tsx src/pages/admin/database-health/DropAuditCard.tsx src/pages/admin/database-health/TopTablesCard.tsx` não lista nenhum arquivo (hoje lista 29). Com as chamadas a /rest/v1 e /functions/v1 bloqueadas no navegador, a 1366 px, cada uma das 14 telas mostra a frase de falha com "Tentar novamente" e nenhum indicador em 0.
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E121 — Trocar as listas vazias em texto solto pelo EmptyState

- **Onda:** 7 Estados e retorno
- **Tipo:** Padronização
- **Problema:** Há 138 avisos de lista vazia escritos como texto cinza solto em 103 arquivos, cada um com recuo e tamanho próprios e quase nenhum com próxima ação.
- **Usuário percebe:** Toda lista vazia explica o que falta e, quando há o que fazer, oferece o botão certo.
- **Evidência:** `src/components/supervisor/panel/ActiveCallsList.tsx:19`, `src/components/alerts/CallAlertsList.tsx:96`, `src/components/gamification/WeeklyRanking.tsx:80`, `src/components/compliance/dnc/DNCTable.tsx:55`, `src/pages/Accounts.tsx:107`, `src/pages/NumberPorting.tsx:86`, `src/pages/Learning.tsx:32`, `src/pages/call-analytics/TopTopicsList.tsx:34` (138 textos em 103 arquivos (busca ampla: 181 em 134))
- **Mudança:** Receita (A10), com o EmptyState de src/components/ui/empty-state.tsx. Bloco ou cartão inteiro vazio: <EmptyState size="sm" title="Nenhuma conta" description="…" />; o ícone solto e o recuo antigo saem. Dentro de célula de tabela, gaveta, lista suspensa ou coluna estreita: somar variant="minimal" (sem borda e sem fundo). O texto atual vira title; a segunda frase vira description. Botão (action) só quando a tela já tem o de criar: usar o mesmo rótulo e a mesma função. Vazio causado por busca ou filtro: EmptySearchState com onClear. A busca do aceite acha todos os pontos. Ficam como estão: textos em text-xs, opções de seletor, etiquetas, "Sem medição" em Status e os avisos de RingGroupCard e ExtensionDetailsDrawer, que são alertas. Trabalhar pasta por pasta.
- **Arquivos:** `src/pages/NetworkDiagnostics.tsx`, `src/pages/admin/database-health/BloatCard.tsx`, `src/pages/admin/database-health/IdleIndexesCard.tsx`, `src/pages/admin/database-health/CronHealthCard.tsx`, `src/pages/admin/database-health/DropAuditCard.tsx`, `src/pages/admin/database-health/IndexUsageCard.tsx`, `src/pages/admin/VoiceQuality.tsx`, `src/pages/admin/SecurityAuditDashboard.tsx`, `src/pages/admin/VoipTrunksAdmin.tsx`, `src/pages/HoldMetrics.tsx`, `src/pages/TopicDetection.tsx`, `src/pages/Scorecards.tsx`, `src/pages/AlertHistory.tsx`, `src/pages/SecurityDashboard.tsx`, `src/pages/ConcurrencyConflicts.tsx`, `src/pages/Colaboradores.tsx`, `src/pages/VideoConference.tsx`, `src/pages/Learning.tsx`, `src/pages/PasswordResetApproval.tsx`, `src/pages/VoiceSecurity.tsx`, `src/pages/OutboundCompliance.tsx`, `src/pages/Contacts.tsx`, `src/pages/NumberPorting.tsx`, `src/pages/VirtualFax.tsx`, `src/pages/CallPark.tsx`, `src/pages/ContactInsights.tsx`, `src/pages/CallFlowDesigner.tsx`, `src/pages/TranslationCenter.tsx`, `src/pages/Trackers.tsx`, `src/pages/Accounts.tsx`, `src/pages/GeoBlocking.tsx`, `src/pages/SecurityMonitoring.tsx`, `src/pages/MultiDeviceRing.tsx`, `src/pages/IPWhitelist.tsx`, `src/pages/two-factor/DevicesCard.tsx`, `src/pages/BlfBoard.tsx`, `src/pages/TollFreeNumbers.tsx`, `src/pages/HotDesking.tsx`, `src/pages/BattleCards.tsx`, `src/pages/call-analytics/TopTopicsList.tsx`, `src/pages/call-analytics/SentimentPieChart.tsx`, `src/pages/Cadences.tsx`, `src/components/supervisor/panel/ActiveCallsList.tsx`, `src/components/security-alerts/AlertsTimelineCard.tsx`, `src/components/ai/AICallAnalysis.tsx`, `src/components/admin/extensions/BulkAssignTrunkDialog.tsx`, `src/components/admin/webhook-health/WebhookSecretsCard.tsx`, `src/components/admin/webhook-health/EndpointList.tsx`, `src/components/admin/ldap/LDAPLogsTab.tsx`, `src/components/admin/voip/TrunkAssignmentsTab.tsx`, `src/components/admin/voip/TrunkHealthHistoryDrawer.tsx`, `src/components/admin/voip/TrunkMetricsTab.tsx`, `src/components/executive/PendingFollowupsCard.tsx`, `src/components/executive/ForecastCard.tsx`, `src/components/executive/VoipInfrastructureTab.tsx`, `src/components/ranking/AgentRankingTable.tsx`, `src/components/auth/PasskeyManager.tsx`, `src/components/observability/ErrorsTab.tsx`, `src/components/observability/LoadTestTab.tsx`, `src/components/queues/QueueMembershipSummary.tsx`, `src/components/queues/QueueSkillRequirements.tsx`, `src/components/queues/QueueAudioLibrary.tsx`, `src/components/financial/AgentFinancialLeaderboard.tsx`, `src/components/gamification/BadgesShowcase.tsx`, `src/components/gamification/AgentGoalsProgress.tsx`, `src/components/gamification/WeeklyRanking.tsx`, `src/components/compliance/dnc/DNCTable.tsx`, `src/components/compliance/ConsentHistoryViewer.tsx`, `src/components/compliance/calling-hours/RegionsTable.tsx`, `src/components/compliance/ComplianceRulesPanel.tsx`, `src/components/compliance/DNCImportLogs.tsx`, `src/components/compliance/HolidaysManager.tsx`, `src/components/calls/MeetingSummaryCard.tsx`, `src/components/calls/softphone/TabContents.tsx`, `src/components/calls/live-transcription/TranscriptList.tsx`, `src/components/call-library/CallPlaylistsPanel.tsx`, `src/components/call-library/SurveysPanel.tsx`, `src/components/network/AgentQualityRanking.tsx`, `src/components/network/RecommendationHistoryDrawer.tsx`, `src/components/network/QualityHeatmap.tsx`, `src/components/network/AnomalyDetectionCard.tsx`, `src/components/network/QualityAlertsCard.tsx`, `src/components/hold-alerts/HoldAlertsTable.tsx`, `src/components/queue/QueueGoalsTab.tsx`, `src/components/coaching/CoachingAssignmentsPanel.tsx`, `src/components/coaching/CoachingPanel.tsx`, `src/components/contacts/ContactAlertsDropdown.tsx`, `src/components/contacts/CustomerJourneyTimeline.tsx`, `src/components/voice-security/RedactionLogCard.tsx`, `src/components/settings/BitrixSyncStatus.tsx`, `src/components/notification-center/NotificationList.tsx`, `src/components/conversation-intelligence/CoachingTimeline.tsx`, `src/components/conversation-intelligence/KeyMomentsTimeline.tsx`, `src/components/conversation-intelligence/CallPlayerWithTranscript.tsx`, `src/components/alerts/CallAlertsList.tsx`, `src/components/alerts/ContactAlertsList.tsx`, `src/components/alerts/AlertsTrendChart.tsx`, `src/components/accounts/ChurnSignalsPanel.tsx`, `src/components/dashboard/DashboardGoalsSettings.tsx`, `src/components/dashboard/GoalViolationsHistory.tsx`, `src/components/call-history/CallDetailDialog.tsx`, `src/components/dialer/AddContactsDialog.tsx`, `src/components/dialer/PredictiveDialerPanel.tsx`
- **Aceite:** `grep -rPzl '<(p|div|h3|TableCell|CardContent)(?![^<>]*text-xs)( [^<>]*)?>\s*(Nenhum|Nenhuma|Sem )' src/pages src/components --include='*.tsx' --exclude=Status.tsx --exclude=RingGroupCard.tsx --exclude=ExtensionDetailsDrawer.tsx` não lista nenhum arquivo (hoje lista 103).
- **Impacto:** M · **Esforço:** G · **Risco:** B
- **Depende de:** E115, E116, E117, E118, E119, E120
- **Status:** [ ]

### E122 — Trocar "undefined" e "NaN" por "—" no Ritmo automático

- **Onda:** 7 Estados e retorno
- **Tipo:** Correção
- **Problema:** Quando o cálculo volta incompleto, a tela escreve "undefined", "NaN" e "undefineds" em até 7 números do ritmo da campanha.
- **Usuário percebe:** Os números do ritmo aparecem certos ou com um traço, sem palavras estranhas.
- **Evidência:** `src/pages/PredictiveDialer.tsx:31`, `src/pages/PredictiveDialer.tsx:52`, `src/pages/PredictiveDialer.tsx:102`, `src/pages/PredictiveDialer.tsx:108`, `src/pages/PredictiveDialer.tsx:115`, `src/pages/PredictiveDialer.tsx:133`, `src/pages/PredictiveDialer.tsx:134`, `src/pages/PredictiveDialer.tsx:135` (5 textos montados sem checagem e 2 contas, 1 tela)
- **Mudança:** PredictiveDialer.tsx: criar no arquivo a função fmt(valor, casas = 0, sufixo = ""), que devolve "—" sem sufixo quando Number(valor) não é finito e, senão, o número em pt-BR com o sufixo. Usar fmt em :102 e :108 (ritmo atual e sugerido), :115 e :122 (taxas; as contas ficam em :52 e :53), :133 (agentes livres), :134 (tempo médio, sufixo "s") e :135 (meta de abandono, sufixo "%"). A consulta :31 e o useCampaignPacing :49 passam a ler isLoading, isError e refetch: Skeleton ao carregar e EmptyErrorState no erro (A10). Sem campanhas: EmptyState "Nenhuma campanha ainda" com o botão "Criar campanha" para /dialer.
- **Arquivos:** `src/pages/PredictiveDialer.tsx`
- **Aceite:** `grep -cE 'String\(pacing\.|\$\{pacing\.' src/pages/PredictiveDialer.tsx` retorna 0 (hoje 5). Com resposta sem os campos, a 1366 px, /dialer/predictive mostra "—" e nenhuma vez "undefined" ou "NaN".
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E123 — Mostrar o resultado certo das chamadas perdidas e dos faxes

- **Onda:** 7 Estados e retorno
- **Tipo:** Correção
- **Problema:** O histórico só conhece dois resultados: chamada perdida, abandonada ou falha aparece como "Em andamento"; e todo fax de saída aparece como "Enviado", mesmo pendente.
- **Usuário percebe:** O histórico diz se a chamada foi atendida, perdida ou falhou, e se o fax saiu mesmo.
- **Evidência:** `src/components/call-history/CallSessionsList.tsx:51`, `src/components/call-history/CallSessionsList.tsx:65`, `src/pages/VirtualFax.tsx:43`, `src/pages/VirtualFax.tsx:62`, `src/pages/VirtualFax.tsx:80`, `src/pages/VirtualFax.tsx:112`, `src/pages/VirtualFax.tsx:115` (1 etiqueta de chamada e 5 pontos de fax, 2 telas)
- **Mudança:** CallSessionsList:65: trocar a escolha entre dois textos por um mapa: completed "Atendida", missed "Perdida", abandoned "Abandonada", failed "Falhou", cancelled "Cancelada", no_answer "Não atendida", busy "Ocupado", voicemail "Caixa postal", active, ringing e on_hold "Em andamento", outro "Sem resultado". :51: perdida, abandonada e falha em "bg-destructive/10 text-destructive"; atendida em verde; o resto neutro. VirtualFax: :43 "Fax enviado para fila!" → "Fax na fila de envio"; :62 aviso com emoji → Alert com ícone; :80 contar "Enviados" só com status sent; :112 e :113 direção "Enviado/Recebido" → "Saída/Entrada" em variant="outline"; :115 status cru → "Pendente", "Enviado", "Falhou" ou "Recebido".
- **Arquivos:** `src/components/call-history/CallSessionsList.tsx`, `src/pages/VirtualFax.tsx`
- **Aceite:** `grep -c "'Concluída' : 'Em andamento'" src/components/call-history/CallSessionsList.tsx` retorna 0 (hoje 1) e `grep -cE "'Enviado' : 'Recebido'|enviado para fila|\{fax.status\}" src/pages/VirtualFax.tsx` retorna 0 (hoje 3). Em /history uma chamada missed mostra "Perdida" em vermelho.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E124 — Trocar as janelas do navegador pela confirmação do sistema

- **Onda:** 7 Estados e retorno
- **Tipo:** Padronização
- **Problema:** Cinco exclusões usam a janela cinza do navegador, duas delas sem dizer o que será apagado, e outras duas nas mesmas telas apagam no primeiro clique.
- **Usuário percebe:** Antes de apagar, uma janela do próprio sistema mostra o nome do item e pede confirmação.
- **Evidência:** `src/pages/Contacts.tsx:189`, `src/pages/BattleCards.tsx:115`, `src/pages/admin/VoipTrunksAdmin.tsx:66`, `src/hooks/useRecordings.ts:121`, `src/components/compliance/calling-hours/useCallingHoursManager.ts:131`, `src/components/contacts/SavedFiltersBar.tsx:99`, `src/components/admin/voip/TrunkAssignmentsTab.tsx:104`, `src/pages/BattleCards.tsx:208` (5 janelas do navegador e 2 exclusões sem confirmação, 7 arquivos)
- **Mudança:** Receita: copiar o AlertDialog de src/pages/CallQueues.tsx:202. Estado "pendingDelete" com o item; título "Excluir contato?"; texto com o nome do item e "Não é possível desfazer."; botões "Cancelar" e "Excluir contato" em vermelho (A10; cor da E058). Contacts:189 nome; BattleCards:115 concorrente; VoipTrunksAdmin:66 nome da linha; SavedFiltersBar:99 nome do filtro; TrunkAssignmentsTab:104 agente e linha. Nos hooks useRecordings:121 e useCallingHoursManager:131 sai só o confirm(); a pergunta passa para quem chama: Recordings:130 (data, hora e duração da gravação) e CallingHoursConfig:80 (nome da região). BattleCards:208 e :209: os dois botões já estão em 32 px (`size="icon-sm"`, E047); somar `max-md:h-11 max-md:w-11` e pôr no aria-label o nome do concorrente.
- **Arquivos:** `src/pages/Contacts.tsx`, `src/pages/BattleCards.tsx`, `src/pages/admin/VoipTrunksAdmin.tsx`, `src/hooks/useRecordings.ts`, `src/pages/Recordings.tsx`, `src/components/compliance/calling-hours/useCallingHoursManager.ts`, `src/components/compliance/CallingHoursConfig.tsx`, `src/components/contacts/SavedFiltersBar.tsx`, `src/components/admin/voip/TrunkAssignmentsTab.tsx`
- **Aceite:** `grep -rnE '\bconfirm\(' src --include=*.ts --include=*.tsx --exclude-dir=__tests__` não lista nada (hoje 5 linhas). A 1366 e 375 px, excluir nas 5 telas abre a janela do sistema com o nome do item, e "Cancelar" não apaga nada.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** E047, E058
- **Status:** [ ]

### E125 — Pedir confirmação antes de excluir em operação e gestão

- **Onda:** 7 Estados e retorno
- **Tipo:** Correção
- **Problema:** Nove botões apagam ou cancelam no primeiro clique, inclusive um que exclui vários alertas de uma vez.
- **Usuário percebe:** Um clique errado não apaga mais alertas, metas, áudios nem retornos agendados.
- **Evidência:** `src/components/alerts/ContactAlertsList.tsx:73`, `src/components/alerts/ContactAlertsList.tsx:149`, `src/components/contacts/ContactAlertsDropdown.tsx:230`, `src/components/dashboard/DashboardGoalsSettings.tsx:84`, `src/components/callbacks/ScheduledCallbacksList.tsx:384`, `src/components/queues/QueueAudioLibrary.tsx:301`, `src/components/queues/QueueSkillRequirements.tsx:120`, `src/components/dialer/PredictiveDialerPanel.tsx:183` (9 pontos em 7 arquivos)
- **Mudança:** Mesma receita da E124 (AlertDialog de src/pages/CallQueues.tsx:202, estado "pendingDelete", nome do item e botão vermelho com verbo). ContactAlertsList:73 "Excluir N alertas?" e :149 "Excluir alerta"; ContactAlertsDropdown:230, no sino do topo; DashboardGoalsSettings:84 "Excluir meta", com o nome da métrica; ScheduledCallbacksList:378 "Cancelar retorno" (o outro botão é "Manter retorno") e :384 "Excluir retorno", com nome e horário; QueueAudioLibrary:301 "Excluir áudio"; QueueSkillRequirements:120 "Remover habilidade"; PredictiveDialerPanel:183 "Remover da fila", com o nome do contato. No mesmo arquivo, corrigir os nomes trocados dos botões: :83 → "Mais opções do contato"; :224 → "Mais opções da campanha".
- **Arquivos:** `src/components/alerts/ContactAlertsList.tsx`, `src/components/contacts/ContactAlertsDropdown.tsx`, `src/components/dashboard/DashboardGoalsSettings.tsx`, `src/components/callbacks/ScheduledCallbacksList.tsx`, `src/components/queues/QueueAudioLibrary.tsx`, `src/components/queues/QueueSkillRequirements.tsx`, `src/components/dialer/PredictiveDialerPanel.tsx`
- **Aceite:** `grep -L AlertDialog src/components/alerts/ContactAlertsList.tsx src/components/contacts/ContactAlertsDropdown.tsx src/components/dashboard/DashboardGoalsSettings.tsx src/components/callbacks/ScheduledCallbacksList.tsx src/components/queues/QueueAudioLibrary.tsx src/components/queues/QueueSkillRequirements.tsx` não lista nenhum arquivo (hoje lista 6). A 1366 e 375 px, os 9 botões abrem a janela com o nome do item, e "Cancelar" não apaga nada.
- **Impacto:** A · **Esforço:** M · **Risco:** M
- **Depende de:** E058
- **Status:** [ ]

### E126 — Pedir confirmação antes de excluir em CRM, escala, IA e fluxos

- **Onda:** 7 Estados e retorno
- **Tipo:** Correção
- **Problema:** Em 8 telas, 9 ações de excluir, cancelar, rejeitar ou encerrar acontecem no primeiro clique, sem dizer qual item será afetado.
- **Usuário percebe:** Um toque errado não apaga mais nada: o sistema mostra o nome do item e espera a confirmação.
- **Evidência:** `src/pages/Cadences.tsx:388`, `src/pages/RoutingRules.tsx:98`, `src/pages/Scheduling.tsx:188`, `src/pages/Scheduling.tsx:254`, `src/components/coaching/CoachingPanel.tsx:363`, `src/pages/VoiceSecurity.tsx:130`, `src/pages/VideoConference.tsx:215`, `src/pages/CallFlowDesigner.tsx:76` (9 ações em 8 telas (a nona é MultiDeviceRing.tsx:128))
- **Mudança:** Receita única (A10): o clique guarda o item em estado `pendente` e um só `AlertDialog` por tela, como em Cadences.tsx:501, chama a ação ao confirmar. Botão vermelho com `variant="destructive"` (E058). Textos: Cadences:388 "Cancelar a inscrição de {contato}?"; RoutingRules:98 "Excluir a regra {nome}?"; Scheduling:188 "Remover o turno de {agente} em {data}?" e :254 "Rejeitar a folga de {agente}?"; CoachingPanel:363 "Excluir a recomendação {título}?"; VoiceSecurity:130 "Excluir a voz {label}? Será preciso gravar as amostras de novo."; VideoConference:215 "Encerrar {título} para todos?"; MultiDeviceRing:128 "Remover {aparelho}? Ele deixa de tocar."; CallFlowDesigner:76 "Excluir o bloco {nome} e as conexões dele?". O botão repete o verbo. Falha avisa: incluir `toast.error` em useCoaching.ts:102 e na remoção de useVoiceBiometrics.ts:113. Tirar `animate-pulse` de VideoConference:202.
- **Arquivos:** `src/pages/Cadences.tsx`, `src/pages/RoutingRules.tsx`, `src/pages/Scheduling.tsx`, `src/components/coaching/CoachingPanel.tsx`, `src/hooks/useCoaching.ts`, `src/pages/VoiceSecurity.tsx`, `src/hooks/useVoiceBiometrics.ts`, `src/pages/VideoConference.tsx`, `src/pages/MultiDeviceRing.tsx`, `src/pages/CallFlowDesigner.tsx`
- **Aceite:** `grep -L AlertDialog src/pages/RoutingRules.tsx src/pages/Scheduling.tsx src/components/coaching/CoachingPanel.tsx src/pages/VoiceSecurity.tsx src/pages/VideoConference.tsx src/pages/MultiDeviceRing.tsx` não lista nenhum arquivo (hoje lista os 6). Em 1366 px, cada uma das 9 ações abre a janela com o nome do item, e Cancelar não altera a lista.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E058
- **Status:** [ ]

### E127 — Pedir confirmação nas ações de segurança e administração

- **Onda:** 7 Estados e retorno
- **Tipo:** Correção
- **Problema:** Em 11 telas de administração, ações que cortam acesso ou apagam registros, como encerrar sessões, remover IP e limpar o banco, rodam no primeiro clique.
- **Usuário percebe:** Quem administra vê o efeito e o nome do item antes de cortar um acesso ou apagar um registro.
- **Evidência:** `src/components/settings/SystemMaintenancePanel.tsx:82`, `src/pages/SessionManagement.tsx:202`, `src/pages/IPWhitelist.tsx:132`, `src/pages/GeoBlocking.tsx:49`, `src/pages/RateLimitDashboard.tsx:38`, `src/pages/PasswordResetApproval.tsx:186`, `src/pages/roles/RolesTable.tsx:73`, `src/components/admin/extensions/BulkActionsBar.tsx:29` (20 pontos em 11 telas)
- **Mudança:** Mesma receita da E126: estado `pendente` e um `AlertDialog` por tela. SystemMaintenancePanel:82 cita `fn.label` e `fn.description`; DevicesCard:50 "Remover {fator}?"; SessionManagement:202 "Encerrar {n} sessões em outros aparelhos?" e :244 com o aparelho; IPWhitelist:132 e :187 com o IP; GeoBlocking:49, :53 e :102 com o efeito ou o país; RateLimitDashboard:38 "Apagar registros com mais de 7 dias?" e :106 com o IP; PasswordResetApproval:186 "Aprovar a nova senha de {e-mail}?"; RolesTable:73 e desativação em :63 "Remover o papel {papel} de {nome}?"; ComplianceRulesPanel:94 "Excluir a regra {nome}?"; LoadTestTab:26 e :30 "Rodar o teste? Ele grava registros de teste no banco."; ExtensionsAdmin:108 e :119 e BulkActionsBar:29 abrem a mesma janela "Colocar {n} ramais offline?" com até 3 nomes. O botão Rejeitar já tem janela própria e não muda aqui. A nova autenticação de /sessions e /two-factor-auth continua, depois da confirmação.
- **Arquivos:** `src/components/settings/SystemMaintenancePanel.tsx`, `src/pages/two-factor/DevicesCard.tsx`, `src/pages/SessionManagement.tsx`, `src/pages/IPWhitelist.tsx`, `src/pages/GeoBlocking.tsx`, `src/pages/RateLimitDashboard.tsx`, `src/pages/PasswordResetApproval.tsx`, `src/pages/roles/RolesTable.tsx`, `src/components/compliance/ComplianceRulesPanel.tsx`, `src/components/observability/LoadTestTab.tsx`, `src/pages/admin/ExtensionsAdmin.tsx`, `src/components/admin/extensions/BulkActionsBar.tsx`
- **Aceite:** `grep -L AlertDialog src/components/settings/SystemMaintenancePanel.tsx src/pages/two-factor/DevicesCard.tsx src/pages/IPWhitelist.tsx src/pages/GeoBlocking.tsx src/pages/RateLimitDashboard.tsx src/pages/PasswordResetApproval.tsx src/pages/roles/RolesTable.tsx src/components/compliance/ComplianceRulesPanel.tsx src/components/observability/LoadTestTab.tsx src/pages/admin/ExtensionsAdmin.tsx` não lista nenhum arquivo (hoje lista todos). Em 1366 px, cada ação abre a janela com o item e Cancelar não envia nada.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E027, E058
- **Status:** [ ]

### E128 — Dizer o que falhou e o que fazer nos avisos de erro

- **Onda:** 7 Estados e retorno
- **Tipo:** Ajuste
- **Problema:** Dos 447 avisos de erro, 22 dizem só "Erro" ou "Erro ao salvar" e 64 mostram na mesma linha a mensagem técnica do sistema.
- **Usuário percebe:** Quando algo falha, o aviso diz em português o que não deu certo e o que fazer em seguida.
- **Evidência:** `src/hooks/useVoipTrunks.ts:79`, `src/hooks/useDNCCompliance.ts:187`, `src/hooks/useSkills.ts:90`, `src/hooks/useTimeOff.ts:74`, `src/hooks/useDeals.ts:126`, `src/hooks/useVoiceCommand.ts:50`, `src/pages/BattleCards.tsx:89`, `src/components/ai/AICallAnalysis.tsx:130` (22 títulos vagos em 13 arquivos; 64 mensagens técnicas em 38 arquivos) **NÃO VERIFICADO VISUALMENTE.**
- **Mudança:** Modelo único: título "Não foi possível {verbo} {objeto}"; descrição "Confira a conexão e tente de novo. Se continuar, avise o administrador."; o erro técnico vai para `logger.error`. Exceção: manter a descrição quando o texto vem de um `throw new Error` em português no próprio projeto. Objetos dos 22 títulos: useVoipTrunks:79, :93 e :120 salvar, remover e atribuir a linha VoIP; useCallingHoursManager:75, :110 e :137 criar, salvar e excluir a região; useDNCCompliance:187, :205 e :230 adicionar, remover e atualizar o número na lista de bloqueio, :251 salvar a configuração; useConversations:303 atualizar a conversa; useSkills:90 atualizar a habilidade; useTimeOff:74 responder a folga; useBestTimeToContact:74 recalcular o melhor horário; useCoachingAssignments:58 concluir a atividade; useDeals:126 atualizar o negócio; SeletorColaborador:53 vincular o colaborador. Em useVoiceCommand:50 e :73, useCoaching:68 e :92 e HoldAlertSettings:80, a descrição atual vira o título.
- **Arquivos:** `src/hooks/*.ts`, `src/pages/**/*.tsx`, `src/components/**/*.tsx`, `busca: toast.error( com .message na mesma linha`
- **Aceite:** `grep -rnE "toast\.error\(['\"](Erro|Falha)( ao [a-zç]+)?['\"]" src --include=*.ts --include=*.tsx --exclude-dir=__tests__` retorna 0 linhas (hoje 22). `grep -rnE 'toast\.error\(.*((error|err|e)\.message|String\((error|err|e)\))' src --include=*.ts --include=*.tsx --exclude-dir=__tests__` só retorna mensagens escritas em português no próprio projeto (hoje 64 linhas).
- **Impacto:** A · **Esforço:** G · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

## Onda 8 — Navegação e acessibilidade

### E129 — Corrigir os atalhos da barra inferior do celular

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Correção
- **Problema:** A barra é igual para todos: "Config" leva 3 dos 4 perfis a Acesso negado, o visualizador é barrado em 4 dos 5 atalhos, e "Dashboard" abre o Discador.
- **Usuário percebe:** No celular, todo atalho abre a tela que o nome diz, e só aparecem telas que a pessoa pode usar.
- **Evidência:** `src/components/layout/MobileBottomNav.tsx:7`, `src/components/layout/MobileBottomNav.tsx:11`, `src/components/layout/MobileBottomNav.tsx:23`, `src/components/layout/MobileBottomNav.tsx:31`, `src/routes/protectedRoutes.tsx:219` (5 atalhos; 2 com destino errado ou bloqueado)
- **Mudança:** Lista fixa de 5 → lista de candidatos nesta ordem, filtrada por `routeRoles` (de `@/routes/protectedRoutes`) com o papel do perfil (`useAuthContext().profile?.role`, mesma regra de AppSidebar.tsx:283) e cortada em 5: Discador `/` (ícone PhoneOutgoing), Chamadas `/calls`, Contatos `/contacts`, Histórico `/history`, Ajustes `/settings`, Retornos `/callbacks`, Painel `/dashboard`, Aprendizagem `/learning`, Segurança `/security`. Cada ícone é o mesmo da rota no menu (AppSidebar.tsx). Resultado: administrador vê Discador, Chamadas, Contatos, Histórico e Ajustes; agente e supervisor veem Retornos no lugar de Ajustes; visualizador vê Discador, Painel, Aprendizagem e Segurança. "Ajustes" é o nome curto que cabe em 375 px, com `aria-label="Ajustes (Configurações)"`: o nome lido precisa conter o texto visível. Em :31, `py-2 px-3 text-[10px]` → `min-h-14 min-w-0 flex-1 justify-center rounded-md px-1 py-2 text-xs` e foco `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring` (A3, A8).
- **Arquivos:** `src/components/layout/MobileBottomNav.tsx`
- **Aceite:** `grep -nE "title: '(Dashboard|Config)'|text-\[10px\]" src/components/layout/MobileBottomNav.tsx` retorna 0 linhas (hoje 3). Em 375 px, o agente vê Discador, Chamadas, Contatos, Histórico e Retornos, e nenhum atalho abre Acesso negado.
- **Impacto:** A · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E130 — Mostrar na busca rápida só as telas que a pessoa pode abrir

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Correção
- **Problema:** A busca rápida tem lista própria com 82 itens: oferece 54 telas bloqueadas ao agente e 77 ao visualizador, repete o Histórico e não traz 15 telas do menu.
- **Usuário percebe:** A busca encontra todas as telas liberadas para a pessoa e nunca leva a uma tela bloqueada.
- **Evidência:** `src/components/layout/CommandPalette.tsx:19`, `src/components/layout/CommandPalette.tsx:28`, `src/components/layout/CommandPalette.tsx:51`, `src/components/layout/CommandPalette.tsx:152`, `src/components/layout/AppSidebar.tsx:137`, `src/components/layout/AppSidebar.tsx:283` (82 itens na busca, 96 no menu; 15 ausentes e 1 repetido)
- **Mudança:** 1) Criar src/lib/telas.ts com os 7 blocos de itens que hoje ficam em AppSidebar.tsx (de :16 a :131), cada item com `title`, `url`, `icon` e `grupo` (o título do grupo no menu), e com `filtrarPorPapel(itens, papel)`, que é a função de AppSidebar.tsx:283. A ordem e os grupos não mudam. 2) AppSidebar importa dali e continua exportando `sidebarNavItems`, usado pelo teste. 3) CommandPalette.tsx: apagar `allRoutes` (:19) e montar os grupos de :150 com `filtrarPorPapel(telas, profile?.role)`, agrupados por `grupo`. As ações rápidas, como Sincronizar, continuam no topo da lista. O Histórico passa a aparecer uma vez.
- **Arquivos:** `src/lib/telas.ts (novo)`, `src/components/layout/AppSidebar.tsx`, `src/components/layout/CommandPalette.tsx`
- **Aceite:** `grep -n 'allRoutes' src/components/layout/CommandPalette.tsx` retorna 0 linhas (hoje 3). Em 1366 px, como agente, Ctrl+K e "papéis" não mostra a tela de papéis, e "escala" mostra Escala & Turnos só para quem pode abri-la.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E131 — Pôr na trilha do topo os mesmos nomes do menu

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Correção
- **Problema:** 70 das 97 rotas internas não têm nome na trilha e aparecem com o endereço em inglês, como "Sla policies"; 11 nomes cadastrados são de rotas que não existem.
- **Usuário percebe:** O caminho no topo da tela mostra, em português, o mesmo nome que a pessoa clicou no menu.
- **Evidência:** `src/components/ui/breadcrumb-nav.tsx:18`, `src/components/ui/breadcrumb-nav.tsx:19`, `src/components/ui/breadcrumb-nav.tsx:72`, `src/components/ui/breadcrumb-nav.tsx:154`, `src/lib/labels.ts:29` (70 de 97 rotas sem nome; 11 nomes sem rota)
- **Mudança:** Depois da E130, `rotuloRota(caminho)` em src/lib/labels.ts passa a procurar o caminho completo em src/lib/telas.ts; se não achar, usa o texto atual de reserva. Apagar o mapa `ROTULO_ROTA` (:29) e o `routeLabels` (breadcrumb-nav.tsx:18). Em :72, usar `rotuloRota(href)`; em :154, `rotuloRota(location.pathname)`. Assim `/` vira Discador, e não Dashboard. Trecho que não é rota (`/admin`) vira o texto "Administração" sem link, porque hoje o link leva à página não encontrada. A seta de voltar do celular (`parentHref`, :150) segue a mesma regra: se o caminho acima não é rota, vai para `/`. Ajustar src/lib/__tests__/labels.test.ts: os nomes esperados de `/` e `/audit-logs` passam a ser os do menu.
- **Arquivos:** `src/lib/labels.ts`, `src/components/ui/breadcrumb-nav.tsx`, `src/lib/__tests__/labels.test.ts`
- **Aceite:** `grep -n 'routeLabels' src/components/ui/breadcrumb-nav.tsx` retorna 0 linhas (hoje 3) e `npx vitest run src/lib/__tests__/labels.test.ts` passa. Em 1366 px, /sla-policies mostra na trilha o mesmo nome do menu, e em /admin/extensions a palavra "Administração" não é clicável.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** E130
- **Status:** [ ]

### E132 — Dar busca de telas no celular e mostrar o atalho certo

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Correção
- **Problema:** O botão de busca some abaixo de 768 px, onde não há teclado para o atalho; no computador ele mostra ⌘K, mas o nome lido pelo leitor de tela diz Ctrl+K.
- **Usuário percebe:** No celular, uma lupa no topo encontra qualquer tela em dois toques.
- **Evidência:** `src/components/layout/AppLayout.tsx:77`, `src/components/layout/AppLayout.tsx:78`, `src/components/layout/AppLayout.tsx:79`, `src/components/layout/AppLayout.tsx:83`, `src/components/layout/AppLayout.tsx:84` (1 botão, em todas as telas internas)
- **Mudança:** 1) Antes do botão atual, incluir `<Button variant="ghost" size="icon" className="h-11 w-11 shrink-0 md:hidden" aria-label="Buscar tela">` com o ícone Search `h-4 w-4` e o mesmo `onClick` de :77. 2) Em :83 e :84, mostrar `Ctrl K` por padrão e `⌘K` só em Mac, com `const ehMac = /Mac|iPhone|iPad/.test(navigator.userAgent)`. Tamanho e cor desse texto já mudam na E041 e na E026. 3) O `aria-label` de :79 usa a mesma variável: "Buscar tela (Ctrl+K)" ou "Buscar tela (⌘K)".
- **Arquivos:** `src/components/layout/AppLayout.tsx`
- **Aceite:** `grep -c 'md:hidden' src/components/layout/AppLayout.tsx` retorna um número maior que o de hoje, que é 0. Em 375 px, em /contacts, a lupa de 44 px aparece no topo sem rolagem lateral e abre a busca; em 1366 px no Windows, o botão mostra Ctrl K.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E133 — Tornar legíveis os títulos de grupo e o papel no menu lateral

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Ajuste
- **Problema:** Os títulos de grupo têm 10 px com 40% de opacidade, contraste de 2,1:1 no claro e 1,7:1 no escuro, quando o mínimo é 4,5:1.
- **Usuário percebe:** Os grupos do menu se leem de relance, e o papel da pessoa aparece em português.
- **Evidência:** `src/components/layout/AppSidebar.tsx:178`, `src/components/layout/AppSidebar.tsx:343`, `src/components/layout/AppSidebar.tsx:388`, `src/components/layout/AppSidebar.tsx:389`, `src/components/layout/AppSidebar.tsx:330` (3 estilos: 7 grupos, Favoritos e papel)
- **Mudança:** Em :178, `text-[10px] font-bold uppercase tracking-[0.15em] text-sidebar-foreground/40` → `text-label uppercase text-sidebar-foreground` (A3: maiúsculas só com `text-label`); se a E041 já trocou o tamanho, falta só a cor. Em :343, a mesma troca no lugar de `text-warning/70`; só a estrela fica em `text-[hsl(var(--warning))]`, porque o menu é escuro nos dois temas (E027). Em :330, "Central de Atendimento": `text-[10px] tracking-widest text-sidebar-primary/60` → `text-xs text-sidebar-foreground`, sem `uppercase`. Em :388, a mesma troca de :330, e em :389 `{profile?.role || 'agent'}` → `{rotuloPapel(profile?.role)}`, de src/lib/labels.ts. A cor de texto do menu no escuro vem da tabela B1.
- **Arquivos:** `src/components/layout/AppSidebar.tsx`
- **Aceite:** `grep -nE 'sidebar-foreground/40|warning/70|sidebar-primary/60|tracking-\[' src/components/layout/AppSidebar.tsx` retorna 0 linhas (hoje 4). Em 1366 px, o rodapé do menu mostra "Agente", e não "agent", e os títulos de grupo têm contraste de 4,5:1 ou mais nos dois temas.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** E025, E026, E027
- **Status:** [ ]

### E134 — Manter o item do menu marcado nas subpáginas

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Correção
- **Problema:** Três comparações só marcam o item quando o endereço é idêntico; no celular, em /contacts/insights, nenhum atalho fica marcado.
- **Usuário percebe:** A pessoa sempre vê no menu em que parte do sistema está.
- **Evidência:** `src/components/layout/AppSidebar.tsx:158`, `src/components/layout/AppSidebar.tsx:202`, `src/components/layout/MobileBottomNav.tsx:25` (3 comparações em 2 arquivos)
- **Mudança:** Criar em src/lib/telas.ts (E130) `urlAtiva(pathname, urls)`: devolve a url igual ao endereço ou, se não houver, a mais longa em que `pathname.startsWith(url + '/')`; `/` só vale quando o endereço é exatamente `/`. Em AppSidebar, calcular uma vez com todas as urls do menu e trocar `location.pathname === item.url` por `item.url === ativa` em :158 e :202; assim /dialer/predictive não marca também /dialer. Em MobileBottomNav:25, fazer o mesmo com as urls da barra: /contacts/insights marca Contatos.
- **Arquivos:** `src/lib/telas.ts`, `src/components/layout/AppSidebar.tsx`, `src/components/layout/MobileBottomNav.tsx`
- **Aceite:** `grep -rn 'location.pathname === item.url' src/components/layout` retorna 0 linhas (hoje 3). Em 375 px, em /contacts/insights, o atalho Contatos aparece marcado; em 1366 px, em /dialer/predictive, só um item do menu fica marcado.
- **Impacto:** B · **Esforço:** P · **Risco:** B
- **Depende de:** E130
- **Status:** [ ]

### E135 — Dar tamanho e foco à estrela de favorito do menu

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Correção
- **Problema:** A estrela de favorito tem 16 px, fica invisível até passar o mouse e é um botão dentro de um link, repetido em cada item do menu.
- **Usuário percebe:** Dá para favoritar uma tela também no celular e pelo teclado, sem abrir a tela por engano.
- **Evidência:** `src/components/layout/AppSidebar.tsx:237`, `src/components/layout/AppSidebar.tsx:244`, `src/components/layout/AppSidebar.tsx:245`, `src/components/ui/sidebar.tsx:481` (1 botão repetido em até 96 itens)
- **Mudança:** Tirar o `<button>` de dentro do `NavLink` (:237 a :250) e colocá-lo como irmão do `SidebarMenuButton`, com o `SidebarMenuAction` que já existe em src/components/ui/sidebar.tsx. Classes: `right-1 top-0.5 h-8 w-8 max-md:top-0 max-md:h-11 max-md:w-11 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring`; `showOnHover={!isFavorite}`, que já deixa o botão visível no celular e quando o item recebe foco. Favorito marcado fica em `text-[hsl(var(--warning))]`, como a E027 deixa em :245, porque o menu é escuro nos dois temas. Manter o `aria-label` de :248, acrescentar `aria-pressed={isFavorite}` e mostrar só com o menu aberto (`!collapsed`). Dar `pr-10` ao link para o nome não passar por baixo da estrela.
- **Arquivos:** `src/components/layout/AppSidebar.tsx`
- **Aceite:** `grep -c 'SidebarMenuAction' src/components/layout/AppSidebar.tsx` retorna 1 ou mais (hoje 0). Em 1366 px, Tab a partir de um item leva à estrela, que aparece com anel de foco; em 375 px, com o menu aberto, a estrela está visível e a área tem 44 px.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** E027
- **Status:** [ ]

### E136 — Ampliar a área de toque de caixas, chaves e itens de lista

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Ajuste
- **Problema:** Em 375 px, 1.982 de 3.313 controles medidos têm menos de 44 px; caixa e opção têm 16 px, chave 24 px e item de lista cerca de 32 px.
- **Usuário percebe:** No celular, o dedo acerta a caixa, a chave ou a opção na primeira tentativa.
- **Evidência:** `src/components/ui/checkbox.tsx:14`, `src/components/ui/radio-group.tsx:23`, `src/components/ui/switch.tsx:12`, `src/components/ui/select.tsx:108`, `src/components/ui/dropdown-menu.tsx:82`, `src/components/ui/slider.tsx:12` (5 componentes; 67 chaves, 335 opções de lista e 38 itens de menu)
- **Mudança:** Só abaixo de 768 px; o desenho não muda. checkbox.tsx:14 e radio-group.tsx:23: acrescentar `relative max-md:after:absolute max-md:after:-inset-4 max-md:after:content-['']` (16 px viram 46 de toque). switch.tsx:12: `relative max-md:after:absolute max-md:after:-inset-x-0.5 max-md:after:-inset-y-3 max-md:after:content-['']` (24 viram 44). select.tsx:108 e dropdown-menu.tsx:28, :82, :98 e :121: acrescentar `max-md:min-h-11`. Modelo já em uso: slider.tsx:12. Regra: A8, alvo de toque de 44 px.
- **Arquivos:** `src/components/ui/checkbox.tsx`, `src/components/ui/radio-group.tsx`, `src/components/ui/switch.tsx`, `src/components/ui/select.tsx`, `src/components/ui/dropdown-menu.tsx`
- **Aceite:** `grep -L 'max-md:' src/components/ui/checkbox.tsx src/components/ui/radio-group.tsx src/components/ui/switch.tsx src/components/ui/select.tsx src/components/ui/dropdown-menu.tsx` não lista nenhum arquivo (hoje lista os 5). Em 375 px, em /settings, tocar 10 px acima de uma chave muda a chave; em 1366 px, nada muda de tamanho.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E137 — Dar rótulo aos campos dos formulários de criação

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Correção
- **Problema:** No navegador, 56 dos 120 campos das 23 janelas de criação não têm rótulo ligado; em 5 formulários o nome do campo some assim que a pessoa digita.
- **Usuário percebe:** O nome de cada campo fica sempre à vista, e tocar no nome já leva ao campo.
- **Evidência:** `src/pages/BattleCards.tsx:146`, `src/pages/Scorecards.tsx:146`, `src/pages/Knowledge.tsx:207`, `src/pages/RoutingRules.tsx:114`, `src/pages/SLAPolicies.tsx:163`, `src/pages/Deals.tsx:99`, `src/pages/Trackers.tsx:123`, `src/pages/OutboundCompliance.tsx:83` (94 rótulos soltos em 16 arquivos e 5 formulários sem rótulo)
- **Mudança:** Receita (A9): `<Label htmlFor="x">` e `id="x"` no Input, Textarea, SelectTrigger ou Switch ao lado; id no formato `tela-campo`; em lista repetida, incluir o id do item. A) 16 arquivos com `<Label>` solto, todos na busca do aceite: ligar cada par. B) 5 formulários só com texto de exemplo: criar o rótulo visível acima do campo com o texto do exemplo e deixar no exemplo só o formato. BattleCards:146 a :151 (Nome do concorrente, Descrição, Nossas vantagens, Fraquezas deles, Pontos a destacar, Palavras-gatilho); Knowledge:207 a :253 (Título, Resumo, Conteúdo, Etiquetas, Categoria, Situação); RoutingRules:114 a :141 (Nome, Descrição, Canal, Prioridade); SLAPolicies:163 a :189 (Nome, Canal, Prioridade); Scorecards:136 a :154 (Nome, Descrição e, por critério, Critério, Peso e Nota máxima). Obrigatório leva `*`. Busca e filtro fora de formulário, como Knowledge:119, :127 e Trackers:113, recebem só `aria-label`.
- **Arquivos:** `16 arquivos da busca do aceite`, `src/pages/BattleCards.tsx`, `src/pages/Knowledge.tsx`, `src/pages/RoutingRules.tsx`, `src/pages/SLAPolicies.tsx`, `src/pages/Scorecards.tsx`
- **Aceite:** `grep -nE '<Label( className="[^"]*")?>' src/pages/Deals.tsx src/pages/Trackers.tsx src/pages/OutboundCompliance.tsx src/pages/NumberPorting.tsx src/pages/CallFlowDesigner.tsx src/pages/MultiDeviceRing.tsx src/pages/Cadences.tsx src/pages/Scheduling.tsx src/pages/Skills.tsx src/pages/VideoConference.tsx src/pages/VirtualFax.tsx src/pages/IPWhitelist.tsx src/components/compliance/calling-hours/RegionFormDialog.tsx src/components/compliance/HolidaysManager.tsx src/components/compliance/ComplianceRulesPanel.tsx src/components/dashboard/DashboardGoalsSettings.tsx` retorna 0 linhas (hoje 94). Em 1366 px, em /battle-cards, a janela de edição com tudo preenchido mostra os 6 nomes de campo, e clicar em cada nome põe o cursor no campo.
- **Impacto:** A · **Esforço:** G · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E138 — Dar nome às chaves, lixeiras e caixas de seleção

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Correção
- **Problema:** No código, 42 chaves, 7 caixas de seleção e 17 botões só com ícone não têm nome acessível; em Permissões são 36 caixas iguais na tela.
- **Usuário percebe:** Quem usa leitor de tela ou comando de voz sabe o que cada chave, caixa e lixeira faz.
- **Evidência:** `src/pages/Permissions.tsx:262`, `src/pages/RoutingRules.tsx:86`, `src/pages/SessionManagement.tsx:241`, `src/components/alerts/CallAlertsList.tsx:102`, `src/components/alerts/CallAlertsList.tsx:136`, `src/components/ringgroups/RingGroupCard.tsx:167`, `src/pages/admin/SecurityAuditDashboard.tsx:307`, `src/pages/Settings.tsx:284` (66 controles em 36 arquivos)
- **Mudança:** Nome = ação + item. Chave com texto ao lado: `Label htmlFor` e `id`. Chaves: Settings, HoldAlertSettings, ComplianceSettings, PreferencesPanel, StatusToggleCard, LDAPConfigTab, TrunkAssignmentsTab, VoipTrunkFormDrawer, QRProvisioning e SLAPolicies:221 (as de RegionFormDialog, HolidaysManager, MultiDeviceRing:76 e IPWhitelist:104 e :174 já ganham rótulo na E137; só conferir); em listas, `aria-label` "Ativar {nome}": Trackers:159, CallFlowDesigner:317, MultiDeviceRing:127, DashboardGoalsSettings:82, IPWhitelist:157. Caixas: Permissions:262 "{permissão}: {papel}" com `rotuloPapel`; alertas "Selecionar {título}" e "Selecionar todos"; AddContactsDialog:212; ActiveCallsIndicator:136. Botões de ícone: RoutingRules:86 e :98, SessionManagement:241, Scheduling:253 e :254, CoachingPanel:360, CallAlertsList:136, SecurityAuditDashboard:307, CallActionTabs:84, Inbox:417, WhatsappComposer:78, LiveTranslationPanel:94, VoipVoiceQAPanel:147, MeetingSummaryCard:213, SmsCard:59, TotpCard:71, VoipHealthScoreCard:117. RingGroupCard:165 e :167: id fixo → `atraso-${member.id}`, e o nome da pessoa nos rótulos de :172 a :217. Permissions:240: `colSpan={5}` → `{4}`.
- **Arquivos:** `src/pages/Permissions.tsx`, `src/pages/Settings.tsx`, `src/pages/RoutingRules.tsx`, `src/pages/SessionManagement.tsx`, `src/components/alerts/CallAlertsList.tsx`, `src/components/alerts/ContactAlertsList.tsx`, `src/components/ringgroups/RingGroupCard.tsx`, `src/components/notification-center/PreferencesPanel.tsx`, `demais arquivos citados na mudança`
- **Aceite:** `grep -c 'components-ringgroups-ringgroupcard-165' src/components/ringgroups/RingGroupCard.tsx` retorna 0 (hoje 2) e `grep -L 'aria-label' src/pages/Permissions.tsx src/components/alerts/CallAlertsList.tsx src/pages/SessionManagement.tsx src/pages/RoutingRules.tsx` não lista nenhum arquivo. No navegador, em /permissions, /settings, /alerts e /sessions, nenhum botão, chave ou caixa aparece sem nome no painel de acessibilidade.
- **Impacto:** M · **Esforço:** G · **Risco:** B
- **Depende de:** E137
- **Status:** [ ]

### E139 — Abrir cartões e linhas clicáveis pelo teclado

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Correção
- **Problema:** 15 cartões, linhas e etiquetas em 10 arquivos só respondem ao mouse: não recebem foco nem abrem com Enter.
- **Usuário percebe:** Quem usa o teclado chega a qualquer cartão com Tab e abre com Enter.
- **Evidência:** `src/pages/QRProvisioning.tsx:315`, `src/components/admin/extensions/ExtensionsTable.tsx:67`, `src/pages/Voicemail.tsx:100`, `src/pages/Knowledge.tsx:153`, `src/pages/SecurityDashboard.tsx:96`, `src/pages/CallLibrary.tsx:204`, `src/pages/CallFlowDesigner.tsx:284`, `src/components/executive/MultilingualDashboardCard.tsx:47` (15 elementos em 10 arquivos)
- **Mudança:** Usar `activateOnKey` de src/lib/a11y-clickable.ts, já usado em 8 componentes: ele ignora Enter vindo de um botão interno. Em cada elemento com `onClick`, acrescentar `role="button" tabIndex={0} onKeyDown={activateOnKey}` e `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2`. Na linha de tabela (ExtensionsTable:67), sem `role`, para não quebrar a leitura da tabela. Nos filtros de Voicemail:100, :111 e :122, nos fluxos de CallFlowDesigner:284 e na campanha de PredictiveDialerPanel:216, acrescentar `aria-pressed` com o estado de seleção. Nos cartões que navegam (SecurityDashboard:96, :99 e :105 e MultilingualDashboardCard:47), `role="link"`. SecurityDashboard:102 aponta para a própria tela: tirar `onClick`, `cursor-pointer` e o efeito ao passar o mouse. Também: VoipVoiceQAPanel:177, CallLibrary:204, Knowledge:153 e QRProvisioning:315. O cartão de Contatos fica fora: o nome já vira botão na E070.
- **Arquivos:** `src/components/admin/extensions/ExtensionsTable.tsx`, `src/components/executive/MultilingualDashboardCard.tsx`, `src/components/network/VoipVoiceQAPanel.tsx`, `src/components/dialer/PredictiveDialerPanel.tsx`, `src/pages/CallLibrary.tsx`, `src/pages/Voicemail.tsx`, `src/pages/Knowledge.tsx`, `src/pages/QRProvisioning.tsx`, `src/pages/SecurityDashboard.tsx`, `src/pages/CallFlowDesigner.tsx`
- **Aceite:** `grep -L 'activateOnKey' src/components/admin/extensions/ExtensionsTable.tsx src/components/executive/MultilingualDashboardCard.tsx src/components/network/VoipVoiceQAPanel.tsx src/components/dialer/PredictiveDialerPanel.tsx src/pages/CallLibrary.tsx src/pages/Voicemail.tsx src/pages/Knowledge.tsx src/pages/QRProvisioning.tsx src/pages/SecurityDashboard.tsx src/pages/CallFlowDesigner.tsx` não lista nenhum arquivo (hoje lista os 10). Em 1366 px, em /voicemail, Tab chega a cada um dos 3 filtros com anel visível e Enter aplica o filtro; em /knowledge, Enter no cartão faz o mesmo que o clique.
- **Impacto:** M · **Esforço:** M · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E140 — Guardar aba e filtros no endereço da página

- **Onda:** 8 Navegação e acessibilidade
- **Tipo:** Padronização
- **Problema:** Em 20 telas a aba aberta, e em 12 telas período e filtros, ficam só na memória: voltar, recarregar ou mandar o link recomeça do padrão.
- **Usuário percebe:** Ao voltar ou compartilhar o link, a tela abre na mesma aba e com os mesmos filtros.
- **Evidência:** `src/pages/Reports.tsx:204`, `src/pages/Settings.tsx:182`, `src/pages/VoiceSecurity.tsx:49`, `src/pages/Contacts.tsx:61`, `src/hooks/useCallHistory.ts:64`, `src/pages/Inbox.tsx:59`, `src/pages/AuditLogs.tsx:69`, `src/hooks/useAlerts.ts:34` (21 blocos de abas em 20 telas; filtros em 12)
- **Mudança:** Criar src/hooks/useSearchParamState.ts: `const [valor, setValor] = useSearchParamState(chave, padrao)`, com `useSearchParams` e `replace: true`; valor igual ao padrão sai do endereço, como em useDebouncedSearchParam.ts:55. Abas: `<Tabs defaultValue="x">` → `<Tabs value={aba} onValueChange={setAba}>` com a chave `aba`; a aba interna de CallLibrary:144 usa `modo`. Filtros: Contacts:61 a :63 (`aba`, `pagina`, `etiqueta`, `situacao`); useCallHistory:64 a :70 (`periodo`, `situacao`, `sentimento`, `duracao`, `assunto`); Inbox:59 a :62 (`canal`, `situacao`, `conversa`; a busca usa `useDebouncedSearchParam` com `q`); AuditLogs:69 e :70 (`q`, `acao`); MeetingSummaries:34 (`filtro`); período (`periodo`) em Reports:48, ExecutiveDashboard:38, FinancialImpact:34, HoldMetrics:20, AgentRanking:54, useQueueMetrics:68 e useCallAnalytics:28; filtros de useAlerts:34 e useAlertHistory:30. Mudar filtro volta `pagina` para 1 na mesma chamada de `setSearchParams`: duas chamadas seguidas partem do mesmo endereço, e a segunda apaga a primeira. Testes que montam essas telas precisam de `MemoryRouter`.
- **Arquivos:** `src/hooks/useSearchParamState.ts (novo)`, `busca: <Tabs defaultValue= em src/pages`, `src/pages/Contacts.tsx`, `src/hooks/useCallHistory.ts`, `src/pages/Inbox.tsx`, `src/pages/AuditLogs.tsx`, `src/hooks/useAlerts.ts`, `demais arquivos citados na mudança`
- **Aceite:** `grep -rnE '<Tabs defaultValue=' src/pages --include=*.tsx` retorna 0 linhas (hoje 21). Em 1366 px, em /reports, trocar período e aba muda o endereço; recarregar mantém os dois, e em /history o botão Voltar do navegador devolve os filtros escolhidos.
- **Impacto:** M · **Esforço:** G · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

## Onda 9 — Responsivo, textos e formatos

### E141 — Colocar os acentos que faltam e corrigir texto corrompido

- **Onda:** 9 Responsivo, textos e formatos
- **Tipo:** Correção
- **Problema:** Pelo menos 55 linhas de texto em 25 arquivos estão sem acento, como "Nao foi possivel" e "Historico", e 3 linhas mostram um ponto de interrogação no lugar da letra.
- **Usuário percebe:** Os textos aparecem escritos corretamente, sem letra trocada nem palavra sem acento.
- **Evidência:** `src/pages/Scorecards.tsx:198`, `src/pages/Scorecards.tsx:203`, `src/pages/Skills.tsx:176`, `src/pages/admin/ClientErrors.tsx:131`, `src/components/renewals/RenewalDialog.tsx:166`, `src/components/calls/UnifiedSoftphone.tsx:391`, `src/components/callbacks/ScheduledCallbacksList.tsx:187`, `src/hooks/useDeepLinkTelefone.ts:147` (55 linhas em 25 arquivos na busca, mais 3 corrompidas) **NÃO VERIFICADO VISUALMENTE.**
- **Mudança:** Trocar só o texto que a pessoa lê, nunca nome de variável, chave ou nome de arquivo. Pares: Nao → Não; possivel → possível; Historico → Histórico; Titulo → Título; Descricao → Descrição; Responsavel → Responsável; renovacao → renovação; Minimo → Mínimo; Proxima → Próxima; transcricao → transcrição; mudanca → mudança; redacoes → redações; horario → horário; ligacao → chamada (B3); acao → ação; sessao → sessão; estrategia e → estratégia é; comeca → começa; numero → número; audio → áudio. Texto corrompido: Scorecards:198 "Critérios do modelo selecionado"; :203 "peso {c.weight} · nota máx. {c.max_score}"; Skills:176 "Proficiência de". Ao abrir cada arquivo da busca, corrigir também as outras palavras sem acento na mesma frase, como em SuccessPlans:116 e Settings:127. Em Contacts:368, "ja foi" → "já foi".
- **Arquivos:** `25 arquivos da busca do aceite`, `src/pages/Scorecards.tsx`, `src/pages/Skills.tsx`, `src/pages/Contacts.tsx`, `src/pages/Settings.tsx`, `src/pages/SuccessPlans.tsx`
- **Aceite:** `grep -rnE "(\b(Nao|Historico|Titulo|Descricao|Responsavel|Renovacao|Minimo|Proxima)\b|[a-z,>] (nao|possivel|historico|renovacao|titulo|transcricao|mudanca|redacoes|responsavel|proxima|horario|ligacao)\b)" src/pages src/components src/hooks --include=*.tsx --include=*.ts --exclude-dir=__tests__ | grep -vE ':[0-9]+: *(//|[*]|/[*]|[{]/[*])| // |logger|[.]warn|console|const |let '` retorna 0 linhas (hoje 55) e `grep -rnE 'Crit\?rios|m\?x\.|Profici\?ncia' src/pages --include=*.tsx` retorna 0 (hoje 3). `npx vitest run src/pages src/components src/hooks` continua passando.
- **Impacto:** M · **Esforço:** G · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E142 — Traduzir situação, prioridade e gravidade que aparecem em inglês

- **Onda:** 9 Responsivo, textos e formatos
- **Tipo:** Correção
- **Problema:** 33 etiquetas em 27 arquivos mostram o valor gravado no banco, como open, high ou critical, em vez do nome em português.
- **Usuário percebe:** Situação, prioridade e gravidade aparecem em português em todas as listas.
- **Evidência:** `src/pages/Inbox.tsx:207`, `src/pages/Inbox.tsx:211`, `src/pages/SlaViolations.tsx:204`, `src/pages/Knowledge.tsx:162`, `src/pages/Scheduling.tsx:250`, `src/pages/NumberPorting.tsx:104`, `src/components/compliance/ComplianceRulesPanel.tsx:85`, `src/components/call-history/CallDetailDialog.tsx:244` (33 etiquetas em 27 arquivos)
- **Mudança:** Em cada linha da busca, trocar o valor cru pelo nome do mapa único que a E059 cria em src/lib/labels.ts, sem mudar a cor. Exportar dali `rotuloValor(tipo, valor)`, com tipo gravidade, prioridade, situacao, sentimento ou dificuldade: `{r.severity}` → `{rotuloValor('gravidade', r.severity)}`; urgência usa prioridade. Completar o mapa: high Alta, medium Média, low Baixa; open Aberta, pending Pendente, resolved Resolvida, closed Fechada, snoozed Adiada, approved Aprovada, rejected Recusada, active Ativo, inactive Inativo, draft Rascunho, published Publicado, archived Arquivado, processing Em andamento, completed Concluído, failed Falhou, sent Enviado, received Recebido; beginner Iniciante, intermediate Intermediário, advanced Avançado. Valor fora do mapa aparece com a primeira letra maiúscula e sem sublinhado. Em TranscriptionDialog:203 a emoção usa a mesma regra. AuditLogs:26: incluir `listen_start` "Início da escuta" e `hold` "Em espera".
- **Arquivos:** `27 arquivos da busca do aceite`, `src/lib/labels.ts`, `src/pages/AuditLogs.tsx`
- **Aceite:** `grep -rnE '^[[:space:]]*\{[a-zA-Z.]+\.(severity|status|priority|urgency|sentiment)\}[[:space:]]*$|<Badge[^>]*>\{[a-z]+\.(severity|status|priority|urgency|sentiment|difficulty)\}' src/pages src/components --include=*.tsx --exclude-dir=__tests__` só retorna src/components/executive/VoipInfrastructureTab.tsx:122, que é um número (hoje 34 linhas). Em 1366 px, em /inbox, a lista mostra "Aberta" e "Alta", e não "open" e "high".
- **Impacto:** A · **Esforço:** G · **Risco:** B
- **Depende de:** E059
- **Status:** [ ]

### E143 — Mostrar porcentagem, média e dinheiro no formato brasileiro

- **Onda:** 9 Responsivo, textos e formatos
- **Tipo:** Padronização
- **Problema:** São 117 usos de `toFixed` em 55 arquivos de tela, que mostram 97.5% e 8.3/10 com ponto, e o custo dos números 0800 sai como R$ 1234.50.
- **Usuário percebe:** Notas, porcentagens e valores aparecem com vírgula, do jeito que se escreve no Brasil.
- **Evidência:** `src/components/executive/KPICards.tsx:52`, `src/components/admin/webhook-health/KpiCards.tsx:31`, `src/pages/call-analytics/KpiCards.tsx:56`, `src/components/ranking/AgentRankingTable.tsx:74`, `src/pages/TollFreeNumbers.tsx:42`, `src/pages/TollFreeNumbers.tsx:63`, `src/pages/Deals.tsx:20`, `src/lib/utils.ts:40` (117 usos em 55 arquivos; 6 funções de moeda repetidas)
- **Mudança:** 1) Em src/lib/utils.ts, abaixo de `formatNumber` (:40), criar `formatDecimal(valor, casas = 1)` e `formatPercent(valor, casas = 1)` com `Intl.NumberFormat('pt-BR')`, mínimo e máximo de casas iguais; `formatPercent` recebe de 0 a 100 e já inclui o %. 2) `{x.toFixed(1)}%` → `{formatPercent(x)}`; `{x.toFixed(1)}/10` → `{formatDecimal(x)}/10`; `.toFixed(0)` → casas 0; `.toFixed(2)` → casas 2. Vale para dica, eixo e rótulo de gráfico. Não trocar onde o resultado volta a ser número (`Number(x.toFixed(1))` ou `+(...)`) nem em arquivo exportado. 3) Dinheiro: TollFreeNumbers:42 e :63 → `formatCurrency(valor)`; apagar as funções locais de Deals:20, Renewals:13, ForecastCard:8, CustomerSuccessCard:16, AgentFinancialLeaderboard e FinancialImpact e usar `formatCurrency`. Atenção: Deals, ForecastCard, AgentFinancialLeaderboard e FinancialImpact guardam centavos, então passar `valor / 100`. Formato A11: `R$ 1.234,56` e `12,4%`.
- **Arquivos:** `src/lib/utils.ts`, `busca: .toFixed( em src/pages e src/components`, `src/pages/TollFreeNumbers.tsx`, `src/pages/Deals.tsx`, `src/pages/Renewals.tsx`, `src/pages/FinancialImpact.tsx`, `src/components/executive/ForecastCard.tsx`, `src/components/executive/CustomerSuccessCard.tsx`, `src/components/financial/AgentFinancialLeaderboard.tsx`
- **Aceite:** `grep -rnE 'toFixed\([0-9]\)[})]*(%|/10)' src/pages src/components --include=*.tsx --exclude-dir=__tests__` retorna 0 linhas (hoje 44) e `grep -nF 'R$ {' src/pages/TollFreeNumbers.tsx` retorna 0 (hoje 2). Em 1366 px, em /executive, a satisfação aparece como 8,3/10; em /deals, um negócio de 150000 centavos aparece como R$ 1.500,00.
- **Impacto:** A · **Esforço:** G · **Risco:** M
- **Depende de:** —
- **Status:** [ ]

### E144 — Usar o mesmo nome de tela no menu, na busca, na trilha e no título

- **Onda:** 9 Responsivo, textos e formatos
- **Tipo:** Padronização
- **Problema:** 34 dos 96 itens do menu têm nome em inglês, repetido ou incompleto, e telas como Negócios abrem com outro título ("Oportunidades").
- **Usuário percebe:** Cada tela tem um nome só, em português, do menu ao título.
- **Evidência:** `src/components/layout/AppSidebar.tsx:24`, `src/components/layout/AppSidebar.tsx:121`, `src/components/layout/AppSidebar.tsx:34`, `src/components/layout/AppSidebar.tsx:49`, `src/pages/Deals.tsx:89`, `src/pages/Accounts.tsx:48`, `src/pages/Inbox.tsx:120`, `src/pages/QueueMetricsDashboard.tsx:40` (34 nomes no menu; 12 títulos com outro nome)
- **Mudança:** Mudar só o texto em src/lib/telas.ts (E130); ordem e grupos ficam. Nomes: /dashboard Painel; /executive Painel executivo; /queue-dashboard Métricas de fila; /dialer Campanhas de discagem; /dialer/predictive Ritmo do discador; /contacts/insights Análise de contatos; /history Histórico de chamadas; /trackers Palavras monitoradas; /call-flow-designer Fluxos de chamada; /multi-device-ring Toque em vários aparelhos; /hot-desking Mesas compartilhadas; /callbacks Retornos agendados; /analytics Análise de chamadas; /ranking Ranking de agentes; /gamification Conquistas e metas; /qr-provisioning Ramal por QR Code; /ldap-sync Sincronizar diretório (LDAP); /call-library Biblioteca de chamadas; /battle-cards Cartões de argumentos; /agent-assist Assistente do agente; /voice-security Biometria de voz; /ip-whitelist IPs liberados; /password-reset-approval Redefinição de senha; /rate-limit Limite de acessos; /onboarding Primeiros passos; /compliance Conformidade; /outbound-compliance Regras de discagem ativa; /hold-settings Configurar alertas de espera; /audit-logs Registro de auditoria; /admin/slo Metas de serviço (SLO); /alert-history Histórico de alertas; /security-report Relatório de segurança; /roles Papéis dos usuários; /permissions Matriz de permissões. Os demais mantêm o nome, só com a primeira maiúscula. Nessas telas e em Deals, Accounts, Inbox e Knowledge, o título e o `usePageTitle` passam a `rotuloRota('/rota')`; /onboarding mantém a frase do título. Atualizar os nomes em AppSidebar.test.tsx e, em src/lib/__tests__/labels.test.ts, o de `/audit-logs`, que passa a "Registro de auditoria".
- **Arquivos:** `src/lib/telas.ts`, `src/components/layout/__tests__/AppSidebar.test.tsx`, `src/lib/__tests__/labels.test.ts`, `páginas das rotas listadas na mudança`
- **Aceite:** `grep -rnE "title: '(Dashboard|Executivo|Métricas Fila|Discador Preditivo|Insights|Histórico Completo|Histórico Alertas|Trackers|Call Flow Designer|Multi-device Ring|Hot Desking|Callbacks|Analytics|Gamificação|Gamificação IA|QR Provisioning|LDAP Sync|Biblioteca de Calls|Battle Cards|Agent Assist|Voice Security|Whitelist IPs|Reset de Senha|Rate Limit|Onboarding|Compliance|Outbound Compliance|Alertas de Hold|Logs de Auditoria|Relatório Segurança|Roles & Permissões|Permissões|SLO)'" src/components/layout src/lib` retorna 0 linhas (hoje 57) e `grep -rnE '(>|title=")(Oportunidades|Customer Success|Dashboard de Métricas|Trackers|Call Flow Designer|Multi-device Ring|Analytics de Chamadas|Inbox Omnichannel|Knowledge Base|Dashboard|Battle Cards|Biblioteca de Calls)(</h1>|")' src/pages` retorna 0 (hoje 12). Em 1366 px, clicar em Negócios abre uma tela com o título "Negócios", e a trilha e o Ctrl+K mostram o mesmo nome.
- **Impacto:** A · **Esforço:** G · **Risco:** B
- **Depende de:** E130, E131
- **Status:** [ ]

### E145 — Trocar os termos em inglês do dia a dia por um termo só

- **Onda:** 9 Responsivo, textos e formatos
- **Tipo:** Padronização
- **Problema:** A mesma coisa tem até três nomes: a linha da operadora é "trunk", "tronco" e "linha VoIP", e retorno, papel, espera e painel ainda aparecem em inglês em mais de 90 textos.
- **Usuário percebe:** O sistema usa sempre a mesma palavra em português para a mesma coisa.
- **Evidência:** `src/components/callbacks/ScheduledCallbacksList.tsx:179`, `src/components/callbacks/ScheduleCallbackDialog.tsx:170`, `src/components/admin/extensions/BulkAssignTrunkDialog.tsx:104`, `src/components/executive/VoipInfrastructureTab.tsx:42`, `src/components/executive/KPICards.tsx:147`, `src/components/supervisor/panel/CallActionTabs.tsx:30`, `src/components/agent/WhisperNotification.tsx:202`, `src/pages/Roles.tsx:54` (99 linhas em 48 arquivos na busca do aceite)
- **Mudança:** Só o texto visível muda; nome de variável, rota e valor do banco ficam. Vocabulário B3 e os termos que já predominam: callback → retorno ("Agendar retorno", "Motivo do retorno", "Retorno cancelado"); trunk e tronco → linha VoIP, no feminino ("Sem linha VoIP", "Atribuir linha VoIP em massa", "Total de linhas VoIP"); hold → espera ("Taxa de espera", "Média por espera", "Ranking de espera"); Whisper → Orientação do supervisor; Barge-in → Entrar na chamada; role → papel ("Usuários e papéis", "Adicionar papel", "Papel removido"); dashboard → painel; performance → desempenho; badge → conquista; ligação → chamada; operador e atendente → agente. Ajustar gênero e número da frase inteira. Em CallActionTabs:30 e :31 as abas passam a "Orientar" e "Entrar", que cabem na largura atual, com ícones `h-4 w-4`; o texto de apoio usa o nome completo. Títulos de tela e itens do menu são da E144. As páginas públicas de venda ficam fora.
- **Arquivos:** `busca do aceite em src/pages, src/components e src/hooks`, `src/components/callbacks/*.tsx`, `src/hooks/useScheduledCallbacks.ts`, `src/components/admin/extensions/*.tsx`, `src/components/executive/*.tsx`, `src/components/supervisor/panel/CallActionTabs.tsx`, `src/components/agent/WhisperNotification.tsx`, `src/pages/roles/*`, `src/pages/HoldMetrics.tsx`
- **Aceite:** `grep -rnE '((novo|ao [a-z]+|Nenhum|Editar|do|Agendar) [Cc]allbacks?\b|\bCallbacks? (Agendados|agendado|atualizado|marcado|cancelado|removido|em )|(Atribuir|Sem|Com|Nenhum|Todos|Trocar|Alterar|Total de|dos|do|um|de|o|por) ([Tt]runks?|[Tt]roncos?)\b|Whisper (do|enviado)|>Whisper<|Barge-in<|(Taxa de|Média por|Ranking de|em|de|usaram) [Hh]old\b|(Gestão de|Adicionar|cada|uma|a|suas|Usuários e|ao adicionar|ao remover) [Rr]oles?\b|(do|o|ao|Sincronizar) [Dd]ashboard\b|(a|de|Meta de|por) [Pp]erformance\b|(a|Nenhum) [Bb]adges?\b)' src/pages src/components src/hooks --include=*.tsx --include=*.ts --exclude-dir=__tests__ --exclude-dir=marketing | grep -vE ':[0-9]+: *(//|[*])| // |logger|[lL]og[.](warn|error|info)'` retorna 0 linhas (hoje 99). Em 1366 px, em /admin/extensions e /callbacks, não aparece "trunk", "tronco" nem "callback".
- **Impacto:** M · **Esforço:** G · **Risco:** B
- **Depende de:** E144
- **Status:** [ ]

### E146 — Traduzir a página de endereço não encontrado e os botões de fechar

- **Onda:** 9 Responsivo, textos e formatos
- **Tipo:** Correção
- **Problema:** A página 404 diz "Oops! Page not found", e os botões de fechar janela e recolher o menu são anunciados em inglês: 7 textos em 4 arquivos.
- **Usuário percebe:** Quem cai num endereço errado entende o que houve e volta ao trabalho com um clique.
- **Evidência:** `src/pages/NotFound.tsx:19`, `src/pages/NotFound.tsx:20`, `src/pages/NotFound.tsx:21`, `src/components/ui/dialog.tsx:55`, `src/components/ui/sheet.tsx:62`, `src/components/ui/sidebar.tsx:241`, `src/components/ui/sidebar.tsx:256`, `src/components/ui/sidebar.tsx:259` (7 textos em 4 arquivos; valem para todas as janelas)
- **Mudança:** NotFound.tsx: em :18, o `h1` "404" → `<h1 className="text-2xl font-semibold">Página não encontrada</h1>`; em :19, → `<p className="text-sm text-muted-foreground break-all">O endereço {location.pathname} não existe ou mudou de lugar.</p>`; de :20 a :22, `<a href="/">` → `<Button asChild><Link to="/">Ir para o Discador</Link></Button>`, que não recarrega o sistema, e um botão secundário "Voltar" com `navigate(-1)`. Em :16, `min-h-screen` → `min-h-[60vh]`, porque a página abre dentro do menu. dialog.tsx:55 e sheet.tsx:62: "Close" → "Fechar". sidebar.tsx:241, :256 e :259: "Toggle Sidebar" → "Mostrar ou recolher o menu".
- **Arquivos:** `src/pages/NotFound.tsx`, `src/components/ui/dialog.tsx`, `src/components/ui/sheet.tsx`, `src/components/ui/sidebar.tsx`
- **Aceite:** `grep -rnE 'Page not found|Return to Home|>Close<|Toggle Sidebar' src/pages/NotFound.tsx src/components/ui` retorna 0 linhas (hoje 7). Em 1366 px, /rota-inexistente mostra "Página não encontrada", o endereço digitado e o botão "Ir para o Discador", que abre a tela sem recarregar.
- **Impacto:** M · **Esforço:** P · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

### E147 — Usar só a primeira letra maiúscula em títulos, abas e botões

- **Onda:** 9 Responsivo, textos e formatos
- **Tipo:** Padronização
- **Problema:** 451 títulos, abas, rótulos e botões em 182 arquivos usam Iniciais Maiúsculas, enquanto outros já usam frase normal; e há botões só com "CSV", "PDF" ou "DROP".
- **Usuário percebe:** Títulos e botões seguem um só jeito de escrever, e cada botão diz o que faz.
- **Evidência:** `src/components/ai/AICallAnalysis.tsx:240`, `src/components/admin/voip/TrunkAssignmentsTab.tsx:42`, `src/components/dialer/CreateCampaignDialog.tsx:101`, `src/components/call-history/CallDetailDialog.tsx:128`, `src/pages/Contacts.tsx:247`, `src/pages/Skills.tsx:93`, `src/components/financial/AgentFinancialLeaderboard.tsx:47`, `src/pages/admin/database-health/IdleIndexesCard.tsx:65` (451 textos em 182 arquivos (contagem por script))
- **Mudança:** Regra A11: só a primeira palavra e os nomes próprios e siglas levam maiúscula. "Nova Campanha" → "Nova campanha"; "Transcrição da Chamada" → "Transcrição da chamada"; "Adicionar Atribuição" → "Adicionar atribuição". Ficam em maiúscula: siglas (SLA, IA, VoIP, SIP, IP, CSV, PDF, LGPD, DNC, MOS) e nomes próprios (WhatsApp, Bitrix24, Microsoft Teams, CallCenter Pro). Alcance: CardTitle, DialogTitle, SheetTitle, AlertDialogTitle, TabsTrigger, TableHead, Label, `h1` a `h3`, Button e a propriedade `title` de cabeçalhos e estados vazios. Botões sem verbo: CSV → Exportar CSV; PDF → Exportar PDF; OCR (VirtualFax:118) → Extrair texto; DROP (IdleIndexesCard:65) → Copiar comando; Lido (VirtualTimeline:235) → Marcar como lido; Dashboard (ExtensionsAdmin:59) → Painel executivo, o nome da tela que ele abre. Fazer por pasta, primeiro src/pages, depois src/components, e atualizar os testes que procuram o texto antigo. As páginas públicas de venda ficam fora.
- **Arquivos:** `src/pages/**/*.tsx`, `src/components/**/*.tsx`, `busca do aceite`
- **Aceite:** `LC_ALL=C.UTF-8 grep -rnP '<(CardTitle|DialogTitle|SheetTitle|TabsTrigger|Label|h1|h2|h3)[^>]*>\p{Lu}\p{Ll}+( (de|da|do|das|dos|por|para|e|em))? \p{Lu}\p{Ll}{2,}' src/pages src/components --include=*.tsx --exclude-dir=__tests__ --exclude-dir=marketing` só retorna nomes próprios, como Microsoft Teams (hoje 243 linhas). `LC_ALL=C.UTF-8 grep -rnP '(Novo|Nova|Adicionar|Salvar|Editar|Excluir|Iniciar) \p{Lu}\p{Ll}+' src/pages src/components --include=*.tsx --exclude-dir=__tests__ --exclude-dir=marketing` só retorna nomes próprios (hoje 50 linhas). `npx vitest run` continua passando.
- **Impacto:** M · **Esforço:** G · **Risco:** B
- **Depende de:** —
- **Status:** [ ]

## Onda 10 — Blindagem

### E148 — Barrar no lint tamanho, cor e espaço fora do padrão

- **Onda:** 10 Blindagem
- **Tipo:** Padronização
- **Problema:** Nada impede código novo de sair do padrão: hoje 559 textos de classe em 209 arquivos usam tamanho, cor ou espaço solto, e o lint não acusa nenhum.
- **Usuário percebe:** As telas continuam iguais entre si depois desta arrumação, mesmo com mudanças novas.
- **Evidência:** `eslint.config.js:30`, `eslint.config.js:33`, `eslint.config.js:108`, `src/components/executive/VoipInfrastructureTab.tsx:122`, `src/components/admin/extensions/StatCard.tsx:28`, `src/components/observability/constants.tsx:16` (244 tamanhos em px, 233 tamanhos grandes, 78 cores cruas e 4 espaços soltos)
- **Mudança:** Em eslint.config.js, depois do bloco de src/components/ui e antes do bloco de testes, acrescentar um bloco para `src/**/*.tsx` com `no-restricted-syntax` em `error`, repetindo o seletor de `Number.parseInt` de :33 e somando, para `Literal[value=/…/]` e `TemplateElement[value.raw=/…/]`: tamanho solto `text-\\[[0-9.]+(px|rem)\\]`; tamanho grande `text-(lg|xl|[3-9]xl)`; cor crua `-(red|blue|green|…|lime)-[0-9]{2,3}`; hex `-\\[#[0-9a-fA-F]{3,8}\\]`; espaço solto em p, m, gap e space. Um segundo bloco, só para as telas de vitrine (Login, Register, ForgotPassword, ResetPassword, VerifyEmail, Unauthorized, Status, Marketplace, ChatWidget e src/pages/marketing), usa a mesma lista sem "tamanho grande". A mensagem de cada item cita o token certo do PADRAO-ALVO. O que ainda restar entra em eslint-suppressions.json com `npx eslint . --suppress-rule no-restricted-syntax`: a contagem por arquivo só pode cair, e ao corrigir roda-se `npx eslint . --prune-suppressions`. Em package.json, `"lint": "eslint ."` → `"eslint . --pass-on-unpruned-suppressions"`: sem isso, quem corrige uma classe e não limpa a lista deixa o CI vermelho. O CI já roda `bun run lint`; não mexer em .github/workflows.
- **Arquivos:** `eslint.config.js`, `eslint-suppressions.json (novo, gerado)`, `package.json`
- **Aceite:** `npx eslint --stdin --stdin-filename src/pages/x.tsx <<< 'export const A = () => <p className="text-[10px]">a</p>;'` acusa erro com o token sugerido (hoje não acusa nada). `bun run lint` passa sem erro, e trocar um `text-2xl` por `text-3xl` em src/pages/Deals.tsx faz o comando falhar.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E025
- **Status:** [ ]

### E149 — Criar a página de referência do padrão visual, só para desenvolvimento

- **Onda:** 10 Blindagem
- **Tipo:** Padronização
- **Problema:** Não existe nenhuma tela que reúna cores, textos, botões, campos e estados: a busca por "DesignSystem" no código retorna 0 resultados.
- **Usuário percebe:** As próximas telas nascem com a mesma aparência das atuais.
- **Evidência:** `src/routes/protectedRoutes.tsx:109`, `src/routes/protectedRoutes.tsx:214`, `src/components/layout/__tests__/AppSidebar.test.tsx:92`, `src/components/alerts/CallAlertsList.tsx:62` (0 páginas de referência hoje)
- **Mudança:** Criar src/pages/admin/DesignSystem.tsx e a rota /admin/design-system em protectedRoutes.tsx, antes do item `*`: `...(import.meta.env.DEV ? [{ path: "/admin/design-system", element: lazy(() => import("@/pages/admin/DesignSystem")), roles: ["admin"] as UserRole[] }] : [])`. Fora do desenvolvimento, rota e arquivo não entram no pacote. A página usa `NeonPageHeader` e só componentes reais, em 6 blocos: cores (token, amostra e contraste medido na hora com `getComputedStyle`); papéis de texto da A3; espaços, raios e sombras; botões e campos em 32, 36 e 40 px com repouso, foco, desativado, carregando e erro; tabela de 3 linhas com número à direita; vazio, erro e carregando. Um botão alterna claro e escuro. Textos de exemplo se chamam "Exemplo", sem número que pareça dado real. Não entra no menu: incluir a rota em `DIRECT_LINK_ROUTES` (AppSidebar.test.tsx:92).
- **Arquivos:** `src/pages/admin/DesignSystem.tsx (novo)`, `src/routes/protectedRoutes.tsx`, `src/components/layout/__tests__/AppSidebar.test.tsx`
- **Aceite:** `grep -c 'admin/design-system' src/routes/protectedRoutes.tsx` retorna 1 (hoje 0). Com `bun run dev`, em 375 e 1366 px, um administrador vê os 6 blocos sem rolagem lateral nos dois temas. Depois de `bun run build`, `grep -rl 'design-system' dist/assets` não lista nenhum arquivo.
- **Impacto:** M · **Esforço:** M · **Risco:** B
- **Depende de:** E025, E027, E047
- **Status:** [ ]

### E150 — Medir as telas no CI: rolagem lateral, título e contraste

- **Onda:** 10 Blindagem
- **Tipo:** Padronização
- **Problema:** O CI mede rolagem lateral em 5 das 97 rotas, só quando há login real, e nenhum teste confere o tamanho do título nem o contraste.
- **Usuário percebe:** Uma mudança que estoure a tela do celular ou apague um texto é barrada antes de chegar a quem usa.
- **Evidência:** `playwright.config.ts:4`, `playwright.config.ts:11`, `tests/e2e/screenshots.spec.ts:64`, `tests/e2e/screenshots.spec.ts:72`, `tests/e2e/screenshots.spec.ts:86`, `.github/workflows/ci.yml:104` (5 de 97 rotas medidas; 0 testes de título ou contraste)
- **Mudança:** Criar tests/e2e/padrao-visual.spec.ts; o CI já roda toda a pasta, sem mexer em .github/workflows. Dados simulados em tests/e2e/helpers/sessaoSimulada.ts: grava uma sessão falsa na chave `sb-<ref>-auth-token` (formato de helpers/adminSession.ts) e intercepta `**/auth/v1/**`, `**/rest/v1/**` e `**/functions/v1/**` com `page.route` e `**/realtime/v1/**` com `page.routeWebSocket`; `user_roles` responde admin e o resto responde lista vazia, então nada chega ao banco real. Rotas: /, /dashboard, /calls, /contacts, /history, /callbacks, /inbox, /dialer, /queue-dashboard, /recordings, /reports e /settings, em 375×812 e 1366×768. Falha se `scrollWidth` passar de `clientWidth` na página ou no `main`; se não houver exatamente um `h1` visível com 24 px; ou se, nos temas claro e escuro, algum par ficar abaixo de 4,5:1: `foreground` e `muted-foreground` sobre `background` e `card`, `primary-foreground` sobre `primary`, `sidebar-foreground` sobre `sidebar-background` e os tokens `-text` da B1 sobre `card`. A mensagem cita rota, largura e valor medido.
- **Arquivos:** `tests/e2e/padrao-visual.spec.ts (novo)`, `tests/e2e/helpers/sessaoSimulada.ts (novo)`
- **Aceite:** `ls tests/e2e/padrao-visual.spec.ts` encontra o arquivo (hoje não existe). `bunx playwright test tests/e2e/padrao-visual.spec.ts` passa sem usuário e senha de teste, e trocar `text-2xl` por `text-3xl` no `h1` de src/components/layout/NeonPageHeader.tsx faz o teste falhar citando rota, largura e 30 px.
- **Impacto:** A · **Esforço:** M · **Risco:** B
- **Depende de:** E001, E002, E010, E011, E017, E026, E027, E040, E073
- **Status:** [ ]

# Backlog além das 150

203 achados reais que ficaram fora por ter menos impacto. A prova de cada um está na seção 5.1 da `AUDITORIA.md`, pelo código entre crases.

**Componentes e textos gerais**

- Trocar os nomes técnicos dos canais do discador por palavras do dia a dia (`T14`)
- Dar nome aos botões e filtros da Caixa de entrada e tirar texto interno (`T29`)
- Dizer o que é cada gravação e separar Excluir de Ouvir (`T38`)
- Corrigir o nome do botão da tela de acesso negado (`T48`)
- Retirar variantes de botão sem uso (`ui-botao-variantes`)
- Dar resposta ao clique em botões leves e abas (`ui-pressionado`)
- Retirar variantes de campo sem uso (`ui-campo-variantes`)
- Retirar variantes de card sem uso (`ui-card-variantes`)
- Evitar que a dica seja cortada pela borda do card (`ui-dica-cortada`)
- Subir a letra da dica no estado vazio pequeno (`ui-vazio-dica`)
- Derivar as cores das skins de um valor só (`css-skins-repeticao`)
- Dar rolagem e largura padrão ao painel lateral (`ui-painel-rolagem`)
- Criar os tons de aviso, sucesso e informação no alerta (`ui-alerta-tons`)
- Remover a segunda seta de voltar no topo em telas menores (`topo-voltar-duplicado`)
- Reescrever o texto de boas-vindas e dar controle ao passo a passo (`onboarding-texto-honesto`)
- Traduzir os temas de cor e indicar qual está em uso (`tema-nomes-ptbr`)
- Limpar a mensagem de erro de seção (`errorboundary-texto`)
- Corrigir textos e botões do cartão de resumo da chamada (`resumo-reuniao-textos`)
- Dar nome aos filtros da tela de ramais (`filtros-ramais-rotulos`)
- Aumentar o texto do selo de conexão da linha (`sipstatus-texto-pequeno`)
- Explicar em português as métricas de velocidade do site (`webvitals-ptbr`)
- Padronizar o carregamento com Skeleton (`carregando-padrao`)
- Usar um só modelo de lista de ranking (`ranking-unificado`)
- Escrever e-mail sempre com hífen (`termo-email`)
- Traduzir termos de negócio em inglês nas telas (`ingles-termos-negocio`)
- Pôr o nome do item no título das confirmações (`confirmacao-nome-no-titulo`)
- Usar Excluir para apagar e Remover para tirar de uma lista (`excluir-vs-remover`)
- Ajustar plurais e carregamento da lista de retornos (`retornos-lista-ajustes`)

**`/`**

- Orientar o usuário quando favoritos ou recentes não aparecem no Discador (`G1-03`)

**`/calls`**

- Preencher ou retirar a aba Contatos do Softphone (`G1-10`)
- Alinhar textos de configuração e avisos da tela Chamadas (`G1-13`)
- Dar nome acessível ao campo de número do Softphone (`G1-14`)

**`/contacts/insights`**

- Tirar nomes de função e tabela dos Insights de Contatos (`G1-21`)
- Reduzir o vazio dos gráficos sem dados em Insights (`G1-23`)

**`/inbox`**

- Traduzir rótulos e textos internos da Caixa de Entrada (`G1-31`)

**`/callbacks`**

- Padronizar a palavra Retorno e os acentos na tela de Retornos (`G1-38`)

**`/dialer`**

- Permitir voltar à lista de campanhas no Discador (`G1-41`)
- Dar título próprio a cada uma das duas telas do Discador Preditivo (`G1-44`)

**`/dialer/predictive`**

- Encaixar os controles do Ritmo automático no celular (`G1-46`)
- Trocar jargão e explicar o alcance do ajuste no Ritmo automático (`G1-47`)

**`/call-park`**

- Separar erro de vazio e guiar a criação no Estacionamento (`G1-50`)

**`/blf`**

- Explicar vazio, erro e filtro no Painel BLF (`G1-53`)

**`/notifications`**

- Trazer ações e abas de Notificações para dentro da tela no celular (`G1-58`)
- Confirmar ou permitir desfazer a exclusão de Notificação (`G1-60`)
- Guardar aba e filtros de Notificações no endereço (`G1-61`)
- Ligar rótulos às chaves em Preferências de Notificações (`G1-62`)

**`/analytics`**

- Fazer "Chamadas por Dia" seguir o período escolhido na Análise de Chamadas (`g2-analytics-periodo-grafico`)
- Orientar quando não há dados na Análise de Chamadas (`g2-analytics-vazio`)

**`/alerts`**

- Limpar o filtro de tipo ao trocar de aba na Central de Alertas (`g2-alerts-filtro-tipo`)

**`/alert-history`**

- Compactar indicadores e gráficos para a lista subir no Histórico de Alertas (`g2-alerthist-proporcao`)
- Traduzir o tipo e nomear os filtros no Histórico de Alertas (`g2-alerthist-tipo-cru`)

**`/ranking`**

- Oferecer "Tentar novamente" e esconder conquistas quando o Ranking falha (`g2-ranking-erro-tentar`)

**`/reports`**

- Tratar relatório sem dados e bloquear exportação vazia em Relatórios (`g2-reports-vazio-exportar`)
- Explicar cores, período e nomes nos gráficos de Relatórios (`g2-reports-graficos-leitura`)
- Caber as três abas de Relatórios no celular (`g2-reports-abas-celular`)

**`/hold-metrics`**

- Encaixar cabeçalho, abas e detalhes de Métricas de Espera no celular (`g2-holdmetrics-celular`)
- Dar unidade, legenda e nomes aos gráficos de Métricas de Espera (`g2-holdmetrics-graficos`)
- Trocar "hold" e termos de banco por português em Métricas de Espera (`g2-holdmetrics-textos`)

**`/hold-alerts`**

- Trocar o X por um sinal de "lido" e escrever o status nos Alertas de Espera (`g2-holdalerts-lido`)

**`/hold-settings`**

- Traduzir avisos e nomear chaves e controles dos Alertas de Espera (`g2-holdsettings-textos-nomes`)

**`/executive`**

- Mostrar o período real de cada bloco e "sem dados" no Painel Executivo (`g2-executive-periodo-claro`)
- Traduzir títulos e usar cores do tema no Painel Executivo (`g2-executive-textos-cores`)

**`/queue-dashboard`**

- Juntar os avisos de meta crítica em um só em Métricas de Fila (`g2-queue-avisos-cobrem`)
- Mostrar carregamento e esconder abas vazias em Métricas de Fila (`g2-queue-carregando-erro`)

**`/call-queues`**

- Reescrever o resumo de membros sem termos de banco em Filas de Atendimento (`g2-callqueues-resumo`)

**`/ring-groups`**

- Reduzir o cartão e igualar os controles em Grupos de Toque (`g2-ringgroups-cartao`)
- Completar vazio e falha em Grupos de Toque (`g2-ringgroups-estados`)

**`/queue-metrics-settings`**

- Trocar "threshold", "Warning" e "Critical" por português nos Alertas de Fila (`g2-qms-textos`)
- Nomear chave, campos e controles e avisar alteração não salva nos Alertas de Fila (`g2-qms-nomes-estado`)

**`/financial-impact`**

- Subir o ranking e dar respiro em Impacto Financeiro (`g2-financeiro-proporcao`)
- Traduzir termos e tratar gráfico vazio em Impacto Financeiro (`g2-financeiro-textos-vazio`)
- Priorizar receita e lucro na tabela de Impacto Financeiro no celular (`g2-financeiro-celular-tabela`)

**`/deals`**

- Escrever Oportunidades em português e com um só nome (`g3-07`)

**`/accounts`**

- Traduzir etapas, sinais e siglas de Contas (`g3-10`)
- Guardar busca e filtro de Contas no endereço e nomear os controles (`g3-12`)

**`/cadences`**

- Traduzir o tipo do passo e ligar os rótulos em Cadências (`g3-17`)

**`/trackers`**

- Explicar o vazio e o erro de Trackers (`g3-21`)
- Escrever Trackers em português (`g3-22`)

**`/renewals`**

- Corrigir a escrita de Renovações (`g3-23`)
- Dizer há quantos dias a renovação venceu e qual é o tipo certo (`g3-24`)

**`/success-plans`**

- Mostrar status e datas dos planos em português (`g3-26`)
- Afinar a barra e impedir que ícone e data encolham nos Planos (`g3-27`)
- Dar saída ao vazio e ao erro dos Planos (`g3-28`)

**`/knowledge`**

- Nivelar título, selos e nomes da Base de Conhecimento (`g3-31`)

**`/sla-policies`**

- Corrigir a cor e o sinal de % do cumprimento de SLA (`g3-38`)
- Traduzir tempo, canal e prioridade em Políticas de SLA (`g3-40`)

**`/sla-violations`**

- Traduzir canal, status e prioridade em Violações de SLA (`g3-43`)
- Guardar os filtros de Violações no endereço e permitir repetir (`g3-44`)

**`/scheduling`**

- Traduzir status e datas e ligar os rótulos na Escala (`g3-49`)
- Fazer a barra de aderência mudar de cor (`g3-50`)

**`/shift-swap-suggestions`**

- Dar uma só ação principal e confirmar a troca de turno (`g3-52`)
- Mostrar erro nas sugestões de troca (`g3-53`)

**`/colaboradores`**

- Ajustar filtros e largura das colunas de Colaboradores (`g3-54`)
- Dar saída ao vazio e guardar filtros de Colaboradores (`g3-55`)

**`/gamification`**

- Eliminar os títulos repetidos da Gamificação (`g3-56`)
- Ajustar abas e linha do ranking no celular (`g3-57`)
- Corrigir estados e escrita da Gamificação (`g3-58`)
- Mostrar o nome das conquistas sem depender do mouse (`g3-59`)

**`/skills`**

- Levar a ação de Habilidades ao cabeçalho e fixar o nome na Matriz (`g3-61`)
- Corrigir nome acessível e categoria em Habilidades (`g3-62`)

**`/learning`**

- Aliviar os botões e alinhar os cartões de Aprendizagem (`g3-63`)
- Diferenciar erro e vazio e traduzir os selos de Aprendizagem (`g3-64`)

**`/coaching`**

- Traduzir e recolorir a prioridade das atribuições de coaching (`G4-09`)

**`/ai`**

- Colocar a análise real antes da demonstração no Assistente IA (`G4-10`)
- Corrigir textos sem acento, termos em inglês e rótulo ausente na análise do Assistente IA (`G4-11`)

**`/agent-assist`**

- Ajustar textos, números e botões minúsculos do Agent Assist (`G4-14`)

**`/call-library`**

- Pôr a busca antes dos filtros e deixar uma só ação primária na Biblioteca (`G4-15`)
- Só dizer "nenhum resultado" depois de uma busca na Biblioteca (`G4-16`)
- Confirmar a desativação e alinhar controles das Playlists e Pesquisas (`G4-18`)
- Trocar termos técnicos e em inglês na Biblioteca de Calls (`G4-19`)

**`/meeting-summaries`**

- Nomear ícones e proteger a edição no cartão de resumo (`G4-27`)

**`/topic-detection`**

- Esclarecer título, severidade e contagem dos alertas de temas (`G4-34`)

**`/voice-security`**

- Escrever a tela de Segurança de Voz em português correto (`G4-37`)

**`/translation-center`**

- Compactar indicadores e tirar a rolagem dupla do Centro de Tradução (`G4-39`)

**`/external-recordings-import`**

- Equilibrar os cards e tirar o texto técnico de Importar Gravações (`G4-40`)

**`/hot-desking`**

- Alinhar cards e reduzir o peso dos botões no Hot Desking (`G4-47`)
- Confirmar o check-out de uma estação em uso (`G4-49`)

**`/multi-device-ring`**

- Salvar o tempo de toque só ao soltar o controle (`G4-52`)
- Ajustar cabeçalho e linhas de aparelho no celular (`G4-53`)

**`/settings`**

- Dar função ao cartão Enviar Feedback em Configurações (`g5-03`)
- Ligar os rótulos aos interruptores de Configurações (`g5-05`)
- Guardar a aba aberta de Configurações na URL (`g5-06`)
- Corrigir acentos no aviso de áudio e o papel em inglês no perfil (`g5-07`)

**`/onboarding`**

- Encaixar os 4 passos do início guiado no celular (`g5-08`)
- Trocar o nome e os termos em inglês do início guiado (`g5-09`)

**`/security`**

- Corrigir os atalhos de Segurança que levam para a mesma tela (`g5-12`)
- Tratar aparelho e local ausentes na lista de sessões de Segurança (`g5-15`)

**`/security-report`**

- Limitar a altura da lista RLS e traduzir os papéis do relatório (`g5-18`)

**`/security-monitoring`**

- Alinhar os números e remover a caixa vazia do Monitoramento (`g5-20`)
- Traduzir gravidade e recurso nos eventos do Monitoramento (`g5-22`)
- Guardar a aba do Monitoramento na URL (`g5-23`)

**`/two-factor-auth`**

- Deixar um só botão principal na configuração em 2 etapas (`g5-26`)
- Nomear os campos e botões de código da verificação em 2 etapas (`g5-27`)

**`/passkeys`**

- Remover o título repetido da tela de Passkeys (`g5-30`)
- Citar a passkey no aviso de remoção e nomear o campo de renomear (`g5-31`)
- Diferenciar falha de lista vazia em Passkeys (`g5-32`)

**`/sessions`**

- Tratar aparelho, tipo e local ausentes nas sessões (`g5-35`)

**`/ip-whitelist`**

- Mostrar carregamento e tentar de novo na lista de IPs (`g5-45`)
- Ligar rótulos e guardar a aba da lista de IPs (`g5-46`)

**`/blocked-access-logs`**

- Dar nome à busca, texto completo ao navegador e título único aos bloqueios (`g5-50`)

**`/geo-blocking`**

- Aproximar configurações e lista de países no Bloqueio Geográfico (`g5-53`)
- Corrigir modo cortado e textos do Bloqueio Geográfico (`g5-54`)

**`/rate-limit`**

- Traduzir a tela de limite de requisições (`g5-59`)

**`/password-reset-approval`**

- Permitir ler o motivo completo e usar português na tela de senha (`g5-63`)

**`/roles`**

- Usar "papel" em toda a tela e igualar os filtros de papéis (`g5-69`)

**`/permissions`**

- Remover a legenda que parece filtro e o quarto vazio de Permissões (`g5-72`)
- Manter Salvar à vista e permitir descartar mudanças em Permissões (`g5-73`)
- Usar "papel" e nomes em português em Permissões (`g5-74`)

**`/compliance`**

- Trocar os selos fixos de Configurações do Compliance pelo estado real (`G6-05`)
- Dar nome às abas, campos e chaves do Compliance (`G6-06`)

**`/outbound-compliance`**

- Traduzir títulos e valores crus do Consentimento e avisar o corte da lista (`G6-08`)

**`/qr-provisioning`**

- Equilibrar formulário e prévia no Provisionamento por QR (`G6-11`)
- Ajustar cabeçalho e pares de campos do Provisionamento por QR no celular (`G6-12`)
- Manter fundo branco em volta do QR Code no tema escuro (`G6-13`)
- Rotular campos e tornar os modelos prontos acionáveis por teclado no Provisionamento por QR (`G6-14`)

**`/toll-free-numbers`**

- Formatar dinheiro e status dos Números 0800 em português (`G6-19`)

**`/ldap-sync`**

- Deixar um único Salvar e uma ação principal na Sincronização LDAP (`G6-22`)
- Rotular campos e dar texto ao status na Sincronização LDAP (`G6-23`)

**`/observability`**

- Alinhar os selos de saúde da Observabilidade com o que foi medido (`G6-26`)
- Preencher as linhas e reduzir a repetição nas abas da Observabilidade (`G6-27`)

**`/network-diagnostics`**

- Traduzir estados e termos técnicos do Diagnóstico de Rede (`G6-31`)
- Dar nome e teclado aos controles do Diagnóstico de Rede (`G6-32`)

**`/concurrency-conflicts`**

- Subir a lista e enxugar o topo dos Conflitos de Concorrência (`G6-34`)
- Formatar datas e identificadores nos Conflitos de Concorrência (`G6-35`)
- Rotular e guardar na URL os filtros dos Conflitos de Concorrência (`G6-36`)

**`/admin/extensions`**

- Trocar as abas que dizem "Redirecionando" por links no Painel de Ramais (`G6-43`)

**`/admin/data-export`**

- Traduzir status e conjuntos no histórico de Exportação (`G6-50`)
- Mostrar erro no histórico de Exportação (`G6-51`)
- Alinhar o formulário de Exportação ao cabeçalho e à tela do celular (`G6-52`)

**`/admin/database-health`**

- Compactar as listas da Saúde do Banco (`G6-54`)
- Traduzir rótulos e deixar claro o botão DROP na Saúde do Banco (`G6-56`)

**`/admin/webhook-health`**

- Mostrar a saúde antes dos segredos na Saúde de Webhooks (`G6-63`)

**`/admin/slo`**

- Fazer cores, barras e textos do painel de metas de serviço contarem a mesma história (`G7-01`)
- Traduzir o painel de metas de serviço e usar vírgula nos percentuais (`G7-02`)
- Mostrar erro com saída e sem metas inventadas no painel de metas de serviço (`G7-03`)
- Reduzir o "Status geral" e a margem dupla do painel de metas de serviço (`G7-04`)

**`/admin/client-errors`**

- Compactar as linhas da tabela de Erros do Cliente (`G7-06`)
- Acentuar todos os textos de Erros do Cliente (`G7-07`)
- Guardar filtro e página de Erros do Cliente no endereço (`G7-09`)

**`/admin/voice-quality`**

- Trocar a explicação de banco de dados por linguagem de operação em Qualidade de Voz (`G7-11`)

**`/rota-inexistente`**

- Ajustar a página de endereço não encontrado à área de conteúdo (`G7-14`)

**`/login`**

- Mostrar a falha de acesso dentro do formulário de Login (`G7-16`)
- Esconder a caixa de localização do Login quando nada foi detectado (`G7-17`)

**`/register`**

- Fazer o Cadastro caber na tela e explicar por que o botão está travado (`G7-18`)

**`/forgot-password`**

- Tornar legível o aviso de aprovação em Esqueci Minha Senha (`G7-19`)
- Dizer uma vez só o que acontece em Esqueci Minha Senha (`G7-20`)

**`/reset-password`**

- Dar título de página e caminho de volta ao login em Redefinir Senha (`G7-21`)

**`/verify-email`**

- Corrigir as saídas da verificação de email que falhou (`G7-22`)

**`/unauthorized`**

- Ajustar o texto de Acesso negado para quem não entrou ou não veio de uma tela (`G7-23`)

**`/landing`**

- Fazer "Agendar demo", "Soluções" e "FAQ" levarem à seção certa (`G7-24`)
- Cumprir a promessa de "Agendar demo" na seção final da Landing (`G7-25`)
- Tirar o vão antes do rodapé nas páginas públicas (`G7-26`)
- Marcar a página atual e corrigir os alvos do menu das páginas públicas (`G7-27`)
- Trocar o inglês técnico por português na Landing e em Planos (`G7-28`)

**`/pricing`**

- Unificar o tempo de resposta prometido em Planos (`G7-30`)

**`/vs/3cplus`**

- Aproximar as colunas e reforçar o "não tem" em Comparativo (`G7-32`)
- Não contar recurso "parcial" como exclusivo em Comparativo (`G7-33`)

**`/status`**

- Tratar erro, carregamento e falta de medição em Status do sistema (`G7-35`)
- Usar vírgula e contraste legível nos números de Status do sistema (`G7-36`)

**`/marketplace`**

- Tirar recados internos da vitrine de Integrações (`G7-37`)
- Resolver os filtros que não filtram e o buraco na grade de Integrações (`G7-38`)

**`/chat-widget`**

- Mostrar inteira a frase de abertura do Chat do site no celular (`G7-39`)
- Limitar a largura do Chat do site e igualar campo e botão (`G7-40`)

# Propostas além do refinamento

Mudam estrutura, fluxo ou menu, por isso não viraram etapa. Só títulos, para você decidir.

- Dividir o grupo "Ferramentas" do menu, hoje com 33 itens, em grupos por assunto
- Trazer Retornos, Correio de Voz, Alertas e Gravações para um grupo aberto do menu
- Escolher um só nome de produto: hoje aparecem CallCenter Pro, VoIP Panel e Hello
- Unificar as duas listas de chamadas ativas do Dashboard (tempo real e painel do supervisor)
- Juntar /dialer e /dialer/predictive numa só tela de campanhas com aba de ritmo
- Oferecer visão em tabela compacta em /contacts
- Trocar os cartões do Histórico por tabela com cabeçalho fixo e colunas ordenáveis
- Unir o Discador (/) e o softphone de /calls num único ponto de discagem
- Abrir os Insights de Contatos por contato, a partir da lista de atenção necessária
- Destacar no Painel BLF os ramais chamando e em espera antes dos demais
- Separar o Painel Executivo em abas: Operação, Vendas e Clientes
- Unir Central de Alertas e Histórico de Alertas em uma tela com abas
- Unir Métricas, Alertas e Configurações de espera sob um item de menu "Espera"
- Levar as metas de fila e os limites de alerta de fila para um só lugar de configuração
- Mostrar cliente e agente em cada gravação e permitir filtrar por agente
- Mostrar Filas e Grupos de Toque em tabela compacta com painel lateral de edição
- Levar a Biblioteca de áudios para uma aba própria em Filas de Atendimento
- Separar Conquistas do Ranking em uma aba
- Abrir a chamada de origem a partir de um alerta
- Montador visual de condições no lugar do JSON em /routing-rules
- Separar Carteira e Sinais de risco em abas em /accounts
- Abrir a conversa a partir da linha em /sla-violations
- Editar e excluir habilidade em /skills
- Tela do módulo com o conteúdo em /learning
- Mostrar quem troca com quem e as datas em /shift-swap-suggestions
- Arrastar oportunidades entre etapas em /deals
- Excluir ou duplicar política em /sla-policies
- Paginar listas longas em /trackers e /colaboradores
- Usar o mesmo cabeçalho de página nas telas antigas de CRM
- Coaching: unir o Copilot e o painel num único seletor de agente
- Biblioteca de Chamadas: escolher a chamada por busca em vez de digitar o código
- Segurança de Voz: escolher a chamada numa lista em vez de digitar o código
- Battle Cards: mostrar os argumentos no próprio cartão ou em painel lateral
- Avaliações: incluir data e link da chamada na tabela
- Editor de Fluxos: desenho visual com blocos conectados no lugar da lista
- Hot Desking: busca e filtro de estações por local e situação
- Detecção de Temas: unir o bloco de alertas do topo com a aba Alertas do Gerente
- Unir Acessos Bloqueados e a aba de mesmo nome da Lista de IPs em uma só tela
- Reunir verificação em 2 etapas e passkeys em uma tela única de métodos de entrada
- Criar navegação comum entre as telas de segurança
- Levar a tabela RLS medida para o topo do Relatório de Segurança
- Mostrar os códigos de reserva logo após ativar a verificação em 2 etapas
- Paginar as listas longas de papéis e de países
- Dividir o Diagnóstico de Rede em abas: Agora, Previsão, Recomendações e Histórico
- Paginar as listas longas de Ramais, Segredos de webhook, DNC e Uso por índice
- Levar os segredos de webhook para uma tela própria de Integrações
- Juntar Compliance e Consentimento de Discagem num só menu de Conformidade
- Guardar aba e filtros na URL em todas as telas administrativas, com um hook comum
- Criar um bloco padrão de carregando, erro e vazio usado pelas telas administrativas
- Separar por abas a Saúde do Banco: Agora, Espaço, Índices e Consultas
- Formulário de pedido de demonstração na Landing, com aviso para a equipe comercial
- Unir as duas listas de Qualidade de Voz em uma só tabela com período selecionável
- Páginas de Privacidade, Termos de uso e Segurança ligadas no rodapé público
- Filtro por categoria e situação em Integrações
- Detalhe do erro em painel lateral em Erros do Cliente, com mensagem e rastreio completos
- Menu "Mais" na barra da chamada ativa no celular
- Botão "Menu" na barra inferior do celular, abrindo a navegação completa
- Ordem dos blocos do Dashboard conforme o papel da pessoa
- Reordenar os blocos de Coaching e mostrar as tarefas de 10 em 10
- Botão "Usar valores padrão" nos Alertas de Espera quando não há configuração
- Cartões do Correio de Voz como filtros
- Um só botão para colocar ramais offline, no lugar dos dois atuais
