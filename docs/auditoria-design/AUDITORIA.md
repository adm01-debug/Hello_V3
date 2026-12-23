# AUDITORIA DE DESIGN — Hello V3

- **Data da medição:** 23/12/2026
- **Código medido:** `main` em `3d119cd`
- **Como foi medido:** build de produção numa cópia descartável, aberto no Chromium com rede interceptada e dados simulados. 109 endereços × 10 combinações = 1.090 cargas, 0 falhas. As páginas públicas também foram abertas em https://hello-v3.vercel.app (27 cargas, todas com resposta 200).
- **Comandos dos números:** cada tabela do inventário traz o seu na coluna "Como medir" ou no texto.
- **Documentos irmãos:** `PADRAO-ALVO.md` (as regras) e `PLANO-150.md` (as etapas).

# 1. Resumo para o dono

O Hello V3 tem uma base visual boa: quase toda cor vem do tema (96,3%), há uma só família de ícones e o espaçamento segue uma grade (94,1%). O que incomoda não é o estilo. São três coisas: **telas que saem da borda no celular**, **títulos e cartões grandes demais que empurram o trabalho para baixo** e **falhas que aparecem como se não houvesse dado**.

A nota média das telas é **4,6 de 10**. Nenhuma tela precisa ser redesenhada: as 150 etapas são ajustes de tamanho, espaço, cor, texto e estado.

## 1.1 Nota por dimensão

A nota é um julgamento feito a partir do número ao lado, não uma conta automática.

| Dimensão | Nota | O número que sustenta |
|---|---:|---|
| Ícones | 8 | 1 biblioteca só (377 importações); 1.017 de 1.961 ícones já têm 16 px |
| Espaçamento | 7 | 94,1% dos usos na escala; 276 fora da grade de 4 px |
| Tamanhos de texto | 6 | 80,6% dos usos na escala; 243 textos abaixo de 12 px |
| Cor e contraste | 5 | 96,3% de cor do tema, mas 3.822 de 10.180 textos (37,5%) ficam fracos no tema escuro |
| Largura e espaço vazio | 5 | em monitor grande, 23% da largura fica sem uso em 97 telas; 25 telas com colunas desequilibradas |
| Acessibilidade | 5 | 0 imagem sem descrição, mas 56 de 120 campos de modal sem rótulo e foco do teclado apagado por uma regra global |
| Textos e formatos | 5 | 77 textos sem acento; 70 de 97 trilhas mostram o nome da tela em inglês |
| Navegação | 5 | 2 dos 5 atalhos do celular levam ao lugar errado ou proibido; "Ferramentas" tem 33 itens |
| Proporção e hierarquia | 4 | 63 de 97 telas internas abrem com título de 30 px; 0 de 34 tabelas mostra 8 linhas sem rolar |
| Forma (sombras, cantos) | 4 | 107 sombras diferentes em 195 usos |
| Componentes | 4 | 18 versões de cartão de indicador; 74 cabeçalhos feitos à mão contra 19 padronizados |
| Celular | 3 | 48 de 109 endereços rolam de lado; em 28, algo sai de dentro do cartão |
| Estados (carregando, vazio, erro) | 3 | só 7 das 102 telas em que se aplica avisam bem quando a leitura falha |

## 1.2 Os 10 piores problemas

1. **A falha parece "nada para mostrar".** Quando o sistema não consegue ler os dados, a maioria das telas mostra lista vazia ou zero. Em Segurança de Voz aparece "Nenhum sinal de fraude registrado"; em Impacto Financeiro, R$ 0,00. A pessoa decide em cima de informação falsa.
2. **Caixa de entrada: o campo de responder fica fora da tela.** A lista cresce e empurra a conversa para baixo.
3. **No celular, botões importantes somem para o lado.** Novo Contato, Adicionar Passkey, Salvar Alterações e Aplicar pacing, entre outros.
4. **Agir sem perguntar.** 40 ações de excluir, cancelar ou encerrar acontecem em um clique: turno, regra, alerta, biometria de voz.
5. **As tabelas mostram poucas linhas.** O Painel de Ramais mostra 1 ramal por tela. O Ranking completo só começa depois de quase duas telas e meia de rolagem.
6. **O texto de apoio é fraco no tema escuro,** que é o padrão do sistema. No tema claro, a cor principal e o verde quase somem no branco.
7. **O quadro de Oportunidades sobrepõe as colunas** no notebook, e a última fica cortada.
8. **Os números da fila vêm depois das metas** em Métricas de Fila e começam na beira da primeira tela. O supervisor precisa rolar para ver a fila inteira.
9. **O histórico marca chamada perdida como "Em andamento"** e o Discador Preditivo mostra "undefined" e "NaN" quando falta um dado.
10. **O calendário está quebrado:** usa nomes de estilo de uma versão antiga e fala inglês em duas das três telas que o usam.

## 1.3 O que o usuário vai perceber depois

- Mais trabalho por tela: mais contatos, chamadas, ramais e gravações sem rolar.
- No celular, nenhum botão fora da borda.
- Quando algo falha, a tela diz que falhou e oferece "Tentar novamente".
- Nada é apagado sem a tela perguntar pelo nome do item.
- Texto legível nos dois temas e o mesmo nome de tela no menu, na busca e no título.
- Títulos, botões e cartões do mesmo tamanho em todo lugar.

# 2. O que importa neste sistema (Fase 0)

## 2.1 Para que serve e quem usa

O Hello V3 é uma central de atendimento por telefone no navegador: discar, receber e gravar chamadas, acompanhar filas, tratar alertas, ligar para listas de contatos e administrar ramais e linhas. A tela inicial é o Discador (`src/routes/protectedRoutes.tsx:111`).

| Perfil | Itens no menu | Onde usa (inferido) | Uso |
|---|---:|---|---|
| Agente (`agent`) | 29 | computador; celular de apoio | contínuo |
| Supervisor (`supervisor`) | 70 | computador, monitor grande nos painéis | contínuo |
| Administrador (`admin`) | 96 | computador; celular para consultar e aprovar | eventual |
| Visualizador (`viewer`) | 6 rotas liberadas | computador ou celular | eventual |

## 2.2 Reconhecimento técnico

- **Stack:** Vite, React 18, TypeScript, Tailwind 3.4, shadcn/ui, lucide-react, recharts, framer-motion.
- **Tokens:** variáveis CSS em `src/index.css:10` (claro) e `src/index.css:103` (escuro), quatro temas de cor alternativos a partir de `src/index.css:186`; tamanhos, raios e sombras em `tailwind.config.ts:17`.
- **Fontes:** quatro famílias e 18 pesos numa importação do Google em `src/index.css:1`.
- **Rotas:** 110 (98 protegidas, contando `*`, e 12 públicas).
- **Componentes:** 324, sendo 70 compartilhados.
- **Referências de proporção:** Zendesk Garden, Twilio Paste e Genesys Cloud, com links no fim do `PADRAO-ALVO.md`.

## 2.3 Tarefas por perfil

Frequência inferida do menu, das rotas e da quantidade de lógica. **Não foi medida em uso real.** Cada linha traz as quatro perguntas do percurso: sabe o que fazer, enxerga onde clicar, entende o controle, vê o resultado.

### Agente (`agent`)

Frequência inferida do menu e do fluxo, não medida. Uso contínuo no computador (a tela inicial é o Discador e a barra de chamada acompanha todas as páginas: src/components/layout/AppLayout.tsx:100); celular como apoio (barra inferior própria: src/components/layout/MobileBottomNav.tsx:6). O menu mostra 29 itens a este papel.

| Tarefa | Passo a passo | O que procura e ação principal | Sabe / enxerga / entende / vê | Causa visual do "não" | Etapas | Base no código |
|---|---|---|---|---|---|---|
| Ligar para um número | Abrir o Discador (/) → Digitar ou colar o número → Escolher o canal → Clicar em ligar → Acompanhar a chamada na mesma tela | `/`: procura campo do número e canal; ação: botão verde de ligar | sim / sim / não / não | Canais com nome técnico; aviso de sucesso sai antes da conexão; botão flutuante cobre controles. | E004 | `src/routes/protectedRoutes.tsx:111`, `src/pages/PhoneDialer.tsx:32`, `src/pages/PhoneDialer.tsx:184` |
| Religar para um número recente | Abrir o Discador (/) → Rolar até o fim da página → Clicar no recente (só preenche o número) → Clicar em ligar | `/`: procura últimos números; ação: linha do recente | sim / não / sim / sim | Recentes ficam abaixo de três blocos de configuração. | E066 | `src/components/dialer/phone/PhoneQuickAccess.tsx:318`, `src/pages/PhoneDialer.tsx:368` |
| Atender, silenciar e encerrar uma chamada | Chamada toca → Atender → Silenciar ou pôr em espera na barra do topo → Encerrar → Ver o aviso de chamada salva | `/`: procura quem está ligando; ação: Atender<br>`/calls`: procura estado da linha; ação: softphone | sim / não / sim / sim | Rótulos de 10px; teclado do softphone cortado; barra não quebra no celular. | E002, E005, E069 | `src/components/dialer/phone/PhoneCallScreen.tsx:95`, `src/components/calls/ActiveCallBar.tsx:291`, `src/components/calls/ActiveCallBar.tsx:198` |
| Ligar a partir de um contato | Abrir Contatos → Buscar pelo nome → Passar o mouse no cartão → Clicar em Ligar → Discador abre com o número | `/contacts`: procura nome e telefone; ação: Ligar | sim / não / sim / sim | O botão "Ligar" é invisível até passar o mouse. | E010, E070 | `src/components/contacts/ContactCard.tsx:180`, `src/pages/Contacts.tsx:175`, `src/routes/protectedRoutes.tsx:115` |
| Retornar um callback agendado | Abrir o grupo Ferramentas no menu → Abrir Callbacks → Achar o retorno do horário → Clicar no ícone de telefone | `/callbacks`: procura horário e nome do cliente; ação: Ligar | não / não / sim / sim | Item em grupo fechado; ação é um ícone apagado; caixa mostra 3 de 12. | E073 | `src/components/layout/AppSidebar.tsx:49`, `src/components/layout/AppSidebar.tsx:361`, `src/components/callbacks/ScheduledCallbacksList.tsx:350` |
| Responder uma conversa | Abrir a Caixa de entrada → Escolher a conversa → Ler e escrever a resposta → Enviar → Marcar como resolvida | `/inbox`: procura conversas abertas e com prazo vencido; ação: campo de resposta | sim / não / não / sim | Coluna estica e empurra a resposta; no celular a conversa abre embaixo da lista; situação em inglês. | E003, E072, E142 | `src/pages/Inbox.tsx:125`, `src/pages/Inbox.tsx:230`, `src/pages/Inbox.tsx:207` |
| Consultar o histórico de um cliente | Abrir Histórico → Filtrar → Abrir a chamada | `/history`: procura cliente, data e duração; ação: abrir a chamada | sim / sim / sim / sim | Só o nome diverge: "Histórico Completo" no menu, "History" na trilha. | E131, E144 | `src/components/layout/AppSidebar.tsx:27`, `src/routes/protectedRoutes.tsx:119`, `src/components/ui/breadcrumb-nav.tsx:154` |
| Ouvir e tratar recados | Abrir Correio de voz no grupo Ferramentas → Ler a transcrição → Marcar como lida | `/voicemail`: procura recados novos e urgentes; ação: marcar como lida | sim / não / sim / sim | No celular as ações saem do cartão. | E074 | `src/pages/Voicemail.tsx:155`, `src/pages/Voicemail.tsx:182`, `src/routes/protectedRoutes.tsx:139` |

### Supervisor (`supervisor`)

Frequência inferida do menu e do fluxo, não medida. Uso contínuo no computador nos painéis de fila (lista de chamadas ativas e gráficos ao vivo: src/pages/QueueMetricsDashboard.tsx:106); relatórios, escala e avaliações parecem eventuais. O menu mostra 70 itens a este papel.

| Tarefa | Passo a passo | O que procura e ação principal | Sabe / enxerga / entende / vê | Causa visual do "não" | Etapas | Base no código |
|---|---|---|---|---|---|---|
| Acompanhar a fila em tempo real | Abrir Métricas Fila → Ver chamadas ativas, espera e abandono → Abrir Metas se algo estiver fora | `/queue-dashboard`: procura chamadas ativas e tempo de espera; ação: aba Metas | sim / não / sim / sim | A grade de metas vem antes dos números ao vivo. | E075, E144 | `src/pages/QueueMetricsDashboard.tsx:84`, `src/pages/QueueMetricsDashboard.tsx:106`, `src/routes/protectedRoutes.tsx:169` |
| Orientar um operador durante a chamada | Abrir o Dashboard → Rolar até o painel do supervisor → Selecionar a chamada → Escutar, sussurrar ou entrar | `/dashboard`: procura quem está em ligação e há quanto tempo; ação: selecionar a chamada | sim / não / não / sim | Painel no meio de uma página de 4.180px, lista de 120px, termos em inglês. | E067, E079, E145 | `src/pages/Index.tsx:161`, `src/components/supervisor/panel/ActiveCallsList.tsx:21`, `src/components/supervisor/panel/CallActionTabs.tsx:30` |
| Tratar alertas de atendimento | Abrir Ferramentas › Alertas → Passar pelo gráfico → Selecionar e resolver | `/alerts`: procura alertas graves não lidos; ação: resolver o alerta | sim / não / sim / sim | Gráfico antes da lista. | E077 | `src/pages/Alerts.tsx:41`, `src/pages/Alerts.tsx:107`, `src/routes/protectedRoutes.tsx:122` |
| Ouvir uma gravação e avaliar | Abrir Gravações → Achar pela data → Ouvir → Abrir Scorecards e gerar ou aprovar a avaliação | `/recordings`: procura quem falou com quem; ação: Ouvir<br>`/scorecards`: procura avaliações enviadas; ação: Aprovar | sim / sim / não / sim | Linha identificada por código truncado; lixeira na mesma fileira do play. | — | `src/pages/Recordings.tsx:120`, `src/pages/Recordings.tsx:130`, `src/hooks/useRecordings.ts:129` |
| Montar a escala da semana | Abrir Escala → Navegar para a semana → Criar ou editar turno → Aprovar folgas | `/scheduling`: procura quem trabalha em cada dia; ação: Novo Turno | sim / sim / não / sim | "Remover" de um turno aparece sobre o turno do dia seguinte. | E011, E016 | `src/pages/Scheduling.tsx:168`, `src/pages/Scheduling.tsx:188`, `src/routes/protectedRoutes.tsx:154` |
| Ajustar uma fila | Abrir Filas de Atendimento → Achar a fila → Editar | `/call-queues`: procura fila e se está ativa; ação: Editar | sim / não / sim / sim | "Remover" em vermelho cheio chama mais que "Editar"; página de 4.718px. | E076 | `src/components/queues/QueueCard.tsx:111`, `src/components/queues/QueueCard.tsx:115`, `src/routes/protectedRoutes.tsx:170` |
| Criar plano de coaching | Abrir Coaching → Escolher o operador → Gerar o plano | `/coaching`: procura quem precisa de apoio; ação: gerar plano | não / sim / sim / sim | Sem título e com dois blocos concorrentes. | E040 | `src/pages/Coaching.tsx:10`, `src/pages/Coaching.tsx:11`, `src/routes/protectedRoutes.tsx:132` |
| Consultar relatórios | Abrir Relatórios → Escolher o período → Exportar | `/reports`: procura resultado do período; ação: exportar | sim / sim / sim / sim | No celular as abas saem da tela. | E011 | `src/pages/Reports.tsx:103`, `src/pages/Reports.tsx:205`, `src/routes/protectedRoutes.tsx:126` |

### Administrador (`admin`)

Frequência inferida do menu e do fluxo, não medida. Uso eventual no computador (tabelas largas e formulários de configuração: src/components/admin/extensions/ExtensionsTable.tsx:41); no celular espera-se consulta e aprovação. O menu mostra 96 itens a este papel.

| Tarefa | Passo a passo | O que procura e ação principal | Sabe / enxerga / entende / vê | Causa visual do "não" | Etapas | Base no código |
|---|---|---|---|---|---|---|
| Gerenciar ramais | Abrir Painel de Ramais → Buscar o ramal → Abrir detalhes ou vincular colaborador | `/admin/extensions`: procura ramal, dono e situação; ação: ver detalhes | sim / não / sim / sim | Linha de 169px: um ramal por tela. | E081 | `src/components/admin/extensions/ExtensionsTable.tsx:86`, `src/routes/protectedRoutes.tsx:202` |
| Cadastrar e testar uma linha VoIP | Abrir Linhas VoIP → Nova Linha → Salvar → Testar | `/admin/voip-trunks`: procura linhas fora do ar; ação: Nova Linha | sim / não / não / sim | No celular "Nova Linha" sai da tela e as ações cobrem os dados; a aba diz "Trunks". | E010, E082 | `src/pages/admin/VoipTrunksAdmin.tsx:75`, `src/pages/admin/VoipTrunksAdmin.tsx:99`, `src/pages/admin/VoipTrunksAdmin.tsx:124` |
| Dar ou retirar acesso | Abrir Roles & Permissões → Buscar a pessoa → Adicionar papel ou clicar na situação | `/roles`: procura pessoa e papel atual; ação: Adicionar papel<br>`/permissions`: procura o que cada papel pode; ação: marcar e salvar | sim / não / não / sim | "Role" em inglês; etiqueta "Ativa" é um botão disfarçado; caixas sem nome. | E083, E138 | `src/pages/roles/RolesTable.tsx:63`, `src/pages/Permissions.tsx:262`, `src/routes/protectedRoutes.tsx:190` |
| Aprovar redefinição de senha | Abrir Reset de Senha → Conferir pessoa, hora e IP → Aprovar ou rejeitar | `/password-reset-approval`: procura quem pediu e quando expira; ação: Aprovar | sim / sim / sim / sim | No celular Aprovar e Rejeitar exigem rolagem lateral; a trilha está em inglês. | E131 | `src/pages/PasswordResetApproval.tsx:135`, `src/routes/protectedRoutes.tsx:194`, `src/components/ui/breadcrumb-nav.tsx:154` |
| Acompanhar alertas de segurança | Abrir Alertas de Segurança → Filtrar → Ler e marcar como lido | `/admin/security-alerts`: procura alertas críticos não lidos; ação: abrir o alerta | sim / não / sim / sim | Indicadores, filtros e gráfico antes da linha do tempo. | E077 | `src/pages/admin/SecurityAlerts.tsx:194`, `src/pages/admin/SecurityAlerts.tsx:196`, `src/routes/protectedRoutes.tsx:208` |
| Consultar a auditoria | Abrir Logs de Auditoria → Filtrar por ação → Ler o registro | `/audit-logs`: procura quem fez o quê e quando; ação: filtrar | sim / sim / sim / sim | sem defeito encontrado | — | `src/pages/AuditLogs.tsx:126`, `src/routes/protectedRoutes.tsx:185` |
| Alterar configurações gerais | Abrir o grupo Sistema → Ir até o último item, Configurações → Escolher a aba e salvar | `/settings`: procura a aba do assunto; ação: salvar | sim / não / sim / sim | Último de 17 itens; no celular as 7 abas se sobrepõem. | E011 | `src/components/layout/AppSidebar.tsx:117`, `src/pages/Settings.tsx:183`, `src/routes/protectedRoutes.tsx:133` |

### Visualizador (`viewer`)

Frequência inferida do menu e do fluxo, não medida. Uso eventual de consulta: só 6 rotas liberadas. Pode ocorrer no celular, onde 4 dos 5 atalhos não abrem (src/components/layout/MobileBottomNav.tsx:8).

| Tarefa | Passo a passo | O que procura e ação principal | Sabe / enxerga / entende / vê | Causa visual do "não" | Etapas | Base no código |
|---|---|---|---|---|---|---|
| Ver os indicadores | Entrar (cai no Discador) → Abrir Dashboard no menu → Ler os números | `/dashboard`: procura números do dia; ação: sincronizar | não / não / sim / sim | Entra no Discador; no celular "Dashboard" também abre o Discador; painel longo. | E067, E129 | `src/routes/protectedRoutes.tsx:111`, `src/routes/protectedRoutes.tsx:112`, `src/components/layout/MobileBottomNav.tsx:7` |
| Fazer uma ligação pelo Discador | Digitar o número → Ligar | `/`: procura campo do número; ação: ligar | sim / sim / não / não | Mesmas causas do operador; Contatos e Teclado levam a telas proibidas. | E004 | `src/routes/protectedRoutes.tsx:111`, `src/pages/PhoneDialer.tsx:322`, `src/pages/PhoneDialer.tsx:325` |
| Fazer um treinamento | Abrir Aprendizagem → Ler o cartão → Marcar como concluído | `/learning`: procura o que falta fazer; ação: marcar como concluído | sim / sim / sim / sim | sem defeito encontrado | — | `src/pages/Learning.tsx:27`, `src/routes/protectedRoutes.tsx:157` |
| Conferir a segurança da conta | Abrir Central de Segurança → Ler a pontuação → Seguir a recomendação | `/security`: procura pontuação e o que corrigir; ação: seguir a recomendação | sim / sim / não / sim | No celular os rótulos das barras se sobrepõem. | E104 | `src/pages/SecurityDashboard.tsx:74`, `src/pages/SecurityDashboard.tsx:83`, `src/routes/protectedRoutes.tsx:138` |
| Ativar a verificação em duas etapas | Abrir 2FA → Configurar autenticador → Ler o código e confirmar | `/two-factor-auth`: procura se está ativa; ação: Configurar Autenticador | sim / sim / sim / sim | No celular a aba Dispositivos sai da tela. | E011 | `src/pages/TwoFactorAuth.tsx:147`, `src/pages/TwoFactorAuth.tsx:180`, `src/routes/protectedRoutes.tsx:135` |
| Cadastrar login sem senha | Abrir Passkeys → Adicionar Passkey → Confirmar no aparelho | `/passkeys`: procura passkeys já cadastradas; ação: Adicionar Passkey | sim / não / sim / sim | No celular o botão principal fica cortado. | E113 | `src/components/auth/PasskeyManager.tsx:126`, `src/routes/protectedRoutes.tsx:136` |

Resultado do percurso: **85 de 116 respostas "sim"** e 31 "não". A pergunta que mais falha é "enxerga onde clicar sem procurar?".

## 2.4 Tipo, classe e peso de cada rota

Peso 3 = tarefa frequente, 2 = uso regular, 1 = eventual ou configuração. Classe "vitrine" tem outra escala de texto (ver `PADRAO-ALVO.md`).

| Classe | Tipo | Peso | Rotas |
|---|---|---|---|
| trabalho | catálogo | 2 | `/battle-cards` `/knowledge` |
| trabalho | catálogo | 1 | `/call-library` `/learning` |
| trabalho | configuração | 2 | `/settings` `/permissions` |
| trabalho | configuração | 1 | `/hold-settings` `/two-factor-auth` `/passkeys` `/multi-device-ring` `/trackers` `/skills` `/routing-rules` `/sla-policies` `/queue-metrics-settings` `/call-flow-designer` `/geo-blocking` `/ldap-sync` |
| trabalho | conversa | 3 | `/inbox` |
| trabalho | conversa | 2 | `/ai` |
| trabalho | detalhe | 1 | `*` |
| trabalho | formulário | 1 | `/onboarding` `/external-recordings-import` `/qr-provisioning` `/admin/data-export` |
| trabalho | lista/tabela | 3 | `/contacts` `/history` `/call-history` `/alerts` `/recordings` `/callbacks` |
| trabalho | lista/tabela | 2 | `/notifications` `/voicemail` `/cadences` `/accounts` `/sla-violations` `/call-queues` `/scorecards` `/audit-logs` `/roles` `/password-reset-approval` `/admin/voip-trunks` `/admin/extensions` `/admin/security-alerts` |
| trabalho | lista/tabela | 1 | `/alert-history` `/hold-alerts` `/sessions` `/virtual-fax` `/colaboradores` `/success-plans` `/meeting-summaries` `/ring-groups` `/compliance` `/outbound-compliance` `/ip-whitelist` `/blocked-access-logs` `/number-porting` `/toll-free-numbers` `/concurrency-conflicts` `/admin/security-audit` `/shift-swap-suggestions` `/admin/client-errors` |
| trabalho | painel analítico | 2 | `/analytics` `/reports` `/executive` |
| trabalho | painel analítico | 1 | `/contacts/insights` `/ranking` `/hold-metrics` `/security` `/gamification` `/admin/voice-quality` `/topic-detection` `/security-report` `/rate-limit` `/observability` `/network-diagnostics` `/financial-impact` `/admin/database-health` `/admin/webhook-health` `/admin/slo` |
| trabalho | painel operacional | 3 | `/` `/dashboard` `/calls` `/queue-dashboard` |
| trabalho | painel operacional | 2 | `/call-park` `/blf` `/coaching` `/deals` `/renewals` `/scheduling` `/agent-assist` `/dialer` `/dialer/predictive` |
| trabalho | painel operacional | 1 | `/video-conference` `/hot-desking` `/voice-security` `/translation-center` `/security-monitoring` |
| vitrine | detalhe | 1 | `/unauthorized` |
| vitrine | formulário | 3 | `/login` |
| vitrine | formulário | 1 | `/register` `/forgot-password` `/reset-password` `/verify-email` |
| vitrine | vitrine | 1 | `/landing` `/pricing` `/vs/3cplus` `/status` `/marketplace` `/chat-widget` |

# 3. Inventário e linha de base (Fase 1)

## 3.1 Linha de base

É o número que mede o progresso. Refaça a medição ao fim de cada onda.

| Dimensão | Dentro do padrão hoje | Como medir |
|---|---:|---|
| Tamanho de texto na escala | 2.153 de 2.672 = **80,6%** | contar `text-(xs\|sm\|base\|2xl)` sobre todas as classes de tamanho em `src/**/*.tsx` |
| Texto com 12 px ou mais | 2.429 de 2.672 = **90,9%** | `grep -rnoE "text-\[(8\|9\|10\|11)px\]\|text-2xs" src --include=*.tsx` |
| Título de página em 24 px | 29 de 97 = **29,9%** | tamanho calculado do `h1` a 1366 px |
| Cor do tema | 5.529 de 5.739 = **96,3%** | classes de cor semântica ÷ semântica + paleta crua + branco e preto |
| Contraste suficiente, tema escuro | 6.358 de 10.180 = **62,5%** | relação WCAG de cada texto renderizado |
| Contraste suficiente, tema claro | 9.079 de 10.176 = **89,2%** | idem |
| Espaço na escala | 5.694 de 6.048 = **94,1%** | classes `p`, `m`, `gap` e `space` |
| Cantos em 4 raios | 629 de 765 = **82,2%** | `rounded-(sm\|md\|lg\|full)` sobre todos os `rounded` |
| Botões em 32, 36 ou 40 px | 1.381 de 1.797 = **76,9%** | altura calculada a 1366 px |
| Campos com 16 px no celular | 2 de 177 = **1,1%** | tamanho calculado a 375 px |
| Tabela com 8 linhas visíveis | 0 de 34 = **0%** | linhas inteiras dentro de 1366×768 |
| Tabela com cabeçalho fixo | 0 de 34 = **0%** | posição calculada do `thead` |
| Telas sem rolagem lateral em 375 px | 61 de 109 = **56,0%** | elemento que passa da borda da tela |
| Telas sem estouro de cartão em 1366 px | 107 de 109 = **98,2%** | elemento que passa da borda do cartão |
| Alvos com 24 px ou mais | 6.568 de 6.976 = **94,2%** | caixa do controle a 1366 px |
| Alvos com 44 px ou mais no toque | 1.331 de 3.313 = **40,2%** | caixa do controle a 375 px |
| Cabeçalho pelo componente padrão | 19 de 93 = **20,4%** | `NeonPageHeader` contra cabeçalhos feitos à mão |
| Campo de modal com rótulo associado | 64 de 120 = **53,3%** | 23 modais de criação abertos |
| Tela que avisa bem quando a leitura falha | 7 de 102 = **6,9%** | leitura da imagem de erro e do código |

## 3.2 Os 14 itens do inventário

| # | Item | Valores distintos | Ocorrências | Onde se concentra |
|---:|---|---|---:|---|
| 1 | Escala e proporção | 4 tamanhos de `h1` nas telas internas (24, 30, 36 e 48); 2 telas sem `h1` | pelo menos 125 textos de 30 px ou mais, em 66 telas internas | `src/components/executive/KPICards.tsx`, `src/components/queue/QueueMetricsCards.tsx` |
| 1 | Altura de botão | mais de 18 alturas; 36 px (533), 40 (489), 32 (359), 24 (138), 28 (79), 16 (62) | 1.797 | `src/components/ui/button.tsx:40` |
| 1 | Largura de modal | 448, 512, 672 e 768 px | 23 modais abertos | em 375 px, todos encostam nas duas bordas |
| 2 | Espaços vazios | — | 97 telas limitadas a 1.280 de 1.664 px em 1920 | `src/components/layout/AppLayout.tsx:105` |
| 3 | Quebras | — | 48 telas rolam de lado em 375 px | seção 4 |
| 4 | Fontes | 4 famílias; 18 pesos carregados, 8 no alvo | `font-mono` 230, `text-display` 13 | `src/index.css:1` |
| 5 | Texto | 17 tamanhos, 4 pesos, 4 alturas de linha, 7 espaçamentos de letra | 2.672 classes de tamanho; 33 `fontSize` no código | `src/pages/ContactInsights.tsx` |
| 6 | Cor fora do tema | 57 cores de paleta crua, 45 literais, 21 variações de branco e preto | 125 + 68 + 85 | `src/components/executive/VoipInfrastructureTab.tsx`, `src/components/voice/VoiceAssistantDialog.tsx` |
| 7 | Espaçamento | 151 | 6.043; 276 fora da grade; 5 arbitrários | — |
| 8 | Raios / sombras / z / durações | 21 / 107 / 5 / 5 | 765 / 195 / 31 / 49 | `src/components/ui/button.tsx`, `src/components/ui/card.tsx` |
| 9 | Larguras máximas | 34 | 137 | `tailwind.config.ts:9` |
| 10 | Componentes duplicados | 11 padrões repetidos | ver 3.D; 40 `style` no código; 0 `!important` | — |
| 11 | Ícones | 1 biblioteca, 10 tamanhos, 1 espessura (a padrão) | 1.961; mais 68 emojis usados como ícone | — |
| 12 | Estados | 41 componentes conferidos | 21 sem resposta ao clique, 10 sem resposta ao mouse, 9 sem foco visível | 3.C |
| 13 | Acessibilidade | — | 16 botões de ícone sem nome; 16 cartões ou linhas clicáveis só pelo mouse; 0 animação que respeite "menos movimento" nos componentes | — |
| 14 | Textos | 18 conceitos com dois ou mais nomes | 77 sem acento; 117 números com ponto decimal; de 447 avisos de erro, 22 são vagos ("Erro" ou "Erro ao salvar") e 64 mostram mensagem técnica | 3.E |

## 3.3 Contraste do tema atual

Relação entre texto e fundo; o mínimo é 4,5 para texto e 3,0 para borda de controle.

| Par | Tema claro | Tema escuro |
|---|---:|---:|
| Texto primário sobre cartão | **1,84** | 12,59 |
| Texto de sucesso sobre cartão | **2,10** | 11,29 |
| Texto de alerta sobre cartão | **1,65** | 11,81 |
| Texto de erro sobre cartão | **4,05** | 4,50 |
| Texto de apoio sobre cartão | 5,56 | **3,93** |
| Texto de apoio sobre fundo | 4,89 | **4,18** |
| Texto sobre botão vermelho | **4,05** | **4,14** |
| Texto sobre fundo verde | **2,10** | **1,65** |
| Borda de campo sobre fundo | **1,19** | **1,24** |
| Título de grupo do menu | **2,10** | **1,73** |

Em **negrito**, abaixo do mínimo. Cálculo a partir das variáveis de `src/index.css`.

A paleta do `PADRAO-ALVO.md` foi calculada nos dois temas e nas variações de cor: 270 pares, 0 abaixo do mínimo.

## 3.4 Quanto da tela some antes do trabalho (1366×768)

- O título fica entre 88 e 164 px do topo em quase todas as telas; uma chega a 410 px.
- A primeira linha das tabelas aparece entre 258 e 6.573 px.
- Páginas mais altas, em telas de rolagem: `/executive` 10,0 · `/network-diagnostics` 9,3 · `/admin/database-health` 8,2 · `/call-queues` 6,1 · `/dashboard` 5,4 · `/trackers` 5,0 · `/accounts` 4,6 · `/ranking` 4,4.
- No celular, `/executive` chega a 18,4 telas.

## 3.5 Complemento dos itens medidos

| Item | Medida |
|---|---|
| Altura de campo (1366 px, telas internas) | 40 px em 108, 32 em 38, 36 em 19 |
| Respiro de card e de página | card 24 px (`src/components/ui/card.tsx:61`); página 32 px dos lados (`tailwind.config.ts:11`), somados a mais 16 a 24 px em 35 páginas (E012) |
| Ícone maior que o texto ao lado | ícones de 32 px ao lado de texto de 16 px nos cartões de alerta; 293 ícones de 20 px ao lado de texto de 14 |
| Menu lateral | 256 px aberto, 48 fechado, 288 no celular (`src/components/ui/sidebar.tsx:18`) |
| Imagens, logos e ilustrações | nenhuma imagem carregada nas 109 telas medidas; os logos são ícone e texto |
| Fontes carregadas e usadas | 18 pesos carregados; o código usa 4 (400, 500, 600 e 700). Orbitron traz 6 pesos e usa 1. `font-display: swap` já está na importação (`src/index.css:1`) |
| Variáveis de tema sem uso | 3: `--input-focus`, `--shadow-xs` e `--shadow-2xl` |
| Bordas | 4 larguras fora de 1 px em 23 usos; `border-2` em 13 |
| Opacidades | 13 valores em 177 usos; `opacity-50` em 73 |
| Curvas de animação | 2 em 5 usos: `ease-linear` (4) e `ease-in-out` (1) |
| Pontos de quebra | `md` 288, `sm` 144, `lg` 113, `xl` 5; o container para em 1.400 px (`tailwind.config.ts:13`) |
| Altura de linha e espaço entre letras | 4 valores em 23 usos; 7 valores em 132 usos |
| Títulos fora de ordem | 87 de 109 telas pulam um nível, quase sempre de `h1` para o `h3` do card |
| Contorno de foco removido sem substituto na mesma linha | 4 em 3 arquivos: `src/components/ui/command.tsx:47`, `src/components/ui/popover.tsx:20`, `src/components/voice/VoiceAssistantDialog.tsx:297` |
| Maiúsculas divergentes | 451 textos com Iniciais Maiúsculas em 182 arquivos (E147) |

### 3.A Maiores textos do sistema

Tamanho em 1366 px ou mais, lido no código. `h1` sem classe herda 48 px de `src/index.css:332`.

| # | px | Classe | Onde | Tela | Trecho |
|---|---|---|---|---|---|
| 1 | 60 | `md:text-6xl` | `src/pages/marketing/Landing.tsx:160` | vitrine | `<h1 className="text-4xl font-bold leading-tight tracking-tight md:text-6xl">` |
| 2 | 48 | `text-5xl` | `src/components/network/VoipHealthScoreCard.tsx:130` | **trabalho** | `<span className={cn('text-5xl font-mono font-bold tabular-nums', scoreColor(score))}>` |
| 3 | 48 | `h1 sem classe` | `src/pages/LDAPSync.tsx:24` | **trabalho** | `<h1 className="flex items-center gap-3">` |
| 4 | 48 | `h1 sem classe` | `src/pages/QRProvisioning.tsx:114` | **trabalho** | `<h1 className="flex items-center gap-3">` |
| 5 | 48 | `md:text-5xl` | `src/pages/marketing/Pricing.tsx:85` | vitrine | `<h1 className="text-4xl font-bold md:text-5xl">Planos que crescem com sua operação</h1>` |
| 6 | 48 | `md:text-5xl` | `src/pages/marketing/VsThreeCPlus.tsx:82` | vitrine | `<h1 className="text-4xl font-bold md:text-5xl">` |
| 7 | 36 | `sm:text-4xl` | `src/components/dialer/phone/PhoneDialpad.tsx:31` | **trabalho** | `className="truncate text-center text-3xl font-semibold tracking-wide text-foreground sm:te` |
| 8 | 36 | `text-4xl` | `src/components/queue/QueueGoalsTab.tsx:55` | **trabalho** | `<p className="text-4xl font-bold">{formatGoalValue(currentValue, goal.metric_type)}</p>` |
| 9 | 36 | `text-4xl` | `src/components/queue/QueueMetricsCards.tsx:33` | **trabalho** | `<p className="text-4xl font-bold text-primary">{metrics.activeCalls}</p>` |
| 10 | 36 | `text-4xl` | `src/components/queue/QueueMetricsCards.tsx:52` | **trabalho** | `<p className={text-4xl font-bold ${getServiceLevelColor(metrics.serviceLevel)}}>{metrics` |
| 11 | 36 | `text-4xl` | `src/components/queue/QueueMetricsCards.tsx:67` | **trabalho** | `<p className={text-4xl font-bold ${getAbandonmentColor(metrics.abandonmentRate)}}>{metri` |
| 12 | 36 | `text-4xl` | `src/components/queue/QueueMetricsCards.tsx:88` | **trabalho** | `<p className="text-4xl font-bold">{formatTime(metrics.avgWaitTime)}</p>` |
| 13 | 36 | `text-4xl` | `src/pages/NotFound.tsx:18` | **trabalho** | `<h1 className="mb-4 text-4xl font-bold">404</h1>` |
| 14 | 36 | `text-4xl` | `src/pages/SecurityDashboard.tsx:77` | **trabalho** | `<div className="text-center"><span className={text-4xl font-bold ${getScoreColor(security` |
| 15 | 36 | `text-4xl` | `src/components/auth/LoginBranding.tsx:36` | vitrine | `<h1 className="text-4xl font-bold text-white leading-tight text-display">` |
| 16 | 36 | `md:text-4xl` | `src/pages/Marketplace.tsx:124` | vitrine | `<h1 className="text-3xl font-bold tracking-tight md:text-4xl">` |
| 17 | 36 | `md:text-4xl` | `src/pages/Status.tsx:170` | vitrine | `<h1 className="text-3xl font-bold tracking-tight md:text-4xl">Status do sistema</h1>` |
| 18 | 36 | `md:text-4xl` | `src/pages/marketing/Landing.tsx:236` | vitrine | `<h2 className="text-3xl font-bold md:text-4xl">Três produtos, uma plataforma</h2>` |
| 19 | 36 | `md:text-4xl` | `src/pages/marketing/Landing.tsx:269` | vitrine | `<h2 className="text-3xl font-bold md:text-4xl">6 módulos que a concorrência não tem</h2>` |
| 20 | 36 | `md:text-4xl` | `src/pages/marketing/Landing.tsx:291` | vitrine | `<h2 className="text-3xl font-bold md:text-4xl">Implantação em menos de 60 minutos</h2>` |
| 21 | 36 | `md:text-4xl` | `src/pages/marketing/Landing.tsx:318` | vitrine | `<h2 className="text-3xl font-bold md:text-4xl">Quem opera com a gente</h2>` |
| 22 | 36 | `md:text-4xl` | `src/pages/marketing/Landing.tsx:344` | vitrine | `<h2 className="text-3xl font-bold md:text-4xl">Perguntas frequentes</h2>` |
| 23 | 36 | `md:text-4xl` | `src/pages/marketing/Landing.tsx:363` | vitrine | `<h2 className="text-3xl font-bold md:text-4xl">Veja em 20 minutos como podemos transformar` |
| 24 | 36 | `text-4xl` | `src/pages/marketing/Pricing.tsx:109` | vitrine | `<span className="text-4xl font-bold">{p.price}</span>` |
| 25 | 30 | `text-3xl` | `src/components/admin/extensions/StatCard.tsx:28` | **trabalho** | `<p className="text-3xl font-bold mt-1 text-display">` |
| 26 | 30 | `text-3xl` | `src/components/admin/voip/TrunkMetricsTab.tsx:77` | **trabalho** | `<CardTitle className="text-3xl">{totals.calls}</CardTitle>` |
| 27 | 30 | `text-3xl` | `src/components/admin/voip/TrunkMetricsTab.tsx:85` | **trabalho** | `<CardTitle className="text-3xl">{totals.minutes}</CardTitle>` |
| 28 | 30 | `text-3xl` | `src/components/admin/voip/TrunkMetricsTab.tsx:93` | **trabalho** | `<CardTitle className="text-3xl">{totals.failovers}</CardTitle>` |
| 29 | 30 | `text-3xl` | `src/components/dashboard/GoalViolationsHistory.tsx:37` | **trabalho** | `<Card><CardContent className="p-6"><div className="flex items-center justify-between"><div` |
| 30 | 30 | `text-3xl` | `src/components/dashboard/GoalViolationsHistory.tsx:38` | **trabalho** | `<Card className="border-destructive/30"><CardContent className="p-6"><div className="flex ` |

**Todo texto de 30 px ou mais em tela de trabalho** (117 linhas de código em 66 arquivos):

`src/components/executive/KPICards.tsx:25,41,52,63,80,91,102,117,140,151,165,176` · `src/components/queue/QueueMetricsCards.tsx:33,52,67,88,109,116,123` · `src/pages/SecurityDashboard.tsx:56,77,97,100,103,106` · `src/pages/Accounts.tsx:48,56,60,64,68` · `src/pages/AgentAssist.tsx:49,55,61,67` · `src/pages/ConcurrencyConflicts.tsx:38,88,100,112` · `src/pages/SlaViolations.tsx:95,99,103,107` · `src/components/admin/voip/TrunkMetricsTab.tsx:77,85,93` · `src/components/dashboard/GoalViolationsHistory.tsx:37,38,39` · `src/components/network/RecommendationInsightsCard.tsx:124,138,150` · `src/components/network/SlaReportCards.tsx:130,149,167` · `src/pages/MeetingSummaries.tsx:63,69,75` · `src/pages/NetworkDiagnostics.tsx:162,221,235` · `src/pages/SLAPolicies.tsx:70,74,78` · `src/components/network/VoipHealthScoreCard.tsx:84,130` · `src/pages/TranslationCenter.tsx:71,127` · `src/pages/LDAPSync.tsx:24` · `src/pages/QRProvisioning.tsx:114` · `src/components/dialer/phone/PhoneDialpad.tsx:31` · `src/components/queue/QueueGoalsTab.tsx:55` · `src/pages/NotFound.tsx:18` · `src/components/admin/extensions/StatCard.tsx:28` · `src/components/dialer/DialerControlPanel.tsx:79` · `src/components/gamification/BadgeCard.tsx:15` · `src/components/layout/NeonPageHeader.tsx:18` · `src/components/ranking/AgentPodium.tsx:47` · `src/pages/AIAssistant.tsx:17` · `src/pages/AlertHistory.tsx:54` · `src/pages/Alerts.tsx:24` · `src/pages/BlockedAccessLogs.tsx:32` · `src/pages/Cadences.tsx:228` · `src/pages/CallFlowDesigner.tsx:246` · `src/pages/CallHistory.tsx:74` · `src/pages/Calls.tsx:38` · `src/pages/Colaboradores.tsx:66` · `src/pages/Deals.tsx:89` · `src/pages/ExecutiveDashboard.tsx:70` · `src/pages/HoldAlertSettings.tsx:107` · `src/pages/HoldAlerts.tsx:98` · `src/pages/HoldMetrics.tsx:32` · `src/pages/HotDesking.tsx:61` · `src/pages/IPWhitelist.tsx:73` · `src/pages/NumberPorting.tsx:60` · `src/pages/Onboarding.tsx:95` · `src/pages/OutboundCompliance.tsx:271` · `src/pages/PhoneDialer.tsx:294` · `src/pages/QueueMetricsDashboard.tsx:40` · `src/pages/Recordings.tsx:49` · `src/pages/Renewals.tsx:92` · `src/pages/Reports.tsx:103` · `src/pages/SecurityMonitoring.tsx:58` · `src/pages/SecurityReport.tsx:115` · `src/pages/Settings.tsx:176` · `src/pages/SuccessPlans.tsx:74` · `src/pages/TollFreeNumbers.tsx:23` · `src/pages/TopicDetection.tsx:116` · `src/pages/Trackers.tsx:108` · `src/pages/VideoConference.tsx:131` · `src/pages/VirtualFax.tsx:57` · `src/pages/VoiceSecurity.tsx:39` · `src/pages/Voicemail.tsx:88` · `src/pages/admin/ClientErrors.tsx:64` · `src/pages/admin/ExtensionsAdmin.tsx:54` · `src/pages/admin/VoipTrunksAdmin.tsx:77` · `src/pages/admin/WebhookHealth.tsx:100` · `src/pages/call-analytics/AnalyticsHeader.tsx:14`

### 3.B Tabelas em 1366×768

Primeira linha = distância do topo da janela até o primeiro registro. São 36 tabelas: 34 em telas internas e 2 públicas (`/pricing` e `/vs/3cplus`). Nenhuma fixa o cabeçalho e nenhuma mostra 8 linhas sem rolar; 4 das internas tinham menos de 8 registros nos dados simulados.

| Rota | Linhas | 1ª linha (px) | Altura da linha | Visíveis | Rola de lado | Colunas numéricas à esquerda |
|---|---|---|---|---|---|---|
| `/network-diagnostics` | 12 | 6573 | 43 | 0 | não | 2 |
| `/network-diagnostics` | 12 | 5468 | 43 | 0 | não | 2 |
| `/network-diagnostics` | 8 | 4110 | 37 | 0 | não | 4 |
| `/admin/database-health` | 8 | 3718 | 73 | 0 | não | 0 |
| `/call-queues` | 12 | 2353 | 55 | 0 | não | 0 |
| `/admin/webhook-health` | 3 | 1929 | 28 | 0 | não | 0 |
| `/ranking` | 12 | 1837 | 65 | 0 | não | 4 |
| `/geo-blocking` | 6 | 1813 | 73 | 0 | não | 1 |
| `/blocked-access-logs` | 12 | 1626 | 87 | 0 | não | 1 |
| `/sla-violations` | 12 | 1418 | 69 | 0 | não | 0 |
| `/admin/database-health` | 12 | 1378 | 37 | 0 | não | 0 |
| `/admin/voice-quality` | 8 | 1347 | 53 | 0 | não | 0 |
| `/concurrency-conflicts` | 12 | 1304 | 39 | 0 | não | 0 |
| `/pricing` | 9 | 1105 | 44 | 0 | não | 0 |
| `/rate-limit` | 12 | 1101 | 73 | 0 | não | 2 |
| `/geo-blocking` | 6 | 991 | 73 | 0 | não | 0 |
| `/financial-impact` | 8 | 918 | 37 | 0 | não | 1 |
| `/admin/security-audit` | 12 | 855 | 69 | 0 | não | 1 |
| `/password-reset-approval` | 9 | 850 | 73 | 0 | sim | 0 |
| `/hold-alerts` | 12 | 706 | 93 | 0 | sim | 0 |
| `/audit-logs` | 12 | 585 | 71 | 2 | não | 0 |
| `/compliance` | 12 | 580 | 153 | 1 | sim | 0 |
| `/admin/extensions` | 12 | 576 | 169 | 1 | sim | 4 |
| `/admin/webhook-health` | 12 | 561 | 73 | 2 | não | 0 |
| `/vs/3cplus` | 37 | 549 | 33 | 5 | não | 0 |
| `/sla-violations` | 12 | 524 | 69 | 3 | não | 0 |
| `/admin/client-errors` | 12 | 501 | 113 | 2 | não | 0 |
| `/roles` | 12 | 487 | 73 | 3 | não | 0 |
| `/admin/voice-quality` | 12 | 479 | 55 | 5 | não | 4 |
| `/scorecards` | 12 | 471 | 69 | 4 | não | 0 |
| `/recordings` | 12 | 415 | 73 | 4 | não | 1 |
| `/permissions` | 16 | 413 | 53 | 4 | não | 0 |
| `/outbound-compliance` | 12 | 403 | 55 | 6 | não | 0 |
| `/ip-whitelist` | 12 | 399 | 73 | 5 | não | 1 |
| `/password-reset-approval` | 3 | 339 | 105 | 3 | não | 1 |
| `/colaboradores` | 12 | 258 | 133 | 4 | não | 0 |

### 3.C Estados dos componentes interativos

`n/a` = o estado não se aplica ao componente.

| Componente | Onde | hover | foco | pressionado | desabilitado | carregando | erro | Observação |
|---|---|---|---|---|---|---|---|---|
| Button (default, destructive, outline, secondary) | `src/components/ui/button.tsx:10` | ok | ok | ok | ok | ok | n/a | hover e active em :15-:18; foco e disabled em :10; loading em :79-:84, mas nenhuma tela usa a prop |
| Button (ghost, link) | `src/components/ui/button.tsx:19` | ok | ok | falta | ok | ok | n/a | hover em :19-:20; as duas variantes não têm classe active:, ao contrário das outras |
| Input | `src/components/ui/input.tsx:8` | ok | ok | n/a | ok | n/a | falta | hover e foco em :12; disabled em :8; nenhum estilo para aria-invalid; anel com 40% de opacidade |
| Textarea | `src/components/ui/textarea.tsx:11` | falta | ok | n/a | ok | n/a | falta | sem hover de borda e sem aria-invalid; foco e disabled em :11 |
| SelectTrigger | `src/components/ui/select.tsx:20` | falta | ok | falta | ok | n/a | falta | usa focus: em vez de focus-visible:, então o anel também aparece no clique; sem hover, sem aria-invalid |
| SelectItem | `src/components/ui/select.tsx:108` | ok | ok | n/a | ok | n/a | n/a | Radix move o foco com o mouse, então focus:bg-accent serve de hover e foco |
| Checkbox | `src/components/ui/checkbox.tsx:14` | falta | ok | falta | ok | n/a | falta | caixa de 16px sem hover e sem aria-invalid |
| RadioGroupItem | `src/components/ui/radio-group.tsx:23` | falta | ok | falta | ok | n/a | falta | círculo de 16px sem hover e sem aria-invalid |
| Switch | `src/components/ui/switch.tsx:12` | falta | ok | falta | ok | n/a | n/a | 24x44px; desligado usa bg-input (contraste 1,19 no claro e 1,24 no escuro contra o fundo) |
| Slider (thumb) | `src/components/ui/slider.tsx:18` | falta | ok | falta | ok | n/a | n/a | disabled: em elemento span não dispara; Radix marca data-disabled. Alvo de toque já tratado com max-md:h-11 em :12 |
| Toggle | `src/components/ui/toggle.tsx:9` | ok | ok | falta | ok | n/a | n/a | ligado indicado por data-[state=on] em :9 |
| ToggleGroupItem | `src/components/ui/toggle-group.tsx:34` | ok | ok | falta | ok | n/a | n/a | herda tudo de toggle.tsx:9 |
| TabsTrigger | `src/components/ui/tabs.tsx:30` | falta | ok | falta | ok | n/a | n/a | sem hover: aba inativa não reage ao mouse; selecionada em data-[state=active] |
| AccordionTrigger | `src/components/ui/accordion.tsx:25` | ok | falta | falta | falta | n/a | n/a | sem classe de foco própria: cai na regra global de foco, que está sem anel (src/index.css:341-345) |
| CollapsibleTrigger | `src/components/ui/collapsible.tsx:5` | falta | falta | falta | falta | n/a | n/a | reexporta o Radix sem estilo; os estados dependem de quem usa |
| DialogClose (X) | `src/components/ui/dialog.tsx:53` | ok | ok | falta | ok | n/a | n/a | focus: no lugar de focus-visible:; área clicável de 16px |
| SheetClose (X) | `src/components/ui/sheet.tsx:60` | ok | ok | falta | ok | n/a | n/a | igual ao Dialog; área clicável de 16px |
| AlertDialogAction | `src/components/ui/alert-dialog.tsx:76` | ok | ok | ok | ok | falta | n/a | usa buttonVariants() padrão; não aceita variant nem loading |
| AlertDialogCancel | `src/components/ui/alert-dialog.tsx:86` | ok | ok | ok | ok | n/a | n/a | usa a variante outline do Button |
| DropdownMenuItem | `src/components/ui/dropdown-menu.tsx:82` | ok | ok | n/a | ok | n/a | n/a | CheckboxItem em :98 e RadioItem em :121 iguais |
| DropdownMenuSubTrigger | `src/components/ui/dropdown-menu.tsx:28` | ok | ok | n/a | falta | n/a | n/a | sem data-[disabled], diferente do item comum |
| CommandInput | `src/components/ui/command.tsx:47` | n/a | falta | n/a | ok | falta | n/a | outline-none sem substituto; foco só percebido pelo cursor de texto |
| CommandItem | `src/components/ui/command.tsx:108` | ok | ok | n/a | ok | n/a | n/a | item atual em data-[selected=true] |
| Calendar (dia) | `src/components/ui/calendar.tsx:32` | falta | falta | falta | falta | n/a | n/a | as classes não chegam ao botão do dia na versão 9 da biblioteca; ver achado ui-calendario |
| Calendar (setas de mês) | `src/components/ui/calendar.tsx:21` | falta | falta | falta | falta | n/a | n/a | chave nav_button ignorada pela versão 9 |
| PopoverContent | `src/components/ui/popover.tsx:20` | n/a | falta | n/a | n/a | n/a | n/a | outline-none no conteúdo que recebe foco ao abrir sem campo focável |
| TooltipContent | `src/components/ui/tooltip.tsx:20` | n/a | n/a | n/a | n/a | n/a | n/a | só exibição; não usa Portal |
| SearchInput | `src/components/ui/search-input.tsx:92` | ok | ok | n/a | ok | ok | falta | herda do Input; loading em :111; sem aria-invalid |
| SearchInput (botão limpar) | `src/components/ui/search-input.tsx:117` | ok | ok | falta | ok | n/a | n/a | botão ghost de 28px |
| BreadcrumbNav (links) | `src/components/ui/breadcrumb-nav.tsx:97` | ok | falta | falta | n/a | n/a | n/a | sem classe de foco em :97, :121 e :164 |
| SkipLink | `src/components/ui/keyboard-navigation.tsx:233` | n/a | ok | n/a | n/a | n/a | n/a | visível no foco por src/index.css:349 |
| SidebarTrigger | `src/components/ui/sidebar.tsx:233` | ok | ok | falta | ok | n/a | n/a | herda ghost; 28px no desktop e 44px no celular |
| SidebarMenuButton | `src/components/ui/sidebar.tsx:419` | ok | ok | ok | ok | n/a | n/a | todos os estados em :419 |
| SidebarMenuSubButton | `src/components/ui/sidebar.tsx:603` | ok | ok | ok | ok | n/a | n/a | todos os estados em :603; sem uso em src/ |
| ToastAction | `src/components/ui/toast.tsx:55` | ok | ok | falta | ok | n/a | n/a | sem uso em src/ |
| ToastClose | `src/components/ui/toast.tsx:70` | ok | ok | falta | n/a | n/a | n/a | sem nome acessível; X invisível até passar o mouse |
| Card (interactive, neon-interactive) | `src/components/ui/card.tsx:14` | ok | falta | falta | n/a | n/a | n/a | cursor-pointer e hover em :14 e :25, sem foco nem active |
| Badge | `src/components/ui/badge.tsx:8` | ok | falta | n/a | n/a | n/a | n/a | usa focus: em div sem tabIndex, então nunca recebe foco; hover em selo que não é clicável |
| TableRow | `src/components/ui/table.tsx:42` | ok | n/a | n/a | n/a | n/a | n/a | hover em toda linha, inclusive nas que não são clicáveis |
| Progress | `src/components/ui/progress.tsx:12` | n/a | n/a | n/a | n/a | n/a | n/a | value não é repassado ao Root (leitor de tela não ouve o percentual) |
| EmptyState | `src/components/ui/empty-state.tsx:28` | n/a | n/a | n/a | n/a | n/a | ok | variante error em :30; ações usam Button |

### 3.D Duplicatas

Contagem refeita na conferência das etapas.

| Padrão | Versões | Onde (até 6) |
|---|---|---|
| Card de indicador (KPI) | 18 | `src/components/supervisor/panel/QueueMetricsGrid.tsx:40` `src/components/security-alerts/KpiStrip.tsx:17` `src/components/admin/extensions/StatCard.tsx:21` `src/components/admin/webhook-health/KpiCards.tsx:10` `src/components/executive/KPICards.tsx:131` `src/components/network/ExecutiveSummaryDialog.tsx:160` |
| Cabeçalho de página feito à mão (padrão: NeonPageHeader, 19 páginas) | 74 | `src/pages/SecurityReport.tsx:115` `src/pages/NetworkDiagnostics.tsx:162` `src/pages/Voicemail.tsx:88` `src/pages/admin/SloDashboard.tsx:70` `src/pages/admin/VoiceQuality.tsx:69` `src/pages/admin/ClientErrors.tsx:64` |
| Tabela crua <table> (padrão: ui/table; sem contar 2 em páginas públicas) | 10 | `src/components/admin/webhook-health/HealthHeatmap.tsx:29` `src/components/executive/RealtimeQualityDashboard.tsx:153` `src/components/financial/AgentFinancialLeaderboard.tsx:59` `src/components/network/AgentQualityRanking.tsx:117` `src/components/network/QualityAlertsCard.tsx:127` `src/pages/NetworkDiagnostics.tsx:298` |
| Busca feita à mão (padrão: ui/search-input, 5 páginas) | 26 | `src/components/admin/extensions/ExtensionsFilters.tsx:25` `src/components/observability/SecurityRlsTab.tsx:54` `src/components/compliance/DNCListManager.tsx:79` `src/components/recordings/TranscriptionDialog.tsx:109` `src/components/calls/live-transcription/TranscriptList.tsx:77` `src/components/hold-alerts/HoldAlertsFilters.tsx:96` |
| Aviso de vazio em texto solto (padrão: ui/empty-state, 33 arquivos) | 109 | `src/components/supervisor/panel/ActiveCallsList.tsx:19` `src/components/scheduling/AdherencePanel.tsx:29` `src/components/admin/extensions/ExtensionDetailsDrawer.tsx:163` `src/components/admin/extensions/BulkAssignTrunkDialog.tsx:115` `src/components/admin/webhook-health/EndpointList.tsx:14` `src/components/admin/voip/TrunkAssignmentsTab.tsx:88` |
| Carregamento com círculo em CSS (padrão: Skeleton) | 8 | `src/components/supervisor/panel/ActiveCallsList.tsx:16` `src/components/ranking/AgentRankingTable.tsx:36` `src/components/alerts/CallAlertsList.tsx:91` `src/components/alerts/ContactAlertsList.tsx:84` `src/components/dashboard/HoldTrendChart.tsx:166` `src/pages/PasswordResetApproval.tsx:125` |
| Cor/rótulo de status, gravidade, prioridade ou sentimento definido localmente | 44 | `src/components/security-alerts/severity.ts:9` `src/components/ai/AICallAnalysis.tsx:217` `src/components/ai/AICallAnalysis.tsx:225` `src/components/ai/live-call/types.tsx:33` `src/components/admin/extensions/ExtensionStatusBadge.tsx:14` `src/components/executive/VoipInfrastructureTab.tsx:18` |
| Pódio e ranking de agentes | 5 | `src/components/ranking/AgentPodium.tsx:18` `src/components/ranking/AgentRankingTable.tsx:27` `src/components/gamification/WeeklyRanking.tsx:60` `src/components/financial/AgentFinancialLeaderboard.tsx:59` `src/components/network/AgentQualityRanking.tsx:117` |
| Avisos (toast) em duas bibliotecas montadas | 2 | `src/App.tsx:1` `src/App.tsx:2` |
| Formatação de moeda local (padrão: formatCurrency em src/lib/utils.ts) | 4 | `src/pages/Deals.tsx:20` `src/pages/Renewals.tsx:13` `src/components/executive/ForecastCard.tsx:8` `src/components/executive/CustomerSuccessCard.tsx:16` |
| Lista de telas (nome e rota) escrita em quatro lugares | 4 | `src/components/layout/AppSidebar.tsx:17` `src/components/layout/CommandPalette.tsx:19` `src/components/ui/breadcrumb-nav.tsx:18` `src/lib/labels.ts:31` |

### 3.E Dois nomes para a mesma coisa

| Conceito | Usos |
|---|---|
| pessoa que atende | agente 142, colaborador 15, operador 4, atendente 0 |
| chamada telefônica | chamada 373, ligação 8, call 13 |
| ramal | ramal 53, extensão 0 |
| linha da operadora | trunk 39, tronco 16, linha VoIP / linha primária 13 |
| tela de resumo | dashboard 27, painel 24 |
| retorno agendado | callback 27, retorno 18 |
| cliente em espera | espera 113, hold 11 |
| conquista | badge 10, conquista 5 |
| desempenho | performance 25, desempenho 3 |
| análise | análise 40, insight 16, analytics 5 |
| conformidade | compliance 20, conformidade 4 |
| papel de acesso | role 31, papel 5, perfil 26, função 10 |
| negócio comercial | oportunidade 16, deal 7, negócio 3 |
| acompanhamento | follow-up 8, acompanhamento 0 |
| pontuação | score 25, pontuação 6, nota 11 |
| apagar | remover 61, excluir 54, apagar 2, deletar 0 |
| e-mail | email 29, e-mail 26 |
| redefinir senha | redefinir/redefinição 11, reset 4 |
| início de mensagem de erro (toast) | Erro ao/na 155, Falha ao/na 56, Não foi possível 52, Nao foi possivel 5 |
| nome do produto (arquivos internos + index.html) | CallCenter Pro 15, VoIP Panel 3, Hello Contact Center 1 |

### 3.F Variantes que ninguém usa

| Componente | Variantes declaradas | Sem uso |
|---|---|---|
| Button | 17 | 8: success, warning, info, gradient, subtle, subtle-destructive, subtle-success, subtle-warning |
| Button (prop size) | 7 | 3: xl, icon-sm, icon-lg |
| Input | 3 | 2: neon, glass |
| Card | 14 | 10: elevated, interactive, glass, bordered, ghost, stat, success, warning, destructive, info |
| Card (prop padding) | 4 | 3: none, compact, relaxed |
| Badge | 20 | 11: success, info, pending, subtle-info, outline-success, outline-warning, outline-destructive, outline-info, neon, glass, dot |
| Badge (prop size) | 3 | 2: sm, lg |
| Toggle | 2 | 2: default, outline |
| ToggleGroup | 2 | 1: outline |
| EmptyState | 7 | 2: success, card |
| EmptyState (prop size) | 3 | 1: lg |
| SheetContent | 4 | 3: top, bottom, left |

# 4. Espaços vazios e quebras

Leitura da imagem de cada tela em 375×812, 1366×768 e 1920×1080, mais o cenário extremo (nome de 80 caracteres, valor de 9 dígitos, centenas de itens). "Sem defeito" = nenhum dos três defeitos naquela largura.

| Medida | 375 px | 1366 px | 1920 px |
|---|---:|---:|---:|
| Telas que rolam de lado | 48 (51 com dado extremo) | 0 (2 com dado extremo) | 0 |
| Telas com algo fora do cartão | 28 | 2 | 2 |
| Telas com colunas desequilibradas | 3 | 25 | 25 |
| Telas com cartões de altura desigual | 0 | 7 | 6 |
| Telas com menos de 60% da altura usada | 1 | 5 (19 sem dado) | 8 (41 sem dado) |

| Rota | Vazio em 1366 | Vazio em 1920 | Quebra em 375 | Quebra em 1366 | Quebra em 1920 | Conteúdo extremo |
|---|---|---|---|---|---|---|
| `/` | ~1500px sob o telefone | ~1500px sob o telefone | nome cortado; Ligar atrás do menu inferior | botão de voz cobre estrela | botão de voz cobre estrela | linhas +365px cortadas |
| `/dashboard` | até 1260px ao lado das listas | até 1260px ao lado das listas | página estica até x=650 | filtro +78px cobre gráfico | sem defeito | listas muito altas |
| `/onboarding` | sem defeito | sem defeito | "Configurar" e "roteamento" saem dos cartões de passo | sem defeito | sem defeito | sem defeito |
| `/calls` | softphone centralizado, recuo de 32px | laterais do softphone | cabeçalho +245px cortado | cabeçalho +104px cortado; aviso sem borda | cabeçalho cortado | sem defeito |
| `/contacts` | ~52px reservados por cartão | ~52px reservados por cartão | Novo Contato em x=509 | sem defeito | sem defeito | alturas 176 a 426px |
| `/call-park` | cartão com vaga de 104px em 490px | cartões quase vazios | nomes de vaga cortados | cabeçalho em 2 linhas; nomes cortados | cabeçalho em 2 linhas | x=833 em 375 |
| `/blf` | margem extra de 24px | sem defeito | cartões até x=682 | 20 textos cortados; filtros em 2 linhas | 12 textos cortados | x=1690 em 375 |
| `/contacts/insights` | 2 gráficos vazios de 200px | 2 gráficos vazios de 200px | título espremido com Atualizar | sem defeito | sem defeito | sem defeito |
| `/history` | só ~4 chamadas na 1ª tela | lista presa em 500px | linhas até x=585 cortadas | sem defeito | sem defeito | x=666 em 375 |
| `/call-history` | ver /history | ver /history | ver /history | ver /history | ver /history | ver /history |
| `/analytics` | sem defeito | sobra lateral de 224px de cada lado (conteúdo limitado a 1216px) | sem defeito | sem defeito | sem defeito | nota "329218309.0/10" cabe, mas perde sentido |
| `/alerts` | lista fora da primeira tela | sobra lateral de 224px de cada lado (conteúdo limitado a 1216px) | controles do gráfico até x458; texto do alerta cortado | sem defeito | sem defeito | mesma quebra em 375 |
| `/alert-history` | lista fora da primeira tela | sobra lateral de 224px de cada lado (conteúdo limitado a 1216px) | mensagem 233px fora do card | sem defeito | sem defeito | mensagem 683px fora do card em 1366 e 1418px em 375 |
| `/ranking` | tabela em y1837, 0 linhas visíveis | sobra lateral de 224px de cada lado (conteúdo limitado a 1216px) | pódio 6px fora; conquistas sobrepostas | conquistas como texto | sem defeito | resumo estica até x1086 em 375 |
| `/ai` | sem defeito | cerca de 300 px abaixo, aceitável | abas até x=426 | sem defeito | sem defeito | sem defeito |
| `/reports` | gráfico de 400px passa da dobra | sobra lateral de 224px de cada lado (conteúdo limitado a 1216px) | abas até x484 | sem defeito | sem defeito | sem defeito |
| `/recordings` | 4 linhas visíveis | sobra lateral de 224px de cada lado (conteúdo limitado a 1216px) | botões de ouvir e baixar fora da tela (x891) | sem defeito | sem defeito | sem defeito |
| `/hold-metrics` | gráfico começa perto da dobra | sobra lateral de 224px de cada lado (conteúdo limitado a 1216px) | abas até x397; valores 18px fora do card | metade dos nomes some no eixo | metade dos nomes some no eixo | valores 47px fora do card em 375 |
| `/hold-alerts` | tabela em y706, 0 linhas visíveis | 5 linhas visíveis; sobra lateral de 224px de cada lado (conteúdo limitado a 1216px) | tabela até x1120, título em 3 linhas | coluna Ações fora da tela (x1376) | sem defeito | linha de 213px |
| `/hold-settings` | tela inteira vazia sem registro | sobra lateral de 224px de cada lado (conteúdo limitado a 1216px) | botão Salvar até x461 | sem defeito | sem defeito | valor 5999:59 fora do limite do controle |
| `/callbacks` | só 3 itens visíveis | metade inferior vazia | botão em x=435; abas sobrepostas; menu cortado | sem defeito | sem defeito | linha cortada em 375 |
| `/coaching` | card "Concluídas" vazio; vazio de recomendações alto | igual a 1366 | botão até x=392; campo espremido | sem defeito | sem defeito | página de 22.706 px |
| `/settings` | sem defeito | sem defeito | 7 abas sobrepostas e ilegíveis | sem defeito | sem defeito | sem defeito |
| `/notifications` | sem defeito | sem defeito | ação em x=444; abas em x=528 | sem defeito | sem defeito | x=536 em 375 |
| `/two-factor-auth` | botões de 780px para textos curtos | igual a 1366 | aba Dispositivos fora da tela (x442) | sem defeito | sem defeito | sem defeito |
| `/passkeys` | sem defeito | sem defeito | Adicionar Passkey fora da tela (x505) | sem defeito | sem defeito | nome da passkey em coluna estreita no celular |
| `/sessions` | coluna limitada a 896px com linhas de 114px | sobras laterais pela largura máxima | Encerrar Todas passa 36px do cartão | sem defeito | sem defeito | lista longa, 114px por linha |
| `/security` | coluna de recomendações usa 146px ao lado de 470px | mesma coluna vazia, mais larga | pontuação passa 64px do cartão e botão Atualizar sai da tela | sobra na coluna esquerda | sem defeito | mesmos pontos do normal |
| `/voicemail` | só ~3 recados na 1ª tela | margem extra de 24px | botões até x=422 | sem defeito | sem defeito | +114px em 375 |
| `/video-conference` | sem defeito | sem defeito | Nova Reunião até x=491; ações até x=569 | sem defeito | sem defeito | sem defeito |
| `/hot-desking` | sem defeito | sem defeito | sem defeito | sem defeito | sem defeito | botões desalinhados e metade do card vazia |
| `/virtual-fax` | sem defeito | sem defeito | selos até x=443 | sem defeito | sem defeito | selo OCR quebra em 2 linhas |
| `/multi-device-ring` | lista de aparelhos não carregou na captura; NÃO VERIFICADO com itens | NÃO VERIFICADO com itens | selo do cabeçalho em 3 linhas | sem defeito | sem defeito | NÃO VERIFICADO com itens |
| `/call-library` | caixa de resultado vazia antes da busca | igual a 1366 | busca só depois de 420 px de filtros | subtítulo colado nas abas | subtítulo colado nas abas | sem defeito |
| `/battle-cards` | sem defeito | sem defeito | subtítulo colado | subtítulo colado | subtítulo colado | página de 23.652 px (46.560 no celular) |
| `/external-recordings-import` | cerca de 350 px abaixo dos cards | cerca de 660 px abaixo dos cards | sem defeito | subtítulo colado nos cards | subtítulo colado nos cards | sem defeito |
| `/deals` | metade inferior vazia (dados fictícios sem etapa válida) | metade inferior vazia; margens laterais globais | botão principal 58px fora | colunas sobrepostas e última cortada | leve sobreposição das colunas | colunas sobrepostas; sem defeito novo |
| `/cadences` | sem defeito | sem defeito | cartões 145px fora | sem defeito | sem defeito | x=1389 no celular; nomes cortados sem dica; 14.612px de altura |
| `/trackers` | sem defeito | sem defeito | "Novo tracker" 103px fora | sem defeito | sem defeito | x=615 no celular; título em 7 linhas; 64.330px de altura |
| `/accounts` | sem defeito | sem defeito | controles da linha 253px fora | sem defeito | sem defeito | ARR sai do cartão em 1366 |
| `/colaboradores` | sem defeito | sem defeito | tabela rola para o lado; filtros de larguras diferentes | filtro cortado "Todos os..." | filtro cortado "Todos os..." | coluna de nome toma a tabela; 63.364px de altura |
| `/renewals` | 392 de 768px ocupados; resto vazio | mais da metade vazia | sem defeito | sem defeito | sem defeito | sem defeito visível (captura sem itens) |
| `/success-plans` | sem defeito | sem defeito | sem defeito | sem defeito | sem defeito | ícone encolhe e data quebra em duas linhas |
| `/scheduling` | sem defeito | sem defeito | abas até x=597 e semana até x=417 | Remover sobre o Editar do dia vizinho | Remover sobre o Editar do dia vizinho | igual ao normal |
| `/gamification` | sem defeito | sem defeito | aba sobre a vizinha; nome cortado | sem defeito | sem defeito | nome reduzido a uma letra no celular |
| `/skills` | tela vazia sem mensagem quando não há itens | tela vazia sem mensagem quando não há itens | sem defeito | sem defeito | sem defeito | ícone do selo encolhe |
| `/learning` | grupo com 4 itens deixa 2/3 da última fileira livres | grupo com 4 itens deixa parte da fileira livre | sem defeito | sem defeito | sem defeito | selo longo vira bolha |
| `/meeting-summaries` | painel direito com 222 px ao lado de 390 | cerca de 480 px vazios à direita | detalhe abre abaixo da lista | subtítulo colado nos cards | subtítulo colado nos cards | item 227 px além do card (343 no celular) |
| `/agent-assist` | cerca de 300 px sob a lista | cerca de 300 px sob a lista | rolagem dentro de rolagem | subtítulo colado nos cards | subtítulo colado nos cards | data quebra em 2 linhas no celular |
| `/voice-security` | sem defeito | sobra abaixo da lista, aceitável | abas até x=416 | sem defeito | sem defeito | sem defeito |
| `/translation-center` | sem defeito | sem defeito | abas até x=431 | rolagem dupla | rolagem dupla | sem defeito |
| `/inbox` | painel direito inteiro | painel direito inteiro | conversa abre abaixo da lista | lista 1235px em 548px; orientação fora da tela | lista passa da área | linha +392px cortada |
| `/knowledge` | sem defeito | sem defeito | sem defeito | sem defeito | sem defeito | tempo encosta no número de leituras no celular |
| `/routing-rules` | sem defeito | sem defeito | prioridade sobre Editar, lixeira e chave | sem defeito | sem defeito | mesma sobreposição do celular |
| `/sla-policies` | vão de cerca de 700px nas linhas de violação | vão ainda maior nas linhas de violação | Editar 50px fora; "Nova política" cortada | sem defeito | sem defeito | Editar até x=495 no celular |
| `/sla-violations` | sem defeito | sem defeito | tabela rola para o lado e esconde o atraso | sem defeito | sem defeito | sem defeito |
| `/queue-dashboard` | sem defeito | sobra lateral de 224px de cada lado (conteúdo limitado a 1216px) | avisos cobrem a parte de baixo; abas rolam (ok) | aviso cobre o card de espera | sem defeito | ícone de status some; linhas de 85 a 271px |
| `/call-queues` | só 2 filas inteiras na primeira tela | sobra lateral de 224px de cada lado (conteúdo limitado a 1216px) | cartões até x421; chave e Remover cortados | cartões vizinhos com 281 e 261px | sem defeito | nome cortado sem dica; cartão até x1006 em 375 |
| `/ring-groups` | tela em branco a partir de y338 no vazio | sobra lateral de 224px de cada lado (conteúdo limitado a 1216px) | nome do participante some | 18 textos cortados sem dica | 9 textos cortados | cartão até x1006 em 375 |
| `/executive` | meia linha vazia ao lado do gráfico de sentimento quando não há espera | sobra lateral de 224px de cada lado (conteúdo limitado a 1216px) | botão "Abrir" e textos até 34px fora | cards vizinhos com 373 e 397px | sem defeito | nota longa corta no card; página de 35.408px |
| `/queue-metrics-settings` | sem defeito | sobra lateral de 224px de cada lado (conteúdo limitado a 1216px) | botão Salvar até x407 | sem defeito | sem defeito | valor longo quebra e sai do card do intervalo |
| `/dialer` | 75% da faixa superior | 75% da faixa superior | cartões até x=577 | seletor "Selecione uma..." | seletor cortado | x=1762 em 375 |
| `/dialer/predictive` | margem extra de 24px | margem extra de 24px | botão até x=527 | sem defeito | sem defeito | botão até x=527 em 375 |
| `/admin/voice-quality` | sem defeito | sem defeito | colunas de número escondidas por rolagem lateral | 5 linhas visíveis | sem defeito | sem defeito |
| `/scorecards` | 4 linhas visíveis | sem defeito | tabela até x=584, ação escondida | sem defeito | sem defeito | linha de 213 px no celular |
| `/compliance` | ar nos cards de contagem | sem defeito | abas sobrepostas, botões fora da tela | ações da tabela cortadas à direita | linhas de 133px | linha de 493px |
| `/outbound-compliance` | sem defeito | sem defeito | cards até x=645, abas sobrepostas | sem defeito | sem defeito | selo e data em 2 linhas; colunas 603 contra 2277px |
| `/call-flow-designer` | cerca de 650 px abaixo do quadro | cerca de 650 px abaixo do quadro | editor abaixo da lista inteira | sem defeito | sem defeito | nomes em 6 linhas; página de 18.224 px no celular |
| `/topic-detection` | sem defeito | sem defeito | Resolver 55 px fora do card; abas até x=576 | sem defeito | sem defeito | sem defeito |
| `/qr-provisioning` | prévia com cerca de 490px vazios | prévia vazia | cabeçalho espremido, codec cortado | botão principal abaixo da dobra | sem defeito | sem defeito |
| `/audit-logs` | cartão inteiro só para filtros | sem defeito | 1ª linha em y1083 e tabela cortada | só 2 linhas visíveis (1ª em y585) | sem defeito | sem defeito |
| `/security-report` | lista RLS vazia deixa 400px em branco | sem defeito além da lista vazia | botão Exportar cortado (x402) e selo Implementado fora (x389) | sem defeito | sem defeito | cartões RLS com alturas diferentes |
| `/security-monitoring` | caixa de 500px vazia quando não há evento | mesma caixa vazia | Ao Vivo cortado (x392) e Atualizar fora da tela (x521) | números desalinhados entre cartões | sem defeito | texto do evento cortado em até 356px |
| `/ip-whitelist` | sem defeito | sem defeito | aba Acessos Bloqueados fora da tela (x575) | sem defeito | sem defeito | sem defeito |
| `/blocked-access-logs` | gráficos em branco quando não há bloqueio | igual a 1366 | botão de atualizar fora da tela (x437) e rótulos da pizza cortados | 0 linhas visíveis (1ª em y1626) | tabela só depois dos gráficos | sem defeito |
| `/roles` | 25% da fileira de cartões vazia | 25% da fileira de cartões vazia | cabeçalho espremido e texto da auditoria cortado | 3 linhas visíveis (1ª em y487) | sem defeito | 150 linhas sem paginação, 13568px |
| `/permissions` | um quarto da fileira de resumo vazio | um quarto da fileira de resumo vazio | matriz rola na horizontal | resumo com quarto vazio | sem defeito | sem defeito |
| `/rate-limit` | gráfico de 300px em branco sem dados | igual a 1366 | Limpar Antigos cortado (x384) e Atualizar fora da tela (x515) | 0 linhas visíveis (1ª em y1101) | 0 linhas visíveis | número grande encosta no ícone e eixo Y cortado |
| `/geo-blocking` | linhas de configuração com texto e botão separados por quase 960px | mais afastado ainda | seletor de modo cortado ("Whitelis...") | 0 linhas visíveis (lista em y991) | 1 linha visível | página de 9892px com 75 países |
| `/password-reset-approval` | bloco vazio com ícone de 48px | sem defeito | ações só rolando a tabela até x1064 | Aprovar e Rejeitar empilhados, linha de 105px | sem defeito | 30 linhas de 105px, página de 5217px |
| `/number-porting` | card vazio p-12 | card vazio p-12 | botão e selos fora da tela, ícone encolhido | sem defeito | sem defeito | sem defeito |
| `/toll-free-numbers` | card vazio p-12 | card vazio p-12 | texto 80-86px fora do card | sem defeito | sem defeito | valor quebra em 2 linhas; 224px fora no celular |
| `/ldap-sync` | sem defeito | sem defeito | Salvar e Sincronizar fora da tela, abas até x=423 | sem defeito | sem defeito | sem defeito |
| `/observability` | cards de vitais com "—" | meia linha vazia na aba Segurança | abas até x=876, botão fora da tela, selos fora dos quadros | sem defeito | sem defeito | sem defeito |
| `/network-diagnostics` | metade do mapa de insights vazia | metade do mapa de insights vazia | botões até x=607, título coberto por chave, colunas de 80px | sem defeito | sem defeito | sem defeito |
| `/concurrency-conflicts` | sem defeito | sem defeito | sem defeito | identificadores cortados sem dica | identificadores cortados sem dica | sem defeito |
| `/admin/voip-trunks` | sem defeito | sem defeito | ações por cima do ícone e dos selos, nome some | sem defeito | sem defeito | nomes cortados sem dica |
| `/admin/extensions` | ar nos indicadores | sem defeito | abas cortadas ao meio, margem dobrada | tabela rola de lado, 1 linha visível | tabela rola de lado, 2 linhas | linha de 549px, página de 43840px |
| `/admin/security-audit` | 500px em branco quando não há registro | 500px em branco quando não há registro | cabeçalho, filtros e tabela cortados | rolagem dentro da página | sem defeito | eixo do gráfico cortado |
| `/financial-impact` | ranking em y918, 0 linhas visíveis | 4 linhas visíveis; sobra lateral de 224px de cada lado (conteúdo limitado a 1216px) | tabela até x630, dinheiro escondido | sem defeito | sem defeito | valores se sobrepõem nos indicadores |
| `/shift-swap-suggestions` | sem defeito | sem defeito | histórico até x=653 | sem defeito | sem defeito | histórico até x=2094 em 1366 |
| `/admin/data-export` | sem defeito | sem defeito | campos deslocados para a direita | card colado na descrição | card colado na descrição | sem defeito |
| `/admin/database-health` | meio vazio nas linhas de bloat | meio vazio nas linhas de bloat | botões e índices fora do card, nome some | lista de execuções desalinhada em Crons | sem defeito | índices 612px fora do card a 1366 |
| `/admin/security-alerts` | card Timeline vazio com 12 alertas | card Timeline vazio com 12 alertas | Marcar todos fora da tela | lista com altura 0 | lista com altura 0 | lista com altura 0 |
| `/admin/webhook-health` | sem defeito | sem defeito | endereços e taxas fora do card | sem defeito | sem defeito | 150 linhas sem paginação, página de 20604px |
| `/admin/slo` | cartão inteiro para um selo | sem defeito | 56px de margem por lado | sem defeito | sem defeito | sem defeito |
| `/admin/client-errors` | sem defeito | sem defeito | "Proxima" 47px fora do cartão | linhas de 113px, só 2 visíveis | linhas altas, 6 visíveis | linha de 369px, nenhuma visível |
| `*` | fundo cinza de altura inteira | fundo cinza de altura inteira | rola sem conteúdo | rola 112px à toa | sem defeito | não se aplica |
| `/login` | sem defeito | coluna de texto estreita sobra dentro do painel de marca | sem defeito | "Registre-se" abaixo da dobra (866px) | sem defeito | não se aplica |
| `/register` | sem defeito | sem defeito | rola 26px | rola 50px | sem defeito | não se aplica |
| `/forgot-password` | sem defeito | sem defeito | aviso invisível | aviso invisível (contraste 1,1) | aviso invisível | não se aplica |
| `/reset-password` | sem defeito | sem defeito | sem defeito | sem defeito | sem defeito | não se aplica |
| `/verify-email` | sem defeito | sem defeito | sem defeito | sem defeito | sem defeito | não se aplica |
| `/unauthorized` | sem defeito | sem defeito | sem defeito | sem defeito | sem defeito | não se aplica |
| `/landing` | 176px antes do rodapé | 176px antes do rodapé | página de 8287px | "Agendar demo" não leva a lugar nenhum | "Agendar demo" não leva a lugar nenhum | não se aplica |
| `/pricing` | ~150px no Starter e 176px antes do rodapé | 176px antes do rodapé | sem defeito | botões abaixo da dobra | tabela esticada | não se aplica |
| `/vs/3cplus` | colunas distantes | colunas mais distantes | coluna do concorrente cortada (53px) | 5 linhas visíveis | sem defeito | não se aplica |
| `/status` | 176px antes do rodapé | 176px antes do rodapé | ~31 dias cortados, inclusive hoje | sem defeito | sem defeito | sem defeito |
| `/marketplace` | vão do nono cartão | vão do nono cartão | ~160px antes do rodapé | sem defeito | sem defeito | não se aplica |
| `/chat-widget` | conversa esticada na largura toda | conversa esticada na largura toda | subtítulo cortado | sem defeito | sem defeito | não verificado |

## 4.1 O que o medidor registrou, rota a rota

Contagem automática no navegador com dados simulados. "Sobrepostos" inclui falso positivo de camada intencional; por isso o plano só usa o que foi confirmado na imagem ou no código.

| Rota | 375 | 1366 | 1920 |
|---|---|---|---|
| `/` | 1 sobrepostos | 2 sobrepostos | nada medido |
| `/dashboard` | rola de lado, 10 sobrepostos | 2 fora do card, 10 sobrepostos | 10 sobrepostos |
| `/calls` | 2 fora do card | 1 fora do card, 2 sobrepostos | 1 fora do card |
| `/contacts` | rola de lado | nada medido | nada medido |
| `/blf` | rola de lado | nada medido | nada medido |
| `/alerts` | rola de lado, 15 fora do card | nada medido | nada medido |
| `/alert-history` | 12 fora do card | nada medido | nada medido |
| `/ranking` | 8 fora do card | nada medido | 3 fora do card |
| `/ai` | rola de lado | nada medido | nada medido |
| `/reports` | rola de lado | nada medido | nada medido |
| `/hold-metrics` | rola de lado, 6 fora do card | nada medido | nada medido |
| `/hold-settings` | rola de lado | nada medido | nada medido |
| `/callbacks` | rola de lado, 1 fora do card | nada medido | nada medido |
| `/coaching` | rola de lado | nada medido | nada medido |
| `/notifications` | rola de lado | nada medido | nada medido |
| `/two-factor-auth` | rola de lado | nada medido | nada medido |
| `/passkeys` | rola de lado, 13 fora do card | nada medido | nada medido |
| `/sessions` | 1 fora do card | nada medido | nada medido |
| `/security` | rola de lado, 9 fora do card, 5 sobrepostos | 1 sobrepostos | 2 sobrepostos |
| `/voicemail` | rola de lado, 15 fora do card | nada medido | nada medido |
| `/video-conference` | rola de lado, 15 fora do card | nada medido | nada medido |
| `/virtual-fax` | rola de lado | nada medido | nada medido |
| `/deals` | rola de lado | nada medido | nada medido |
| `/cadences` | rola de lado | nada medido | nada medido |
| `/trackers` | rola de lado | nada medido | nada medido |
| `/accounts` | rola de lado, 15 fora do card | nada medido | nada medido |
| `/scheduling` | rola de lado | nada medido | nada medido |
| `/meeting-summaries` | 4 sobrepostos | nada medido | nada medido |
| `/agent-assist` | 10 sobrepostos | nada medido | nada medido |
| `/voice-security` | rola de lado | nada medido | nada medido |
| `/translation-center` | rola de lado | nada medido | nada medido |
| `/sla-policies` | rola de lado, 11 fora do card | nada medido | nada medido |
| `/call-queues` | rola de lado | nada medido | nada medido |
| `/executive` | 4 fora do card | nada medido | nada medido |
| `/queue-metrics-settings` | rola de lado | nada medido | nada medido |
| `/dialer` | rola de lado, 15 fora do card | nada medido | nada medido |
| `/dialer/predictive` | rola de lado | nada medido | nada medido |
| `/compliance` | rola de lado, 3 fora do card | nada medido | nada medido |
| `/outbound-compliance` | rola de lado | nada medido | nada medido |
| `/topic-detection` | rola de lado, 15 fora do card | nada medido | nada medido |
| `/audit-logs` | 12 fora do card | nada medido | nada medido |
| `/security-report` | rola de lado, 1 sobrepostos | nada medido | nada medido |
| `/security-monitoring` | rola de lado, 6 fora do card | nada medido | nada medido |
| `/ip-whitelist` | rola de lado, 1 fora do card | nada medido | nada medido |
| `/blocked-access-logs` | rola de lado | nada medido | nada medido |
| `/roles` | nada medido | 2 sobrepostos | 2 sobrepostos |
| `/rate-limit` | rola de lado | nada medido | nada medido |
| `/number-porting` | rola de lado | nada medido | nada medido |
| `/toll-free-numbers` | rola de lado, 15 fora do card | nada medido | nada medido |
| `/ldap-sync` | rola de lado | nada medido | nada medido |
| `/observability` | rola de lado | nada medido | nada medido |
| `/network-diagnostics` | rola de lado, 1 fora do card | nada medido | nada medido |
| `/admin/voip-trunks` | rola de lado, 5 fora do card | nada medido | nada medido |
| `/admin/security-audit` | rola de lado, 4 fora do card | nada medido | nada medido |
| `/shift-swap-suggestions` | rola de lado | nada medido | nada medido |
| `/admin/database-health` | rola de lado, 15 fora do card | nada medido | nada medido |
| `/admin/security-alerts` | rola de lado | nada medido | nada medido |
| `/admin/webhook-health` | rola de lado, 15 fora do card | nada medido | nada medido |
| `/admin/client-errors` | 1 fora do card | nada medido | nada medido |
| `/vs/3cplus` | 15 fora do card | nada medido | nada medido |

As outras 50 rotas não tiveram nenhum registro nas três larguras.

# 5. Percurso por tela

Nota de 0 a 10 dada na leitura da imagem e do código, com o mesmo critério para todas. Título em px a 1366; razão = título ÷ corpo de 14 px.

| Rota | Peso | Nota | Título | Razão | O que salta primeiro | O que deveria saltar | Carregando / vazio / erro / sucesso | Navegação |
|---|---|---|---|---|---|---|---|---|
| `/inbox` | 3 | 3 | 30 | 2,1 | painel direito preto | conversa que espera resposta | ok / ruim / falta / ok | conversa e filtros fora do endereço; título difere do menu |
| `/dashboard` | 3 | 4 | 30 | 2,1 | cartões piscando | indicadores do dia e filas em atenção | ok / ruim / ruim / ok | chamadas ativas aparecem em dois blocos |
| `/calls` | 3 | 4 | 30 | 2,1 | aviso vermelho de linha | campo do número e botão Ligar | ok / falta / ruim / ok | botões levam a /admin/voip-trunks por caminhos de nomes diferentes |
| `/contacts` | 3 | 4 | 24 | 1,7 | grade de cartões | busca e nomes | ruim / ok / falta / ok | aba, filtros e página fora do endereço |
| `/alerts` | 3 | 4 | 30 | 2,1 | o gráfico de tendência de 300px | a lista de alertas a tratar | ok / ok / falta / ruim | aba e filtros não vão para o endereço; filtro de tipo atravessa abas |
| `/callbacks` | 3 | 4 | 24 | 1,7 | título repetido | próximo retorno e atrasados | ruim / ok / falta / ok | aba fora do endereço |
| `/` | 3 | 5 | 30 | 2,1 | moldura do telefone | campo do número e botão Ligar | ok / ruim / ruim / ok | menu inferior chama a tela de "Dashboard" |
| `/history` | 3 | 5 | 30 | 2,1 | título e três números | lista de chamadas | ok / ok / ruim / ok | filtros fora do endereço; trilha "History"; /call-history é apelido (confirmado em src/routes/protectedRoutes.tsx:120) |
| `/recordings` | 3 | 5 | 30 | 2,1 | as lixeiras vermelhas e o contador grande | a lista e o botão de ouvir | ok / ok / falta / ok | busca já vai para o endereço |
| `/queue-dashboard` | 3 | 5 | 30 | 2,1 | o quadro de metas de 400px | chamadas em espera, tempo de espera e metas em alerta | falta / ok / ok / ok | aba não vai para o endereço; três nomes para a tela (Métricas Fila, Dashboard de Métricas, Queue dashboard) |
| `/login` | 3 | 5 | 36 | 2,6 | painel de marca e botão Entrar | campo de email e Entrar | ok / não se aplica / ruim / ok | volta para a tela de origem após entrar |
| `/call-history` | 3 | 7 | sem h1 | — | igual a /history | igual a /history | ver /history / ver /history / ver /history / ver /history | redireciona para /history mantendo a busca (protectedRoutes.tsx:120); avaliado no grupo de /history |
| `/admin/security-alerts` | 2 | 2 | 24 | 1,7 | 4 indicadores | lista de alertas | ok / ok / falta / ok | origem e busca na URL |
| `/scheduling` | 2 | 3 | 30 | 2,1 | "Remover" vermelho espalhado | quem trabalha em cada dia | ruim / falta / falta / ok | aba não vai ao endereço; remove sem confirmar |
| `/executive` | 2 | 3 | 30 | 2,1 | 12 números de 30px com o mesmo peso e cards com brilho neon | 4 indicadores do período e a tendência | ruim / ruim / ok / ok | período não vai para o endereço e não vale para todos os blocos |
| `/dialer/predictive` | 2 | 3 | 24 | 1,7 | "undefined" e "NaN" em 24px | ritmo atual e abandono | falta / ruim / falta / ok | campanha fora do endereço; trilha "Predictive" |
| `/admin/extensions` | 2 | 3 | 30 | 2,1 | 4 indicadores com brilho | tabela de ramais | ok / ok / falta / ok | aba na URL; filtros não |
| `/coaching` | 2 | 4 | sem h1 | — | card do Copilot e botões Concluir em ciano | recomendações e atribuições pendentes do agente | ok / ok / ruim / falta | sem h1; filtro fora da URL |
| `/voicemail` | 2 | 4 | 30 | 2,1 | título de 30px e três números | recados novos e urgentes | ruim / ok / falta / ok | busca no endereço; filtro não; trilha "Voicemail" |
| `/deals` | 2 | 4 | 30 | 2,1 | três cartões de valor | o quadro de etapas | ruim / falta / falta / ok | trilha "Deals", menu "Negócios", título "Oportunidades"; sem filtro |
| `/accounts` | 2 | 4 | 30 | 2,1 | lista de sinais de risco | a Carteira de contas | ruim / ruim / falta / ok | trilha em inglês; filtro não vai ao endereço; título difere do menu |
| `/dialer` | 2 | 4 | sem h1 | — | quadro Campanha Ativa isolado | campanhas ativas | ok / ok / falta / ok | sem volta para a lista; dois itens de menu com o mesmo nome |
| `/scorecards` | 2 | 4 | 24 | 1,7 | bloco de gerar avaliação | tabela de avaliações | ruim / ruim / ruim / ok | sem filtros na URL |
| `/audit-logs` | 2 | 4 | 24 | 1,7 | 4 cartões e um cartão de filtros | registros mais recentes | ruim: texto na tabela / ok / falta: diz Nenhum log encontrado / ok | filtros não ficam na URL |
| `/roles` | 2 | 4 | 24 | 1,7 | selos Ativa em cor cheia e botão Adicionar Role | lista de pessoas e seus papéis | ruim: só giro / ok / falta: aviso passageiro e lista vazia / ok | busca fora da URL; termos diferentes entre migalha e tela |
| `/permissions` | 2 | 4 | 24 | 1,7 | selos coloridos dos papéis | a matriz de permissões | ok / falta: tabela sem linhas e NaN% / falta: igual ao vazio / ok | Salvar só no topo de página com 1828px |
| `/admin/voip-trunks` | 2 | 4 | 30 | 2,1 | botão Nova Linha | linhas com problema | ok / ok / falta / ok | aba não vai para a URL |
| `/call-park` | 2 | 5 | 24 | 1,7 | botão Nova órbita em segunda linha | vagas ocupadas perto do limite | ok / ruim / ruim / ok | trilha "Call park" |
| `/blf` | 2 | 5 | 24 | 1,7 | resumo de estados | ramais chamando e em espera | ok / ruim / ruim / ok | filtro fora do endereço; trilha "Blf" |
| `/ai` | 2 | 5 | 30 | 2,1 | três cards promocionais | campo para analisar uma chamada | ok / ok / ok / ok | aba fora da URL; abre na demonstração |
| `/reports` | 2 | 5 | 30 | 2,1 | o gráfico de volume | os indicadores do período e o gráfico | ok / falta / falta / ruim | aba e período não vão para o endereço |
| `/notifications` | 2 | 5 | 24 | 1,7 | lista e contador vermelho | não lidas críticas | ruim / ruim / falta / ok | aba e filtros fora do endereço |
| `/battle-cards` | 2 | 5 | 30 | 2,1 | título e botão Novo | concorrente e argumentos do cartão | falta / ok / ruim / ok | busca fora da URL |
| `/cadences` | 2 | 5 | 30 | 2,1 | grade de botões de ícone | nome da cadência e andamento | ruim / ok / falta / ok | trilha em inglês |
| `/renewals` | 2 | 5 | 30 | 2,1 | valores zerados | renovações que vencem primeiro | ruim / ruim / falta / ok | trilha em inglês |
| `/agent-assist` | 2 | 5 | 30 | 2,1 | números de 30px, inclusive zero em vermelho | sinais recentes e taxa de aceitação | ok / ok / ruim / falta | sem filtros |
| `/call-queues` | 2 | 5 | 24 | 1,7 | os 12 botões vermelhos "Remover" | estado e espera de cada fila | ok / ruim / ruim / ok | busca não vai para o endereço; trilha mostra "Call queues" |
| `/password-reset-approval` | 2 | 5 | 24 | 1,7 | pares de botões preenchidos empilhados | quem pediu e há quanto tempo | ruim: giro sem título / ruim: não diz de onde vêm os pedidos / falta: giro na captura e sem aviso no código / ok | migalha em inglês; ação por linha |
| `/analytics` | 2 | 6 | 30 | 2,1 | os 4 indicadores | os 4 indicadores e o gráfico do período | ruim / ruim / falta / ok | período não vai para o endereço; seletor sem nome |
| `/settings` | 2 | 6 | 30 | 2,1 | título e a fileira de 7 abas | aba aberta e o botão Salvar | ok / ok / NÃO VERIFICADO: a captura de erro mostra a mesma tela de perfil / ok | aba não fica na URL; migalha correta |
| `/knowledge` | 2 | 6 | 30 | 2,1 | título de 24px dos artigos | busca e artigos | ok / ruim / falta / ok | trilha e título em inglês; filtros não vão ao endereço |
| `/sla-violations` | 2 | 6 | 30 | 2,1 | quatro números de 30px | quem está em atraso agora | ok / ok / ruim / ok | filtros não vão ao endereço; link das políticas no rodapé |
| `/compliance` | 1 | 3 | 24 | 1,7 | 3 cards de contagem | a lista de números bloqueados | ruim / ruim / falta / ok | aba não vai para a URL |
| `/blocked-access-logs` | 1 | 3 | 30 | 2,1 | três gráficos de 250 a 300px | lista dos bloqueios mais recentes | ok / ruim: eixos vazios e pizza em branco / falta: mostra 0/0/0 / ok | filtros não ficam na URL; migalha e título com nomes diferentes |
| `/network-diagnostics` | 1 | 3 | 30 | 2,1 | placar 78 de 48px | estado atual da rede | ok / ruim / ruim / ok | âncoras internas; período não vai para a URL |
| `/admin/security-audit` | 1 | 3 | 24 | 1,7 | botão Rodar auditoria RLS | registros recentes | falta / falta / falta / ok | aba e filtros não vão para a URL |
| `/admin/database-health` | 1 | 3 | 24 | 1,7 | 12 selos vermelhos de bloat | agendamentos falhando e índices ociosos | ok / ok / ruim / ok | filtro de índice não vai para a URL |
| `/admin/client-errors` | 1 | 3 | 30 | 2,1 | três cartões de número | a lista de erros em aberto | ok / ruim / ruim / ok | filtro e página fora do endereço; caminho em inglês |
| `*` | 1 | 3 | 36 | 2,6 | "404" de 36px | o que aconteceu e o botão para sair | não se aplica / não se aplica / ruim / não se aplica | saída recarrega o sistema |
| `/alert-history` | 1 | 4 | 30 | 2,1 | o botão "Atualizar" e os ícones de 32px | a lista filtrada | ok / ruim / falta / ok | filtros não vão para o endereço; trilha mostra "Alert history" |
| `/ranking` | 1 | 4 | 30 | 2,1 | o gráfico com 8 linhas coloridas | o ranking completo | ok / ok / ruim / ok | período e ordem não vão para o endereço; título "Gamificação & Ranking" e aba "Ranking de Agentes" |
| `/hold-metrics` | 1 | 4 | 30 | 2,1 | os cards verde e amarelo de melhor e pior agente | tempo médio e quem precisa de atenção | ruim / ruim / falta / ok | período e aba não vão para o endereço |
| `/hold-alerts` | 1 | 4 | 30 | 2,1 | os 4 cards e o card de filtros | os alertas não lidos | ruim / ruim / falta / ruim | filtros não vão para o endereço |
| `/sessions` | 1 | 4 | 24 | 1,7 | botão vermelho Encerrar Todas | sessão atual e sessões estranhas | ok / ok / falta: diz que não há outras sessões / ok | migalha em inglês (Sessions) |
| `/security` | 1 | 4 | 30 | 2,1 | anel de 128px da pontuação | pontuação junto das recomendações do que corrigir | ruim: só um giro no centro / ok / ruim: 3 dos 4 cartões mostram 0/Inativo / ok | 3 atalhos levam para a própria tela |
| `/video-conference` | 1 | 4 | 30 | 2,1 | Entrar piscando e números | reunião ativa e botão Entrar | falta / ruim / ruim / ok | sem filtro por situação |
| `/virtual-fax` | 1 | 4 | 30 | 2,1 | selo "Enviado" em ciano e botão Enviar Fax | situação real de cada fax | falta / ruim / ruim / ruim | sem filtro por situação |
| `/trackers` | 1 | 4 | 30 | 2,1 | citações repetidas dos acertos | rastreador e total de acertos | ruim / ruim / falta / ok | período não vai ao endereço |
| `/skills` | 1 | 4 | 30 | 2,1 | botão ciano solto | lista de habilidades | falta / falta / falta / ok | aba não vai ao endereço |
| `/routing-rules` | 1 | 4 | 30 | 2,1 | nome da regra em 24px | ordem de prioridade e se está ativa | falta / ruim / falta / ok | trilha em inglês; exclui sem confirmar |
| `/sla-policies` | 1 | 4 | 30 | 2,1 | caixa de violações com título de 30px | as políticas e seus prazos | falta / ruim / falta / ok | trilha em inglês; lista repete /sla-violations |
| `/admin/voice-quality` | 1 | 4 | 24 | 1,7 | explicação técnica e cartões | agentes com voz crítica | falta / ok / ruim / ok | caminho no topo mostra "Voice quality" |
| `/outbound-compliance` | 1 | 4 | 24 | 1,7 | formulário de registro | histórico de consentimentos | ruim / ruim / falta / ok | aba não vai para a URL |
| `/call-flow-designer` | 1 | 4 | 30 | 2,1 | botão Novo Fluxo e quadro vazio | fluxo ativo aberto no editor | ruim / ruim / ruim / ok | fluxo aberto fora da URL |
| `/topic-detection` | 1 | 4 | 30 | 2,1 | bloco vermelho de alertas | alertas críticos e temas em alta | falta / ok / ruim / falta | aba e filtro fora da URL; 8 alertas mas mostra 5 |
| `/security-report` | 1 | 4 | 30 | 2,1 | 4 cartões de número e blocos de texto fixo | cobertura RLS medida e as tabelas sem proteção | falta / falta / falta / ok | uma ação primária (exportar); migalha correta |
| `/rate-limit` | 1 | 4 | 24 | 1,7 | botão Atualizar e gráfico de 300px | alertas ativos e IPs bloqueados | ok / falta: tabela só com cabeçalho / falta: zeros iguais ao vazio / ok | aba fora da URL; migalha em inglês |
| `/geo-blocking` | 1 | 4 | 24 | 1,7 | cartão alto de configurações | se o bloqueio está ligado e quais países estão na lista | ok / ok / falta: giro sem fim na captura / ok | migalha correta; uma ação primária por bloco |
| `/number-porting` | 1 | 4 | 30 | 2,1 | título de 30px | pedidos em andamento | falta / ruim / falta / ok | sem abas nem filtros |
| `/toll-free-numbers` | 1 | 4 | 30 | 2,1 | título de 30px | lista de números e custo | falta / ok / falta / ok | sem abas nem filtros |
| `/observability` | 1 | 4 | 24 | 1,7 | quadros de integridade | estado geral do sistema | ok / ruim / ruim / ok | aba não vai para a URL |
| `/admin/webhook-health` | 1 | 4 | 30 | 2,1 | botão Novo segredo | destinos com falha | ruim / ok / falta / ok | destino e ordenação na URL |
| `/landing` | 1 | 4 | 60 | 4,3 | título de 60px | título e um botão que funcione | não se aplica / não se aplica / não se aplica / não se aplica | âncoras do menu não rolam; página atual sem marca |
| `/vs/3cplus` | 1 | 4 | 48 | 3,4 | título de 48px | a tabela de comparação | não se aplica / não se aplica / não se aplica / não se aplica | botão aponta para âncora que não rola |
| `/status` | 1 | 4 | 36 | 2,6 | título | selo com a situação geral | falta / ruim / ruim / ok | sem defeito além do menu sem marca |
| `/contacts/insights` | 1 | 5 | 24 | 1,7 | quatro números | contatos em atenção | ok / ruim / ruim / ok | trilha com último trecho sem rótulo |
| `/hold-settings` | 1 | 5 | 30 | 2,1 | o título de 30px com ícone de 32px | os limites atuais e o botão de salvar | ruim / ruim / ruim / ok | trilha mostra "Hold settings"; sem aviso de alteração não salva |
| `/two-factor-auth` | 1 | 5 | 24 | 1,7 | dois botões cheios de ponta a ponta | estado atual e um único caminho recomendado | ok / ok / falta: mostra Inativo / ruim: códigos de reserva ficam em outra aba | aba não fica na URL; migalha correta |
| `/passkeys` | 1 | 5 | 24 | 1,7 | o mesmo título duas vezes | lista de passkeys e o botão Adicionar | ok / ok / falta: mostra Nenhuma passkey / ok | uma ação primária; migalha correta |
| `/hot-desking` | 1 | 5 | 30 | 2,1 | nove botões Check-in em ciano | estações disponíveis | falta / ruim / ruim / ok | sem busca nem filtro |
| `/call-library` | 1 | 5 | 30 | 2,1 | coluna de filtros e dois botões desativados | campo de busca | ok / ruim / ok / ok | abas, filtros e página fora da URL |
| `/gamification` | 1 | 5 | 30 | 2,1 | três títulos seguidos | primeiros do ranking | ruim / ruim / ruim / ok | trilha em inglês; aba não vai ao endereço |
| `/learning` | 1 | 5 | 30 | 2,1 | doze botões cianos | módulos pendentes | ruim / ruim / falta / ok | módulo não abre conteúdo |
| `/meeting-summaries` | 1 | 5 | 30 | 2,1 | três números grandes | lista de resumos e o resumo aberto | ok / ok / ruim / ok | busca na URL; filtro e seleção fora |
| `/voice-security` | 1 | 5 | 30 | 2,1 | títulos internos do mesmo tamanho do título da página | situação da voz cadastrada e sinais de fraude | ok / ruim / ruim / ok | aba fora da URL |
| `/translation-center` | 1 | 5 | 30 | 2,1 | ícones de 32px dos indicadores | número de traduções e lista recente | ok / ruim / ruim / ok | aba fora da URL |
| `/ring-groups` | 1 | 5 | 24 | 1,7 | os botões vermelhos "Excluir" | nome do grupo, ramal e quem toca | ok / ruim / ruim / ok | busca não vai para o endereço; trilha mostra "Ring groups" |
| `/qr-provisioning` | 1 | 5 | 48 | 3,4 | título de 48px | formulário e botão Gerar | ok / ok / ok / ok | aba não vai para a URL |
| `/security-monitoring` | 1 | 5 | 30 | 2,1 | 6 cartões de número | alertas críticos abertos | ruim: texto solto na aba de logins / ruim: sem dizer o que fazer / ruim: aba de logins mostra vazio na falha / ok | aba não fica na URL |
| `/ip-whitelist` | 1 | 5 | 30 | 2,1 | abas e a lista global de IPs | lista de IPs liberados | falta: lista pisca como vazia / ok / ok: aviso honesto, porém sem tentar de novo / ok | aba não fica na URL; migalha correta |
| `/ldap-sync` | 1 | 5 | 48 | 3,4 | título de 48px | situação da última sincronização | ok / ok / ruim / ok | aba não vai para a URL |
| `/concurrency-conflicts` | 1 | 5 | 30 | 2,1 | título em Orbitron | conflitos recentes | ok / ok / ruim / ok | filtros não vão para a URL |
| `/financial-impact` | 1 | 5 | 30 | 2,1 | o gráfico de 360px | lucro, receita e quem dá resultado | ok / ruim / falta / ok | período não vai para o endereço; trilha mostra "Financial impact" |
| `/shift-swap-suggestions` | 1 | 5 | 30 | 2,1 | vários botões Aprovar cianos | a troca sugerida e o motivo | ok / ruim / falta / ok | trilha em inglês |
| `/admin/slo` | 1 | 5 | 24 | 1,7 | título e "Status geral" de 24px | o indicador fora da meta | ruim / não se aplica / ruim / ruim | caminho no topo mostra "Slo" |
| `/forgot-password` | 1 | 5 | 24 | 1,7 | título | campo de email | ok / não se aplica / ruim / ok | link de voltar ao login presente |
| `/verify-email` | 1 | 5 | 24 | 1,7 | botão "Criar Nova Conta" | ir para o login ou reenviar | ok / não se aplica / ruim / não verificado | ação principal leva ao lugar errado |
| `/pricing` | 1 | 5 | 48 | 3,4 | título de 48px | preço e botão de cada plano | não se aplica / não se aplica / não se aplica / não se aplica | botões apontam para âncora que não rola |
| `/marketplace` | 1 | 5 | 36 | 2,6 | título | integrações disponíveis hoje | não se aplica / não se aplica / não se aplica / não se aplica | categorias não filtram; botão aponta para âncora que não rola |
| `/multi-device-ring` | 1 | 6 | 24 | 1,7 | botão Adicionar e aviso amarelo | aparelhos que tocam | ok / ok / ruim / ok | tela única |
| `/external-recordings-import` | 1 | 6 | 30 | 2,1 | dois botões ciano largos | situação da ligação com o Teams | ok / ok / ok / ok | tela única |
| `/colaboradores` | 1 | 6 | 30 | 2,1 | tabela de pessoas | tabela de pessoas | ruim / ruim / ruim / ok | filtros não vão ao endereço |
| `/queue-metrics-settings` | 1 | 6 | 24 | 1,7 | o botão "Salvar Alterações" | os limites e se o alerta está ligado | ruim / ok / ruim / ok | trilha mostra "Queue metrics settings"; sem aviso de alteração não salva |
| `/admin/data-export` | 1 | 6 | 30 | 2,1 | título e formulário | formulário de exportação | ok / ok / falta / ok | sem abas nem filtros |
| `/register` | 1 | 6 | 24 | 1,7 | logo de 64px | primeiro campo | ok / não se aplica / ruim / ok | link para o login presente |
| `/reset-password` | 1 | 6 | sem h1 | — | cadeado de 48px | o motivo e o botão de novo link | ok / não se aplica / ruim / não verificado | sem volta para o login |
| `/unauthorized` | 1 | 6 | 30 | 2,1 | "Acesso negado" | o que fazer agora | não se aplica / não se aplica / ruim / não se aplica | oferece voltar ao início |
| `/chat-widget` | 1 | 6 | sem h1 | — | cabeçalho da conversa | campo de mensagem | não verificado / ok / não verificado / não verificado | não se aplica (janela única) |
| `/onboarding` | 1 | 7 | 30 | 2,1 | os 4 passos e o cartão do passo atual | o passo atual e o botão principal | ok / ok / NÃO VERIFICADO: a tela não mostra aviso de falha / ok | uma ação primária por passo; correta |
| `/success-plans` | 1 | 7 | 30 | 2,1 | barra de progresso grossa | nome do plano e próximo marco | ruim / ruim / ruim / ok | trilha em inglês; exclusão confirma citando o plano |

## 5.1 Achados por tela e por componente

589 achados brutos, com repetição entre as fontes. 378 foram fundidos nas 150 etapas; 211 ficaram fora delas: backlog, propostas ou já cobertos por etapa vizinha. **NV** = não verificado visualmente (só código).

### Percurso das tarefas

- `T01` Filtrar a barra inferior do celular pelo papel de quem está logado (Correção, impacto A) — `src/components/layout/MobileBottomNav.tsx:6`, `src/components/layout/MobileBottomNav.tsx:8`, `src/components/layout/MobileBottomNav.tsx:11` → E129
- `T02` Corrigir o rótulo do primeiro atalho do celular, que diz "Dashboard" e abre o Discador (Correção, impacto A) — `src/components/layout/MobileBottomNav.tsx:7`, `src/routes/protectedRoutes.tsx:111`, `src/routes/protectedRoutes.tsx:112` → E129
- `T03` Esconder da busca rápida (Ctrl+K) as telas que o papel não pode abrir (Correção, impacto A) — `src/components/layout/CommandPalette.tsx:19`, `src/components/layout/CommandPalette.tsx:152`, `src/components/layout/AppSidebar.tsx:285` → E130
- `T04` Traduzir a trilha de navegação do topo usando os nomes do menu (Padronização, impacto M) — `src/components/ui/breadcrumb-nav.tsx:72`, `src/components/ui/breadcrumb-nav.tsx:154`, `src/lib/labels.ts:29` → E131
- `T05` Usar um só nome por tela no menu, no título e na trilha (Padronização, impacto M) — `src/components/layout/AppSidebar.tsx:77`, `src/pages/Inbox.tsx:120`, `src/components/layout/AppSidebar.tsx:27` → E144
- `T06` Trazer Retornos, Correio de voz, Alertas e Gravações para um grupo aberto do menu (Ajuste, impacto A) — `src/components/layout/AppSidebar.tsx:44`, `src/components/layout/AppSidebar.tsx:49`, `src/components/layout/AppSidebar.tsx:50` → backlog
- `T07` Diferenciar os dois itens de menu chamados "Discador Preditivo" (Correção, impacto M) — `src/components/layout/AppSidebar.tsx:24`, `src/components/layout/AppSidebar.tsx:121` → E144
- `T08` Aumentar e clarear os títulos dos grupos e o papel do usuário no menu (Ajuste, impacto M) — `src/components/layout/AppSidebar.tsx:178`, `src/components/layout/AppSidebar.tsx:388`, `src/components/layout/AppSidebar.tsx:389` → E133
- `T09` Mostrar a estrela de favorito do menu também no teclado e no toque (Correção, impacto B) — `src/components/layout/AppSidebar.tsx:245` → E135
- `T10` Dar busca de telas no celular (Ajuste, impacto M) — `src/components/layout/AppLayout.tsx:76`, `src/components/layout/CommandPalette.tsx:141` → E132
- `T11` Tirar o selo "Instável" de cima do botão Voltar no celular (Correção, impacto A) — `src/components/network/NetworkStatusIndicator.tsx:44`, `src/components/network/NetworkStatusIndicator.tsx:45`, `src/components/layout/AppLayout.tsx:63` → E008
- `T12` Colocar "Recentes" logo abaixo do teclado, antes de toques e preferências (Ajuste, impacto A) — `src/components/dialer/phone/PhoneQuickAccess.tsx:242`, `src/components/dialer/phone/PhoneQuickAccess.tsx:312`, `src/components/dialer/phone/PhoneQuickAccess.tsx:314` → E066
- `T13` Remover o botão flutuante de voz que repete o do topo e cobre controles (Correção, impacto A) — `src/pages/PhoneDialer.tsx:302`, `src/pages/PhoneDialer.tsx:383` → E004
- `T14` Trocar os nomes técnicos dos canais do discador por palavras do dia a dia (Ajuste, impacto M) — `src/pages/PhoneDialer.tsx:32`, `src/pages/PhoneDialer.tsx:184` → backlog
- `T15` Aumentar os rótulos de Atender, Recusar e dos controles da chamada (Ajuste, impacto M) — `src/components/dialer/phone/PhoneCallScreen.tsx:50`, `src/components/dialer/phone/PhoneCallScreen.tsx:87`, `src/components/dialer/phone/PhoneCallScreen.tsx:99` → E069
- `T51` Devolver o anel de foco padrão do sistema (Correção, impacto A) — `src/index.css:342`, `src/index.css:343`, `src/index.css:344` → E031
- `T16` Aumentar as letras do teclado de discar (Ajuste, impacto B) — `src/components/dialer/phone/PhoneDialpad.tsx:56` → E066
- `T17` Quebrar o cabeçalho do softphone para não cortar o botão do teclado (Correção, impacto A) — `src/components/calls/UnifiedSoftphone.tsx:292`, `src/components/calls/UnifiedSoftphone.tsx:294`, `src/components/calls/UnifiedSoftphone.tsx:339` → E002
- `T18` Não mostrar "Configurar" ao operador e indicar o caminho certo da linha (Correção, impacto A) — `src/pages/Calls.tsx:140`, `src/pages/Calls.tsx:144`, `src/pages/Calls.tsx:185` → E068
- `T19` Acentuar os avisos de número recebido, retorno e painel do supervisor (Correção, impacto M) — `src/components/calls/UnifiedSoftphone.tsx:388`, `src/components/calls/UnifiedSoftphone.tsx:391`, `src/components/callbacks/ScheduledCallbacksList.tsx:187` → backlog
- `T20` Deixar o botão "Ligar" sempre visível no cartão do contato (Correção, impacto A) — `src/components/contacts/ContactCard.tsx:180`, `src/components/contacts/ContactCard.tsx:57` → E070
- `T21` Permitir abrir o contato pelo teclado (Correção, impacto M) — `src/components/contacts/ContactCard.tsx:57`, `src/lib/a11y-clickable.ts:8` → E070
- `T22` Fazer o cabeçalho das telas quebrar em duas linhas no celular (Padronização, impacto A) — `src/pages/Contacts.tsx:210`, `src/pages/admin/VoipTrunksAdmin.tsx:75`, `src/pages/Deals.tsx:87` → E010
- `T23` Fazer as abas rolarem no celular em vez de vazar ou se sobrepor (Correção, impacto A) — `src/components/ui/tabs.tsx:15`, `src/pages/Settings.tsx:183`, `src/pages/Contacts.tsx:274` → E011
- `T24` Deixar "Ligar" como ação principal de cada retorno (Ajuste, impacto A) — `src/components/callbacks/ScheduledCallbacksList.tsx:350` → E073
- `T25` Mostrar mais de 3 retornos por vez e tirar o título repetido (Ajuste, impacto M) — `src/components/callbacks/ScheduledCallbacksList.tsx:212`, `src/components/callbacks/ScheduledCallbacksList.tsx:179`, `src/pages/Callbacks.tsx:10` → E073
- `T26` Abrir a conversa em tela cheia ao tocar nela no celular (Correção, impacto A) — `src/pages/Inbox.tsx:127`, `src/pages/Inbox.tsx:230` → E072
- `T27` Prender a altura da Caixa de entrada para o campo de resposta não sumir (Correção, impacto A) — `src/pages/Inbox.tsx:125`, `src/pages/Inbox.tsx:127`, `src/pages/Inbox.tsx:230` → E003
- `T28` Traduzir situação e prioridade nas listas de atendimento (Correção, impacto A) — `src/pages/Inbox.tsx:207`, `src/pages/Inbox.tsx:211`, `src/pages/Knowledge.tsx:162` → E142
- `T29` Dar nome aos botões e filtros da Caixa de entrada e tirar texto interno (Correção, impacto M) — `src/pages/Inbox.tsx:417`, `src/pages/Inbox.tsx:197`, `src/pages/Inbox.tsx:326` → backlog
- `T30` Trocar "Whisper" e "Barge-in" por Sussurrar e Entrar na chamada (Ajuste, impacto M) — `src/components/supervisor/panel/CallActionTabs.tsx:30`, `src/components/supervisor/panel/CallActionTabs.tsx:31`, `src/components/supervisor/panel/CallActionTabs.tsx:111` → E145
- `T31` Dar mais altura à lista de chamadas ativas do supervisor (Ajuste, impacto M) — `src/components/supervisor/panel/ActiveCallsList.tsx:21` → E079
- `T32` Impedir que o aviso do supervisor cubra a barra e os números no celular (Correção, impacto M) — `src/components/agent/WhisperNotification.tsx:188` → E007
- `T33` Mostrar primeiro os números ao vivo da fila e depois as metas (Ajuste, impacto A) — `src/pages/QueueMetricsDashboard.tsx:84`, `src/pages/QueueMetricsDashboard.tsx:90`, `src/pages/QueueMetricsDashboard.tsx:106` → E075
- `T34` Reduzir o destaque de "Remover" nos cartões de fila (Ajuste, impacto M) — `src/components/queues/QueueCard.tsx:115`, `src/components/queues/QueueCard.tsx:111` → E076
- `T35` Colocar a lista de alertas acima do gráfico de tendência (Ajuste, impacto A) — `src/pages/Alerts.tsx:41`, `src/pages/Alerts.tsx:107`, `src/pages/admin/SecurityAlerts.tsx:194` → E077
- `T36` Caber os botões de cada turno dentro da célula da escala (Correção, impacto A) — `src/pages/Scheduling.tsx:168`, `src/pages/Scheduling.tsx:184`, `src/pages/Scheduling.tsx:185` → E016
- `T37` Manter as ações do correio de voz dentro do cartão no celular (Correção, impacto A) — `src/pages/Voicemail.tsx:156`, `src/pages/Voicemail.tsx:161`, `src/pages/Voicemail.tsx:168` → E074
- `T38` Dizer o que é cada gravação e separar Excluir de Ouvir (Ajuste, impacto M) — `src/pages/Recordings.tsx:109`, `src/pages/Recordings.tsx:120`, `src/pages/Recordings.tsx:130` → backlog
- `T39` Dar título à página de Coaching e explicar os dois geradores de plano (Correção, impacto M) — `src/pages/Coaching.tsx:10`, `src/pages/Coaching.tsx:11`, `src/pages/Coaching.tsx:12` → E040
- `T40` Trocar "role" por "papel" nas telas de papéis e permissões (Correção, impacto M) — `src/pages/Roles.tsx:39`, `src/pages/Roles.tsx:54`, `src/pages/Roles.tsx:55` → backlog
- `T41` Transformar o status clicável do papel em um interruptor (Correção, impacto A) — `src/pages/roles/RolesTable.tsx:60`, `src/pages/roles/RolesTable.tsx:63` → E083
- `T42` Dar nome a cada caixa da matriz de permissões (Correção, impacto M) — `src/pages/Permissions.tsx:262` → E138
- `T43` Empilhar as informações e ações de cada linha VoIP no celular (Correção, impacto A) — `src/pages/admin/VoipTrunksAdmin.tsx:124`, `src/pages/admin/VoipTrunksAdmin.tsx:125`, `src/pages/admin/VoipTrunksAdmin.tsx:169` → E082
- `T44` Reduzir a altura das linhas da tabela de ramais (Ajuste, impacto A) — `src/components/admin/extensions/ExtensionsTable.tsx:53`, `src/components/admin/extensions/ExtensionsTable.tsx:86`, `src/components/admin/extensions/ExtensionsTable.tsx:88` → E081
- `T45` Ajustar o resumo de pontuação da Central de Segurança no celular (Correção, impacto M) — `src/pages/SecurityDashboard.tsx:74`, `src/pages/SecurityDashboard.tsx:83` → E104
- `T46` Trazer "Adicionar passkey" de volta à tela no celular (Correção, impacto M) — `src/components/auth/PasskeyManager.tsx:126`, `src/components/auth/PasskeyManager.tsx:128`, `src/components/auth/PasskeyManager.tsx:146` → E113
- `T47` Encurtar o Dashboard e priorizar a primeira tela (Ajuste, impacto A) — `src/pages/Index.tsx:122`, `src/pages/Index.tsx:157`, `src/pages/Index.tsx:161` → E067
- `T48` Corrigir o nome do botão da tela de acesso negado (Correção, impacto B) — `src/pages/Unauthorized.tsx:79`, `src/pages/Unauthorized.tsx:81` → backlog
- `T49` Fazer os controles da chamada ativa caberem no celular (Correção, impacto A) — `src/components/calls/ActiveCallBar.tsx:234`, `src/components/calls/ActiveCallBar.tsx:291`, `src/components/calls/ActiveCallBar.tsx:353` → E005
- `T50` Trocar o aviso nativo do navegador pela confirmação do sistema (Padronização, impacto M) — `src/pages/Contacts.tsx:189`, `src/pages/admin/VoipTrunksAdmin.tsx:66`, `src/pages/BattleCards.tsx:115` → E124

### Biblioteca de interface e folha de estilo

- `ui-foco-global` Devolver o anel de foco padrão do sistema (Correção, impacto A) — `src/index.css:341`, `src/index.css:343`, `src/index.css:344` → E031
- `ui-anel-campos` Usar o mesmo anel de foco em todos os campos (Padronização, impacto M) — `src/components/ui/input.tsx:12`, `src/components/ui/textarea.tsx:11`, `src/components/ui/select.tsx:20` → E049
- `ui-select-gatilho` Diferenciar vazio, foco e mouse no Select (Correção, impacto M) — `src/components/ui/select.tsx:20` → E049
- `ui-campo-erro` Mostrar erro no próprio campo (Correção, impacto A) — `src/components/ui/form.tsx:95`, `src/components/ui/input.tsx:8`, `src/components/ui/textarea.tsx:11` → E050
- `ui-borda-campos` Dar borda visível a campos e à chave desligada (Ajuste, impacto M) — `src/index.css:56`, `src/index.css:147`, `src/components/ui/input.tsx:12` → E029
- `ui-placeholder-contraste` Escurecer o texto de orientação dos campos (Ajuste, impacto M) — `src/components/ui/input.tsx:8`, `src/components/ui/textarea.tsx:11` → E049
- `ui-calendario` Refazer as classes do calendário para a versão instalada (Correção, impacto A) — `src/components/ui/calendar.tsx:18`, `src/components/ui/calendar.tsx:21`, `src/components/ui/calendar.tsx:29` → E014
- `ui-calendario-idioma` Exibir o calendário em português por padrão (Correção, impacto M) — `src/components/ui/calendar.tsx:10`, `src/pages/CallHistory.tsx:151`, `src/pages/CallHistory.tsx:155` → E014
- `ui-sr-ingles` Traduzir os rótulos de leitor de tela (Correção, impacto M) — `src/components/ui/dialog.tsx:55`, `src/components/ui/sheet.tsx:62`, `src/components/ui/sidebar.tsx:241` → E146
- `ui-fechar-alvo` Aumentar a área do X de fechar (Ajuste, impacto A) — `src/components/ui/dialog.tsx:53`, `src/components/ui/dialog.tsx:54`, `src/components/ui/sheet.tsx:60` → E057
- `ui-modais-irmaos` Unificar fundo, película e cantos dos modais (Padronização, impacto M) — `src/components/ui/dialog.tsx:22`, `src/components/ui/dialog.tsx:40`, `src/components/ui/dialog.tsx:47` → E056
- `ui-modal-titulo` Reduzir o título de modal para o tamanho de seção (Padronização, impacto B) — `src/components/ui/dialog.tsx:63`, `src/components/ui/dialog.tsx:78`, `src/components/ui/alert-dialog.tsx:47` → E056
- `ui-modal-altura` Limitar a altura do modal e permitir rolagem (Correção, impacto A) — `src/components/ui/dialog.tsx:39`, `src/components/ui/alert-dialog.tsx:37`, `src/components/contacts/CreateContactDialog.tsx:103` → E013
- `ui-modal-rodape` Separar os botões do rodapé no celular (Ajuste, impacto M) — `src/components/ui/dialog.tsx:68`, `src/components/ui/sheet.tsx:76`, `src/components/ui/alert-dialog.tsx:52` → E056
- `ui-confirmar-exclusao` Pintar de vermelho toda confirmação de exclusão (Correção, impacto A) — `src/components/ui/alert-dialog.tsx:76`, `src/components/admin/webhook-health/WebhookSecretsCard.tsx:333`, `src/pages/CallPark.tsx:219` → E058
- `ui-busca-global` Tirar o X de cima do campo na busca global (Ajuste, impacto M) — `src/components/ui/command.tsx:29`, `src/components/ui/command.tsx:42`, `src/components/ui/dialog.tsx:53` → E057
- `ui-botao-tamanhos` Alinhar os tamanhos do botão à escala 32, 36 e 40 (Padronização, impacto M) — `src/components/ui/button.tsx:40`, `src/components/ui/button.tsx:41`, `src/components/ui/button.tsx:42` → E047
- `ui-botao-carregando` Usar o estado de carregamento que o botão já tem (Padronização, impacto M) — `src/components/ui/button.tsx:60`, `src/components/ui/button.tsx:79`, `src/components/ui/button.tsx:83` → E048
- `ui-botao-variantes` Retirar variantes de botão sem uso (Padronização, impacto B) — `src/components/ui/button.tsx:23`, `src/components/ui/button.tsx:24`, `src/components/ui/button.tsx:25` → backlog
- `ui-pressionado` Dar resposta ao clique em botões leves e abas (Ajuste, impacto B) — `src/components/ui/button.tsx:19`, `src/components/ui/button.tsx:20`, `src/components/ui/toggle.tsx:9` → backlog
- `ui-campo-variantes` Retirar variantes de campo sem uso (Padronização, impacto B) — `src/components/ui/input.tsx:13`, `src/components/ui/input.tsx:14` → backlog
- `ui-card-medidas` Ajustar título e espaço interno padrão do card (Padronização, impacto A) — `src/components/ui/card.tsx:61`, `src/components/ui/card.tsx:68`, `src/components/ui/card.tsx:82` → E045
- `ui-card-variantes` Retirar variantes de card sem uso (Padronização, impacto B) — `src/components/ui/card.tsx:13`, `src/components/ui/card.tsx:14`, `src/components/ui/card.tsx:15` → backlog
- `ui-selo-texto` Impedir quebra e letra miúda nos selos (Correção, impacto A) — `src/components/ui/badge.tsx:8`, `src/components/ui/badge.tsx:48`, `src/components/security-alerts/WebhookHistoryEntryRow.tsx:58` → E041
- `ui-selo-variantes` Usar as variantes de status do selo no lugar de cor manual (Padronização, impacto M) — `src/components/ui/badge.tsx:13`, `src/components/ui/badge.tsx:19`, `src/components/ui/badge.tsx:21` → E059
- `ui-tabela-cabecalho` Fixar o cabeçalho das tabelas (Ajuste, impacto M) — `src/components/ui/table.tsx:7`, `src/components/ui/table.tsx:16`, `src/components/ui/table.tsx:56` → E053
- `ui-tabela-densidade` Compactar as linhas das tabelas (Ajuste, impacto M) — `src/components/ui/table.tsx:42`, `src/components/ui/table.tsx:56`, `src/components/ui/table.tsx:67` → E052
- `ui-tabela-nativa` Migrar tabelas nativas para o componente de tabela (Padronização, impacto M) — `src/components/executive/RealtimeQualityDashboard.tsx:153`, `src/components/financial/AgentFinancialLeaderboard.tsx:59`, `src/components/network/AgentQualityRanking.tsx:117` → E054
- `ui-abas-estouro` Permitir rolagem horizontal na barra de abas (Correção, impacto M) — `src/components/ui/tabs.tsx:15`, `src/components/ui/tabs.tsx:30`, `src/components/call-history/CallDetailDialog.tsx:139` → E011
- `ui-toque-celular` Ampliar o alvo de toque de caixas, chaves e itens de menu (Ajuste, impacto M) — `src/components/ui/checkbox.tsx:14`, `src/components/ui/radio-group.tsx:23`, `src/components/ui/switch.tsx:12` → E136
- `ui-progresso-leitor` Informar o percentual da barra de progresso ao leitor de tela (Correção, impacto M) — `src/components/ui/progress.tsx:9`, `src/components/ui/progress.tsx:13`, `src/components/ui/progress.tsx:17` → E064
- `ui-progresso-altura` Afinar a barra de progresso padrão (Ajuste, impacto B) — `src/components/ui/progress.tsx:12`, `src/components/scheduling/AdherencePanel.tsx:54`, `src/components/dialer/PredictiveDialerPanel.tsx:161` → E064
- `ui-skeleton-duplicado` Manter um só componente de carregamento em blocos (Padronização, impacto B) — `src/components/ui/skeleton.tsx:3`, `src/components/ui/skeleton-loader.tsx:8`, `src/components/ui/skeleton-loader.tsx:17` → E063
- `ui-skeleton-grafico` Corrigir as barras do carregamento de gráfico (Correção, impacto B) — `src/components/ui/skeleton-loader.tsx:5`, `src/components/ui/skeleton-loader.tsx:8`, `src/components/ui/skeleton-loader.tsx:88` → E063
- `ui-aviso-duplicado` Desligar o sistema de avisos sem uso (Padronização, impacto B) — `src/App.tsx:55`, `src/App.tsx:56`, `src/components/ui/toaster.tsx:1` → E065
- `ui-aviso-tema` Fazer os avisos seguirem o tema escolhido no app (Correção, impacto M) — `src/components/ui/sonner.tsx:9`, `src/contexts/ThemeContext.tsx:20`, `src/App.tsx:56` → E065
- `ui-dica-cortada` Evitar que a dica seja cortada pela borda do card (Correção, impacto M) — `src/components/ui/tooltip.tsx:16`, `src/components/ui/popover.tsx:14`, `src/components/network/VoipHealthScoreCard.tsx:108` → backlog
- `ui-busca-dupla` Adotar o campo de busca único e retirar o segundo X (Padronização, impacto M) — `src/components/ui/search-input.tsx:94`, `src/components/ui/search-input.tsx:117`, `src/components/ui/search-input.tsx:123` → E060
- `ui-trilha-textos` Traduzir os nomes na trilha de navegação (Correção, impacto B) — `src/components/ui/breadcrumb-nav.tsx:19`, `src/components/ui/breadcrumb-nav.tsx:25`, `src/components/ui/breadcrumb-nav.tsx:31` → backlog
- `ui-vazio-dica` Subir a letra da dica no estado vazio pequeno (Ajuste, impacto B) — `src/components/ui/empty-state.tsx:194`, `src/components/ui/empty-state.tsx:195` → backlog
- `css-movimento` Respeitar "reduzir movimento" em todas as animações (Correção, impacto M) — `src/index.css:751`, `src/index.css:752`, `src/index.css:757` → E032
- `css-utilitarios-mortos` Remover utilitários de CSS sem uso (Padronização, impacto B) — `src/index.css:360`, `src/index.css:371`, `src/index.css:381` → E036
- `tw-config-morto` Limpar animações, sombras e tokens sem uso no Tailwind (Padronização, impacto B) — `tailwind.config.ts:20`, `tailwind.config.ts:28`, `tailwind.config.ts:44` → E036
- `css-classes-fantasma` Trocar classes que não existem (Correção, impacto B) — `src/components/network/AgentQualityRanking.tsx:97`, `src/components/network/VoipVoiceQAPanel.tsx:116`, `src/components/network/QualityForecastCard.tsx:81` → E036
- `css-fontes` Carregar só as fontes e pesos usados (Ajuste, impacto M) — `src/index.css:1`, `src/index.css:332`, `src/index.css:403` → E037
- `css-titulos-base` Reduzir o tamanho automático dos títulos (Padronização, impacto M) — `src/index.css:337`, `src/index.css:338`, `src/index.css:339` → E025
- `css-claro-contraste` Escurecer as cores de texto no tema claro (Correção, impacto A) — `src/index.css:20`, `src/index.css:40`, `src/index.css:44` → E027
- `css-escuro-apoio` Clarear o texto de apoio no tema escuro (Ajuste, impacto A) — `src/index.css:122`, `src/index.css:121`, `src/index.css:105` → E026
- `css-sucesso-texto` Trocar o texto branco sobre verde (Correção, impacto M) — `src/index.css:41`, `src/index.css:132`, `src/components/ai/CallSimulation.tsx:121` → E028
- `css-skins-contraste` Corrigir o texto dos botões nas skins (Correção, impacto M) — `src/index.css:221`, `src/index.css:236`, `src/index.css:254` → E030
- `css-skins-repeticao` Derivar as cores das skins de um valor só (Padronização, impacto B) — `src/index.css:187`, `src/index.css:194`, `src/index.css:195` → backlog
- `ui-brilho-fixo` Centralizar o brilho neon em tokens (Padronização, impacto B) — `src/components/ui/button.tsx:15`, `src/components/ui/button.tsx:16`, `src/components/ui/badge.tsx:13` → E033
- `ui-painel-rolagem` Dar rolagem e largura padrão ao painel lateral (Padronização, impacto M) — `src/components/ui/sheet.tsx:32`, `src/components/ui/sheet.tsx:41`, `src/components/dashboard/WidgetLibrary.tsx:39` → backlog
- `ui-alerta-tons` Criar os tons de aviso, sucesso e informação no alerta (Padronização, impacto M) — `src/components/ui/alert.tsx:10`, `src/components/ui/alert.tsx:12`, `src/pages/SecurityDashboard.tsx:116` → backlog

### Componentes compartilhados, menu e textos

- `menu-grupos-legiveis` Tornar legíveis os títulos de grupo do menu lateral (Correção, impacto A) — `src/components/layout/AppSidebar.tsx:178`, `src/components/layout/AppSidebar.tsx:343`, `src/index.css:64` → E133
- `menu-ferramentas-33-itens` Dividir o grupo Ferramentas do menu em grupos por assunto (Ajuste, impacto A) — `src/components/layout/AppSidebar.tsx:40`, `src/components/layout/AppSidebar.tsx:74` → backlog
- `menu-item-ativo-subrota` Manter o item do menu marcado dentro de subpáginas (Correção, impacto M) — `src/components/layout/AppSidebar.tsx:158`, `src/components/layout/AppSidebar.tsx:202` → E134
- `menu-favorito-alvo` Dar tamanho, foco e visibilidade ao botão de favoritar do menu (Correção, impacto M) — `src/components/layout/AppSidebar.tsx:237`, `src/components/layout/AppSidebar.tsx:244`, `src/components/layout/AppSidebar.tsx:245` → E135
- `menu-nomes-ingles` Traduzir os itens do menu que estão em inglês (Correção, impacto A) — `src/components/layout/AppSidebar.tsx:34`, `src/components/layout/AppSidebar.tsx:43`, `src/components/layout/AppSidebar.tsx:47` → E144
- `menu-nomes-ambiguos` Diferenciar itens do menu com nome repetido ou quase igual (Correção, impacto A) — `src/components/layout/AppSidebar.tsx:24`, `src/components/layout/AppSidebar.tsx:121`, `src/components/layout/AppSidebar.tsx:56` → E144
- `menu-papel-em-ingles` Mostrar o papel do usuário em português no rodapé do menu (Correção, impacto M) — `src/components/layout/AppSidebar.tsx:388`, `src/components/layout/AppSidebar.tsx:389`, `src/lib/labels.ts:16` → E041
- `mobile-nav-config-sem-acesso` Trocar os itens da barra do celular que levam a tela errada ou bloqueada (Correção, impacto A) — `src/components/layout/MobileBottomNav.tsx:7`, `src/components/layout/MobileBottomNav.tsx:11`, `src/routes/protectedRoutes.tsx:133` → E129
- `mobile-nav-texto-foco` Aumentar o texto e mostrar o foco na barra inferior do celular (Correção, impacto M) — `src/components/layout/MobileBottomNav.tsx:31` → E129
- `topo-busca-celular-atalho` Oferecer a busca no celular e corrigir o atalho mostrado (Correção, impacto M) — `src/components/layout/AppLayout.tsx:76`, `src/components/layout/AppLayout.tsx:78`, `src/components/layout/AppLayout.tsx:79` → E132
- `topo-voltar-duplicado` Remover a segunda seta de voltar no topo em telas menores (Ajuste, impacto B) — `src/components/layout/AppLayout.tsx:63`, `src/components/layout/AppLayout.tsx:67` → backlog
- `trilha-rotulos-ingles` Completar os nomes da trilha de navegação (Correção, impacto A) — `src/components/ui/breadcrumb-nav.tsx:72`, `src/components/ui/breadcrumb-nav.tsx:18` → E131
- `nomes-tela-fonte-unica` Usar o mesmo nome de tela no menu, na busca, na trilha e no título (Padronização, impacto A) — `src/pages/Deals.tsx:89`, `src/pages/Accounts.tsx:48`, `src/pages/Inbox.tsx:120` → E144
- `busca-rapida-lista-unica` Alinhar a busca rápida (Ctrl+K) ao menu e ao papel da pessoa (Correção, impacto A) — `src/components/layout/CommandPalette.tsx:19`, `src/components/layout/CommandPalette.tsx:28`, `src/components/layout/CommandPalette.tsx:51` → E130
- `neonpagelayout-espaco-perdido` Devolver o espaço entre blocos nas páginas que usam NeonPageLayout (Correção, impacto A) — `src/components/layout/NeonPageLayout.tsx:13`, `src/components/layout/NeonPageLayout.tsx:17`, `src/pages/Accounts.tsx:45` → E009
- `neonpageheader-24px` Fixar o título do NeonPageHeader em 24px com cor sólida (Padronização, impacto A) — `src/components/layout/NeonPageHeader.tsx:18` → E039
- `h1-manual-para-header` Trocar os cabeçalhos feitos à mão pelo NeonPageHeader (Padronização, impacto A) — `src/pages/Deals.tsx:89`, `src/pages/HoldMetrics.tsx:32`, `src/pages/AuditLogs.tsx:130` → E040
- `h1-sem-tamanho-48px` Corrigir os dois títulos de tela que aparecem com 48px (Correção, impacto A) — `src/pages/LDAPSync.tsx:24`, `src/pages/QRProvisioning.tsx:114`, `src/index.css:337` → E025
- `onboarding-texto-honesto` Reescrever o texto de boas-vindas e dar controle ao passo a passo (Correção, impacto M) — `src/components/layout/OnboardingWizard.tsx:18`, `src/components/layout/OnboardingWizard.tsx:19`, `src/components/layout/OnboardingWizard.tsx:49` → backlog
- `tema-nomes-ptbr` Traduzir os temas de cor e indicar qual está em uso (Correção, impacto B) — `src/components/layout/ThemeToggle.tsx:17`, `src/components/layout/ThemeToggle.tsx:18`, `src/components/layout/ThemeToggle.tsx:19` → backlog
- `errorboundary-texto` Limpar a mensagem de erro de seção (Correção, impacto M) — `src/components/error-boundary/ErrorBoundary.tsx:72`, `src/components/error-boundary/ErrorBoundary.tsx:74`, `src/components/error-boundary/ErrorBoundary.tsx:77` → backlog
- `livecall-cobre-celular` Impedir que a análise ao vivo cubra a tela do celular (Correção, impacto M) — `src/components/ai/LiveCallAnalysis.tsx:73`, `src/components/ai/LiveCallAnalysis.tsx:74`, `src/components/ai/LiveCallAnalysis.tsx:101` → E006
- `resumo-reuniao-textos` Corrigir textos e botões do cartão de resumo da chamada (Correção, impacto M) — `src/components/calls/MeetingSummaryCard.tsx:181`, `src/components/calls/MeetingSummaryCard.tsx:184`, `src/components/calls/MeetingSummaryCard.tsx:284` → backlog
- `filtros-ramais-rotulos` Dar nome aos filtros da tela de ramais (Correção, impacto M) — `src/components/admin/extensions/ExtensionsFilters.tsx:25`, `src/components/admin/extensions/ExtensionsFilters.tsx:36`, `src/components/admin/extensions/ExtensionsFilters.tsx:46` → backlog
- `sipstatus-texto-pequeno` Aumentar o texto do selo de conexão da linha (Correção, impacto M) — `src/components/calls/SipConnectionStatus.tsx:37` → backlog
- `webvitals-ptbr` Explicar em português as métricas de velocidade do site (Correção, impacto B) — `src/components/observability/constants.tsx:7`, `src/components/observability/constants.tsx:8`, `src/components/observability/constants.tsx:9` → backlog
- `kpi-card-unico` Criar um único card de indicador e trocar as 15 versões (Padronização, impacto A) — `src/components/supervisor/panel/QueueMetricsGrid.tsx:31`, `src/components/security-alerts/KpiStrip.tsx:31`, `src/components/admin/extensions/StatCard.tsx:28` → E046
- `kpi-numero-36px` Reduzir os números de 36px do painel de filas (Ajuste, impacto M) — `src/components/queue/QueueMetricsCards.tsx:29`, `src/components/queue/QueueMetricsCards.tsx:33`, `src/components/queue/QueueMetricsCards.tsx:35` → E046
- `tabela-crua` Trocar as tabelas cruas pelo componente Table (Padronização, impacto M) — `src/components/admin/webhook-health/HealthHeatmap.tsx:29`, `src/components/executive/RealtimeQualityDashboard.tsx:153`, `src/components/financial/AgentFinancialLeaderboard.tsx:59` → E054
- `busca-manual` Trocar as buscas feitas à mão pelo SearchInput (Padronização, impacto M) — `src/pages/CallLibrary.tsx:118`, `src/pages/AuditLogs.tsx:202`, `src/pages/Knowledge.tsx:118` → E060
- `vazio-manual` Trocar os avisos de lista vazia pelo EmptyState (Padronização, impacto M) — `src/components/supervisor/panel/ActiveCallsList.tsx:19`, `src/components/alerts/CallAlertsList.tsx:96`, `src/components/gamification/WeeklyRanking.tsx:80` → E121
- `carregando-padrao` Padronizar o carregamento com Skeleton (Padronização, impacto M) — `src/components/supervisor/panel/ActiveCallsList.tsx:16`, `src/components/ranking/AgentRankingTable.tsx:36`, `src/components/alerts/CallAlertsList.tsx:91` → backlog
- `selo-status-unico` Reunir as cores e nomes de status e gravidade num só lugar (Padronização, impacto A) — `src/components/alerts/CallAlertsList.tsx:38`, `src/components/alerts/ContactAlertsList.tsx:39`, `src/pages/AlertHistory.tsx:31` → E059
- `valor-ingles-em-selo` Traduzir os valores do banco que aparecem crus nos selos (Correção, impacto A) — `src/components/compliance/ComplianceRulesPanel.tsx:85`, `src/components/accounts/ChurnSignalsPanel.tsx:44`, `src/components/call-history/CallDetailDialog.tsx:244` → E142
- `ranking-unificado` Usar um só modelo de lista de ranking (Padronização, impacto B) — `src/components/ranking/AgentPodium.tsx:18`, `src/components/ranking/AgentPodium.tsx:52`, `src/components/ranking/AgentRankingTable.tsx:27` → backlog
- `toaster-legado` Remover o segundo sistema de avisos (Padronização, impacto B) — `src/App.tsx:1`, `src/App.tsx:2`, `src/components/ui/toaster.tsx:1` → E065
- `nome-produto-unico` Usar um só nome de produto (Correção, impacto A) — `src/pages/Login.tsx:126`, `index.html:6`, `src/components/layout/AppSidebar.tsx:328` → backlog
- `termo-tronco` Escolher um só nome para a linha da operadora (Padronização, impacto A) — `src/components/admin/extensions/BulkActionsBar.tsx:27`, `src/components/admin/extensions/BulkAssignTrunkDialog.tsx:104`, `src/components/executive/QualityTrunkDashboard.tsx:72` → E145
- `termo-callback-retorno` Trocar callback por retorno (Padronização, impacto M) — `src/components/callbacks/ScheduledCallbacksList.tsx:179`, `src/components/callbacks/ScheduledCallbacksList.tsx:365`, `src/components/callbacks/ScheduleCallbackDialog.tsx:170` → E145
- `termo-dashboard-painel` Trocar Dashboard por Painel (Padronização, impacto M) — `src/components/layout/AppSidebar.tsx:17`, `src/components/dashboard/WidgetLibrary.tsx:41`, `src/components/dashboard/DashboardGoalsSettings.tsx:34` → backlog
- `termo-performance-badge` Trocar performance, badge e hold por termos em português (Padronização, impacto M) — `src/components/ai/AICallAnalysis.tsx:386`, `src/components/gamification/BadgesShowcase.tsx:64`, `src/components/gamification/GamificationDashboard.tsx:27` → E145
- `termo-roles-papel` Trocar role por papel (Correção, impacto M) — `src/pages/Roles.tsx:39`, `src/pages/Roles.tsx:54`, `src/pages/roles/AddRoleDialog.tsx:42` → E145
- `termo-email` Escrever e-mail sempre com hífen (Padronização, impacto B) — `src/components/admin/ldap/LDAPMappingTab.tsx:12`, `src/components/auth/PasskeyLogin.tsx:33`, `src/components/contacts/ContactCard.tsx:170` → backlog
- `acentos-faltando` Colocar os acentos que faltam nos textos (Correção, impacto A) — `src/components/accounts/AccountJourneyControl.tsx:121`, `src/components/voice-security/RedactionLogCard.tsx:87`, `src/components/renewals/RenewalDialog.tsx:166` → E141
- `caixa-de-titulo` Usar só a primeira letra maiúscula em títulos e botões (Padronização, impacto M) — `src/components/ai/AICallAnalysis.tsx:240`, `src/components/admin/voip/TrunkAssignmentsTab.tsx:42`, `src/components/admin/voip/TrunkAssignmentsTab.tsx:75` → E147
- `ingles-visivel-ui` Traduzir os textos em inglês dos componentes de base e da página 404 (Correção, impacto M) — `src/pages/NotFound.tsx:19`, `src/pages/NotFound.tsx:21`, `src/components/ui/dialog.tsx:55` → E146
- `ingles-termos-negocio` Traduzir termos de negócio em inglês nas telas (Correção, impacto A) — `src/components/executive/ForecastCard.tsx:43`, `src/components/call-history/CallDetailDialog.tsx:144`, `src/components/network/VoipHealthScoreCard.tsx:114` → backlog
- `numeros-ptbr` Mostrar percentuais e médias com vírgula (Correção, impacto A) — `src/components/executive/KPICards.tsx:52`, `src/components/executive/KPICards.tsx:91`, `src/components/admin/webhook-health/KpiCards.tsx:31` → E143
- `moeda-ptbr` Usar formatCurrency nos valores em reais (Correção, impacto M) — `src/pages/TollFreeNumbers.tsx:42`, `src/pages/TollFreeNumbers.tsx:63`, `src/lib/utils.ts:32` → E143
- `erro-generico-toast` Dizer o que falhou e o que fazer nos avisos de erro (Correção, impacto A) — `src/hooks/useVoipTrunks.ts:79`, `src/hooks/useVoipTrunks.ts:93`, `src/hooks/useDNCCompliance.ts:187` → E128
- `excluir-sem-confirmar` Pedir confirmação antes de excluir (Correção, impacto A) — `src/pages/roles/RolesTable.tsx:73`, `src/pages/IPWhitelist.tsx:132`, `src/pages/IPWhitelist.tsx:187` → E125
- `confirm-nativo` Trocar a janela de confirmação do navegador pela do sistema (Padronização, impacto A) — `src/pages/Contacts.tsx:189`, `src/pages/BattleCards.tsx:115`, `src/pages/admin/VoipTrunksAdmin.tsx:66` → E124
- `confirmacao-nome-no-titulo` Pôr o nome do item no título das confirmações (Padronização, impacto M) — `src/components/auth/PasskeyManager.tsx:293`, `src/components/compliance/HolidaysManager.tsx:165`, `src/pages/Voicemail.tsx:194` → backlog
- `excluir-vs-remover` Usar Excluir para apagar e Remover para tirar de uma lista (Padronização, impacto M) — `src/components/compliance/ComplianceRulesPanel.tsx:94`, `src/pages/VoiceSecurity.tsx:130`, `src/pages/CallQueues.tsx:210` → backlog
- `botao-sem-verbo` Dar verbo aos botões que só têm um substantivo (Ajuste, impacto M) — `src/components/security-alerts/VirtualTimeline.tsx:235`, `src/components/financial/AgentFinancialLeaderboard.tsx:47`, `src/components/network/ExecutiveSummaryDialog.tsx:105` → E147
- `retornos-lista-ajustes` Ajustar plurais e carregamento da lista de retornos (Ajuste, impacto B) — `src/components/callbacks/ScheduledCallbacksList.tsx:182`, `src/components/callbacks/ScheduledCallbacksList.tsx:187`, `src/components/callbacks/ScheduledCallbacksList.tsx:215` → backlog

### `/`

- `G1-01` Equilibrar as colunas do Discador e subir as chamadas recentes (Ajuste, impacto A) — `src/pages/PhoneDialer.tsx:310`, `src/components/dialer/phone/PhoneQuickAccess.tsx:262`, `src/components/dialer/phone/PhoneQuickAccess.tsx:312` → E066
- `G1-02` Corrigir sobreposição e cortes do Discador (Correção, impacto A) — `src/pages/PhoneDialer.tsx:387`, `src/pages/PhoneDialer.tsx:302`, `src/components/dialer/phone/PhoneQuickAccess.tsx:325` → E004
- `G1-03` Orientar o usuário quando favoritos ou recentes não aparecem no Discador (Ajuste, impacto M) — `src/components/dialer/phone/PhoneQuickAccess.tsx:329`, `src/components/dialer/phone/PhoneQuickAccess.tsx:258` → backlog
- `G1-04` Corrigir nomes da trilha e do menu inferior nas telas de operação (Correção, impacto M) — `src/components/layout/MobileBottomNav.tsx:7`, `src/components/ui/breadcrumb-nav.tsx:19`, `src/components/ui/breadcrumb-nav.tsx:72` → E131

### `/dashboard`

- `G1-05` Impedir que filtros e cartões do Dashboard passem da borda (Correção, impacto A) — `src/components/dashboard/ActiveCallsRealtime.tsx:50`, `src/components/dashboard/ActiveCallsRealtime.tsx:68`, `src/pages/Index.tsx:117` → E001
- `G1-06` Limitar as listas do Dashboard para não abrir vazio ao lado (Ajuste, impacto A) — `src/components/dashboard/ActiveCallsRealtime.tsx:81`, `src/components/dashboard/AgentsList.tsx:122` → E067
- `G1-07` Mostrar falha de leitura no Dashboard em vez de vazio (Correção, impacto A) — `src/pages/Index.tsx:34`, `src/pages/Index.tsx:132`, `src/components/dashboard/RecentCalls.tsx:20` → E115
- `G1-08` Acalmar alertas e retirar o selo fixo do Dashboard (Ajuste, impacto M) — `src/components/dashboard/ActiveCallsRealtime.tsx:90`, `src/components/dashboard/ActiveCallsRealtime.tsx:92`, `src/pages/Index.tsx:82` → E067

### `/calls`

- `G1-09` Fazer o cabeçalho e os avisos do Softphone caberem no cartão (Correção, impacto A) — `src/components/calls/UnifiedSoftphone.tsx:294`, `src/components/calls/UnifiedSoftphone.tsx:333`, `src/components/calls/UnifiedSoftphone.tsx:335` → E002
- `G1-10` Preencher ou retirar a aba Contatos do Softphone (Correção, impacto M **NV**) — `src/components/calls/UnifiedSoftphone.tsx:418`, `src/components/calls/softphone/TabContents.tsx:20` → backlog
- `G1-11` Ajustar proporção da tela Chamadas para o botão Ligar caber na primeira tela (Ajuste, impacto A) — `src/components/calls/UnifiedSoftphone.tsx:292`, `src/components/calls/softphone/DialpadTab.tsx:59`, `src/components/calls/softphone/DialpadTab.tsx:126` → E068
- `G1-12` Não mostrar zero quando as estatísticas de hoje falham (Correção, impacto A) — `src/pages/Calls.tsx:78`, `src/pages/Calls.tsx:89`, `src/pages/Calls.tsx:95` → E115
- `G1-13` Alinhar textos de configuração e avisos da tela Chamadas (Correção, impacto M) — `src/components/calls/UnifiedSoftphone.tsx:282`, `src/pages/Calls.tsx:140`, `src/pages/Calls.tsx:207` → backlog
- `G1-14` Dar nome acessível ao campo de número do Softphone (Correção, impacto M) — `src/components/calls/softphone/DialpadTab.tsx:36`, `src/components/calls/softphone/DialpadTab.tsx:39` → backlog

### `/contacts`

- `G1-15` Compactar e igualar os cartões de Contatos (Ajuste, impacto A) — `src/components/contacts/ContactCard.tsx:56`, `src/components/contacts/ContactCard.tsx:57`, `src/components/contacts/ContactCard.tsx:81` → E070
- `G1-16` Deixar ligar e enviar mensagem visíveis no cartão de contato (Correção, impacto A) — `src/components/contacts/ContactCard.tsx:180`, `src/components/contacts/ContactCard.tsx:86`, `src/components/contacts/ContactCard.tsx:116` → E070
- `G1-17` Trazer Novo Contato e as abas para dentro da tela no celular (Correção, impacto A) — `src/pages/Contacts.tsx:210`, `src/pages/Contacts.tsx:218`, `src/pages/Contacts.tsx:274` → E010
- `G1-18` Distinguir falha de leitura de agenda vazia em Contatos (Correção, impacto A) — `src/pages/Contacts.tsx:66`, `src/pages/Contacts.tsx:311`, `src/pages/Contacts.tsx:306` → E115
- `G1-19` Confirmar exclusões em Contatos com o diálogo do sistema (Correção, impacto A **NV**) — `src/pages/Contacts.tsx:189`, `src/components/contacts/SavedFiltersBar.tsx:99` → E124
- `G1-20` Guardar aba, filtros e página de Contatos no endereço (Ajuste, impacto M **NV**) — `src/pages/Contacts.tsx:61`, `src/pages/Contacts.tsx:62`, `src/pages/Contacts.tsx:63` → E140

### `/contacts/insights`

- `G1-21` Tirar nomes de função e tabela dos Insights de Contatos (Correção, impacto M) — `src/pages/ContactInsights.tsx:276`, `src/pages/ContactInsights.tsx:277`, `src/pages/ContactInsights.tsx:292` → backlog
- `G1-22` Avisar quando os Insights de Contatos não foram lidos (Correção, impacto A) — `src/hooks/useContactInsights.ts:71`, `src/pages/ContactInsights.tsx:28`, `src/pages/ContactInsights.tsx:64` → E115
- `G1-23` Reduzir o vazio dos gráficos sem dados em Insights (Ajuste, impacto M) — `src/pages/ContactInsights.tsx:134`, `src/pages/ContactInsights.tsx:156`, `src/pages/ContactInsights.tsx:33` → backlog

### `/history`

- `G1-24` Mostrar o resultado correto de chamadas perdidas no Histórico (Correção, impacto A) — `src/components/call-history/CallSessionsList.tsx:65`, `src/components/call-history/CallSessionsList.tsx:51`, `src/pages/CallHistory.tsx:64` → E123
- `G1-25` Encaixar as linhas do Histórico no celular (Correção, impacto A) — `src/components/call-history/CallSessionsList.tsx:45`, `src/components/call-history/CallSessionsList.tsx:63`, `src/components/call-history/CallSessionsList.tsx:68` → E071
- `G1-26` Mostrar mais chamadas por tela no Histórico (Ajuste, impacto A) — `src/components/call-history/CallSessionsList.tsx:45`, `src/components/call-history/CallSessionsList.tsx:127`, `src/components/call-history/CallSessionsList.tsx:128` → E071
- `G1-27` Não exibir zeros e oferecer nova tentativa quando o Histórico falha (Ajuste, impacto M) — `src/pages/CallHistory.tsx:100`, `src/pages/CallHistory.tsx:106`, `src/pages/CallHistory.tsx:112` → E115
- `G1-28` Guardar os filtros do Histórico no endereço (Ajuste, impacto M **NV**) — `src/hooks/useCallHistory.ts:64`, `src/hooks/useCallHistory.ts:67`, `src/hooks/useCallHistory.ts:68` → E140

### `/inbox`

- `G1-29` Fazer a lista e a conversa rolarem dentro da Caixa de Entrada (Correção, impacto A) — `src/pages/Inbox.tsx:125`, `src/pages/Inbox.tsx:127`, `src/pages/Inbox.tsx:165` → E003
- `G1-30` Alternar entre lista e conversa na Caixa de Entrada no celular (Ajuste, impacto A) — `src/pages/Inbox.tsx:127`, `src/pages/Inbox.tsx:230`, `src/pages/Inbox.tsx:182` → E072
- `G1-31` Traduzir rótulos e textos internos da Caixa de Entrada (Correção, impacto M) — `src/pages/Inbox.tsx:207`, `src/pages/Inbox.tsx:211`, `src/pages/Inbox.tsx:120` → backlog
- `G1-32` Tratar falha e vazio na Caixa de Entrada (Correção, impacto A) — `src/pages/Inbox.tsx:67`, `src/pages/Inbox.tsx:72`, `src/pages/Inbox.tsx:173` → E115
- `G1-33` Guardar conversa aberta e filtros da Caixa de Entrada no endereço (Ajuste, impacto M **NV**) — `src/pages/Inbox.tsx:59`, `src/pages/Inbox.tsx:60`, `src/pages/Inbox.tsx:61` → E140

### `/callbacks`

- `G1-34` Usar a altura da tela na lista de Retornos (Ajuste, impacto A) — `src/components/callbacks/ScheduledCallbacksList.tsx:212`, `src/components/callbacks/ScheduledCallbacksList.tsx:179`, `src/pages/Callbacks.tsx:10` → E073
- `G1-35` Encaixar cabeçalho, abas e linhas de Retornos no celular (Correção, impacto A) — `src/components/callbacks/ScheduledCallbacksList.tsx:176`, `src/components/callbacks/ScheduledCallbacksList.tsx:196`, `src/components/callbacks/ScheduledCallbacksList.tsx:324` → E073
- `G1-36` Pedir confirmação ao cancelar ou excluir um Retorno (Correção, impacto A **NV**) — `src/components/callbacks/ScheduledCallbacksList.tsx:378`, `src/components/callbacks/ScheduledCallbacksList.tsx:384`, `src/components/callbacks/ScheduledCallbacksList.tsx:118` → E125
- `G1-37` Diferenciar falha de lista vazia em Retornos (Correção, impacto A) — `src/hooks/useScheduledCallbacks.ts:65`, `src/hooks/useScheduledCallbacks.ts:66`, `src/components/callbacks/ScheduledCallbacksList.tsx:217` → E115
- `G1-38` Padronizar a palavra Retorno e os acentos na tela de Retornos (Padronização, impacto M) — `src/pages/Callbacks.tsx:10`, `src/components/callbacks/ScheduledCallbacksList.tsx:187`, `src/components/callbacks/ScheduleCallbackDialog.tsx:174` → backlog

### `/dialer`

- `G1-39` Conter os cartões de campanha do Discador no celular (Correção, impacto A) — `src/components/dialer/PredictiveDialerPanel.tsx:214`, `src/components/dialer/PredictiveDialerPanel.tsx:145`, `src/components/dialer/PredictiveDialerPanel.tsx:218` → E090
- `G1-40` Preencher a faixa vazia da Campanha Ativa no Discador (Ajuste, impacto A) — `src/components/dialer/PredictiveDialerPanel.tsx:156`, `src/components/dialer/PredictiveDialerPanel.tsx:157`, `src/components/dialer/PredictiveDialerPanel.tsx:222` → E090
- `G1-41` Permitir voltar à lista de campanhas no Discador (Correção, impacto A **NV**) — `src/components/dialer/PredictiveDialerPanel.tsx:203`, `src/components/dialer/PredictiveDialerPanel.tsx:216`, `src/components/dialer/PredictiveDialerPanel.tsx:100` → backlog
- `G1-42` Mostrar erro ao carregar campanhas no Discador (Correção, impacto A) — `src/hooks/usePredictiveDialer.ts:95`, `src/components/dialer/PredictiveDialerPanel.tsx:207`, `src/components/dialer/PredictiveDialerPanel.tsx:211` → E115
- `G1-43` Confirmar a retirada de contato e corrigir rótulos do Discador (Correção, impacto A **NV**) — `src/components/dialer/PredictiveDialerPanel.tsx:87`, `src/components/dialer/PredictiveDialerPanel.tsx:183`, `src/components/dialer/PredictiveDialerPanel.tsx:83` → E125
- `G1-44` Dar título próprio a cada uma das duas telas do Discador Preditivo (Ajuste, impacto M) — `src/components/layout/AppSidebar.tsx:24`, `src/components/layout/AppSidebar.tsx:121`, `src/components/dialer/PredictiveDialerPanel.tsx:147` → backlog

### `/dialer/predictive`

- `G1-45` Tratar valores ausentes e falhas no Ritmo automático (Correção, impacto A) — `src/pages/PredictiveDialer.tsx:49`, `src/pages/PredictiveDialer.tsx:52`, `src/pages/PredictiveDialer.tsx:53` → E122
- `G1-46` Encaixar os controles do Ritmo automático no celular (Correção, impacto A) — `src/pages/PredictiveDialer.tsx:69`, `src/pages/PredictiveDialer.tsx:71`, `src/pages/PredictiveDialer.tsx:57` → backlog
- `G1-47` Trocar jargão e explicar o alcance do ajuste no Ritmo automático (Correção, impacto M) — `src/pages/PredictiveDialer.tsx:62`, `src/pages/PredictiveDialer.tsx:77`, `src/pages/PredictiveDialer.tsx:82` → backlog

### `/call-park`

- `G1-48` Alinhar cabeçalho e cartões do Estacionamento (Ajuste, impacto A) — `src/pages/CallPark.tsx:92`, `src/components/park/ParkOrbitCard.tsx:57`, `src/components/park/ParkOrbitCard.tsx:58` → E089
- `G1-49` Impedir que nome longo de órbita estique a página no celular (Correção, impacto M) — `src/pages/CallPark.tsx:140`, `src/components/park/ParkOrbitCard.tsx:61`, `src/components/park/ParkOrbitCard.tsx:59` → E089
- `G1-50` Separar erro de vazio e guiar a criação no Estacionamento (Correção, impacto M) — `src/pages/CallPark.tsx:119`, `src/pages/CallPark.tsx:134`, `src/pages/CallPark.tsx:136` → backlog

### `/blf`

- `G1-51` Conter os cartões de ramal do Painel BLF no celular (Correção, impacto A) — `src/pages/BlfBoard.tsx:88`, `src/pages/BlfBoard.tsx:78` → E088
- `G1-52` Mostrar o nome completo do ramal no Painel BLF (Ajuste, impacto A) — `src/components/blf/BlfLampCard.tsx:73`, `src/components/blf/BlfLampCard.tsx:88`, `src/components/blf/BlfLampCard.tsx:89` → E088
- `G1-53` Explicar vazio, erro e filtro no Painel BLF (Correção, impacto M) — `src/pages/BlfBoard.tsx:83`, `src/pages/BlfBoard.tsx:85`, `src/pages/BlfBoard.tsx:68` → backlog

### `/voicemail`

- `G1-54` Encaixar as mensagens do Correio de Voz no celular (Correção, impacto A) — `src/pages/Voicemail.tsx:155`, `src/pages/Voicemail.tsx:156`, `src/pages/Voicemail.tsx:161` → E074
- `G1-55` Avisar quando o Correio de Voz não carrega (Correção, impacto A) — `src/pages/Voicemail.tsx:41`, `src/pages/Voicemail.tsx:93`, `src/pages/Voicemail.tsx:149` → E115
- `G1-56` Transformar os cartões do Correio de Voz em filtros claros (Ajuste, impacto M) — `src/pages/Voicemail.tsx:100`, `src/pages/Voicemail.tsx:111`, `src/pages/Voicemail.tsx:122` → E074
- `G1-57` Mostrar mais recados por tela no Correio de Voz (Ajuste, impacto M) — `src/pages/Voicemail.tsx:99`, `src/pages/Voicemail.tsx:154`, `src/pages/Voicemail.tsx:174` → E074

### `/notifications`

- `G1-58` Trazer ações e abas de Notificações para dentro da tela no celular (Correção, impacto A) — `src/pages/NotificationCenter.tsx:66`, `src/pages/NotificationCenter.tsx:88`, `src/pages/NotificationCenter.tsx:113` → backlog
- `G1-59` Orientar em vazio, carregamento e erro de Notificações (Correção, impacto A) — `src/components/notification-center/useNotificationCenter.ts:117`, `src/components/notification-center/NotificationList.tsx:42`, `src/components/notification-center/NotificationList.tsx:47` → E115
- `G1-60` Confirmar ou permitir desfazer a exclusão de Notificação (Correção, impacto M **NV**) — `src/components/notification-center/NotificationList.tsx:129`, `src/pages/NotificationCenter.tsx:61`, `src/components/notification-center/NotificationList.tsx:102` → backlog
- `G1-61` Guardar aba e filtros de Notificações no endereço (Ajuste, impacto M **NV**) — `src/pages/NotificationCenter.tsx:26`, `src/pages/NotificationCenter.tsx:25`, `src/pages/NotificationCenter.tsx:24` → backlog
- `G1-62` Ligar rótulos às chaves em Preferências de Notificações (Correção, impacto M **NV**) — `src/components/notification-center/PreferencesPanel.tsx:48`, `src/components/notification-center/PreferencesPanel.tsx:51`, `src/components/notification-center/PreferencesPanel.tsx:86` → backlog

### `/analytics`

- `g2-analytics-erro` Avisar quando a leitura falha na Análise de Chamadas (Correção, impacto A) — `src/hooks/useCallAnalytics.ts:48`, `src/hooks/useCallAnalytics.ts:133`, `src/pages/CallAnalytics.tsx:13` → E116
- `g2-analytics-periodo-grafico` Fazer "Chamadas por Dia" seguir o período escolhido na Análise de Chamadas (Correção, impacto M) — `src/hooks/useCallAnalytics.ts:109`, `src/pages/call-analytics/CallsByDayChart.tsx:15`, `src/hooks/useCallAnalytics.ts:28` → backlog
- `g2-analytics-vazio` Orientar quando não há dados na Análise de Chamadas (Ajuste, impacto M) — `src/pages/call-analytics/CallsByDayChart.tsx:18`, `src/pages/call-analytics/KpiCards.tsx:56`, `src/pages/call-analytics/KpiCards.tsx:62` → backlog

### `/alerts`

- `g2-alerts-lista-abaixo` Trazer a lista de alertas para a primeira tela na Central de Alertas (Ajuste, impacto A) — `src/pages/Alerts.tsx:19`, `src/pages/Alerts.tsx:41`, `src/pages/Alerts.tsx:46` → E077
- `g2-alerts-celular-quebra` Corrigir o gráfico e a lista que saem da tela no celular na Central de Alertas (Correção, impacto A) — `src/components/alerts/AlertsTrendChart.tsx:146`, `src/components/alerts/AlertsTrendChart.tsx:158`, `src/components/alerts/ContactAlertsList.tsx:103` → E077
- `g2-alerts-excluir` Pedir confirmação ao excluir alertas na Central de Alertas (Correção, impacto A **NV**) — `src/components/alerts/ContactAlertsList.tsx:73`, `src/components/alerts/ContactAlertsList.tsx:149`, `src/hooks/useAlerts.ts:171` → E125
- `g2-alerts-erro` Separar falha de "nenhum alerta" na Central de Alertas (Correção, impacto A) — `src/hooks/useAlerts.ts:101`, `src/hooks/useAlerts.ts:106`, `src/hooks/useAlerts.ts:157` → E116
- `g2-alerts-acessivel` Dar nome, tamanho e contraste aos controles da lista de alertas (Ajuste, impacto M) — `src/components/alerts/ContactAlertsList.tsx:95`, `src/components/alerts/ContactAlertsList.tsx:108`, `src/components/alerts/CallAlertsList.tsx:102` → E138
- `g2-alerts-filtro-tipo` Limpar o filtro de tipo ao trocar de aba na Central de Alertas (Correção, impacto M **NV**) — `src/pages/Alerts.tsx:106`, `src/pages/Alerts.tsx:73`, `src/pages/Alerts.tsx:95` → backlog

### `/alert-history`

- `g2-alerthist-corte` Mostrar a mensagem inteira no Histórico de Alertas (Correção, impacto A) — `src/pages/AlertHistory.tsx:108`, `src/pages/AlertHistory.tsx:115`, `src/pages/AlertHistory.tsx:116` → E019
- `g2-alerthist-proporcao` Compactar indicadores e gráficos para a lista subir no Histórico de Alertas (Ajuste, impacto M) — `src/pages/AlertHistory.tsx:59`, `src/pages/AlertHistory.tsx:63`, `src/pages/AlertHistory.tsx:70` → backlog
- `g2-alerthist-estados` Separar falha, vazio e filtro sem resultado no Histórico de Alertas (Correção, impacto A) — `src/hooks/useAlertHistory.ts:76`, `src/pages/AlertHistory.tsx:110`, `src/pages/AlertHistory.tsx:71` → E116
- `g2-alerthist-tipo-cru` Traduzir o tipo e nomear os filtros no Histórico de Alertas (Padronização, impacto M) — `src/pages/AlertHistory.tsx:99`, `src/pages/AlertHistory.tsx:116`, `src/pages/AlertHistory.tsx:97` → backlog

### `/ranking`

- `g2-ranking-tabela-abaixo` Trazer o Ranking Completo para o começo da tela de Ranking (Ajuste, impacto A) — `src/pages/AgentRanking.tsx:87`, `src/pages/AgentRanking.tsx:88`, `src/pages/AgentRanking.tsx:91` → E092
- `g2-ranking-conquistas-icone` Desenhar o ícone e o nome das conquistas no Ranking (Correção, impacto A) — `src/components/gamification/BadgeCard.tsx:29`, `src/components/gamification/BadgeCard.tsx:15`, `src/components/gamification/BadgeCard.tsx:30` → E022
- `g2-ranking-nome-longo` Impedir que nomes longos estourem resumo e pódio no Ranking (Correção, impacto M) — `src/components/ranking/AgentSummaryStats.tsx:17`, `src/components/ranking/AgentSummaryStats.tsx:54`, `src/components/ranking/AgentPodium.tsx:25` → E022
- `g2-ranking-tabela-alinhamento` Alinhar colunas e cores da tabela do Ranking (Padronização, impacto B) — `src/components/ranking/AgentRankingTable.tsx:48`, `src/components/ranking/AgentRankingTable.tsx:52`, `src/components/ranking/AgentRankingTable.tsx:72` → E055
- `g2-ranking-erro-tentar` Oferecer "Tentar novamente" e esconder conquistas quando o Ranking falha (Ajuste, impacto M) — `src/pages/AgentRanking.tsx:77`, `src/pages/AgentRanking.tsx:94`, `src/components/gamification/BadgesShowcase.tsx:64` → backlog

### `/reports`

- `g2-reports-erro` Mostrar falha em vez de blocos cinza na tela de Relatórios (Correção, impacto A) — `src/pages/Reports.tsx:49`, `src/pages/Reports.tsx:52`, `src/pages/Reports.tsx:70` → E116
- `g2-reports-vazio-exportar` Tratar relatório sem dados e bloquear exportação vazia em Relatórios (Correção, impacto A) — `src/pages/Reports.tsx:220`, `src/pages/Reports.tsx:262`, `src/pages/Reports.tsx:290` → backlog
- `g2-reports-graficos-leitura` Explicar cores, período e nomes nos gráficos de Relatórios (Ajuste, impacto M) — `src/pages/Reports.tsx:222`, `src/pages/Reports.tsx:243`, `src/pages/Reports.tsx:71` → backlog
- `g2-reports-abas-celular` Caber as três abas de Relatórios no celular (Correção, impacto M) — `src/pages/Reports.tsx:205`, `src/pages/Reports.tsx:206`, `src/pages/Reports.tsx:207` → backlog
- `g2-paineis-url` Guardar período e aba no endereço em Relatórios e nos demais painéis de gestão (Padronização, impacto M **NV**) — `src/pages/Reports.tsx:48`, `src/pages/Reports.tsx:204`, `src/pages/ExecutiveDashboard.tsx:38` → E140

### `/recordings`

- `g2-recordings-densidade` Mostrar mais gravações por tela em Gravações (Ajuste, impacto A) — `src/pages/Recordings.tsx:46`, `src/pages/Recordings.tsx:52`, `src/pages/Recordings.tsx:84` → E078
- `g2-recordings-celular` Deixar ouvir e baixar ao alcance no celular em Gravações (Correção, impacto A) — `src/pages/Recordings.tsx:47`, `src/pages/Recordings.tsx:106`, `src/pages/Recordings.tsx:122` → E078
- `g2-recordings-tocador` Manter o tocador visível ao ouvir uma gravação (Ajuste, impacto M **NV**) — `src/pages/Recordings.tsx:55`, `src/pages/Recordings.tsx:56`, `src/pages/Recordings.tsx:61` → E078
- `g2-recordings-erro-excluir` Separar falha de vazio e identificar a gravação ao excluir (Correção, impacto A) — `src/hooks/useRecordings.ts:72`, `src/pages/Recordings.tsx:98`, `src/pages/Recordings.tsx:101` → E116

### `/hold-metrics`

- `g2-holdmetrics-celular` Encaixar cabeçalho, abas e detalhes de Métricas de Espera no celular (Correção, impacto A) — `src/pages/HoldMetrics.tsx:30`, `src/pages/HoldMetrics.tsx:36`, `src/pages/HoldMetrics.tsx:82` → backlog
- `g2-holdmetrics-graficos` Dar unidade, legenda e nomes aos gráficos de Métricas de Espera (Ajuste, impacto M) — `src/pages/HoldMetrics.tsx:97`, `src/pages/HoldMetrics.tsx:99`, `src/pages/HoldMetrics.tsx:100` → backlog
- `g2-holdmetrics-textos` Trocar "hold" e termos de banco por português em Métricas de Espera (Ajuste, impacto M) — `src/pages/HoldMetrics.tsx:33`, `src/pages/HoldMetrics.tsx:56`, `src/pages/HoldMetrics.tsx:57` → backlog
- `g2-holdmetrics-estados` Mostrar falha e vazio em Métricas de Espera (Correção, impacto A) — `src/hooks/useHoldMetrics.ts:27`, `src/hooks/useHoldMetrics.ts:103`, `src/pages/HoldMetrics.tsx:93` → E116

### `/hold-alerts`

- `g2-holdalerts-tabela-cabe` Fazer a tabela de Alertas de Espera caber e aparecer na primeira tela (Ajuste, impacto A) — `src/components/hold-alerts/HoldAlertStatsCards.tsx:23`, `src/components/hold-alerts/HoldAlertStatsCards.tsx:29`, `src/components/hold-alerts/HoldAlertsFilters.tsx:30` → E093
- `g2-holdalerts-lido` Trocar o X por um sinal de "lido" e escrever o status nos Alertas de Espera (Correção, impacto M) — `src/components/hold-alerts/HoldAlertsTable.tsx:110`, `src/components/hold-alerts/HoldAlertsTable.tsx:74`, `src/components/hold-alerts/HoldAlertsTable.tsx:76` → backlog
- `g2-holdalerts-estados` Separar falha de vazio e permitir limpar filtros nos Alertas de Espera (Correção, impacto A) — `src/pages/HoldAlerts.tsx:24`, `src/components/hold-alerts/HoldAlertsTable.tsx:46`, `src/components/hold-alerts/HoldAlertsTable.tsx:50` → E116

### `/hold-settings`

- `g2-holdsettings-salvar-celular` Trazer "Salvar Alterações" para dentro da tela do celular nos Alertas de Espera (Correção, impacto A) — `src/pages/HoldAlertSettings.tsx:105`, `src/pages/HoldAlertSettings.tsx:107`, `src/pages/HoldAlertSettings.tsx:108` → E010
- `g2-holdsettings-vazio-erro` Dar saída quando as configurações de espera não carregam (Correção, impacto A) — `src/pages/HoldAlertSettings.tsx:94`, `src/pages/HoldAlertSettings.tsx:97`, `src/pages/HoldAlertSettings.tsx:53` → E116
- `g2-holdsettings-textos-nomes` Traduzir avisos e nomear chaves e controles dos Alertas de Espera (Ajuste, impacto M) — `src/pages/HoldAlertSettings.tsx:151`, `src/pages/HoldAlertSettings.tsx:166`, `src/pages/HoldAlertSettings.tsx:198` → backlog

### `/executive`

- `g2-executive-hierarquia` Dar ordem e peso aos indicadores do Painel Executivo (Ajuste, impacto A) — `src/components/executive/KPICards.tsx:25`, `src/components/executive/KPICards.tsx:52`, `src/components/executive/KPICards.tsx:140` → E091
- `g2-executive-metas-compactas` Resumir as metas por agente no Painel Executivo (Ajuste, impacto M) — `src/components/executive/GoalsComparisonSection.tsx:32`, `src/components/executive/GoalsComparisonSection.tsx:50`, `src/components/executive/GoalsComparisonSection.tsx:57` → E091
- `g2-executive-celular` Conter textos e botões que passam dos cards no Painel Executivo no celular (Correção, impacto A) — `src/components/executive/OutboundComplianceCard.tsx:40`, `src/components/executive/OutboundComplianceCard.tsx:50`, `src/components/executive/ConversationIntelligenceCard.tsx:117` → E091
- `g2-executive-graficos-buraco` Fechar o buraco e igualar os gráficos do Painel Executivo (Ajuste, impacto M) — `src/components/executive/DashboardCharts.tsx:115`, `src/components/executive/DashboardCharts.tsx:56`, `src/components/executive/DashboardCharts.tsx:85` → E091
- `g2-executive-periodo-claro` Mostrar o período real de cada bloco e "sem dados" no Painel Executivo (Correção, impacto A) — `src/pages/ExecutiveDashboard.tsx:80`, `src/components/executive/ConversationIntelligenceCard.tsx:31`, `src/components/executive/DashboardCharts.tsx:28` → backlog
- `g2-executive-textos-cores` Traduzir títulos e usar cores do tema no Painel Executivo (Ajuste, impacto M) — `src/components/executive/ConversationIntelligenceCard.tsx:109`, `src/components/executive/ConversationIntelligenceCard.tsx:120`, `src/components/executive/ForecastCard.tsx:44` → backlog
- `g2-executive-card-teclado` Abrir o card de Tradução pelo teclado no Painel Executivo (Correção, impacto B) — `src/components/executive/MultilingualDashboardCard.tsx:47` → E139

### `/queue-dashboard`

- `g2-queue-metas-peso` Resumir as metas para os números da fila aparecerem no painel de Métricas de Fila (Ajuste, impacto A) — `src/pages/QueueMetricsDashboard.tsx:83`, `src/pages/QueueMetricsDashboard.tsx:90`, `src/pages/QueueMetricsDashboard.tsx:96` → E075
- `g2-queue-metas-nome-longo` Conter o nome da meta e o ícone de status em Métricas de Fila (Correção, impacto M) — `src/pages/QueueMetricsDashboard.tsx:92`, `src/pages/QueueMetricsDashboard.tsx:93`, `src/pages/QueueMetricsDashboard.tsx:22` → E075
- `g2-queue-avisos-cobrem` Juntar os avisos de meta crítica em um só em Métricas de Fila (Ajuste, impacto M) — `src/hooks/useQueueMetrics.ts:133`, `src/hooks/useQueueMetrics.ts:135`, `src/pages/QueueMetricsDashboard.tsx:73` → backlog
- `g2-queue-carregando-erro` Mostrar carregamento e esconder abas vazias em Métricas de Fila (Ajuste, impacto M) — `src/pages/QueueMetricsDashboard.tsx:104`, `src/pages/QueueMetricsDashboard.tsx:54` → backlog
- `g2-queue-metas-config` Confirmar exclusão e nomear controles na aba Configurações de Métricas de Fila (Correção, impacto A **NV**) — `src/components/dashboard/DashboardGoalsSettings.tsx:84`, `src/hooks/useDashboardGoals.ts:102`, `src/components/dashboard/DashboardGoalsSettings.tsx:82` → E125

### `/call-queues`

- `g2-callqueues-celular` Encaixar os cartões de fila na tela do celular em Filas de Atendimento (Correção, impacto A) — `src/pages/CallQueues.tsx:151`, `src/components/queues/QueueCard.tsx:39`, `src/components/queues/QueueCard.tsx:47` → E076
- `g2-callqueues-cartao` Compactar o cartão de fila e tirar o peso do botão Remover (Ajuste, impacto M) — `src/components/queues/QueueCard.tsx:62`, `src/components/queues/QueueCard.tsx:61`, `src/components/queues/QueueCard.tsx:115` → E076
- `g2-callqueues-resumo` Reescrever o resumo de membros sem termos de banco em Filas de Atendimento (Ajuste, impacto M) — `src/components/queues/QueueMembershipSummary.tsx:34`, `src/components/queues/QueueMembershipSummary.tsx:29`, `src/components/queues/QueueMembershipSummary.tsx:31` → backlog
- `g2-callqueues-audio-excluir` Confirmar antes de apagar um áudio da biblioteca de filas (Correção, impacto A) — `src/components/queues/QueueAudioLibrary.tsx:301` → E125
- `g2-callqueues-erro` Não mostrar "nenhuma fila" junto da falha em Filas de Atendimento (Correção, impacto A **NV**) — `src/pages/CallQueues.tsx:129`, `src/pages/CallQueues.tsx:144`, `src/pages/CallQueues.tsx:147` → E116

### `/ring-groups`

- `g2-ringgroups-participantes` Mostrar o nome de quem participa dos Grupos de Toque (Correção, impacto A) — `src/components/ringgroups/RingGroupCard.tsx:159`, `src/components/ringgroups/RingGroupCard.tsx:161`, `src/components/ringgroups/RingGroupCard.tsx:171` → E020
- `g2-ringgroups-celular-longo` Impedir que nome longo estoure o cartão de Grupos de Toque (Correção, impacto M) — `src/pages/RingGroups.tsx:166`, `src/components/ringgroups/RingGroupCard.tsx:97` → E020
- `g2-ringgroups-cartao` Reduzir o cartão e igualar os controles em Grupos de Toque (Ajuste, impacto M) — `src/components/ringgroups/RingGroupCard.tsx:116`, `src/components/ringgroups/RingGroupCard.tsx:117`, `src/components/ringgroups/RingGroupCard.tsx:171` → backlog
- `g2-ringgroups-rotulos` Nomear os controles de cada participante em Grupos de Toque (Correção, impacto A **NV**) — `src/components/ringgroups/RingGroupCard.tsx:165`, `src/components/ringgroups/RingGroupCard.tsx:167`, `src/components/ringgroups/RingGroupCard.tsx:185` → E138
- `g2-ringgroups-estados` Completar vazio e falha em Grupos de Toque (Ajuste, impacto M) — `src/pages/RingGroups.tsx:161`, `src/pages/RingGroups.tsx:142`, `src/pages/RingGroups.tsx:157` → backlog

### `/queue-metrics-settings`

- `g2-qms-salvar-celular` Trazer "Salvar Alterações" para dentro da tela do celular nos Alertas de Fila (Correção, impacto A) — `src/pages/QueueMetricsAlertSettings.tsx:39`, `src/pages/QueueMetricsAlertSettings.tsx:42`, `src/pages/QueueMetricsAlertSettings.tsx:49` → E010
- `g2-qms-textos` Trocar "threshold", "Warning" e "Critical" por português nos Alertas de Fila (Ajuste, impacto M) — `src/pages/QueueMetricsAlertSettings.tsx:46`, `src/components/queue-alerts/WaitTimeThresholdCard.tsx:32`, `src/components/queue-alerts/WaitTimeThresholdCard.tsx:53` → backlog
- `g2-qms-altura` Reunir os limites para caber em menos rolagem nos Alertas de Fila (Ajuste, impacto M) — `src/pages/QueueMetricsAlertSettings.tsx:59`, `src/pages/QueueMetricsAlertSettings.tsx:60`, `src/pages/QueueMetricsAlertSettings.tsx:64` → E094
- `g2-qms-nomes-estado` Nomear chave, campos e controles e avisar alteração não salva nos Alertas de Fila (Correção, impacto M) — `src/components/queue-alerts/StatusToggleCard.tsx:39`, `src/components/queue-alerts/WaitTimeThresholdCard.tsx:35`, `src/components/queue-alerts/WaitTimeThresholdCard.tsx:28` → backlog

### `/financial-impact`

- `g2-financeiro-kpi-estoura` Fazer os valores em reais caberem nos indicadores de Impacto Financeiro (Correção, impacto A) — `src/pages/FinancialImpact.tsx:97`, `src/pages/FinancialImpact.tsx:119`, `src/pages/FinancialImpact.tsx:109` → E021
- `g2-financeiro-erro` Avisar falha em vez de R$ 0,00 em Impacto Financeiro (Correção, impacto A) — `src/pages/FinancialImpact.tsx:35`, `src/pages/FinancialImpact.tsx:41`, `src/components/financial/AgentFinancialLeaderboard.tsx:19` → E116
- `g2-financeiro-proporcao` Subir o ranking e dar respiro em Impacto Financeiro (Ajuste, impacto M) — `src/pages/FinancialImpact.tsx:133`, `src/pages/FinancialImpact.tsx:97`, `src/pages/FinancialImpact.tsx:113` → backlog
- `g2-financeiro-textos-vazio` Traduzir termos e tratar gráfico vazio em Impacto Financeiro (Ajuste, impacto M) — `src/pages/FinancialImpact.tsx:45`, `src/pages/FinancialImpact.tsx:46`, `src/pages/FinancialImpact.tsx:78` → backlog
- `g2-financeiro-celular-tabela` Priorizar receita e lucro na tabela de Impacto Financeiro no celular (Ajuste, impacto M) — `src/components/financial/AgentFinancialLeaderboard.tsx:58`, `src/components/financial/AgentFinancialLeaderboard.tsx:64`, `src/components/financial/AgentFinancialLeaderboard.tsx:82` → backlog

### `/deals`

- `g3-01` Devolver o respiro de 24px entre as seções nas telas de CRM, atendimento e equipe (Correção, impacto A) — `src/components/layout/NeonPageLayout.tsx:13`, `src/components/layout/NeonPageLayout.tsx:17` → E009
- `g3-02` Traduzir a trilha de navegação das telas do grupo (Correção, impacto M) — `src/components/ui/breadcrumb-nav.tsx:18`, `src/components/ui/breadcrumb-nav.tsx:72` → E131
- `g3-03` Desfazer a sobreposição das colunas do quadro de Oportunidades (Correção, impacto A) — `src/pages/Deals.tsx:126`, `src/pages/Deals.tsx:128` → E015
- `g3-04` Quebrar o cabeçalho de Oportunidades no celular (Correção, impacto A) — `src/pages/Deals.tsx:87` → E010
- `g3-05` Separar carregando, vazio e erro em Oportunidades (Correção, impacto A) — `src/hooks/useDeals.ts:63`, `src/pages/Deals.tsx:124`, `src/pages/Deals.tsx:136` → E117
- `g3-06` Dar nome aos campos e botões de Oportunidades (Correção, impacto M **NV**) — `src/pages/Deals.tsx:99`, `src/pages/Deals.tsx:110`, `src/pages/Deals.tsx:149` → E137
- `g3-07` Escrever Oportunidades em português e com um só nome (Ajuste, impacto M) — `src/pages/Deals.tsx:89`, `src/pages/Deals.tsx:90`, `src/pages/Deals.tsx:119` → backlog

### `/accounts`

- `g3-08` Reorganizar a linha da conta no celular e segurar o valor total no cartão (Correção, impacto A) — `src/pages/Accounts.tsx:111`, `src/components/accounts/AccountJourneyControl.tsx:71`, `src/pages/Accounts.tsx:68` → E095
- `g3-09` Limitar os sinais de risco para a Carteira aparecer na primeira tela (Ajuste, impacto A) — `src/components/accounts/ChurnSignalsPanel.tsx:28`, `src/components/accounts/ChurnSignalsPanel.tsx:36`, `src/components/accounts/ChurnSignalsPanel.tsx:37` → E095
- `g3-10` Traduzir etapas, sinais e siglas de Contas (Correção, impacto M) — `src/components/accounts/ChurnSignalsPanel.tsx:42`, `src/components/accounts/ChurnSignalsPanel.tsx:44`, `src/pages/Accounts.tsx:48` → backlog
- `g3-11` Diferenciar erro, filtro sem resultado e base vazia em Contas (Correção, impacto A) — `src/pages/Accounts.tsx:105`, `src/pages/Accounts.tsx:107`, `src/hooks/useAccounts.ts:90` → E117
- `g3-12` Guardar busca e filtro de Contas no endereço e nomear os controles (Ajuste, impacto M **NV**) — `src/pages/Accounts.tsx:25`, `src/pages/Accounts.tsx:26`, `src/pages/Accounts.tsx:89` → backlog

### `/cadences`

- `g3-13` Impedir que os cartões de Cadências estourem a tela (Correção, impacto A) — `src/pages/Cadences.tsx:254`, `src/pages/Cadences.tsx:259`, `src/pages/Cadences.tsx:261` → E096
- `g3-14` Reduzir botões e limitar a lista de inscritos em Cadências (Ajuste, impacto M) — `src/pages/Cadences.tsx:304`, `src/pages/Cadences.tsx:307`, `src/pages/Cadences.tsx:320` → E096
- `g3-15` Pedir confirmação ao cancelar inscrição em Cadências (Correção, impacto A **NV**) — `src/pages/Cadences.tsx:388`, `src/pages/Cadences.tsx:515` → E126
- `g3-16` Mostrar erro e esqueleto em Cadências (Correção, impacto A) — `src/hooks/useCadences.ts:74`, `src/pages/Cadences.tsx:245` → E117
- `g3-17` Traduzir o tipo do passo e ligar os rótulos em Cadências (Correção, impacto M) — `src/pages/Cadences.tsx:302`, `src/pages/Cadences.tsx:311`, `src/pages/Cadences.tsx:361` → backlog

### `/trackers`

- `g3-18` Quebrar cabeçalho e cartões de Trackers no celular (Correção, impacto A) — `src/pages/Trackers.tsx:106`, `src/pages/Trackers.tsx:111`, `src/pages/Trackers.tsx:113` → E096
- `g3-19` Encurtar os cartões de Trackers (Ajuste, impacto A) — `src/pages/Trackers.tsx:58`, `src/pages/Trackers.tsx:59`, `src/pages/Trackers.tsx:60` → E096
- `g3-20` Nomear o liga-desliga, o período e os campos de Trackers (Correção, impacto M **NV**) — `src/pages/Trackers.tsx:159`, `src/pages/Trackers.tsx:113`, `src/pages/Trackers.tsx:123` → E137
- `g3-21` Explicar o vazio e o erro de Trackers (Correção, impacto M) — `src/pages/Trackers.tsx:150`, `src/pages/Trackers.tsx:148`, `src/hooks/useTrackers.ts:35` → backlog
- `g3-22` Escrever Trackers em português (Ajuste, impacto M) — `src/pages/Trackers.tsx:108`, `src/pages/Trackers.tsx:30`, `src/pages/Trackers.tsx:134` → backlog

### `/renewals`

- `g3-23` Corrigir a escrita de Renovações (Correção, impacto M) — `src/pages/Renewals.tsx:27`, `src/pages/Renewals.tsx:40`, `src/pages/Renewals.tsx:84` → backlog
- `g3-24` Dizer há quantos dias a renovação venceu e qual é o tipo certo (Correção, impacto M **NV**) — `src/pages/Renewals.tsx:17`, `src/pages/Renewals.tsx:22`, `src/pages/Renewals.tsx:40` → backlog
- `g3-25` Orientar o vazio e avisar o erro em Renovações (Correção, impacto A) — `src/pages/Renewals.tsx:112`, `src/pages/Renewals.tsx:129`, `src/hooks/useRenewals.ts:37` → E117

### `/success-plans`

- `g3-26` Mostrar status e datas dos planos em português (Correção, impacto M) — `src/pages/SuccessPlans.tsx:104`, `src/pages/SuccessPlans.tsx:138`, `src/pages/SuccessPlans.tsx:149` → backlog
- `g3-27` Afinar a barra e impedir que ícone e data encolham nos Planos (Ajuste, impacto M) — `src/pages/SuccessPlans.tsx:103`, `src/pages/SuccessPlans.tsx:137`, `src/pages/SuccessPlans.tsx:149` → backlog
- `g3-28` Dar saída ao vazio e ao erro dos Planos (Ajuste, impacto M) — `src/pages/SuccessPlans.tsx:87`, `src/pages/SuccessPlans.tsx:92`, `src/pages/SuccessPlans.tsx:85` → backlog

### `/knowledge`

- `g3-29` Tirar o erro da Base de Conhecimento do carregamento sem fim (Correção, impacto A) — `src/pages/Knowledge.tsx:34`, `src/pages/Knowledge.tsx:148`, `src/pages/Knowledge.tsx:149` → E117
- `g3-30` Dar rótulo aos campos da Base de Conhecimento e avisar o que falta (Correção, impacto M **NV**) — `src/pages/Knowledge.tsx:69`, `src/pages/Knowledge.tsx:119`, `src/pages/Knowledge.tsx:127` → E137
- `g3-31` Nivelar título, selos e nomes da Base de Conhecimento (Ajuste, impacto M) — `src/pages/Knowledge.tsx:91`, `src/pages/Knowledge.tsx:160`, `src/pages/Knowledge.tsx:161` → backlog

### `/routing-rules`

- `g3-32` Desfazer a sobreposição das regras de roteamento no celular (Correção, impacto A) — `src/pages/RoutingRules.tsx:67`, `src/pages/RoutingRules.tsx:68`, `src/pages/RoutingRules.tsx:69` → E097
- `g3-33` Pedir confirmação ao excluir regra de roteamento (Correção, impacto A **NV**) — `src/pages/RoutingRules.tsx:98` → E126
- `g3-34` Dar nome ao liga-desliga, à lixeira e aos campos das regras (Correção, impacto M **NV**) — `src/pages/RoutingRules.tsx:86`, `src/pages/RoutingRules.tsx:98`, `src/pages/RoutingRules.tsx:114` → E138
- `g3-35` Mostrar carregando, erro e condição inválida nas regras (Correção, impacto A) — `src/pages/RoutingRules.tsx:20`, `src/pages/RoutingRules.tsx:62`, `src/pages/RoutingRules.tsx:33` → E117
- `g3-36` Compactar as regras e traduzir canal e contagem (Ajuste, impacto M) — `src/pages/RoutingRules.tsx:70`, `src/pages/RoutingRules.tsx:71`, `src/pages/RoutingRules.tsx:81` → E097

### `/sla-policies`

- `g3-37` Quebrar cabeçalho e cartões de Políticas de SLA no celular (Correção, impacto A) — `src/pages/SLAPolicies.tsx:49`, `src/pages/SLAPolicies.tsx:123`, `src/pages/SLAPolicies.tsx:125` → E098
- `g3-38` Corrigir a cor e o sinal de % do cumprimento de SLA (Correção, impacto A) — `src/pages/SLAPolicies.tsx:69`, `src/pages/SLAPolicies.tsx:70`, `src/pages/SLAPolicies.tsx:74` → backlog
- `g3-39` Trazer as políticas de SLA para a primeira tela (Ajuste, impacto A) — `src/pages/SLAPolicies.tsx:87`, `src/pages/SLAPolicies.tsx:100`, `src/pages/SLAPolicies.tsx:103` → E098
- `g3-40` Traduzir tempo, canal e prioridade em Políticas de SLA (Correção, impacto M) — `src/pages/SLAPolicies.tsx:105`, `src/pages/SLAPolicies.tsx:106`, `src/pages/SLAPolicies.tsx:108` → backlog
- `g3-41` Mostrar carregando e erro e nomear os campos de Políticas de SLA (Correção, impacto A) — `src/pages/SLAPolicies.tsx:20`, `src/pages/SLAPolicies.tsx:21`, `src/pages/SLAPolicies.tsx:118` → E117

### `/sla-violations`

- `g3-42` Mostrar mais linhas de Violações de SLA na primeira tela (Ajuste, impacto A) — `src/pages/SlaViolations.tsx:90`, `src/pages/SlaViolations.tsx:95`, `src/pages/SlaViolations.tsx:111` → E099
- `g3-43` Traduzir canal, status e prioridade em Violações de SLA (Correção, impacto M) — `src/pages/SlaViolations.tsx:84`, `src/pages/SlaViolations.tsx:107`, `src/pages/SlaViolations.tsx:172` → backlog
- `g3-44` Guardar os filtros de Violações no endereço e permitir repetir (Ajuste, impacto M) — `src/pages/SlaViolations.tsx:46`, `src/pages/SlaViolations.tsx:95`, `src/pages/SlaViolations.tsx:114` → backlog

### `/scheduling`

- `g3-45` Recolocar o "Remover" dentro do cartão do turno na Escala (Correção, impacto A) — `src/pages/Scheduling.tsx:184`, `src/pages/Scheduling.tsx:185`, `src/pages/Scheduling.tsx:188` → E016
- `g3-46` Deixar abas e semana da Escala acessíveis no celular (Correção, impacto A) — `src/pages/Scheduling.tsx:128`, `src/pages/Scheduling.tsx:136` → E080
- `g3-47` Confirmar antes de remover turno e rejeitar folga (Correção, impacto A **NV**) — `src/pages/Scheduling.tsx:188`, `src/pages/Scheduling.tsx:253`, `src/pages/Scheduling.tsx:254` → E126
- `g3-48` Orientar a Escala quando está carregando, vazia ou com erro (Correção, impacto A) — `src/pages/Scheduling.tsx:176`, `src/pages/Scheduling.tsx:175`, `src/pages/Scheduling.tsx:263` → E117
- `g3-49` Traduzir status e datas e ligar os rótulos na Escala (Ajuste, impacto M) — `src/pages/Scheduling.tsx:246`, `src/pages/Scheduling.tsx:250`, `src/pages/Scheduling.tsx:153` → backlog
- `g3-50` Fazer a barra de aderência mudar de cor (Correção, impacto M **NV**) — `src/components/scheduling/AdherencePanel.tsx:9`, `src/components/scheduling/AdherencePanel.tsx:54`, `src/components/ui/progress.tsx:16` → backlog

### `/shift-swap-suggestions`

- `g3-51` Conter o histórico de trocas dentro da tela (Correção, impacto A) — `src/pages/ShiftSwapSuggestions.tsx:93`, `src/pages/ShiftSwapSuggestions.tsx:104` → E024
- `g3-52` Dar uma só ação principal e confirmar a troca de turno (Ajuste, impacto M) — `src/pages/ShiftSwapSuggestions.tsx:35`, `src/pages/ShiftSwapSuggestions.tsx:67`, `src/pages/ShiftSwapSuggestions.tsx:75` → backlog
- `g3-53` Mostrar erro nas sugestões de troca (Correção, impacto M) — `src/pages/ShiftSwapSuggestions.tsx:21`, `src/pages/ShiftSwapSuggestions.tsx:54`, `src/pages/ShiftSwapSuggestions.tsx:102` → backlog

### `/colaboradores`

- `g3-54` Ajustar filtros e largura das colunas de Colaboradores (Correção, impacto M) — `src/pages/Colaboradores.tsx:104`, `src/pages/Colaboradores.tsx:115`, `src/pages/Colaboradores.tsx:164` → backlog
- `g3-55` Dar saída ao vazio e guardar filtros de Colaboradores (Ajuste, impacto M) — `src/pages/Colaboradores.tsx:36`, `src/pages/Colaboradores.tsx:73`, `src/pages/Colaboradores.tsx:136` → backlog

### `/gamification`

- `g3-56` Eliminar os títulos repetidos da Gamificação (Ajuste, impacto M) — `src/pages/Gamification.tsx:11`, `src/components/gamification/GamificationDashboard.tsx:14`, `src/components/gamification/GamificationDashboard.tsx:16` → backlog
- `g3-57` Ajustar abas e linha do ranking no celular (Correção, impacto A) — `src/components/gamification/GamificationDashboard.tsx:20`, `src/components/gamification/GamificationDashboard.tsx:21`, `src/components/gamification/WeeklyRanking.tsx:88` → backlog
- `g3-58` Corrigir estados e escrita da Gamificação (Correção, impacto M) — `src/components/gamification/WeeklyRanking.tsx:70`, `src/components/gamification/WeeklyRanking.tsx:76`, `src/components/gamification/WeeklyRanking.tsx:80` → backlog
- `g3-59` Mostrar o nome das conquistas sem depender do mouse (Correção, impacto M **NV**) — `src/components/gamification/BadgesShowcase.tsx:98`, `src/components/gamification/BadgeCard.tsx:20`, `src/components/gamification/BadgeCard.tsx:30` → backlog

### `/skills`

- `g3-60` Dizer algo quando Habilidades está vazia ou com erro (Correção, impacto A) — `src/pages/Skills.tsx:31`, `src/pages/Skills.tsx:131`, `src/pages/Skills.tsx:199` → E117
- `g3-61` Levar a ação de Habilidades ao cabeçalho e fixar o nome na Matriz (Ajuste, impacto M) — `src/pages/Skills.tsx:76`, `src/pages/Skills.tsx:82`, `src/pages/Skills.tsx:91` → backlog
- `g3-62` Corrigir nome acessível e categoria em Habilidades (Correção, impacto M **NV**) — `src/pages/Skills.tsx:176`, `src/pages/Skills.tsx:33`, `src/pages/Skills.tsx:102` → backlog

### `/learning`

- `g3-63` Aliviar os botões e alinhar os cartões de Aprendizagem (Ajuste, impacto M) — `src/pages/Learning.tsx:42`, `src/pages/Learning.tsx:49`, `src/pages/Learning.tsx:51` → backlog
- `g3-64` Diferenciar erro e vazio e traduzir os selos de Aprendizagem (Correção, impacto M) — `src/pages/Learning.tsx:13`, `src/pages/Learning.tsx:30`, `src/pages/Learning.tsx:32` → backlog

### `/agent-assist`

- `G4-01` Separar o cabeçalho do conteúdo nas telas que usam NeonPageLayout (Correção, impacto A) — `src/components/layout/NeonPageLayout.tsx:13`, `src/components/layout/NeonPageLayout.tsx:17` → E009
- `G4-12` Eliminar o vazio e as quebras nos sinais do Agent Assist (Correção, impacto A) — `src/pages/AgentAssist.tsx:71`, `src/pages/AgentAssist.tsx:83`, `src/pages/AgentAssist.tsx:87` → E101
- `G4-13` Mostrar falha e retorno das ações no Agent Assist (Correção, impacto A) — `src/pages/AgentAssist.tsx:20`, `src/pages/AgentAssist.tsx:21`, `src/pages/AgentAssist.tsx:113` → E118
- `G4-14` Ajustar textos, números e botões minúsculos do Agent Assist (Ajuste, impacto M) — `src/pages/AgentAssist.tsx:42`, `src/pages/AgentAssist.tsx:61`, `src/pages/AgentAssist.tsx:67` → backlog

### `/video-conference`

- `G4-02` Remover o recuo duplo das páginas que somam p-6 ao container do layout (Padronização, impacto A) — `src/components/layout/AppLayout.tsx:105`, `src/pages/Coaching.tsx:10`, `src/pages/TopicDetection.tsx:114` → E012
- `G4-41` Manter as ações da reunião dentro da tela no celular (Correção, impacto A) — `src/pages/VideoConference.tsx:129`, `src/pages/VideoConference.tsx:151`, `src/pages/VideoConference.tsx:174` → E112
- `G4-42` Mostrar carregamento, erro e próximo passo na Videoconferência (Correção, impacto A) — `src/pages/VideoConference.tsx:99`, `src/pages/VideoConference.tsx:108`, `src/pages/VideoConference.tsx:145` → E118
- `G4-43` Confirmar o encerramento da reunião e parar o botão piscante (Correção, impacto A) — `src/pages/VideoConference.tsx:202`, `src/pages/VideoConference.tsx:215` → E126

### `/topic-detection`

- `G4-03` Permitir rolar as abas no celular em vez de cortá-las (Correção, impacto A) — `src/components/ui/tabs.tsx:15`, `src/components/ui/tabs.tsx:30`, `src/pages/TopicDetection.tsx:208` → E011
- `G4-32` Empilhar alertas e temas no celular em Detecção de Temas (Correção, impacto A) — `src/pages/TopicDetection.tsx:134`, `src/pages/TopicDetection.tsx:135`, `src/pages/TopicDetection.tsx:136` → E112
- `G4-33` Mostrar carregamento, erro e retorno em Detecção de Temas (Correção, impacto A) — `src/pages/TopicDetection.tsx:49`, `src/pages/TopicDetection.tsx:62`, `src/pages/TopicDetection.tsx:75` → E118
- `G4-34` Esclarecer título, severidade e contagem dos alertas de temas (Ajuste, impacto M) — `src/pages/TopicDetection.tsx:117`, `src/pages/TopicDetection.tsx:118`, `src/pages/TopicDetection.tsx:129` → backlog

### `/voice-security`

- `G4-04` Guardar a aba e o filtro atuais no endereço da página (Correção, impacto M **NV**) — `src/pages/VoiceSecurity.tsx:49`, `src/pages/TopicDetection.tsx:207`, `src/pages/TranslationCenter.tsx:85` → E140
- `G4-35` Confirmar a exclusão da biometria de voz (Correção, impacto A) — `src/pages/VoiceSecurity.tsx:130` → E126
- `G4-36` Avisar quando os sinais de fraude não puderam ser lidos (Correção, impacto A) — `src/pages/VoiceSecurity.tsx:26`, `src/pages/VoiceSecurity.tsx:27`, `src/pages/VoiceSecurity.tsx:103` → E118
- `G4-37` Escrever a tela de Segurança de Voz em português correto (Ajuste, impacto M) — `src/pages/VoiceSecurity.tsx:41`, `src/pages/VoiceSecurity.tsx:51`, `src/pages/VoiceSecurity.tsx:96` → backlog

### `/coaching`

- `G4-05` Impedir que os controles do Coaching saiam da tela no celular (Correção, impacto A) — `src/components/coaching/CoachingPanel.tsx:129`, `src/components/coaching/CoachingPanel.tsx:131`, `src/components/coaching/CoachingCopilotCard.tsx:50` → E112
- `G4-06` Dar título ao Coaching e encurtar a página (Ajuste, impacto M) — `src/pages/Coaching.tsx:11`, `src/components/coaching/CoachingPanel.tsx:122`, `src/components/coaching/CoachingPanel.tsx:124` → E040
- `G4-07` Pedir confirmação antes de excluir uma recomendação de coaching (Correção, impacto A **NV**) — `src/components/coaching/CoachingPanel.tsx:363`, `src/components/coaching/CoachingPanel.tsx:365`, `src/hooks/useCoaching.ts:102` → E126
- `G4-08` Diferenciar falha de lista vazia no Coaching (Correção, impacto A) — `src/hooks/useCoaching.ts:43`, `src/components/coaching/CoachingAssignmentsPanel.tsx:18`, `src/components/coaching/CoachingAssignmentsPanel.tsx:60` → E118
- `G4-09` Traduzir e recolorir a prioridade das atribuições de coaching (Ajuste, impacto M) — `src/components/coaching/CoachingAssignmentsPanel.tsx:11`, `src/components/coaching/CoachingAssignmentsPanel.tsx:14`, `src/components/coaching/CoachingAssignmentsPanel.tsx:94` → backlog

### `/ai`

- `G4-10` Colocar a análise real antes da demonstração no Assistente IA (Ajuste, impacto A) — `src/pages/AIAssistant.tsx:28`, `src/pages/AIAssistant.tsx:34`, `src/pages/AIAssistant.tsx:46` → backlog
- `G4-11` Corrigir textos sem acento, termos em inglês e rótulo ausente na análise do Assistente IA (Ajuste, impacto M **NV**) — `src/components/ai/AICallAnalysis.tsx:146`, `src/components/ai/AICallAnalysis.tsx:157`, `src/components/ai/AICallAnalysis.tsx:203` → backlog

### `/call-library`

- `G4-15` Pôr a busca antes dos filtros e deixar uma só ação primária na Biblioteca (Ajuste, impacto A) — `src/pages/CallLibrary.tsx:77`, `src/pages/CallLibrary.tsx:78`, `src/pages/CallLibrary.tsx:92` → backlog
- `G4-16` Só dizer "nenhum resultado" depois de uma busca na Biblioteca (Correção, impacto M **NV**) — `src/pages/CallLibrary.tsx:141`, `src/pages/CallLibrary.tsx:156`, `src/pages/CallLibrary.tsx:157` → backlog
- `G4-17` Tornar os cards de momento-chave acessíveis por teclado (Correção, impacto M **NV**) — `src/pages/CallLibrary.tsx:204`, `src/pages/CallLibrary.tsx:207` → E139
- `G4-18` Confirmar a desativação e alinhar controles das Playlists e Pesquisas (Correção, impacto M **NV**) — `src/components/call-library/SurveysPanel.tsx:139`, `src/components/call-library/SurveysPanel.tsx:57`, `src/components/call-library/SurveysPanel.tsx:79` → backlog
- `G4-19` Trocar termos técnicos e em inglês na Biblioteca de Calls (Ajuste, impacto B **NV**) — `src/pages/CallLibrary.tsx:31`, `src/pages/CallLibrary.tsx:65`, `src/components/call-library/CallPlaylistsPanel.tsx:56` → backlog

### `/battle-cards`

- `G4-20` Mostrar carregamento e erro nos Battle Cards (Correção, impacto A) — `src/pages/BattleCards.tsx:52`, `src/pages/BattleCards.tsx:56`, `src/pages/BattleCards.tsx:184` → E118
- `G4-21` Citar o concorrente ao excluir um Battle Card (Correção, impacto A **NV**) — `src/pages/BattleCards.tsx:115`, `src/pages/BattleCards.tsx:208`, `src/pages/BattleCards.tsx:209` → E124
- `G4-22` Dar rótulos aos campos do diálogo de Battle Card (Correção, impacto M **NV**) — `src/pages/BattleCards.tsx:146`, `src/pages/BattleCards.tsx:147`, `src/pages/BattleCards.tsx:148` → E137
- `G4-23` Limitar texto e palavras-gatilho nos cards de Battle Cards (Correção, impacto A) — `src/pages/BattleCards.tsx:206`, `src/pages/BattleCards.tsx:212`, `src/pages/BattleCards.tsx:214` → E023

### `/meeting-summaries`

- `G4-24` Conter nomes longos na lista de Resumos de Reuniões (Correção, impacto A) — `src/pages/MeetingSummaries.tsx:100`, `src/pages/MeetingSummaries.tsx:130`, `src/pages/MeetingSummaries.tsx:142` → E023
- `G4-25` Preencher o painel direito e mostrar mais resumos na tela (Ajuste, impacto A) — `src/pages/MeetingSummaries.tsx:60`, `src/pages/MeetingSummaries.tsx:63`, `src/pages/MeetingSummaries.tsx:79` → E102
- `G4-26` Diferenciar falha de ausência de resumos (Correção, impacto A) — `src/pages/MeetingSummaries.tsx:37`, `src/pages/MeetingSummaries.tsx:41`, `src/pages/MeetingSummaries.tsx:107` → E118
- `G4-27` Nomear ícones e proteger a edição no cartão de resumo (Correção, impacto M **NV**) — `src/pages/MeetingSummaries.tsx:135`, `src/components/calls/MeetingSummaryCard.tsx:181`, `src/components/calls/MeetingSummaryCard.tsx:184` → backlog

### `/scorecards`

- `G4-28` Corrigir texto corrompido nos critérios das Avaliações (Correção, impacto A **NV**) — `src/pages/Scorecards.tsx:198`, `src/pages/Scorecards.tsx:203` → E141
- `G4-29` Mostrar mais avaliações e manter a tabela legível no celular (Ajuste, impacto A) — `src/pages/Scorecards.tsx:171`, `src/pages/Scorecards.tsx:190`, `src/pages/Scorecards.tsx:224` → E100
- `G4-30` Tratar a falha da lista de avaliações (Correção, impacto A) — `src/pages/Scorecards.tsx:63`, `src/pages/Scorecards.tsx:217`, `src/pages/Scorecards.tsx:220` → E118
- `G4-31` Rotular peso e nota no formulário de modelo de avaliação (Correção, impacto M) — `src/pages/Scorecards.tsx:136`, `src/pages/Scorecards.tsx:137`, `src/pages/Scorecards.tsx:146` → E137

### `/translation-center`

- `G4-38` Separar erro, vazio e valores falsos no Centro de Tradução (Correção, impacto A) — `src/pages/TranslationCenter.tsx:53`, `src/pages/TranslationCenter.tsx:54`, `src/pages/TranslationCenter.tsx:63` → E118
- `G4-39` Compactar indicadores e tirar a rolagem dupla do Centro de Tradução (Ajuste, impacto M) — `src/pages/TranslationCenter.tsx:78`, `src/pages/TranslationCenter.tsx:99`, `src/pages/TranslationCenter.tsx:105` → backlog

### `/external-recordings-import`

- `G4-40` Equilibrar os cards e tirar o texto técnico de Importar Gravações (Ajuste, impacto M) — `src/pages/ExternalRecordingsImport.tsx:57`, `src/pages/ExternalRecordingsImport.tsx:65`, `src/pages/ExternalRecordingsImport.tsx:70` → backlog

### `/virtual-fax`

- `G4-44` Manter selos e botão do Fax Virtual dentro da tela no celular (Correção, impacto A) — `src/pages/VirtualFax.tsx:55`, `src/pages/VirtualFax.tsx:77`, `src/pages/VirtualFax.tsx:100` → E112
- `G4-45` Não dizer "Enviado" para fax que ainda não saiu (Correção, impacto A) — `src/pages/VirtualFax.tsx:43`, `src/pages/VirtualFax.tsx:62`, `src/pages/VirtualFax.tsx:65` → E123
- `G4-46` Mostrar carregamento e erro e evitar envio duplo no Fax Virtual (Correção, impacto A) — `src/pages/VirtualFax.tsx:24`, `src/pages/VirtualFax.tsx:33`, `src/pages/VirtualFax.tsx:69` → E118

### `/hot-desking`

- `G4-47` Alinhar cards e reduzir o peso dos botões no Hot Desking (Ajuste, impacto M) — `src/pages/HotDesking.tsx:69`, `src/pages/HotDesking.tsx:92`, `src/pages/HotDesking.tsx:93` → backlog
- `G4-48` Tratar erro e carregamento nas estações do Hot Desking (Correção, impacto A) — `src/pages/HotDesking.tsx:17`, `src/pages/HotDesking.tsx:26`, `src/pages/HotDesking.tsx:41` → E118
- `G4-49` Confirmar o check-out de uma estação em uso (Correção, impacto M) — `src/pages/HotDesking.tsx:43`, `src/pages/HotDesking.tsx:109` → backlog

### `/multi-device-ring`

- `G4-50` Pedir confirmação para remover aparelho e nomear as chaves (Correção, impacto A **NV**) — `src/pages/MultiDeviceRing.tsx:76`, `src/pages/MultiDeviceRing.tsx:127`, `src/pages/MultiDeviceRing.tsx:128` → E126
- `G4-51` Avisar falha em vez de mostrar configuração padrão no Multi-device Ring (Correção, impacto A) — `src/pages/MultiDeviceRing.tsx:26`, `src/pages/MultiDeviceRing.tsx:51`, `src/pages/MultiDeviceRing.tsx:62` → E118
- `G4-52` Salvar o tempo de toque só ao soltar o controle (Correção, impacto M **NV**) — `src/pages/MultiDeviceRing.tsx:62`, `src/hooks/useMultiDeviceRing.ts:74` → backlog
- `G4-53` Ajustar cabeçalho e linhas de aparelho no celular (Ajuste, impacto B) — `src/pages/MultiDeviceRing.tsx:34`, `src/pages/MultiDeviceRing.tsx:35`, `src/pages/MultiDeviceRing.tsx:36` → backlog

### `/call-flow-designer`

- `G4-54` Acabar com o vazio ao lado da lista de fluxos (Correção, impacto A) — `src/pages/CallFlowDesigner.tsx:272`, `src/pages/CallFlowDesigner.tsx:274`, `src/pages/CallFlowDesigner.tsx:307` → E103
- `G4-55` Tornar a lista de fluxos navegável e legível no editor de fluxos (Correção, impacto A) — `src/pages/CallFlowDesigner.tsx:178`, `src/pages/CallFlowDesigner.tsx:284`, `src/pages/CallFlowDesigner.tsx:287` → E139
- `G4-56` Mostrar erro e travar botões no editor de fluxos (Correção, impacto A) — `src/pages/CallFlowDesigner.tsx:183`, `src/pages/CallFlowDesigner.tsx:195`, `src/pages/CallFlowDesigner.tsx:213` → E118
- `G4-57` Confirmar a exclusão de bloco e usar nomes claros no editor de fluxos (Correção, impacto A **NV**) — `src/pages/CallFlowDesigner.tsx:73`, `src/pages/CallFlowDesigner.tsx:76`, `src/pages/CallFlowDesigner.tsx:104` → E126

### `/settings`

- `g5-01` Tornar legíveis as 7 abas de Configurações no celular (Correção, impacto A) — `src/pages/Settings.tsx:183` → E017
- `g5-02` Tirar o conteúdo de Suporte de dentro da fileira de abas (Correção, impacto A **NV**) — `src/pages/Settings.tsx:189`, `src/pages/Settings.tsx:183`, `src/pages/Settings.tsx:251` → E017
- `g5-03` Dar função ao cartão Enviar Feedback em Configurações (Correção, impacto M **NV**) — `src/pages/Settings.tsx:212` → backlog
- `g5-04` Pedir confirmação antes de executar rotinas de manutenção em Configurações (Correção, impacto A **NV**) — `src/components/settings/SystemMaintenancePanel.tsx:82`, `src/components/settings/SystemMaintenancePanel.tsx:16`, `src/components/settings/SystemMaintenancePanel.tsx:17` → E127
- `g5-05` Ligar os rótulos aos interruptores de Configurações (Correção, impacto M **NV**) — `src/pages/Settings.tsx:284`, `src/pages/Settings.tsx:299`, `src/pages/Settings.tsx:314` → backlog
- `g5-06` Guardar a aba aberta de Configurações na URL (Ajuste, impacto M **NV**) — `src/pages/Settings.tsx:182` → backlog
- `g5-07` Corrigir acentos no aviso de áudio e o papel em inglês no perfil (Correção, impacto B **NV**) — `src/pages/Settings.tsx:127`, `src/components/settings/ProfileSettings.tsx:114` → backlog

### `/onboarding`

- `g5-08` Encaixar os 4 passos do início guiado no celular (Correção, impacto M) — `src/pages/Onboarding.tsx:118` → backlog
- `g5-09` Trocar o nome e os termos em inglês do início guiado (Padronização, impacto B) — `src/pages/Onboarding.tsx:93`, `src/pages/Onboarding.tsx:206` → backlog

### `/security`

- `g5-10` Encaixar a pontuação e o cabeçalho de Segurança no celular (Correção, impacto A) — `src/pages/SecurityDashboard.tsx:54`, `src/pages/SecurityDashboard.tsx:74`, `src/pages/SecurityDashboard.tsx:76` → E104
- `g5-11` Ajustar proporção e preencher a sobra da tela de Segurança (Ajuste, impacto M) — `src/pages/SecurityDashboard.tsx:52`, `src/pages/SecurityDashboard.tsx:76`, `src/pages/SecurityDashboard.tsx:77` → E104
- `g5-12` Corrigir os atalhos de Segurança que levam para a mesma tela (Correção, impacto A) — `src/pages/SecurityDashboard.tsx:102`, `src/pages/SecurityDashboard.tsx:119`, `src/pages/SecurityDashboard.tsx:176` → backlog
- `g5-13` Permitir abrir os 4 cartões de Segurança pelo teclado (Correção, impacto M **NV**) — `src/pages/SecurityDashboard.tsx:96`, `src/pages/SecurityDashboard.tsx:102`, `src/pages/SecurityDashboard.tsx:105` → E139
- `g5-14` Mostrar traço em vez de 0 e Inativo quando a leitura de Segurança falha (Correção, impacto A) — `src/pages/SecurityDashboard.tsx:97`, `src/pages/SecurityDashboard.tsx:100`, `src/pages/SecurityDashboard.tsx:103` → E119
- `g5-15` Tratar aparelho e local ausentes na lista de sessões de Segurança (Correção, impacto M) — `src/pages/SecurityDashboard.tsx:163`, `src/pages/SecurityDashboard.tsx:164` → backlog

### `/security-report`

- `g5-16` Encaixar o cabeçalho e os selos do Relatório de Segurança no celular (Correção, impacto A) — `src/pages/SecurityReport.tsx:113`, `src/pages/SecurityReport.tsx:133` → E113
- `g5-17` Separar carregando, vazio e falha no Relatório de Segurança (Correção, impacto A) — `src/pages/SecurityReport.tsx:42`, `src/pages/SecurityReport.tsx:56`, `src/pages/SecurityReport.tsx:62` → E119
- `g5-18` Limitar a altura da lista RLS e traduzir os papéis do relatório (Ajuste, impacto M) — `src/pages/SecurityReport.tsx:165`, `src/pages/SecurityReport.tsx:157` → backlog

### `/security-monitoring`

- `g5-19` Colocar Atualizar e os eventos do Monitoramento dentro da tela do celular (Correção, impacto A) — `src/pages/SecurityMonitoring.tsx:56`, `src/pages/SecurityMonitoring.tsx:61`, `src/pages/SecurityMonitoring.tsx:83` → E113
- `g5-20` Alinhar os números e remover a caixa vazia do Monitoramento (Ajuste, impacto M) — `src/pages/SecurityMonitoring.tsx:91`, `src/pages/SecurityMonitoring.tsx:110`, `src/pages/SecurityMonitoring.tsx:142` → backlog
- `g5-21` Avisar quando a lista de tentativas de login não carrega (Correção, impacto A **NV**) — `src/pages/SecurityMonitoring.tsx:195`, `src/pages/SecurityMonitoring.tsx:204`, `src/pages/SecurityMonitoring.tsx:213` → E119
- `g5-22` Traduzir gravidade e recurso nos eventos do Monitoramento (Padronização, impacto M) — `src/pages/SecurityMonitoring.tsx:127`, `src/pages/SecurityMonitoring.tsx:160` → backlog
- `g5-23` Guardar a aba do Monitoramento na URL (Ajuste, impacto B **NV**) — `src/pages/SecurityMonitoring.tsx:99` → backlog

### `/two-factor-auth`

- `g5-24` Trazer a aba Dispositivos da verificação em 2 etapas para dentro da tela do celular (Correção, impacto A) — `src/pages/TwoFactorAuth.tsx:180`, `src/pages/TwoFactorAuth.tsx:147` → E113
- `g5-25` Pedir confirmação ao remover um fator da verificação em 2 etapas (Correção, impacto A **NV**) — `src/pages/two-factor/DevicesCard.tsx:50`, `src/pages/TwoFactorAuth.tsx:103` → E127
- `g5-26` Deixar um só botão principal na configuração em 2 etapas (Ajuste, impacto M) — `src/pages/two-factor/TotpCard.tsx:90`, `src/pages/two-factor/SmsCard.tsx:88` → backlog
- `g5-27` Nomear os campos e botões de código da verificação em 2 etapas (Correção, impacto M **NV**) — `src/pages/two-factor/TotpCard.tsx:61`, `src/pages/two-factor/TotpCard.tsx:71`, `src/pages/two-factor/SmsCard.tsx:49` → backlog
- `g5-28` Mostrar falha de leitura em vez de Inativo na verificação em 2 etapas (Correção, impacto A) — `src/hooks/useMFA.ts:46`, `src/hooks/useMFA.ts:70` → E119

### `/passkeys`

- `g5-29` Trazer o botão Adicionar Passkey para dentro da tela do celular (Correção, impacto A) — `src/components/auth/PasskeyManager.tsx:126`, `src/components/auth/PasskeyManager.tsx:223` → E113
- `g5-30` Remover o título repetido da tela de Passkeys (Ajuste, impacto M) — `src/pages/Passkeys.tsx:28`, `src/pages/Passkeys.tsx:31`, `src/components/auth/PasskeyManager.tsx:107` → backlog
- `g5-31` Citar a passkey no aviso de remoção e nomear o campo de renomear (Correção, impacto M **NV**) — `src/components/auth/PasskeyManager.tsx:295`, `src/components/auth/PasskeyManager.tsx:230` → backlog
- `g5-32` Diferenciar falha de lista vazia em Passkeys (Correção, impacto M) — `src/hooks/useWebAuthn.ts:57`, `src/components/auth/PasskeyManager.tsx:213` → backlog

### `/sessions`

- `g5-33` Pedir confirmação ao encerrar sessões (Correção, impacto A **NV**) — `src/pages/SessionManagement.tsx:202`, `src/pages/SessionManagement.tsx:77`, `src/pages/SessionManagement.tsx:244` → E127
- `g5-34` Encaixar o cabeçalho de Outras Sessões no celular (Correção, impacto A) — `src/pages/SessionManagement.tsx:185` → E113
- `g5-35` Tratar aparelho, tipo e local ausentes nas sessões (Correção, impacto M) — `src/pages/SessionManagement.tsx:136`, `src/pages/SessionManagement.tsx:145`, `src/pages/SessionManagement.tsx:221` → backlog
- `g5-36` Avisar quando as sessões não carregam (Correção, impacto A) — `src/hooks/useSessionManager.ts:121` → E119
- `g5-37` Nomear os botões de encerrar e compactar a lista de sessões (Correção, impacto M) — `src/pages/SessionManagement.tsx:241`, `src/pages/SessionManagement.tsx:95` → E138
- `g5-38` Traduzir a migalha das telas de sessões, limite de requisições e reset de senha (Correção, impacto M) — `src/components/ui/breadcrumb-nav.tsx:46`, `src/components/ui/breadcrumb-nav.tsx:56` → backlog

### `/audit-logs`

- `g5-39` Subir a tabela de auditoria e mostrar 8 linhas sem rolar (Ajuste, impacto A) — `src/pages/AuditLogs.tsx:143`, `src/pages/AuditLogs.tsx:191`, `src/pages/AuditLogs.tsx:243` → E085
- `g5-40` Remover o filtro sem efeito e os números enganosos da auditoria (Correção, impacto A) — `src/pages/AuditLogs.tsx:108`, `src/pages/AuditLogs.tsx:222`, `src/pages/AuditLogs.tsx:121` → E085
- `g5-41` Separar falha e carregamento da lista vazia na auditoria (Correção, impacto A) — `src/pages/AuditLogs.tsx:94`, `src/pages/AuditLogs.tsx:314`, `src/pages/AuditLogs.tsx:313` → E119
- `g5-42` Guardar filtros na URL e traduzir os eventos da auditoria (Ajuste, impacto M) — `src/pages/AuditLogs.tsx:69`, `src/pages/AuditLogs.tsx:71`, `src/pages/AuditLogs.tsx:203` → E140

### `/ip-whitelist`

- `g5-43` Pedir confirmação ao remover um IP liberado (Correção, impacto A **NV**) — `src/pages/IPWhitelist.tsx:132`, `src/pages/IPWhitelist.tsx:187` → E127
- `g5-44` Encaixar abas, cabeçalho e formulário de IPs no celular (Correção, impacto A) — `src/pages/IPWhitelist.tsx:87`, `src/pages/IPWhitelist.tsx:95`, `src/pages/IPWhitelist.tsx:171` → E113
- `g5-45` Mostrar carregamento e tentar de novo na lista de IPs (Correção, impacto M **NV**) — `src/pages/IPWhitelist.tsx:25`, `src/pages/IPWhitelist.tsx:79`, `src/hooks/useIPWhitelist.ts:163` → backlog
- `g5-46` Ligar rótulos e guardar a aba da lista de IPs (Correção, impacto M **NV**) — `src/pages/IPWhitelist.tsx:102`, `src/pages/IPWhitelist.tsx:103`, `src/pages/IPWhitelist.tsx:104` → backlog

### `/blocked-access-logs`

- `g5-47` Colocar a lista de bloqueios antes dos gráficos (Ajuste, impacto A) — `src/pages/BlockedAccessLogs.tsx:96`, `src/pages/BlockedAccessLogs.tsx:116`, `src/pages/BlockedAccessLogs.tsx:133` → E105
- `g5-48` Encaixar o período e o botão de atualizar dos bloqueios no celular (Correção, impacto A) — `src/pages/BlockedAccessLogs.tsx:30`, `src/pages/BlockedAccessLogs.tsx:38` → E105
- `g5-49` Separar falha de vazio e explicar gráficos sem dados nos bloqueios (Correção, impacto A) — `src/hooks/useBlockedAccessLogs.ts:91`, `src/pages/BlockedAccessLogs.tsx:96`, `src/pages/BlockedAccessLogs.tsx:116` → E119
- `g5-50` Dar nome à busca, texto completo ao navegador e título único aos bloqueios (Ajuste, impacto B) — `src/pages/BlockedAccessLogs.tsx:177`, `src/pages/BlockedAccessLogs.tsx:241`, `src/pages/BlockedAccessLogs.tsx:34` → backlog

### `/geo-blocking`

- `g5-51` Pedir confirmação ao ligar o bloqueio por país, trocar o modo ou remover país (Correção, impacto A **NV**) — `src/pages/GeoBlocking.tsx:49`, `src/pages/GeoBlocking.tsx:53`, `src/pages/GeoBlocking.tsx:102` → E127
- `g5-52` Mostrar falha em vez de tela só com giro no Bloqueio Geográfico (Correção, impacto A) — `src/pages/GeoBlocking.tsx:27`, `src/hooks/useGeoBlocking.ts:32`, `src/hooks/useGeoBlocking.ts:41` → E119
- `g5-53` Aproximar configurações e lista de países no Bloqueio Geográfico (Ajuste, impacto M) — `src/pages/GeoBlocking.tsx:47`, `src/pages/GeoBlocking.tsx:84`, `src/pages/GeoBlocking.tsx:85` → backlog
- `g5-54` Corrigir modo cortado e textos do Bloqueio Geográfico (Correção, impacto M) — `src/pages/GeoBlocking.tsx:54`, `src/pages/GeoBlocking.tsx:48`, `src/pages/GeoBlocking.tsx:52` → backlog

### `/rate-limit`

- `g5-55` Pedir confirmação antes de limpar os registros de limite de requisições (Correção, impacto A **NV**) — `src/pages/RateLimitDashboard.tsx:38`, `src/pages/RateLimitDashboard.tsx:106`, `src/hooks/useRateLimitData.ts:120` → E127
- `g5-56` Encaixar botões, abas e números grandes do limite de requisições (Correção, impacto A) — `src/pages/RateLimitDashboard.tsx:32`, `src/pages/RateLimitDashboard.tsx:37`, `src/pages/RateLimitDashboard.tsx:78` → E106
- `g5-57` Subir a tabela do limite de requisições para a primeira tela (Ajuste, impacto M) — `src/pages/RateLimitDashboard.tsx:31`, `src/pages/RateLimitDashboard.tsx:63`, `src/pages/RateLimitDashboard.tsx:39` → E106
- `g5-58` Diferenciar falha, vazio e carregando no limite de requisições (Correção, impacto A) — `src/hooks/useRateLimitData.ts:61`, `src/pages/RateLimitDashboard.tsx:99`, `src/pages/RateLimitDashboard.tsx:122` → E119
- `g5-59` Traduzir a tela de limite de requisições (Padronização, impacto M) — `src/pages/RateLimitDashboard.tsx:34`, `src/pages/RateLimitDashboard.tsx:44`, `src/pages/RateLimitDashboard.tsx:47` → backlog

### `/password-reset-approval`

- `g5-60` Colocar Aprovar e Rejeitar lado a lado e visíveis no celular (Correção, impacto A) — `src/pages/PasswordResetApproval.tsx:183`, `src/pages/PasswordResetApproval.tsx:160`, `src/pages/PasswordResetApproval.tsx:176` → E084
- `g5-61` Confirmar a aprovação e baixar o peso do botão Rejeitar (Ajuste, impacto A) — `src/pages/PasswordResetApproval.tsx:186`, `src/pages/PasswordResetApproval.tsx:194`, `src/pages/PasswordResetApproval.tsx:298` → E127
- `g5-62` Avisar falha e orientar no vazio dos pedidos de senha (Correção, impacto A) — `src/pages/PasswordResetApproval.tsx:40`, `src/pages/PasswordResetApproval.tsx:122`, `src/pages/PasswordResetApproval.tsx:157` → E119
- `g5-63` Permitir ler o motivo completo e usar português na tela de senha (Ajuste, impacto M) — `src/pages/PasswordResetApproval.tsx:253`, `src/pages/PasswordResetApproval.tsx:135` → backlog

### `/roles`

- `g5-64` Pedir confirmação ao remover ou desativar o papel de alguém (Correção, impacto A **NV**) — `src/pages/roles/RolesTable.tsx:73`, `src/pages/roles/RolesTable.tsx:63`, `src/pages/roles/useRoles.ts:89` → E127
- `g5-65` Trocar o selo clicável de status por um controle que pareça clicável (Correção, impacto M) — `src/pages/roles/RolesTable.tsx:60`, `src/pages/roles/RolesTable.tsx:62` → E083
- `g5-66` Preencher a fileira de cartões e subir a lista de papéis (Ajuste, impacto M) — `src/pages/roles/RoleStatsCards.tsx:22`, `src/pages/roles/RoleStatsCards.tsx:25`, `src/pages/Roles.tsx:34` → E083
- `g5-67` Encaixar o cabeçalho e a auditoria de papéis no celular (Correção, impacto M) — `src/pages/Roles.tsx:35`, `src/pages/Roles.tsx:52`, `src/pages/Roles.tsx:57` → E083
- `g5-68` Mostrar falha na lista e na auditoria de papéis (Correção, impacto A) — `src/pages/roles/useRoles.ts:43`, `src/pages/roles/RoleAuditTrail.tsx:154` → E119
- `g5-69` Usar "papel" em toda a tela e igualar os filtros de papéis (Padronização, impacto M) — `src/pages/Roles.tsx:14`, `src/pages/Roles.tsx:39`, `src/pages/Roles.tsx:54` → backlog

### `/permissions`

- `g5-70` Trocar NaN% e tabela sem linhas por aviso em Permissões (Correção, impacto A) — `src/pages/Permissions.tsx:287`, `src/pages/Permissions.tsx:299`, `src/pages/Permissions.tsx:306` → E119
- `g5-71` Nomear as 36 caixas e aumentar o alvo de toque em Permissões (Correção, impacto M) — `src/pages/Permissions.tsx:262`, `src/pages/Permissions.tsx:240` → E138
- `g5-72` Remover a legenda que parece filtro e o quarto vazio de Permissões (Ajuste, impacto M) — `src/pages/Permissions.tsx:56`, `src/pages/Permissions.tsx:198`, `src/pages/Permissions.tsx:200` → backlog
- `g5-73` Manter Salvar à vista e permitir descartar mudanças em Permissões (Ajuste, impacto A **NV**) — `src/pages/Permissions.tsx:180` → backlog
- `g5-74` Usar "papel" e nomes em português em Permissões (Padronização, impacto M) — `src/pages/Permissions.tsx:176`, `src/pages/Permissions.tsx:205`, `src/pages/Permissions.tsx:215` → backlog

### `/compliance`

- `G6-01` Corrigir abas sobrepostas e botões cortados do Compliance no celular (Correção, impacto A) — `src/pages/Compliance.tsx:30`, `src/components/compliance/DNCListManager.tsx:58` → E107
- `G6-02` Compactar a tabela DNC do Compliance para caber no notebook (Ajuste, impacto A) — `src/components/compliance/dnc/DNCTable.tsx:68`, `src/components/compliance/dnc/DNCTable.tsx:69`, `src/pages/Compliance.tsx:16` → E107
- `G6-03` Mostrar erro de carregamento nas abas do Compliance em vez de lista vazia (Correção, impacto A) — `src/hooks/useDNCCompliance.ts:85`, `src/components/compliance/dnc/DNCTable.tsx:55`, `src/components/compliance/calling-hours/useCallingHoursManager.ts:27` → E120
- `G6-04` Confirmar exclusão de regra e de região no Compliance citando o item (Correção, impacto A **NV**) — `src/components/compliance/ComplianceRulesPanel.tsx:94`, `src/components/compliance/calling-hours/useCallingHoursManager.ts:131` → E127
- `G6-05` Trocar os selos fixos de Configurações do Compliance pelo estado real (Correção, impacto A **NV**) — `src/components/compliance/ComplianceSettings.tsx:204`, `src/components/compliance/ComplianceSettings.tsx:208`, `src/components/compliance/ComplianceSettings.tsx:212` → backlog
- `G6-06` Dar nome às abas, campos e chaves do Compliance (Correção, impacto M) — `src/pages/Compliance.tsx:33`, `src/components/compliance/DNCListManager.tsx:81`, `src/components/compliance/ComplianceSettings.tsx:63` → backlog

### `/outbound-compliance`

- `G6-07` Corrigir abas sobrepostas e cartões que estouram o Consentimento no celular (Correção, impacto A) — `src/pages/OutboundCompliance.tsx:71`, `src/pages/OutboundCompliance.tsx:40`, `src/pages/OutboundCompliance.tsx:126` → E114
- `G6-08` Traduzir títulos e valores crus do Consentimento e avisar o corte da lista (Correção, impacto M) — `src/pages/OutboundCompliance.tsx:32`, `src/pages/OutboundCompliance.tsx:44`, `src/pages/OutboundCompliance.tsx:145` → backlog
- `G6-09` Diferenciar carregando, vazio e erro no Consentimento (Correção, impacto A) — `src/pages/OutboundCompliance.tsx:57`, `src/pages/OutboundCompliance.tsx:132`, `src/pages/OutboundCompliance.tsx:133` → E120
- `G6-10` Associar os rótulos aos seletores do formulário de Consentimento (Correção, impacto M **NV**) — `src/pages/OutboundCompliance.tsx:83`, `src/pages/OutboundCompliance.tsx:95`, `src/pages/OutboundCompliance.tsx:107` → E137

### `/qr-provisioning`

- `G6-11` Equilibrar formulário e prévia no Provisionamento por QR (Ajuste, impacto M) — `src/pages/QRProvisioning.tsx:141`, `src/pages/QRProvisioning.tsx:302`, `src/pages/QRProvisioning.tsx:303` → backlog
- `G6-12` Ajustar cabeçalho e pares de campos do Provisionamento por QR no celular (Correção, impacto M) — `src/pages/QRProvisioning.tsx:112`, `src/pages/QRProvisioning.tsx:149`, `src/pages/QRProvisioning.tsx:178` → backlog
- `G6-13` Manter fundo branco em volta do QR Code no tema escuro (Correção, impacto A **NV**) — `src/pages/QRProvisioning.tsx:274`, `src/pages/QRProvisioning.tsx:279` → backlog
- `G6-14` Rotular campos e tornar os modelos prontos acionáveis por teclado no Provisionamento por QR (Correção, impacto M) — `src/pages/QRProvisioning.tsx:151`, `src/pages/QRProvisioning.tsx:230`, `src/pages/QRProvisioning.tsx:239` → backlog

### `/number-porting`

- `G6-15` Corrigir cabeçalho e lista cortados da Portabilidade no celular (Correção, impacto A) — `src/pages/NumberPorting.tsx:57`, `src/pages/NumberPorting.tsx:58`, `src/pages/NumberPorting.tsx:93` → E114
- `G6-16` Separar carregando, erro e vazio na Portabilidade (Correção, impacto A) — `src/pages/NumberPorting.tsx:22`, `src/pages/NumberPorting.tsx:84`, `src/pages/NumberPorting.tsx:86` → E120
- `G6-17` Traduzir o status e rotular o formulário da Portabilidade (Correção, impacto M) — `src/pages/NumberPorting.tsx:104`, `src/pages/NumberPorting.tsx:65`, `src/pages/NumberPorting.tsx:72` → E137

### `/toll-free-numbers`

- `G6-18` Conter a lista de Números 0800 no celular (Correção, impacto A) — `src/pages/TollFreeNumbers.tsx:21`, `src/pages/TollFreeNumbers.tsx:55`, `src/pages/TollFreeNumbers.tsx:56` → E114
- `G6-19` Formatar dinheiro e status dos Números 0800 em português (Correção, impacto M) — `src/pages/TollFreeNumbers.tsx:42`, `src/pages/TollFreeNumbers.tsx:63`, `src/pages/TollFreeNumbers.tsx:67` → backlog
- `G6-20` Mostrar carregamento e erro nos Números 0800 (Correção, impacto A) — `src/pages/TollFreeNumbers.tsx:11`, `src/pages/TollFreeNumbers.tsx:34`, `src/pages/TollFreeNumbers.tsx:50` → E120

### `/ldap-sync`

- `G6-21` Trazer os botões da Sincronização LDAP para dentro da tela no celular (Correção, impacto A) — `src/pages/LDAPSync.tsx:22`, `src/pages/LDAPSync.tsx:32`, `src/pages/LDAPSync.tsx:85` → E114
- `G6-22` Deixar um único Salvar e uma ação principal na Sincronização LDAP (Ajuste, impacto M) — `src/pages/LDAPSync.tsx:39`, `src/pages/LDAPSync.tsx:46`, `src/components/admin/ldap/LDAPConfigTab.tsx:101` → backlog
- `G6-23` Rotular campos e dar texto ao status na Sincronização LDAP (Correção, impacto M) — `src/components/admin/ldap/LDAPConfigTab.tsx:34`, `src/components/admin/ldap/LDAPConfigTab.tsx:74`, `src/components/admin/ldap/LDAPConfigTab.tsx:89` → backlog

### `/observability`

- `G6-24` Tornar abas e botões da Observabilidade alcançáveis no celular (Correção, impacto A) — `src/pages/ObservabilityDashboard.tsx:100`, `src/pages/ObservabilityDashboard.tsx:101`, `src/pages/ObservabilityDashboard.tsx:134` → E114
- `G6-25` Confirmar antes de disparar o Teste de Carga na Observabilidade (Correção, impacto A **NV**) — `src/components/observability/LoadTestTab.tsx:30`, `src/components/observability/LoadTestTab.tsx:26`, `src/components/observability/LoadTestTab.tsx:37` → E127
- `G6-26` Alinhar os selos de saúde da Observabilidade com o que foi medido (Correção, impacto A) — `src/pages/ObservabilityDashboard.tsx:118`, `src/pages/ObservabilityDashboard.tsx:124`, `src/components/dashboard/SystemIntegrityDashboard.tsx:145` → backlog
- `G6-27` Preencher as linhas e reduzir a repetição nas abas da Observabilidade (Ajuste, impacto M) — `src/components/observability/SecurityRlsTab.tsx:23`, `src/components/observability/VitalsTab.tsx:40`, `src/components/observability/VitalsTab.tsx:55` → backlog

### `/network-diagnostics`

- `G6-28` Reordenar e compactar o Diagnóstico de Rede para mostrar o estado atual primeiro (Ajuste, impacto A) — `src/pages/NetworkDiagnostics.tsx:199`, `src/pages/NetworkDiagnostics.tsx:187`, `src/components/network/VoipHealthScoreCard.tsx:130` → E108
- `G6-29` Corrigir cabeçalhos e listas do Diagnóstico de Rede no celular (Correção, impacto A) — `src/pages/NetworkDiagnostics.tsx:167`, `src/components/network/QualityAlertsCard.tsx:99`, `src/components/network/RecommendationInsightsCard.tsx:102` → E108
- `G6-30` Mostrar falha dentro dos painéis do Diagnóstico de Rede (Correção, impacto A) — `src/pages/NetworkDiagnostics.tsx:295`, `src/pages/NetworkDiagnostics.tsx:270`, `src/components/network/SlaReportCards.tsx:107` → E120
- `G6-31` Traduzir estados e termos técnicos do Diagnóstico de Rede (Correção, impacto M) — `src/pages/NetworkDiagnostics.tsx:205`, `src/pages/NetworkDiagnostics.tsx:239`, `src/pages/NetworkDiagnostics.tsx:306` → backlog
- `G6-32` Dar nome e teclado aos controles do Diagnóstico de Rede (Correção, impacto M) — `src/components/network/VoipVoiceQAPanel.tsx:147`, `src/components/network/VoipVoiceQAPanel.tsx:131`, `src/components/network/VoipHealthScoreCard.tsx:117` → backlog

### `/concurrency-conflicts`

- `G6-33` Parar de mostrar zero conflitos quando a carga falha (Correção, impacto A **NV**) — `src/pages/ConcurrencyConflicts.tsx:75`, `src/pages/ConcurrencyConflicts.tsx:88`, `src/pages/ConcurrencyConflicts.tsx:100` → E120
- `G6-34` Subir a lista e enxugar o topo dos Conflitos de Concorrência (Ajuste, impacto M) — `src/pages/ConcurrencyConflicts.tsx:36`, `src/pages/ConcurrencyConflicts.tsx:42`, `src/pages/ConcurrencyConflicts.tsx:45` → backlog
- `G6-35` Formatar datas e identificadores nos Conflitos de Concorrência (Correção, impacto M) — `src/pages/ConcurrencyConflicts.tsx:140`, `src/pages/ConcurrencyConflicts.tsx:141`, `src/pages/ConcurrencyConflicts.tsx:178` → backlog
- `G6-36` Rotular e guardar na URL os filtros dos Conflitos de Concorrência (Ajuste, impacto M) — `src/pages/ConcurrencyConflicts.tsx:31`, `src/pages/ConcurrencyConflicts.tsx:32`, `src/pages/ConcurrencyConflicts.tsx:54` → backlog

### `/admin/voip-trunks`

- `G6-37` Separar ações e dados das linhas VoIP no celular (Correção, impacto A) — `src/pages/admin/VoipTrunksAdmin.tsx:124`, `src/pages/admin/VoipTrunksAdmin.tsx:169`, `src/pages/admin/VoipTrunksAdmin.tsx:75` → E082
- `G6-38` Padronizar a confirmação de exclusão em Linhas VoIP (Correção, impacto A **NV**) — `src/components/admin/voip/TrunkAssignmentsTab.tsx:104`, `src/pages/admin/VoipTrunksAdmin.tsx:66` → E124
- `G6-39` Mostrar erro ao carregar Linhas VoIP (Correção, impacto A) — `src/pages/admin/VoipTrunksAdmin.tsx:50`, `src/pages/admin/VoipTrunksAdmin.tsx:116`, `src/pages/admin/VoipTrunksAdmin.tsx:112` → E120
- `G6-40` Ajustar tamanhos de texto e controles em Linhas VoIP (Padronização, impacto M) — `src/pages/admin/VoipTrunksAdmin.tsx:160`, `src/pages/admin/VoipTrunksAdmin.tsx:163`, `src/pages/admin/VoipTrunksAdmin.tsx:149` → E082

### `/admin/extensions`

- `G6-41` Compactar a tabela do Painel de Ramais (Ajuste, impacto A) — `src/components/admin/extensions/ExtensionsTable.tsx:82`, `src/components/admin/extensions/ExtensionsTable.tsx:83`, `src/components/admin/extensions/SeletorColaborador.tsx:72` → E081
- `G6-42` Pedir confirmação para forçar ramais offline (Correção, impacto A **NV**) — `src/pages/admin/ExtensionsAdmin.tsx:108`, `src/pages/admin/ExtensionsAdmin.tsx:119`, `src/components/admin/extensions/BulkActionsBar.tsx:29` → E127
- `G6-43` Trocar as abas que dizem "Redirecionando" por links no Painel de Ramais (Correção, impacto M **NV**) — `src/pages/admin/ExtensionsAdmin.tsx:172`, `src/pages/admin/ExtensionsAdmin.tsx:180`, `src/pages/admin/ExtensionsAdmin.tsx:188` → backlog
- `G6-44` Corrigir abas cortadas e margens do Painel de Ramais no celular (Correção, impacto A) — `src/pages/admin/ExtensionsAdmin.tsx:86`, `src/pages/admin/ExtensionsAdmin.tsx:48`, `src/pages/admin/ExtensionsAdmin.tsx:96` → E081
- `G6-45` Mostrar erro e nomear filtros no Painel de Ramais (Correção, impacto A) — `src/hooks/useExtensionsAdmin.ts:13`, `src/pages/admin/ExtensionsAdmin.tsx:151`, `src/pages/admin/ExtensionsAdmin.tsx:80` → E120

### `/admin/security-audit`

- `G6-46` Corrigir cabeçalho, filtros e tabela cortados da Auditoria no celular (Correção, impacto A) — `src/pages/admin/SecurityAuditDashboard.tsx:170`, `src/pages/admin/SecurityAuditDashboard.tsx:171`, `src/pages/admin/SecurityAuditDashboard.tsx:250` → E109
- `G6-47` Colocar os registros antes do gráfico na Auditoria de Segurança (Ajuste, impacto A) — `src/pages/admin/SecurityAuditDashboard.tsx:224`, `src/pages/admin/SecurityAuditDashboard.tsx:230`, `src/pages/admin/SecurityAuditDashboard.tsx:251` → E109
- `G6-48` Diferenciar erro, vazio e filtro sem resultado na Auditoria (Correção, impacto A) — `src/pages/admin/SecurityAuditDashboard.tsx:111`, `src/pages/admin/SecurityAuditDashboard.tsx:228`, `src/pages/admin/SecurityAuditDashboard.tsx:292` → E120
- `G6-49` Nomear busca e botões de detalhe da Auditoria (Correção, impacto M) — `src/pages/admin/SecurityAuditDashboard.tsx:307`, `src/pages/admin/SecurityAuditDashboard.tsx:254`, `src/pages/admin/SecurityAuditDashboard.tsx:260` → E138

### `/admin/data-export`

- `G6-50` Traduzir status e conjuntos no histórico de Exportação (Correção, impacto M) — `src/pages/admin/DataExport.tsx:93`, `src/pages/admin/DataExport.tsx:94`, `src/pages/admin/DataExport.tsx:97` → backlog
- `G6-51` Mostrar erro no histórico de Exportação (Correção, impacto M) — `src/pages/admin/DataExport.tsx:29`, `src/pages/admin/DataExport.tsx:85` → backlog
- `G6-52` Alinhar o formulário de Exportação ao cabeçalho e à tela do celular (Ajuste, impacto M) — `src/pages/admin/DataExport.tsx:36`, `src/pages/admin/DataExport.tsx:43`, `src/pages/admin/DataExport.tsx:44` → backlog

### `/admin/database-health`

- `G6-53` Conter cabeçalho e índices ociosos da Saúde do Banco (Correção, impacto A) — `src/pages/admin/DatabaseHealth.tsx:103`, `src/pages/admin/DatabaseHealth.tsx:104`, `src/pages/admin/database-health/IdleIndexesCard.tsx:35` → E024
- `G6-54` Compactar as listas da Saúde do Banco (Ajuste, impacto M) — `src/pages/admin/DatabaseHealth.tsx:129`, `src/pages/admin/DatabaseHealth.tsx:130`, `src/pages/admin/DatabaseHealth.tsx:131` → backlog
- `G6-55` Mostrar falha de carga nos cards da Saúde do Banco (Correção, impacto A) — `src/pages/admin/database-health/ActivityCards.tsx:25`, `src/pages/admin/database-health/BloatCard.tsx:43`, `src/pages/admin/database-health/IdleIndexesCard.tsx:74` → E120
- `G6-56` Traduzir rótulos e deixar claro o botão DROP na Saúde do Banco (Correção, impacto M) — `src/pages/admin/database-health/ActivityCards.tsx:18`, `src/pages/admin/database-health/BloatCard.tsx:18`, `src/pages/admin/database-health/BloatCard.tsx:34` → backlog

### `/admin/security-alerts`

- `G6-57` Fazer a lista de Alertas de Segurança aparecer (Correção, impacto A) — `src/components/security-alerts/VirtualTimeline.tsx:106`, `src/components/security-alerts/VirtualTimeline.tsx:105` → E018
- `G6-58` Quebrar a linha de ações dos Alertas de Segurança no celular (Correção, impacto A) — `src/components/security-alerts/AlertsHeader.tsx:61`, `src/pages/admin/SecurityAlerts.tsx:157` → E086
- `G6-59` Mostrar erro no painel de Alertas de Segurança (Correção, impacto A) — `src/pages/admin/SecurityAlerts.tsx:197`, `src/pages/admin/SecurityAlerts.tsx:208`, `src/components/security-alerts/AlertsTimelineCard.tsx:49` → E120
- `G6-60` Priorizar a lista e traduzir a gravidade nos Alertas de Segurança (Ajuste, impacto A) — `src/pages/admin/SecurityAlerts.tsx:194`, `src/components/security-alerts/AlertsDailyChart.tsx:29`, `src/components/security-alerts/AlertsTimelineCard.tsx:38` → E086

### `/admin/webhook-health`

- `G6-61` Conter os endereços e a tabela da Saúde de Webhooks no celular (Correção, impacto A) — `src/components/admin/webhook-health/EndpointList.tsx:52`, `src/components/admin/webhook-health/EndpointList.tsx:55`, `src/pages/admin/WebhookHealth.tsx:98` → E114
- `G6-62` Mostrar falha de carga na Saúde de Webhooks (Correção, impacto A) — `src/hooks/useWebhookHealthData.ts:50`, `src/components/admin/webhook-health/EndpointList.tsx:14`, `src/components/admin/webhook-health/KpiCards.tsx:17` → E120
- `G6-63` Mostrar a saúde antes dos segredos na Saúde de Webhooks (Ajuste, impacto M) — `src/pages/admin/WebhookHealth.tsx:113`, `src/components/admin/webhook-health/WebhookSecretsCard.tsx:174`, `src/components/admin/webhook-health/WebhookSecretsCard.tsx:192` → backlog

### `/admin/slo`

- `G7-01` Fazer cores, barras e textos do painel de metas de serviço contarem a mesma história (Correção, impacto M) — `src/pages/admin/SloDashboard.tsx:188`, `src/pages/admin/SloDashboard.tsx:176`, `src/pages/admin/SloDashboard.tsx:228` → backlog
- `G7-02` Traduzir o painel de metas de serviço e usar vírgula nos percentuais (Padronização, impacto M) — `src/pages/admin/SloDashboard.tsx:72`, `src/pages/admin/SloDashboard.tsx:106`, `src/pages/admin/SloDashboard.tsx:110` → backlog
- `G7-03` Mostrar erro com saída e sem metas inventadas no painel de metas de serviço (Correção, impacto M **NV**) — `src/pages/admin/SloDashboard.tsx:86`, `src/pages/admin/SloDashboard.tsx:45`, `src/pages/admin/SloDashboard.tsx:46` → backlog
- `G7-04` Reduzir o "Status geral" e a margem dupla do painel de metas de serviço (Ajuste, impacto M) — `src/pages/admin/SloDashboard.tsx:68`, `src/pages/admin/SloDashboard.tsx:95`, `src/pages/admin/SloDashboard.tsx:246` → backlog

### `/admin/client-errors`

- `G7-05` Manter o botão "Próxima" dentro do cartão em Erros do Cliente (Correção, impacto A) — `src/pages/admin/ClientErrors.tsx:189`, `src/pages/admin/ClientErrors.tsx:193` → E114
- `G7-06` Compactar as linhas da tabela de Erros do Cliente (Ajuste, impacto A) — `src/pages/admin/ClientErrors.tsx:158`, `src/pages/admin/ClientErrors.tsx:165`, `src/pages/admin/ClientErrors.tsx:166` → backlog
- `G7-07` Acentuar todos os textos de Erros do Cliente (Correção, impacto M) — `src/pages/admin/ClientErrors.tsx:54`, `src/pages/admin/ClientErrors.tsx:55`, `src/pages/admin/ClientErrors.tsx:66` → backlog
- `G7-08` Separar falha, filtro sem resultado e lista vazia em Erros do Cliente (Correção, impacto A **NV**) — `src/pages/admin/ClientErrors.tsx:54`, `src/pages/admin/ClientErrors.tsx:55`, `src/pages/admin/ClientErrors.tsx:56` → E120
- `G7-09` Guardar filtro e página de Erros do Cliente no endereço (Padronização, impacto B **NV**) — `src/pages/admin/ClientErrors.tsx:36`, `src/pages/admin/ClientErrors.tsx:37`, `src/pages/admin/ClientErrors.tsx:38` → backlog

### `/admin/voice-quality`

- `G7-10` Diferenciar erro e carregamento de "sem métricas" em Qualidade de Voz (Correção, impacto A) — `src/pages/admin/VoiceQuality.tsx:25`, `src/pages/admin/VoiceQuality.tsx:90`, `src/pages/admin/VoiceQuality.tsx:98` → E120
- `G7-11` Trocar a explicação de banco de dados por linguagem de operação em Qualidade de Voz (Correção, impacto M) — `src/pages/admin/VoiceQuality.tsx:77`, `src/pages/admin/VoiceQuality.tsx:78`, `src/pages/admin/VoiceQuality.tsx:79` → backlog
- `G7-12` Alinhar números à direita e encurtar o topo de Qualidade de Voz (Padronização, impacto M) — `src/pages/admin/VoiceQuality.tsx:119`, `src/pages/admin/VoiceQuality.tsx:130`, `src/pages/admin/VoiceQuality.tsx:193` → E055

### `/rota-inexistente`

- `G7-13` Traduzir a página de endereço não encontrado e dar uma saída de verdade (Correção, impacto M) — `src/pages/NotFound.tsx:19`, `src/pages/NotFound.tsx:20`, `src/pages/NotFound.tsx:21` → E146
- `G7-14` Ajustar a página de endereço não encontrado à área de conteúdo (Ajuste, impacto M) — `src/pages/NotFound.tsx:16` → backlog

### `/login`

- `G7-15` Usar um só campo de email no Login e fazê-lo caber na tela (Correção, impacto A) — `src/pages/Login.tsx:185`, `src/components/auth/PasskeyLogin.tsx:13`, `src/components/auth/PasskeyLogin.tsx:22` → E087
- `G7-16` Mostrar a falha de acesso dentro do formulário de Login (Correção, impacto M **NV**) — `src/pages/Login.tsx:88` → backlog
- `G7-17` Esconder a caixa de localização do Login quando nada foi detectado (Ajuste, impacto B) — `src/pages/Login.tsx:149`, `src/pages/Login.tsx:144` → backlog

### `/register`

- `G7-18` Fazer o Cadastro caber na tela e explicar por que o botão está travado (Correção, impacto M) — `src/pages/Register.tsx:181`, `src/components/auth/PasswordStrength.tsx:133`, `src/pages/Register.tsx:75` → backlog

### `/forgot-password`

- `G7-19` Tornar legível o aviso de aprovação em Esqueci Minha Senha (Correção, impacto A) — `src/pages/ForgotPassword.tsx:147` → backlog
- `G7-20` Dizer uma vez só o que acontece em Esqueci Minha Senha (Ajuste, impacto B) — `src/pages/ForgotPassword.tsx:124`, `src/pages/ForgotPassword.tsx:132`, `src/pages/ForgotPassword.tsx:134` → backlog

### `/reset-password`

- `G7-21` Dar título de página e caminho de volta ao login em Redefinir Senha (Correção, impacto M **NV**) — `src/pages/ResetPassword.tsx:107`, `src/pages/ResetPassword.tsx:105`, `src/pages/ResetPassword.tsx:111` → backlog

### `/verify-email`

- `G7-22` Corrigir as saídas da verificação de email que falhou (Correção, impacto M **NV**) — `src/pages/VerifyEmail.tsx:182`, `src/pages/VerifyEmail.tsx:183`, `src/pages/VerifyEmail.tsx:185` → backlog

### `/unauthorized`

- `G7-23` Ajustar o texto de Acesso negado para quem não entrou ou não veio de uma tela (Correção, impacto M) — `src/pages/Unauthorized.tsx:36`, `src/pages/Unauthorized.tsx:37`, `src/pages/Unauthorized.tsx:57` → backlog

### `/landing`

- `G7-24` Fazer "Agendar demo", "Soluções" e "FAQ" levarem à seção certa (Correção, impacto A) — `src/pages/marketing/MarketingLayout.tsx:64`, `src/pages/marketing/Landing.tsx:171`, `src/pages/marketing/MarketingLayout.tsx:8` → backlog
- `G7-25` Cumprir a promessa de "Agendar demo" na seção final da Landing (Correção, impacto A) — `src/pages/marketing/Landing.tsx:298`, `src/pages/marketing/Landing.tsx:360`, `src/pages/marketing/Landing.tsx:369` → backlog
- `G7-26` Tirar o vão antes do rodapé nas páginas públicas (Ajuste, impacto M) — `src/pages/marketing/MarketingLayout.tsx:104`, `src/pages/marketing/Pricing.tsx:130` → backlog
- `G7-27` Marcar a página atual e corrigir os alvos do menu das páginas públicas (Ajuste, impacto M) — `src/pages/marketing/MarketingLayout.tsx:48`, `src/pages/marketing/MarketingLayout.tsx:82`, `src/pages/marketing/MarketingLayout.tsx:90` → backlog
- `G7-28` Trocar o inglês técnico por português na Landing e em Planos (Padronização, impacto B) — `src/pages/marketing/Landing.tsx:32`, `src/pages/marketing/Landing.tsx:54`, `src/pages/marketing/Landing.tsx:64` → backlog

### `/pricing`

- `G7-29` Mostrar preço e botão dos Planos sem rolar em 1366x768 (Ajuste, impacto A) — `src/pages/marketing/Pricing.tsx:81`, `src/pages/marketing/Pricing.tsx:85`, `src/pages/marketing/Pricing.tsx:91` → E110
- `G7-30` Unificar o tempo de resposta prometido em Planos (Correção, impacto M) — `src/pages/marketing/Pricing.tsx:19`, `src/pages/marketing/Pricing.tsx:87` → backlog

### `/vs/3cplus`

- `G7-31` Mostrar a coluna do concorrente no celular em Comparativo (Correção, impacto A) — `src/pages/marketing/VsThreeCPlus.tsx:99`, `src/pages/marketing/VsThreeCPlus.tsx:104`, `src/pages/marketing/VsThreeCPlus.tsx:110` → E111
- `G7-32` Aproximar as colunas e reforçar o "não tem" em Comparativo (Ajuste, impacto M) — `src/pages/marketing/VsThreeCPlus.tsx:98`, `src/pages/marketing/VsThreeCPlus.tsx:100`, `src/pages/marketing/VsThreeCPlus.tsx:65` → backlog
- `G7-33` Não contar recurso "parcial" como exclusivo em Comparativo (Correção, impacto M) — `src/pages/marketing/VsThreeCPlus.tsx:71`, `src/pages/marketing/VsThreeCPlus.tsx:92`, `src/pages/marketing/VsThreeCPlus.tsx:93` → backlog

### `/status`

- `G7-34` Mostrar os 90 dias inteiros no celular em Status do sistema (Correção, impacto A) — `src/pages/Status.tsx:199`, `src/pages/Status.tsx:204` → E111
- `G7-35` Tratar erro, carregamento e falta de medição em Status do sistema (Correção, impacto A) — `src/pages/Status.tsx:144`, `src/pages/Status.tsx:148`, `src/pages/Status.tsx:171` → backlog
- `G7-36` Usar vírgula e contraste legível nos números de Status do sistema (Ajuste, impacto M) — `src/pages/Status.tsx:189`, `src/pages/Status.tsx:153` → backlog

### `/marketplace`

- `G7-37` Tirar recados internos da vitrine de Integrações (Correção, impacto A) — `src/pages/Marketplace.tsx:43`, `src/pages/Marketplace.tsx:68`, `src/pages/Marketplace.tsx:84` → backlog
- `G7-38` Resolver os filtros que não filtram e o buraco na grade de Integrações (Ajuste, impacto M) — `src/pages/Marketplace.tsx:133`, `src/pages/Marketplace.tsx:134`, `src/pages/Marketplace.tsx:140` → backlog

### `/chat-widget`

- `G7-39` Mostrar inteira a frase de abertura do Chat do site no celular (Correção, impacto M) — `src/components/chat-widget/ChatConversation.tsx:162`, `src/components/chat-widget/ChatConversation.tsx:55` → backlog
- `G7-40` Limitar a largura do Chat do site e igualar campo e botão (Ajuste, impacto M) — `src/components/chat-widget/ChatConversation.tsx:155`, `src/components/chat-widget/ChatConversation.tsx:244`, `src/components/chat-widget/ChatConversation.tsx:246` → backlog

# 6. Conferência com as 10 heurísticas de Nielsen

| # | Heurística | Situação | Prova |
|---:|---|---|---|
| 1 | Mostrar o que está acontecendo | **Falha** | 95 de 102 telas não avisam bem quando a leitura falha; "Chamada iniciada" sai antes de conectar (`src/pages/PhoneDialer.tsx:184`) |
| 2 | Falar a língua da pessoa | **Falha parcial** | trunk, callback, hold e role na tela; valores do banco sem tradução |
| 3 | Controle e liberdade | **Falha parcial** | aba e filtro somem ao voltar, porque não ficam no endereço da página |
| 4 | Consistência | **Falha parcial** | 18 versões de cartão de indicador, 74 cabeçalhos à mão, 18 conceitos com mais de um nome |
| 5 | Prevenir erro | **Falha** | 40 ações de excluir, cancelar ou encerrar sem confirmação; lixeira na mesma fileira do botão de ouvir em Gravações |
| 6 | Reconhecer em vez de lembrar | **Falha parcial** | botões só com ícone sem nome; trilha com o endereço em inglês |
| 7 | Atalhos para quem usa muito | **Parcial** | há busca rápida e favoritos, mas ela oferece telas proibidas (54 para o agente) e não existe no celular |
| 8 | Só o que importa | **Falha parcial** | brilho, piscar e título grande competem com o dado |
| 9 | Ajudar a sair do erro | **Falha** | de 447 avisos de erro, 22 são vagos ("Erro" ou "Erro ao salvar") e 64 mostram mensagem técnica |
| 10 | Ajuda | **Atende** | há guia de início em `/onboarding`, só para o administrador, e textos de apoio nos formulários |

# 7. Cobertura

**Rotas: 110 de 110 auditadas.** 109 endereços foram abertos em 10 combinações de largura, dado e tema (1.090 cargas); `/call-history` é outro endereço da mesma tela de `/history`.

| Rota | Arquivo | Declarada em | Achados próprios | Situação |
|---|---|---|---|---|
| `/` | `src/pages/PhoneDialer.tsx` | `src/routes/protectedRoutes.tsx:111` | 4 | auditada |
| `/dashboard` | `src/pages/Index.tsx` | `src/routes/protectedRoutes.tsx:112` | 4 | auditada |
| `/onboarding` | `src/pages/Onboarding.tsx` | `src/routes/protectedRoutes.tsx:113` | 2 | auditada |
| `/calls` | `src/pages/Calls.tsx` | `src/routes/protectedRoutes.tsx:114` | 6 | auditada |
| `/contacts` | `src/pages/Contacts.tsx` | `src/routes/protectedRoutes.tsx:115` | 6 | auditada |
| `/call-park` | `src/pages/CallPark.tsx` | `src/routes/protectedRoutes.tsx:116` | 3 | auditada |
| `/blf` | `src/pages/BlfBoard.tsx` | `src/routes/protectedRoutes.tsx:117` | 3 | auditada |
| `/contacts/insights` | `src/pages/ContactInsights.tsx` | `src/routes/protectedRoutes.tsx:118` | 3 | auditada |
| `/history` | `src/pages/CallHistory.tsx` | `src/routes/protectedRoutes.tsx:119` | 5 | auditada |
| `/call-history` | `None` | `src/routes/protectedRoutes.tsx:120` | 0 | auditada |
| `/analytics` | `src/pages/CallAnalytics.tsx` | `src/routes/protectedRoutes.tsx:121` | 3 | auditada |
| `/alerts` | `src/pages/Alerts.tsx` | `src/routes/protectedRoutes.tsx:122` | 6 | auditada |
| `/alert-history` | `src/pages/AlertHistory.tsx` | `src/routes/protectedRoutes.tsx:123` | 4 | auditada |
| `/ranking` | `src/pages/AgentRanking.tsx` | `src/routes/protectedRoutes.tsx:124` | 5 | auditada |
| `/ai` | `src/pages/AIAssistant.tsx` | `src/routes/protectedRoutes.tsx:125` | 2 | auditada |
| `/reports` | `src/pages/Reports.tsx` | `src/routes/protectedRoutes.tsx:126` | 5 | auditada |
| `/recordings` | `src/pages/Recordings.tsx` | `src/routes/protectedRoutes.tsx:127` | 4 | auditada |
| `/hold-metrics` | `src/pages/HoldMetrics.tsx` | `src/routes/protectedRoutes.tsx:128` | 4 | auditada |
| `/hold-alerts` | `src/pages/HoldAlerts.tsx` | `src/routes/protectedRoutes.tsx:129` | 3 | auditada |
| `/hold-settings` | `src/pages/HoldAlertSettings.tsx` | `src/routes/protectedRoutes.tsx:130` | 3 | auditada |
| `/callbacks` | `src/pages/Callbacks.tsx` | `src/routes/protectedRoutes.tsx:131` | 5 | auditada |
| `/coaching` | `src/pages/Coaching.tsx` | `src/routes/protectedRoutes.tsx:132` | 5 | auditada |
| `/settings` | `src/pages/Settings.tsx` | `src/routes/protectedRoutes.tsx:133` | 7 | auditada |
| `/notifications` | `src/pages/NotificationCenter.tsx` | `src/routes/protectedRoutes.tsx:134` | 5 | auditada |
| `/two-factor-auth` | `src/pages/TwoFactorAuth.tsx` | `src/routes/protectedRoutes.tsx:135` | 5 | auditada |
| `/passkeys` | `src/pages/Passkeys.tsx` | `src/routes/protectedRoutes.tsx:136` | 4 | auditada |
| `/sessions` | `src/pages/SessionManagement.tsx` | `src/routes/protectedRoutes.tsx:137` | 6 | auditada |
| `/security` | `src/pages/SecurityDashboard.tsx` | `src/routes/protectedRoutes.tsx:138` | 6 | auditada |
| `/voicemail` | `src/pages/Voicemail.tsx` | `src/routes/protectedRoutes.tsx:139` | 4 | auditada |
| `/video-conference` | `src/pages/VideoConference.tsx` | `src/routes/protectedRoutes.tsx:140` | 4 | auditada |
| `/hot-desking` | `src/pages/HotDesking.tsx` | `src/routes/protectedRoutes.tsx:141` | 3 | auditada |
| `/virtual-fax` | `src/pages/VirtualFax.tsx` | `src/routes/protectedRoutes.tsx:142` | 3 | auditada |
| `/multi-device-ring` | `src/pages/MultiDeviceRing.tsx` | `src/routes/protectedRoutes.tsx:143` | 4 | auditada |
| `/call-library` | `src/pages/CallLibrary.tsx` | `src/routes/protectedRoutes.tsx:144` | 5 | auditada |
| `/battle-cards` | `src/pages/BattleCards.tsx` | `src/routes/protectedRoutes.tsx:145` | 4 | auditada |
| `/external-recordings-import` | `src/pages/ExternalRecordingsImport.tsx` | `src/routes/protectedRoutes.tsx:146` | 1 | auditada |
| `/deals` | `src/pages/Deals.tsx` | `src/routes/protectedRoutes.tsx:147` | 7 | auditada |
| `/cadences` | `src/pages/Cadences.tsx` | `src/routes/protectedRoutes.tsx:148` | 5 | auditada |
| `/trackers` | `src/pages/Trackers.tsx` | `src/routes/protectedRoutes.tsx:149` | 5 | auditada |
| `/accounts` | `src/pages/Accounts.tsx` | `src/routes/protectedRoutes.tsx:150` | 5 | auditada |
| `/colaboradores` | `src/pages/Colaboradores.tsx` | `src/routes/protectedRoutes.tsx:151` | 2 | auditada |
| `/renewals` | `src/pages/Renewals.tsx` | `src/routes/protectedRoutes.tsx:152` | 3 | auditada |
| `/success-plans` | `src/pages/SuccessPlans.tsx` | `src/routes/protectedRoutes.tsx:153` | 3 | auditada |
| `/scheduling` | `src/pages/Scheduling.tsx` | `src/routes/protectedRoutes.tsx:154` | 6 | auditada |
| `/gamification` | `src/pages/Gamification.tsx` | `src/routes/protectedRoutes.tsx:155` | 4 | auditada |
| `/skills` | `src/pages/Skills.tsx` | `src/routes/protectedRoutes.tsx:156` | 3 | auditada |
| `/learning` | `src/pages/Learning.tsx` | `src/routes/protectedRoutes.tsx:157` | 2 | auditada |
| `/meeting-summaries` | `src/pages/MeetingSummaries.tsx` | `src/routes/protectedRoutes.tsx:158` | 4 | auditada |
| `/agent-assist` | `src/pages/AgentAssist.tsx` | `src/routes/protectedRoutes.tsx:159` | 4 | auditada |
| `/voice-security` | `src/pages/VoiceSecurity.tsx` | `src/routes/protectedRoutes.tsx:160` | 4 | auditada |
| `/translation-center` | `src/pages/TranslationCenter.tsx` | `src/routes/protectedRoutes.tsx:161` | 2 | auditada |
| `/inbox` | `src/pages/Inbox.tsx` | `src/routes/protectedRoutes.tsx:162` | 5 | auditada |
| `/knowledge` | `src/pages/Knowledge.tsx` | `src/routes/protectedRoutes.tsx:163` | 3 | auditada |
| `/routing-rules` | `src/pages/RoutingRules.tsx` | `src/routes/protectedRoutes.tsx:164` | 5 | auditada |
| `/sla-policies` | `src/pages/SLAPolicies.tsx` | `src/routes/protectedRoutes.tsx:165` | 5 | auditada |
| `/sla-violations` | `src/pages/SlaViolations.tsx` | `src/routes/protectedRoutes.tsx:166` | 3 | auditada |
| `/queue-dashboard` | `src/pages/QueueMetricsDashboard.tsx` | `src/routes/protectedRoutes.tsx:169` | 5 | auditada |
| `/call-queues` | `src/pages/CallQueues.tsx` | `src/routes/protectedRoutes.tsx:170` | 5 | auditada |
| `/ring-groups` | `src/pages/RingGroups.tsx` | `src/routes/protectedRoutes.tsx:171` | 5 | auditada |
| `/executive` | `src/pages/ExecutiveDashboard.tsx` | `src/routes/protectedRoutes.tsx:172` | 7 | auditada |
| `/queue-metrics-settings` | `src/pages/QueueMetricsAlertSettings.tsx` | `src/routes/protectedRoutes.tsx:173` | 4 | auditada |
| `/dialer` | `src/pages/Dialer.tsx` | `src/routes/protectedRoutes.tsx:174` | 6 | auditada |
| `/dialer/predictive` | `src/pages/PredictiveDialer.tsx` | `src/routes/protectedRoutes.tsx:175` | 3 | auditada |
| `/admin/voice-quality` | `src/pages/admin/VoiceQuality.tsx` | `src/routes/protectedRoutes.tsx:176` | 3 | auditada |
| `/scorecards` | `src/pages/Scorecards.tsx` | `src/routes/protectedRoutes.tsx:177` | 4 | auditada |
| `/compliance` | `src/pages/Compliance.tsx` | `src/routes/protectedRoutes.tsx:178` | 6 | auditada |
| `/outbound-compliance` | `src/pages/OutboundCompliance.tsx` | `src/routes/protectedRoutes.tsx:179` | 4 | auditada |
| `/call-flow-designer` | `src/pages/CallFlowDesigner.tsx` | `src/routes/protectedRoutes.tsx:180` | 4 | auditada |
| `/topic-detection` | `src/pages/TopicDetection.tsx` | `src/routes/protectedRoutes.tsx:181` | 4 | auditada |
| `/qr-provisioning` | `src/pages/QRProvisioning.tsx` | `src/routes/protectedRoutes.tsx:182` | 4 | auditada |
| `/audit-logs` | `src/pages/AuditLogs.tsx` | `src/routes/protectedRoutes.tsx:185` | 4 | auditada |
| `/security-report` | `src/pages/SecurityReport.tsx` | `src/routes/protectedRoutes.tsx:186` | 3 | auditada |
| `/security-monitoring` | `src/pages/SecurityMonitoring.tsx` | `src/routes/protectedRoutes.tsx:187` | 5 | auditada |
| `/ip-whitelist` | `src/pages/IPWhitelist.tsx` | `src/routes/protectedRoutes.tsx:188` | 4 | auditada |
| `/blocked-access-logs` | `src/pages/BlockedAccessLogs.tsx` | `src/routes/protectedRoutes.tsx:189` | 4 | auditada |
| `/roles` | `src/pages/Roles.tsx` | `src/routes/protectedRoutes.tsx:190` | 6 | auditada |
| `/permissions` | `src/pages/Permissions.tsx` | `src/routes/protectedRoutes.tsx:191` | 5 | auditada |
| `/rate-limit` | `src/pages/RateLimitDashboard.tsx` | `src/routes/protectedRoutes.tsx:192` | 5 | auditada |
| `/geo-blocking` | `src/pages/GeoBlocking.tsx` | `src/routes/protectedRoutes.tsx:193` | 4 | auditada |
| `/password-reset-approval` | `src/pages/PasswordResetApproval.tsx` | `src/routes/protectedRoutes.tsx:194` | 4 | auditada |
| `/number-porting` | `src/pages/NumberPorting.tsx` | `src/routes/protectedRoutes.tsx:195` | 3 | auditada |
| `/toll-free-numbers` | `src/pages/TollFreeNumbers.tsx` | `src/routes/protectedRoutes.tsx:196` | 3 | auditada |
| `/ldap-sync` | `src/pages/LDAPSync.tsx` | `src/routes/protectedRoutes.tsx:197` | 3 | auditada |
| `/observability` | `src/pages/ObservabilityDashboard.tsx` | `src/routes/protectedRoutes.tsx:198` | 4 | auditada |
| `/network-diagnostics` | `src/pages/NetworkDiagnostics.tsx` | `src/routes/protectedRoutes.tsx:199` | 5 | auditada |
| `/concurrency-conflicts` | `src/pages/ConcurrencyConflicts.tsx` | `src/routes/protectedRoutes.tsx:200` | 4 | auditada |
| `/admin/voip-trunks` | `src/pages/admin/VoipTrunksAdmin.tsx` | `src/routes/protectedRoutes.tsx:201` | 4 | auditada |
| `/admin/extensions` | `src/pages/admin/ExtensionsAdmin.tsx` | `src/routes/protectedRoutes.tsx:202` | 5 | auditada |
| `/admin/security-audit` | `src/pages/admin/SecurityAuditDashboard.tsx` | `src/routes/protectedRoutes.tsx:203` | 4 | auditada |
| `/financial-impact` | `src/pages/FinancialImpact.tsx` | `src/routes/protectedRoutes.tsx:204` | 5 | auditada |
| `/shift-swap-suggestions` | `src/pages/ShiftSwapSuggestions.tsx` | `src/routes/protectedRoutes.tsx:205` | 3 | auditada |
| `/admin/data-export` | `src/pages/admin/DataExport.tsx` | `src/routes/protectedRoutes.tsx:206` | 3 | auditada |
| `/admin/database-health` | `src/pages/admin/DatabaseHealth.tsx` | `src/routes/protectedRoutes.tsx:207` | 4 | auditada |
| `/admin/security-alerts` | `src/pages/admin/SecurityAlerts.tsx` | `src/routes/protectedRoutes.tsx:208` | 4 | auditada |
| `/admin/webhook-health` | `src/pages/admin/WebhookHealth.tsx` | `src/routes/protectedRoutes.tsx:209` | 3 | auditada |
| `/admin/slo` | `src/pages/admin/SloDashboard.tsx` | `src/routes/protectedRoutes.tsx:210` | 4 | auditada |
| `/admin/client-errors` | `src/pages/admin/ClientErrors.tsx` | `src/routes/protectedRoutes.tsx:211` | 5 | auditada |
| `*` | `src/pages/NotFound.tsx` | `src/routes/protectedRoutes.tsx:214` | 2 | auditada |
| `/login` | `src/pages/Login.tsx` | `src/routes/publicRoutes.tsx:20` | 3 | auditada |
| `/register` | `src/pages/Register.tsx` | `src/routes/publicRoutes.tsx:21` | 1 | auditada |
| `/forgot-password` | `src/pages/ForgotPassword.tsx` | `src/routes/publicRoutes.tsx:22` | 2 | auditada |
| `/reset-password` | `src/pages/ResetPassword.tsx` | `src/routes/publicRoutes.tsx:23` | 1 | auditada |
| `/verify-email` | `src/pages/VerifyEmail.tsx` | `src/routes/publicRoutes.tsx:24` | 1 | auditada |
| `/unauthorized` | `src/pages/Unauthorized.tsx` | `src/routes/publicRoutes.tsx:25` | 1 | auditada |
| `/landing` | `src/pages/marketing/Landing.tsx` | `src/routes/publicRoutes.tsx:26` | 5 | auditada |
| `/pricing` | `src/pages/marketing/Pricing.tsx` | `src/routes/publicRoutes.tsx:27` | 2 | auditada |
| `/vs/3cplus` | `src/pages/marketing/VsThreeCPlus.tsx` | `src/routes/publicRoutes.tsx:28` | 3 | auditada |
| `/status` | `src/pages/Status.tsx` | `src/routes/publicRoutes.tsx:29` | 3 | auditada |
| `/marketplace` | `src/pages/Marketplace.tsx` | `src/routes/publicRoutes.tsx:30` | 2 | auditada |
| `/chat-widget` | `src/pages/ChatWidget.tsx` | `src/routes/publicRoutes.tsx:31` | 2 | auditada |

**Componentes compartilhados: 70 de 70 auditados.** Compartilhado = usado por dois ou mais arquivos ou parte de `ui/` e `layout/`. São 324 componentes no total; os demais foram lidos junto da tela que os usa.

| Componente | Usado por | Veredito | Achados | Situação |
|---|---|---|---|---|
| `src/components/admin/extensions/ExtensionsFilters.tsx` | 2 | Ajustar: busca à mão, seletores sem rótulo, textos Todos trunks e Toda saúde. | ui-busca-dupla, filtros-ramais-rotulos, G6-45 | auditado |
| `src/components/ai/LiveCallAnalysis.tsx` | 2 | Corrigir largura fixa que passa da tela do celular e cobre a barra inferior. | livecall-cobre-celular | auditado |
| `src/components/auth/PasswordStrength.tsx` | 2 | Bom texto; ícones de 12px e força da senha não anunciada a leitor de tela. | G7-18 | auditado |
| `src/components/auth/PermissionGate.tsx` | 2 | Bom; usa EmptyPermissionState. Manter. | — | auditado |
| `src/components/callbacks/ScheduledCallbacksList.tsx` | 2 | Ajustar: callback × retorno, plural, acento, exclusão sem confirmação. | T19, T23, T24, T25, termo-callback-retorno, acentos-faltando | auditado |
| `src/components/calls/AtalhosChamadaDialog.tsx` | 2 | Bom. Serve de referência de texto claro. | — | auditado |
| `src/components/calls/AudioOutputSelector.tsx` | 2 | Bom; falta altura de 44px no celular. | — | auditado |
| `src/components/calls/MeetingSummaryCard.tsx` | 2 | Corrigir: valores em inglês, emojis, 10px e botões de ícone sem nome. | resumo-reuniao-textos, valor-ingles-em-selo, G4-27 | auditado |
| `src/components/calls/SipConnectionStatus.tsx` | 2 | Ajustar: 11px, letra de código e maiúsculas numa informação crítica. | sipstatus-texto-pequeno | auditado |
| `src/components/dashboard/DashboardGoalsSettings.tsx` | 2 | Ajustar: exclusão sem confirmação, campos sem rótulo ligado, vazio e carregamento à mão. | termo-dashboard-painel, excluir-sem-confirmar, g2-queue-metas-config | auditado |
| `src/components/error-boundary/ErrorBoundary.tsx` | 3 | Ajustar: erro técnico exposto, ícone de 12px sem texto, Ir para Home, textos de 10px. | errorboundary-texto | auditado |
| `src/components/gamification/BadgesShowcase.tsx` | 2 | Ajustar: badges × conquistas, vazio e carregamento feitos à mão, 4 colunas fixas no celular. | termo-performance-badge, g2-ranking-conquistas-icone, g2-ranking-erro-tentar, g3-58, g3-59 | auditado |
| `src/components/layout/AppLayout.tsx` | 1 | Ajustar: sem busca no celular, atalho ⌘K fixo, duas setas de voltar abaixo de 1024px. Estrutura boa. | T10, T11, topo-busca-celular-atalho, topo-voltar-duplicado, G4-02, G7-04 | auditado |
| `src/components/layout/AppSidebar.tsx` | 1 | Ajustar: 96 itens, Ferramentas com 33; títulos de grupo com 10px e contraste 2,1:1/1,7:1; nomes em inglês e repetidos; subpágina não marca o item; estrela de 16px só no mouse. O filtro por papel está certo. | T03, T05, T06, T07, T08, T09 | auditado |
| `src/components/layout/CommandPalette.tsx` | 1 | Corrigir: lista própria, sem filtro de papel, faltam 15 telas e /history aparece duas vezes. | T03, T05, T10, ui-busca-global, menu-nomes-ingles, menu-nomes-ambiguos | auditado |
| `src/components/layout/GlobalServices.tsx` | 1 | Sem interface (devolve null). Nada a fazer. | — | auditado |
| `src/components/layout/MobileBottomNav.tsx` | 1 | Corrigir: Config só abre para admin, Dashboard abre o Discador; texto de 10px e sem foco visível. | T01, T02, menu-item-ativo-subrota, mobile-nav-config-sem-acesso, mobile-nav-texto-foco, G1-04 | auditado |
| `src/components/layout/NeonPageHeader.tsx` | 19 | Manter como padrão, com título em 24px e cor sólida; hoje chega a 30px em degradê. | neonpageheader-24px | auditado |
| `src/components/layout/NeonPageLayout.tsx` | 25 | Corrigir: o espaçamento está na div errada e 25 páginas ficam com blocos colados. | neonpagelayout-espaco-perdido, g2-financeiro-proporcao, g3-01, G4-01 | auditado |
| `src/components/layout/OnboardingWizard.tsx` | 1 | Corrigir textos (10/10, perfeição, tour) e incluir Voltar e contagem de passos. | onboarding-texto-honesto, nome-produto-unico | auditado |
| `src/components/layout/ThemeToggle.tsx` | 1 | Traduzir (skin, Midnight, Ocean…) e marcar o tema ativo. Tamanho de toque bom. | tema-nomes-ptbr | auditado |
| `src/components/navigation/BackButton.tsx` | 1 | Bom (32px, 44px no celular); duplica a seta da trilha compacta. | — | auditado |
| `src/components/navigation/NavigationProgress.tsx` | 2 | Bom. Manter. | — | auditado |
| `src/components/navigation/NavigationProgressMarker.tsx` | 1 | Sem problema visual. Manter. | — | auditado |
| `src/components/navigation/PageTransition.tsx` | 1 | Bom; respeita movimento reduzido via index.css. Manter. | — | auditado |
| `src/components/navigation/RouteSuspenseFallback.tsx` | 1 | Bom; usa o mesmo esqueleto de painel para toda tela, aceitável. | ui-skeleton-duplicado | auditado |
| `src/components/observability/constants.tsx` | 4 | Traduzir métricas e trocar emerald/amber por cores semânticas. | webvitals-ptbr | auditado |
| `src/components/security-alerts/VirtualTimeline.tsx` | 4 | Ajustar: gravidade em inglês, botão Lido sem verbo, botão dentro de elemento clicável. | valor-ingles-em-selo, botao-sem-verbo, G6-57, G6-60 | auditado |
| `src/components/ui/VirtualList.tsx` | 3 | Lido e medido no inventário (texto, cor, espaço, forma). Defeitos listados ao lado. | css-classes-fantasma | auditado |
| `src/components/ui/accordion.tsx` | 1 | Estados conferidos na tabela 3.C. sem classe de foco própria: cai na regra global de foco, que está sem anel (src/index.css:341-345) | ui-foco-global | auditado |
| `src/components/ui/alert-dialog.tsx` | 15 | Estados conferidos na tabela 3.C. usa a variante outline do Button | ui-modais-irmaos, ui-modal-titulo, ui-modal-altura, ui-modal-rodape, ui-confirmar-exclusao | auditado |
| `src/components/ui/alert.tsx` | 24 | Lido e medido no inventário (texto, cor, espaço, forma). Defeitos listados ao lado. | ui-alerta-tons, G1-09 | auditado |
| `src/components/ui/avatar.tsx` | 4 | Lido e medido no inventário (texto, cor, espaço, forma). Sem defeito próprio encontrado. | — | auditado |
| `src/components/ui/badge.tsx` | 211 | Estados conferidos na tabela 3.C. usa focus: em div sem tabIndex, então nunca recebe foco; hover em selo que não é clicável | ui-selo-texto, ui-selo-variantes, css-claro-contraste, ui-brilho-fixo | auditado |
| `src/components/ui/breadcrumb-nav.tsx` | 1 | Estados conferidos na tabela 3.C. sem classe de foco em :97, :121 e :164 | T04, ui-foco-global, ui-trilha-textos, menu-nomes-ingles, topo-voltar-duplicado, trilha-rotulos-ingles | auditado |
| `src/components/ui/button.tsx` | 258 | Estados conferidos na tabela 3.C. hover em :19-:20; as duas variantes não têm classe active:, ao contrário das outras | ui-anel-campos, ui-botao-tamanhos, ui-botao-carregando, ui-botao-variantes, ui-pressionado, css-claro-contraste | auditado |
| `src/components/ui/calendar.tsx` | 3 | Estados conferidos na tabela 3.C. chave nav_button ignorada pela versão 9 | ui-calendario, ui-calendario-idioma | auditado |
| `src/components/ui/card.tsx` | 246 | Estados conferidos na tabela 3.C. cursor-pointer e hover em :14 e :25, sem foco nem active | ui-card-medidas, ui-card-variantes, ui-brilho-fixo | auditado |
| `src/components/ui/checkbox.tsx` | 8 | Estados conferidos na tabela 3.C. caixa de 16px sem hover e sem aria-invalid | ui-toque-celular | auditado |
| `src/components/ui/collapsible.tsx` | 3 | Estados conferidos na tabela 3.C. reexporta o Radix sem estilo; os estados dependem de quem usa | — | auditado |
| `src/components/ui/command.tsx` | 1 | Estados conferidos na tabela 3.C. item atual em data-[selected=true] | ui-busca-global | auditado |
| `src/components/ui/dialog.tsx` | 57 | Estados conferidos na tabela 3.C. focus: no lugar de focus-visible:; área clicável de 16px | ui-sr-ingles, ui-fechar-alvo, ui-modais-irmaos, ui-modal-titulo, ui-modal-altura, ui-modal-rodape | auditado |
| `src/components/ui/dropdown-menu.tsx` | 11 | Estados conferidos na tabela 3.C. sem data-[disabled], diferente do item comum | ui-toque-celular | auditado |
| `src/components/ui/empty-state.tsx` | 34 | Estados conferidos na tabela 3.C. variante error em :30; ações usam Button | ui-vazio-dica | auditado |
| `src/components/ui/form.tsx` | 1 | Lido e medido no inventário (texto, cor, espaço, forma). Defeitos listados ao lado. | ui-campo-erro | auditado |
| `src/components/ui/input.tsx` | 105 | Estados conferidos na tabela 3.C. hover e foco em :12; disabled em :8; nenhum estilo para aria-invalid; anel com 40% de opacidade | ui-anel-campos, ui-campo-erro, ui-borda-campos, ui-placeholder-contraste, ui-botao-tamanhos, ui-campo-variantes | auditado |
| `src/components/ui/keyboard-navigation.tsx` | 1 | Estados conferidos na tabela 3.C. visível no foco por src/index.css:349 | — | auditado |
| `src/components/ui/label.tsx` | 80 | Lido e medido no inventário (texto, cor, espaço, forma). Sem defeito próprio encontrado. | — | auditado |
| `src/components/ui/popover.tsx` | 9 | Estados conferidos na tabela 3.C. outline-none no conteúdo que recebe foco ao abrir sem campo focável | ui-dica-cortada | auditado |
| `src/components/ui/progress.tsx` | 30 | Estados conferidos na tabela 3.C. value não é repassado ao Root (leitor de tela não ouve o percentual) | ui-progresso-leitor, ui-progresso-altura, g3-50 | auditado |
| `src/components/ui/radio-group.tsx` | 1 | Estados conferidos na tabela 3.C. círculo de 16px sem hover e sem aria-invalid | ui-toque-celular | auditado |
| `src/components/ui/scroll-area.tsx` | 46 | Lido e medido no inventário (texto, cor, espaço, forma). Sem defeito próprio encontrado. | — | auditado |
| `src/components/ui/search-input.tsx` | 5 | Estados conferidos na tabela 3.C. botão ghost de 28px | ui-busca-dupla | auditado |
| `src/components/ui/select.tsx` | 81 | Estados conferidos na tabela 3.C. Radix move o foco com o mouse, então focus:bg-accent serve de hover e foco | ui-anel-campos, ui-select-gatilho, ui-campo-erro, ui-toque-celular | auditado |
| `src/components/ui/separator.tsx` | 7 | Lido e medido no inventário (texto, cor, espaço, forma). Sem defeito próprio encontrado. | — | auditado |
| `src/components/ui/sheet.tsx` | 8 | Estados conferidos na tabela 3.C. igual ao Dialog; área clicável de 16px | ui-sr-ingles, ui-fechar-alvo, ui-modais-irmaos, ui-modal-titulo, ui-modal-rodape, ui-painel-rolagem | auditado |
| `src/components/ui/sidebar.tsx` | 2 | Estados conferidos na tabela 3.C. todos os estados em :603; sem uso em src/ | ui-sr-ingles, ingles-visivel-ui | auditado |
| `src/components/ui/skeleton-loader.tsx` | 1 | Lido e medido no inventário (texto, cor, espaço, forma). Defeitos listados ao lado. | ui-skeleton-duplicado, ui-skeleton-grafico | auditado |
| `src/components/ui/skeleton.tsx` | 68 | Lido e medido no inventário (texto, cor, espaço, forma). Defeitos listados ao lado. | ui-skeleton-duplicado | auditado |
| `src/components/ui/slider.tsx` | 10 | Estados conferidos na tabela 3.C. disabled: em elemento span não dispara; Radix marca data-disabled. Alvo de toque já tratado com max-md:h-11 em :12 | ui-toque-celular | auditado |
| `src/components/ui/sonner.tsx` | 1 | Lido e medido no inventário (texto, cor, espaço, forma). Defeitos listados ao lado. | ui-aviso-tema | auditado |
| `src/components/ui/switch.tsx` | 31 | Estados conferidos na tabela 3.C. 24x44px; desligado usa bg-input (contraste 1,19 no claro e 1,24 no escuro contra o fundo) | ui-borda-campos, ui-toque-celular | auditado |
| `src/components/ui/table.tsx` | 33 | Estados conferidos na tabela 3.C. hover em toda linha, inclusive nas que não são clicáveis | ui-tabela-cabecalho, ui-tabela-densidade | auditado |
| `src/components/ui/tabs.tsx` | 46 | Estados conferidos na tabela 3.C. sem hover: aba inativa não reage ao mouse; selecionada em data-[state=active] | T23, ui-anel-campos, ui-pressionado, ui-abas-estouro, G4-03 | auditado |
| `src/components/ui/textarea.tsx` | 30 | Estados conferidos na tabela 3.C. sem hover de borda e sem aria-invalid; foco e disabled em :11 | ui-anel-campos, ui-campo-erro, ui-placeholder-contraste | auditado |
| `src/components/ui/toast.tsx` | 2 | Estados conferidos na tabela 3.C. sem nome acessível; X invisível até passar o mouse | ui-aviso-duplicado | auditado |
| `src/components/ui/toaster.tsx` | 1 | Lido e medido no inventário (texto, cor, espaço, forma). Defeitos listados ao lado. | ui-aviso-duplicado, toaster-legado | auditado |
| `src/components/ui/toggle-group.tsx` | 2 | Estados conferidos na tabela 3.C. herda tudo de toggle.tsx:9 | — | auditado |
| `src/components/ui/toggle.tsx` | 1 | Estados conferidos na tabela 3.C. ligado indicado por data-[state=on] em :9 | ui-anel-campos, ui-pressionado | auditado |
| `src/components/ui/tooltip.tsx` | 22 | Estados conferidos na tabela 3.C. só exibição; não usa Portal | ui-dica-cortada | auditado |

# 8. Fora de escopo

Itens vistos no caminho que mexem em regra, dado, banco, infraestrutura ou permissão. **Não viraram etapa,** salvo a parte visual de quatro: excluir retorno (E125), remover turno (E126), remover papel (E127) e o link `/admin` da trilha (E131). Os três primeiros são os mais urgentes.

- **O site em produção pode estar atrasado.** No Vercel, os últimos deploys de produção, inclusive o do commit `3d119cd`, estavam como BLOCKED; o último pronto era o `ba7b6716` (medido em 23/12/2026 pela lista de deploys).
- **Queda ao abrir telas com atualização ao vivo.** O mesmo canal é assinado duas vezes e o navegador lança erro em `/callbacks`, `/dialer`, `/alerts` e num bloco do Dashboard. Visto no build local com dados simulados; não confirmado no site publicado — `src/hooks/useScheduledCallbacks.ts:226`, `src/hooks/usePredictiveDialer.ts:454`, `src/hooks/useAlerts.ts:50`
- **A instalação travada falha.** `package.json` e `bun.lock` estão fora de sincronia desde o pull request 919.
- **5 pontos de segurança e de promessa comercial** foram retirados deste arquivo porque o repositório é público. Eles foram entregues ao dono na conversa.
- Aviso "Chamada iniciada" é exibido antes de a ligação conectar — `src/pages/PhoneDialer.tsx:184`
- Botão de viva-voz só muda estado local da tela; nenhum código de saída de áudio encontrado em PhoneDialer — `src/pages/PhoneDialer.tsx:321`
- Durante a chamada, Teclado navega para /calls e Contatos para /contacts; o viewer não tem acesso a nenhuma das duas — `src/pages/PhoneDialer.tsx:322`
- Selo "Ativo" do Dashboard é texto fixo, sem fonte de dado — `src/pages/Index.tsx:82`
- Canal "SIP Genérico" sempre mostra "Pendente" — `src/pages/Calls.tsx:175`
- Aba de contatos do softphone recebe sempre lista vazia — `src/components/calls/UnifiedSoftphone.tsx:418`
- Excluir um retorno não pede confirmação — `src/components/callbacks/ScheduledCallbacksList.tsx:383`
- Tabela de gravações não traz cliente nem operador na consulta exibida; falta o dado para identificar a ligação — `src/pages/Recordings.tsx:109`
- "Editar agente" no menu do ramal navega para /admin/users, rota que não existe — `src/components/admin/extensions/ExtensionsTable.tsx:130`
- Trilha cria link intermediário "Admin" para /admin, rota que não existe — `src/components/ui/breadcrumb-nav.tsx:76`
- Remover o papel de um usuário apaga o registro no primeiro clique, sem confirmação (página e hook lidos) — `src/pages/roles/useRoles.ts:89`
- Remover um turno da escala chama a exclusão direto no clique; confirmação dentro do hook não verificada — `src/pages/Scheduling.tsx:188`
- Atalhos e armadilha de foco em arquivo de componente visual — `src/components/ui/keyboard-navigation.tsx:16, src/components/ui/keyboard-navigation.tsx:164, src/components/ui/keyboard-navigation.tsx:243`
- Busca com atraso zero — `src/components/ui/search-input.tsx:21, src/components/ui/search-input.tsx:24`
- Trilha de navegação: nas telas /admin/* o item intermediário aponta para /admin, rota que não existe em src/routes/protectedRoutes.tsx (src/components/ui/breadcrumb-nav.tsx:71-76): clique leva à página 404.
- src/components/layout/MobileBottomNav.tsx:8-10: /calls, /contacts e /history não são liberadas ao papel viewer; decidir o que esse papel deve ver no celular é regra de negócio.
- src/components/security-alerts/VirtualTimeline.tsx:105-106: contain: strict sem altura definida pode recolher a lista; NÃO VERIFICADO em execução.
- Nome oficial do produto (CallCenter Pro, VoIP Panel ou Hello): decisão do dono.
- O papel de usuário é removido sem confirmação (src/pages/roles/useRoles.ts:89); a parte visual está em excluir-sem-confirmar, mas vale rever também trilha de auditoria da ação.
- Favoritos de Contatos ficam só na memória e somem ao recarregar — `src/pages/Contacts.tsx:56`
- Atualização a cada 30s dos Retornos recarrega sempre os pendentes, mesmo com outra aba aberta — `src/hooks/useScheduledCallbacks.ts:221`
- Contador "Pendentes (n)" dos Retornos conta só a lista da aba atual e zera nas outras abas — `src/components/callbacks/ScheduledCallbacksList.tsx:170`
- Aba Contatos do softphone recebe lista vazia fixa, sem ligação com os contatos reais — `src/components/calls/UnifiedSoftphone.tsx:418`
- Estacionamento soma chamadas de órbitas inativas no ocupado e só as ativas na capacidade ("12 de 9") — `src/pages/CallPark.tsx:61`
- formatDuration não tem horas: 2 horas aparecem como "120:02" (lista do Dashboard e Histórico) — `src/lib/utils.ts:13`
- Contagem regressiva do Estacionamento passa de 60 minutos sem horas ("119:57") — `src/lib/call-park.ts:302`
- Filtro de tópico do Histórico usa SelectItem com valor vazio, que o Radix Select recusa; pode quebrar a tela ao abrir Filtros com tópicos (NÃO VERIFICADO em execução) — `src/pages/CallHistory.tsx:202`
- Aplicar pacing não envia a campanha escolhida (corpo vazio) — `src/hooks/usePredictivePacing.ts:39`
- Correio de Voz não tem como ouvir o recado: só mostra a transcrição — `src/pages/Voicemail.tsx:173`
- Botões de configurar tronco em Chamadas recarregam o aplicativo inteiro (window.location) — `src/pages/Calls.tsx:144`
- Atraso do participante grava no banco a cada tecla digitada, sem espera nem limite aplicado — `src/components/ringgroups/RingGroupCard.tsx:176`
- Troca de ordem do participante faz duas gravações separadas; se uma falhar, dois ficam na mesma posição — `src/components/ringgroups/RingGroupCard.tsx:89`
- Performance por agente em Relatórios usa consulta sem período; precisa de parâmetro na função do banco — `src/pages/Reports.tsx:73`
- Taxa de atendimento por conformidade multiplica por 100 um valor cuja unidade no banco não foi confirmada — `src/components/executive/OutboundComplianceCard.tsx:62`
- Alerta resolvido grava "Usuário" fixo como responsável, em vez de quem clicou — `src/hooks/useAlerts.ts:162`
- Exclusão de gravação apaga o arquivo antes do registro; se a segunda etapa falhar, sobra registro sem áudio — `src/hooks/useRecordings.ts:123`
- "Verificar Metas" e metas com alvo zero dividem por zero no cálculo da barra — `src/components/queue/QueueGoalsTab.tsx:36`
- Oportunidade com etapa fora da lista some do quadro, mas entra no total — `src/pages/Deals.tsx:127`
- Semana da Escala desloca um dia: a data é lida em UTC e a grade começa no sábado — `src/pages/Scheduling.tsx:52`
- Diálogos de turno e folga fecham antes de a gravação ser confirmada — `src/pages/Scheduling.tsx:99`
- Módulo de aprendizagem tem content_url e content_body no banco, mas nenhuma tela os mostra; dá para concluir sem ver o conteúdo — `src/hooks/useLearning.ts:11`
- Campos numéricos de Cadências viram 0 ao limpar — `src/pages/Cadences.tsx:338`
- Data de admissão pode aparecer um dia antes por fuso (NÃO VERIFICADO em execução) — `src/pages/Colaboradores.tsx:174`
- Momento-chave: o clique busca com o filtro anterior e não busca com o campo vazio — `src/pages/CallLibrary.tsx:207`
- Biblioteca: a data inicial é lida em UTC e desloca o dia — `src/pages/CallLibrary.tsx:43`
- Resumos: o total e os retornos são contados sobre no máximo 100 registros — `src/pages/MeetingSummaries.tsx:40`
- Videoconferência: situação desconhecida aparece como "Encerrada" com Iniciar habilitado — `src/pages/VideoConference.tsx:187`
- Battle Cards: falha ao gravar palavras-gatilho é ignorada e ainda mostra sucesso — `src/pages/BattleCards.tsx:97`
- Fax Virtual: não há provedor ligado; o envio só grava um registro pendente — `src/pages/VirtualFax.tsx:35`
- Editor de Fluxos: o bloco mostra cursor de arrastar mas não há arrastar — `src/pages/CallFlowDesigner.tsx:65`
- Permissões: a chave é separada por "-" e o identificador UUID fica cortado ao salvar — `src/pages/Permissions.tsx:106`
- Início guiado: o passo de linhas abre a mesma tela do passo de ramais; existe /admin/voip-trunks — `src/pages/Onboarding.tsx:41`
- Verificação em 2 etapas: códigos de reserva são gerados, mas a pessoa continua na aba de configuração — `src/pages/TwoFactorAuth.tsx:96`
- Limite de requisições: o total soma só os 100 registros mais recentes, e o gráfico "Últimas 24 horas" usa os 24 últimos registros — `src/hooks/useRateLimitData.ts:146`
- Indicador "Violações de RLS" conta execuções da auditoria (até 200), não violações — `src/pages/admin/SecurityAuditDashboard.tsx:205`
- "Tabelas afetadas" e "Usuários envolvidos" contam o tamanho do top 5 (a função no repositório usa LIMIT 5), então nunca passam de 5 — `src/pages/ConcurrencyConflicts.tsx:100`
- "Total (30d)", "Não lidos" e "Marcar todos" consideram só os alertas já carregados na página (50 no cenário extremo) — `src/pages/admin/SecurityAlerts.tsx:170`
- "Exibindo X de Y" usa o mesmo número nos dois lados — `src/pages/admin/SecurityAlerts.tsx:186`
- A linhazinha do placar VoIP liga os 4 pilares e o total, não uma evolução no tempo — `src/components/network/VoipHealthScoreCard.tsx:43`
- Agente sem medição de MOS vira 0 e aparece como CRÍTICO — `src/components/network/AgentQualityRanking.tsx:51`
- "Atribuir trunk" e "Dispositivos" no menu do ramal abrem a tela geral, sem levar o ramal escolhido — `src/components/admin/extensions/ExtensionsTable.tsx:137`
- Os atalhos R e A da Saúde de Webhooks agem na página toda e podem disparar sem querer — `src/pages/admin/WebhookHealth.tsx:61`
- Números de resultado e depoimentos da Landing estão fixos no código, sem fonte — `src/pages/marketing/Landing.tsx:93`
- "80% das integrações solicitadas entram no roadmap em até 30 dias" está fixo no código, sem fonte — `src/pages/Marketplace.tsx:171`
- "Voltar" em Acesso negado faz duas navegações no mesmo clique (link para / e voltar no histórico) — `src/pages/Unauthorized.tsx:86`
- Cartões de Qualidade de Voz contam só as 500 medições mais recentes, então o total de amostras não é o do período — `src/pages/admin/VoiceQuality.tsx:34`

# 9. Não verificado

- **Uso real:** frequência das tarefas e aparelho de cada perfil foram inferidos do menu e do código.
- **Conta real:** não havia login de teste. As telas internas foram vistas como administrador, com dados simulados. O que muda para agente, supervisor e visualizador foi lido no código.
- **Durante a chamada:** barra de chamada ativa, tela de chamada e chamada recebida não foram vistas funcionando.
- **Só pelo código:** 79 achados estão marcados com NV na seção 5.
- **Tela de erro:** em parte das telas a captura pegou o carregamento; ali a falha foi confirmada no código.
- **Contagens por busca de texto** (rótulo de campo, maiúsculas, textos vazios) são estimativas, não uma lista exata.
- **Só Chromium:** Safari e Firefox não foram abertos.
- **Lint, tipos e testes do aplicativo:** não rodados, porque nenhum código do aplicativo mudou.
