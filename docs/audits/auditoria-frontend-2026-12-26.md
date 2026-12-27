# Auditoria front-end — Hello V3

> **Medido em 2026-12-26 (UTC), no commit `b5f6370`** (`git log --oneline -1`), sobre os **1207 arquivos**
> versionados em `src/` (`git ls-files src | wc -l`). Cada achado cita `arquivo:linha` lido ou a saída do
> comando que o produziu; o que não foi confirmado por um segundo agente está marcado **NÃO VERIFICADO**.
> Nenhum número aqui vem de documentação do próprio repo.

Método: 6 agentes de leitura (uma lente cada: bugs/estado, fluxos e estados vazios, acessibilidade,
performance, segurança do front, UX/responsivo/SEO) sobre `src/`, seguidos de 4 agentes adversariais que
tentaram **refutar** cada achado abrindo o arquivo citado. `supabase/` ficou fora desta auditoria.

**56 achados**: 9 críticos, 32 importantes, 15 nits. Verificação: 32 confirmados, 16 parciais
(achado real, gravidade ajustada pelo refutador), 8 sem verificação (o lote de refutação não alcançou).
Nenhum achado foi derrubado.

## Índice por gravidade

| # | Gravidade | Verificação | Arquivo | Problema |
|---|---|---|---|---|
| 1 | critico | CONFIRMADO | `src/pages/Cadences.tsx:236` | 87 pares Label→Input/Textarea sem associação (e 95 Select sem rótulo) |
| 2 | critico | CONFIRMADO | `src/hooks/useAlerts.ts:50` | /alerts cai no ErrorBoundary: dois componentes assinam o mesmo canal realtime de nome fixo |
| 3 | critico | CONFIRMADO | `src/hooks/usePredictiveDialer.ts:454` | /dialer cai no ErrorBoundary pelo mesmo canal fixo 'dialer-changes' |
| 4 | critico | CONFIRMADO | `src/hooks/useScheduledCallbacks.ts:226` | Card de Callbacks (home) e página /callbacks caem no ErrorBoundary pelo canal fixo 'scheduled-callbacks-changes' |
| 5 | critico | CONFIRMADO | `src/components/calls/UnifiedSoftphone.tsx:193` | Chamada SIP de saída nunca vira 'ativa': gravação em call_sessions e cronômetro não começam |
| 6 | critico | CONFIRMADO | `src/components/voice/VoiceAssistantDialog.tsx:118` | Comando de voz é reexecutado a cada render do contexto de chamada (a cada 1 s em chamada ativa) |
| 7 | critico | CONFIRMADO | `src/pages/FinancialImpact.tsx:35` | Página de Impacto Financeiro mostra R$ 0,00 de receita e lucro quando a consulta falha |
| 8 | critico | CONFIRMADO | `src/pages/BlockedAccessLogs.tsx:61` | Painel de bloqueios de acesso afirma "0 bloqueios" quando a consulta de segurança falha |
| 9 | critico | CONFIRMADO | `src/pages/Login.tsx:84` | Whitelist de IP e geo-blocking só valem para quem usa a tela de login |
| 10 | importante | PARCIAL | `src/components/layout/AppSidebar.tsx:227` | Sidebar recolhida: todos os links de navegação ficam sem nome acessível |
| 11 | importante | PARCIAL | `src/pages/Settings.tsx:284` | 42 toggles (Switch) sem nome acessível — inclusive 7 na tela de Configurações |
| 12 | importante | PARCIAL | `eslint.config.js:41` | ESLint declara a11y zerada em src/, mas as regras não enxergam Label/Input/Switch — gate falso-verde |
| 13 | importante | CONFIRMADO | `src/index.css:122` | Tema escuro (padrão): text-muted-foreground reprova no contraste AA — 1695 usos |
| 14 | importante | CONFIRMADO | `src/index.css:44` | Tema claro: text-warning, text-success e text-primary reprovam feio no contraste (1.56:1 a 2.01:1) |
| 15 | importante | CONFIRMADO | `src/pages/Voicemail.tsx:95` | 16 Cards/linhas de tabela clicáveis sem acesso por teclado — 4 deles sem nenhuma alternativa |
| 16 | importante | CONFIRMADO | `src/components/layout/AppSidebar.tsx:237` | Botão de favoritar invisível e focável dentro do link de navegação |
| 17 | importante | CONFIRMADO | `src/components/gamification/AchievementCelebration.tsx:60` | Overlay de conquista cobre a tela sem papel de diálogo, sem Escape e sem gestão de foco |
| 18 | importante | CONFIRMADO | `src/hooks/useHoldReminder.ts:135` | Alerta de tempo em espera não dispara: o intervalo de 1 s é destruído e recriado a cada tick |
| 19 | importante | CONFIRMADO | `src/components/dashboard/QueueStatus.tsx:11` | Card "Fila de Atendimento" fica travado no esqueleto de carregamento para sempre quando a RPC falha |
| 20 | importante | CONFIRMADO | `src/components/dashboard/CallVolumeChart.tsx:26` | Gráfico de volume afirma "não há chamadas nas últimas 24 horas" quando a leitura falhou |
| 21 | importante | CONFIRMADO | `src/components/dashboard/AgentsList.tsx:114` | Lista de agentes do dashboard afirma "não há agentes cadastrados" quando a RPC falha |
| 22 | importante | CONFIRMADO | `src/hooks/useHoldMetrics.ts:98` | Métricas de Espera mostram 0% de hold e 0 chamadas em falha; o hook não consegue nem reportar erro |
| 23 | importante | CONFIRMADO | `src/components/financial/AgentFinancialLeaderboard.tsx:53` | Ranking financeiro por agente diz "Sem dados no período" quando a consulta falha |
| 24 | importante | CONFIRMADO | `src/components/accounts/ChurnSignalsPanel.tsx:26` | Painel de risco de churn afirma "nenhum sinal ativo" depois que o toast de erro some |
| 25 | importante | PARCIAL | `src/pages/Index.tsx:8` | Dashboard baixa 116,9 kB gzip de recharts mesmo com os gráficos escondidos |
| 26 | importante | PARCIAL | `src/hooks/useAlerts.ts:100` | Toda página autenticada relê as tabelas call_alerts e contact_alerts inteiras a cada 30 s |
| 27 | importante | PARCIAL | `src/pages/Index.tsx:161` | SupervisorPanel é montado para viewer e agent no dashboard e dispara polls de 20 s e 30 s |
| 28 | importante | CONFIRMADO | `src/hooks/useExecutiveDashboard.ts:115` | Dashboard executivo: 5 consultas em série, duas sem filtro de período, repetidas a cada 60 s |
| 29 | importante | CONFIRMADO | `src/lib/security-alerts-export.ts:2` | jspdf (136 kB gzip) é baixado ao entrar em duas rotas, mesmo sem exportar nada |
| 30 | importante | CONFIRMADO | `src/pages/AlertHistory.tsx:114` | Histórico de alertas renderiza todas as linhas sem virtualização, com a lista já existente no repo |
| 31 | importante | CONFIRMADO | `src/components/ai/AICallAnalysis.tsx:99` | Duas edges de IA são chamadas com a chave pública no lugar do token do usuário |
| 32 | importante | CONFIRMADO | `src/lib/security-alerts-webhook.ts:107` | Segredo HMAC do webhook de alertas guardado em localStorage em texto puro |
| 33 | importante | PARCIAL | `src/components/calls/ActiveCallBar.tsx:291` | Barra de chamada ativa: botão "Encerrar" sai da tela no celular |
| 34 | importante | PARCIAL | `src/pages/IPWhitelist.tsx:132` | Remover IP da whitelist global não pede confirmação |
| 35 | importante | NÃO VERIFICADO | `src/components/layout/MobileBottomNav.tsx:6` | Menu inferior do celular sem filtro de papel e com rótulo errado |
| 36 | importante | CONFIRMADO | `src/components/ui/dialog.tsx:39` | 54 de 65 diálogos sem altura máxima: botão de salvar fica fora da tela |
| 37 | importante | NÃO VERIFICADO | `src/components/compliance/ComplianceRulesPanel.tsx:94` | Exclusões sem confirmação em regras de compliance, turnos, metas e coaching |
| 38 | importante | PARCIAL | `src/components/ai/LiveCallAnalysis.tsx:74` | Painel "Análise ao Vivo" com largura fixa de 420 px e sobreposto pelo menu do celular |
| 39 | importante | NÃO VERIFICADO | `index.html:8` | Compartilhar /pricing ou /vs/3cplus mostra sempre o mesmo card, e a URL canônica cai no login |
| 40 | importante | NÃO VERIFICADO | `src/hooks/usePageTitle.ts:3` | Aba do navegador mostra "VoIP Panel", o produto se chama "CallCenter Pro" |
| 41 | importante | NÃO VERIFICADO | `src/components/calls/ActiveCallsIndicator.tsx:159` | Ações de chamada com alvo de toque de 28 px, incluindo "Encerrar a chamada" |
| 42 | nit | PARCIAL | `src/index.css:751` | Animações infinitas fora da regra de prefers-reduced-motion |
| 43 | nit | CONFIRMADO | `src/components/conversation-intelligence/KeyMomentsTimeline.tsx:83` | role="button" que responde a Enter mas não a Espaço |
| 44 | nit | PARCIAL | `src/components/network/RecommendationInsightsCard.tsx:49` | Heatmap de recomendações desenha linhas com menos de 24 células, desalinhadas do cabeçalho de horas |
| 45 | nit | CONFIRMADO | `src/components/network/RecommendationInsightsCard.tsx:94` | Botão "Ver histórico completo de ações" não faz nada quando o painel vizinho está carregando ou em erro |
| 46 | nit | PARCIAL | `src/hooks/useBlockedAccessLogs.ts:87` | Tela de bloqueios baixa até 365 dias de log para exibir 50 linhas |
| 47 | nit | PARCIAL | `src/hooks/useHoldMetrics.ts:58` | Métricas de espera recalculam agentes × sessões a cada render, sem useMemo |
| 48 | nit | PARCIAL | `src/hooks/useQueueMetrics.ts:145` | Métricas de fila: quatro consultas em série a cada 60 s |
| 49 | nit | CONFIRMADO | `src/pages/PhoneDialer.tsx:20` | Tela inicial (/) carrega o assistente de voz inteiro, usado só ao clicar no orbe |
| 50 | nit | CONFIRMADO | `src/contexts/CallContext.tsx:13` | CallContext entrega objeto novo a cada render e o relógio de 1 s mora dentro do provider global |
| 51 | nit | PARCIAL | `src/contexts/ReauthContext.tsx:158` | Grant de reautenticação é aceito sem assinatura quando o campo diz "unsigned" |
| 52 | nit | PARCIAL | `src/pages/PhoneDialer.tsx:201` | Link com `?auto=1` disca sozinho, sem clique, e não há tela que gere esse link |
| 53 | nit | CONFIRMADO | `src/pages/VideoConference.tsx:33` | `meeting_url` vinda do banco é aberta sem validar o protocolo |
| 54 | nit | NÃO VERIFICADO | `tailwind.config.ts:11` | Contêiner aninhado come 112 px de largura no celular; seletor de 260 px não cabe |
| 55 | nit | NÃO VERIFICADO | `src/pages/NotFound.tsx:21` | Página 404 em inglês e com link que recarrega o app inteiro |
| 56 | nit | NÃO VERIFICADO | `index.html:28` | index.html sem <link rel="icon"> e sem apple-touch-icon |


## Críticos

### 1. 87 pares Label→Input/Textarea sem associação (e 95 Select sem rótulo)

`src/pages/Cadences.tsx:236` · lente **acessibilidade** · **CONFIRMADO**

**Efeito no negócio.** Em 24 telas de cadastro — incluindo a de ativar verificação em duas etapas — os campos não dizem o que são para quem usa leitor de tela. Na prática a pessoa preenche na ordem decorada ou desiste, e dados vão para o campo errado.

**Problema.** Padrão repetido no repo: `<div><Label>Texto</Label><Input value={...} onChange={...} /></div>` — o `<Label>` (Radix `LabelPrimitive.Root`, src/components/ui/label.tsx:13, renderiza `<label>`) é irmão do controle, sem `htmlFor`, e o `<Input>` não tem `id`. Não há `htmlFor`, não há aninhamento, logo não há associação nenhuma. Medido com `rg --pcre2 --multiline '<Label(?![^>]*htmlFor)[^>]*>[\s\S]{0,150}?</Label>\s*<(Input|Textarea)(?![^>]*\sid=)(?![^>]*aria-label)'` sobre `src/` (sem `__tests__`/`coverage/`): **87 ocorrências em 24 arquivos** — Cadences.tsx (12: linhas 236, 237, 339, 340, 342, 343, 454, 455, 479, 480, 482, 483), Scheduling.tsx (9), compliance/calling-hours/RegionFormDialog.tsx (8), QRProvisioning.tsx (7), admin/ldap/LDAPConfigTab.tsx (6), NumberPorting.tsx (4), IPWhitelist.tsx (4), dashboard/DashboardGoalsSettings.tsx (4). Inclui o fluxo de 2FA: `src/pages/two-factor/SmsCard.tsx:49` ('Código de Verificação' → Input na 51) e `:80` ('Número de Telefone' → Input na 81). Em paralelo, 95 `<SelectTrigger>` sem `id`/`aria-label` (ex.: contacts/ContactFilters.tsx 4, Trackers.tsx 3, Knowledge.tsx 3, admin/extensions/ExtensionsFilters.tsx 3). Viola WCAG 1.3.1 e 3.3.2. Observação: os formulários que usam `FormField`/`FormLabel` do react-hook-form (ex.: contacts/CreateContactDialog.tsx:119-193) estão corretos — o problema é só no padrão manual.

**Como falha.** Usuário de leitor de tela abre o diálogo de nova cadência (/cadences) e tabula para o primeiro campo. Ouve 'campo de edição, em branco' — sem 'Nome'. Faz o mesmo nos campos Dias/Horas/Assunto/Conteúdo e recebe a mesma coisa quatro vezes, sem saber em qual está digitando. Em /two-factor-auth, idem: o campo do código de 6 dígitos e o do telefone são anunciados sem nome. Clicar no rótulo também não foca o campo (perde alvo de toque maior para quem tem tremor).

**Correção.** Dar `id` ao controle e `htmlFor` ao rótulo, par a par. Exemplo em `src/pages/Cadences.tsx:236`:
```tsx
<div><Label htmlFor="cad-nome">Nome</Label><Input id="cad-nome" value={name} onChange={(e) => setName(e.target.value)} /></div>
```
Para os 95 `<SelectTrigger>`, usar `<SelectTrigger id="...">` com `<Label htmlFor="...">`, ou `aria-label` quando não houver rótulo visível (caso dos filtros de toolbar).

**Checagem independente.** Cadences.tsx:236 é literalmente `<div><Label>Nome</Label><Input value={name} onChange={...} /></div>` — sem htmlFor e sem id. ui/label.tsx:9-14 confirma que é `LabelPrimitive.Root` do Radix repassando só `{...props}`, e o Radix não associa sozinho sem htmlFor nem aninhamento. Reproduzi o regex: 24 arquivos, e os 8 primeiros batem exatamente com a lista (Cadences 12, Scheduling 9, RegionFormDialog 8, QRProvisioning 7, LDAPConfigTab 6, NumberPorting 4, IPWhitelist 4, DashboardGoalsSettings 4). Duas correções de contagem, ambas a favor do achado: a soma por `rg -c` dá 84 linhas (não 87), e o regex SUBESTIMA — SmsCard.tsx:49 ('Código de Verificação', Input em :51 atrás de um `<div className="flex gap-2">`) não é capturado, e SmsCard é montado em TwoFactorAuth.tsx:199. SmsCard.tsx:80 ('Número de Telefone' → Input em :81) também confere.


### 2. /alerts cai no ErrorBoundary: dois componentes assinam o mesmo canal realtime de nome fixo

`src/hooks/useAlerts.ts:50` · lente **bugs-estado** · **CONFIRMADO**

**Efeito no negócio.** A Central de Alertas simplesmente não abre para supervisor e admin: ninguém consegue ver nem tratar os alertas de chamadas e de contatos pela tela.

**Problema.** `useAlerts` assina canais de nome FIXO (`useAlerts.ts:50` `'alerts_page_calls'`, `:54` `'alerts_page_contacts'`). O hook é chamado duas vezes ao mesmo tempo: em `src/components/notifications/UnifiedNotificationDropdown.tsx:29` (montado em toda página autenticada, `src/components/layout/AppLayout.tsx:94`) e em `src/pages/Alerts.tsx:16`. O `supabase.channel(topico)` NÃO cria canal novo quando o tópico já existe — `node_modules/@supabase/realtime-js/dist/main/RealtimeClient.js:338-350` devolve o canal existente — e `.on('postgres_changes', ...)` num canal já em `joining`/`joined` LANÇA erro (`RealtimeChannel.js:417-422`; `subscribe()` põe o estado em `joining` de forma síncrona, `phoenix/assets/js/phoenix/channel.js:292-296`). Prova executada nesta sessão com a própria lib instalada: `mesmo objeto de canal? true` / `segundo .on() lancou: cannot add 'postgres_changes' callbacks for realtime:scheduled-callbacks-changes after 'subscribe()'.` A exceção sai de dentro do `useEffect` e é capturada pelo ErrorBoundary por rota (`src/App.tsx:99`). Os testes não pegam isso porque mockam o hook inteiro (ex.: `src/components/callbacks/__tests__/ScheduledCallbacksList.ligarAgora.test.tsx:32`).

**Como falha.** Supervisor/admin logado (o sino de notificações já montou e assinou 'alerts_page_calls' no layout) clica em Alertas -> a página /alerts é lazy, monta depois, roda o efeito de `useAlerts` e o segundo `.on()` lança -> em vez da Central de Alertas aparece a tela de erro do ErrorBoundary. A página fica inacessível 100% das vezes, não é intermitente.

**Correção.** Nome de canal único por instância, como já é feito em `src/hooks/useAgentStatus.ts:115`: `supabase.channel(`alerts_page_calls-${useId()}`)` (idem para contacts). Correção de fundo (melhor): assinar uma única vez num provider e compartilhar por contexto, em vez de duas instâncias do hook.

**Checagem independente.** Tudo confere. useAlerts.ts:50 `.channel('alerts_page_calls')` e :54 `.channel('alerts_page_contacts')` sao nomes fixos; o hook e chamado em UnifiedNotificationDropdown.tsx:29 (montado em AppLayout.tsx:94) e em Alerts.tsx:16 ao mesmo tempo — os unicos dois consumidores (`rg -n useAlerts src` fora de testes). Reuso de canal: RealtimeClient.js:338-350 devolve `exists` quando o topico ja existe (realtime-js 2.120.0). Guarda do `.on()`: RealtimeChannel.js:416-421 lanca se `isJoined() || isJoining()` e o tipo for postgres_changes. Reproduzi com a lib instalada (node contra node_modules/@supabase/realtime-js): `mesmo objeto? true state: joining` e `segundo .on() lancou: cannot add 'postgres_changes' callbacks for realtime:alerts_page_calls after 'subscribe()'.` ErrorBoundary por rota existe em App.tsx:99. A linha 49 citada e o inicio do `const callChannel = supabase`; o nome do canal esta na 50.


### 3. /dialer cai no ErrorBoundary pelo mesmo canal fixo 'dialer-changes'

`src/hooks/usePredictiveDialer.ts:454` · lente **bugs-estado** · **CONFIRMADO**

**Efeito no negócio.** O discador preditivo não abre: nenhuma campanha pode ser criada, iniciada, pausada ou acompanhada.

**Problema.** `usePredictiveDialer.ts:450-474` assina o tópico fixo `'dialer-changes'`. O painel chama o hook em `src/components/dialer/PredictiveDialerPanel.tsx:99` e renderiza `<CreateCampaignDialog />` em `PredictiveDialerPanel.tsx:152` (e de novo em `:211` no estado vazio), que chama o mesmo hook em `src/components/dialer/CreateCampaignDialog.tsx:40`; `AddContactsDialog.tsx:38` faz igual em `PredictiveDialerPanel.tsx:151`. Como os efeitos dos filhos rodam antes do pai, o diálogo assina primeiro e o `.on()` do painel lança — mesma mecânica provada no achado anterior (`RealtimeClient.js:338-350` + `RealtimeChannel.js:417-422`).

**Como falha.** Operador abre /dialer (`src/pages/Dialer.tsx:10`) -> `CreateCampaignDialog` monta e assina 'dialer-changes' -> o efeito do `PredictiveDialerPanel` roda em seguida e lança -> a tela do discador preditivo é substituída pela tela de erro. Acontece em toda abertura da página.

**Correção.** Tópico único por instância (`supabase.channel(`dialer-changes-${useId()}`)`) ou, preferível, passar as ações (`createCampaign`, `addToQueue`) do painel para os diálogos por props, em vez de cada diálogo instanciar o hook inteiro com sua própria assinatura.

**Checagem independente.** Mecanica verificada ponta a ponta. usePredictiveDialer.ts:454 assina o topico fixo `.channel('dialer-changes')` com `.on()` em :455 e :460 e `.subscribe()` em :468. node_modules/@supabase/realtime-js/dist/main/RealtimeClient.js:338-350 REUSA o canal quando o topico ja existe (`const exists = this.getChannels().find(c => c.topic === realtimeTopic)` ... `else return exists`). RealtimeChannel.js:416-422 lanca `cannot add \`postgres_changes\` callbacks ... after subscribe()` quando `isJoined() || isJoining()`; channelAdapter.js:71-73 le o estado do canal phoenix, e @supabase/phoenix/assets/js/phoenix/channel.js:96-104 -> rejoin() em :292-296 faz `this.state = CHANNEL_STATES.joining` SINCRONAMENTE dentro de join(). PredictiveDialerPanel.tsx:99 chama o hook e renderiza <CreateCampaignDialog /> em :152 (e de novo em :211), que chama o mesmo hook em CreateCampaignDialog.tsx:40 — efeito do filho roda antes do pai, entao o pai recebe o canal ja em 'joining' e o `.on()` lanca. src/pages/Dialer.tsx:10 monta o painel; App.tsx:99 tem <ErrorBoundary section={path}> por rota, que captura o throw do efeito. AddContactsDialog so monta com selectedCampaignId (PredictiveDialerPanel.tsx:151), mas CreateCampaignDialog basta.


### 4. Card de Callbacks (home) e página /callbacks caem no ErrorBoundary pelo canal fixo 'scheduled-callbacks-changes'

`src/hooks/useScheduledCallbacks.ts:226` · lente **bugs-estado** · **CONFIRMADO**

**Efeito no negócio.** A agenda de retornos de ligação não aparece nem na home nem na página própria — retornos prometidos a clientes somem da tela e o painel do supervisor na home vai junto.

**Problema.** `useScheduledCallbacks.ts:225-239` assina o tópico fixo `'scheduled-callbacks-changes'`. `src/components/callbacks/ScheduledCallbacksList.tsx:42` chama o hook e renderiza `<ScheduleCallbackDialog />` em `ScheduledCallbacksList.tsx:191`, que chama o mesmo hook em `src/components/callbacks/ScheduleCallbackDialog.tsx:81`. Filho assina primeiro, o `.on()` do pai lança (mesma mecânica provada: `RealtimeClient.js:338-350`, `RealtimeChannel.js:417-422` — a mensagem de erro da prova cita exatamente este tópico).

**Como falha.** Usuário abre a home com o widget 'callbacks' ligado (`src/pages/Index.tsx:160`) -> o bloco inteiro 'Callbacks e Supervisão' cai no `SectionBoundary` (`Index.tsx:158`), derrubando junto o `SupervisorPanel` (`Index.tsx:161`). Em /callbacks (`src/pages/Callbacks.tsx:14`) a página inteira vira tela de erro.

**Correção.** No diálogo, não instanciar o hook: receber `createCallback`/`updateCallback` por props da lista. Alternativa imediata: tópico único por instância, como em `src/hooks/useAgentStatus.ts:115`.

**Checagem independente.** Linha 226 é exatamente `.channel('scheduled-callbacks-changes')` (tópico fixo). A dupla montagem é real: ScheduledCallbacksList.tsx:38 chama o hook e renderiza `<ScheduleCallbackDialog />` em :191 (e de novo em :250), e ScheduleCallbackDialog.tsx:81 chama o mesmo hook. Mecânica confirmada na lib instalada: RealtimeClient.js:338-350 devolve o canal EXISTENTE quando o tópico coincide (`const exists = this.getChannels().find(...)`; `else { return exists }`), e RealtimeChannel.js:416-422 lança `cannot add 'postgres_changes' callbacks for ... after subscribe()` quando `isJoined() || isJoining()`. subscribe() → channelAdapter.subscribe() → channel.join() (channelAdapter.js:31-33) põe o estado em `joining` de forma síncrona. Efeitos de filho rodam antes dos do pai, então o `.on()` do pai lança dentro do useEffect e sobe para o boundary. Montagem real: Index.tsx:160 dentro do SectionBoundary de :158 (junto com SupervisorPanel em :161) e Callbacks.tsx:14. Única imprecisão: Index é a rota /dashboard (protectedRoutes.tsx:112), não a home — `/` é o PhoneDialer (:111).


### 5. Chamada SIP de saída nunca vira 'ativa': gravação em call_sessions e cronômetro não começam

`src/components/calls/UnifiedSoftphone.tsx:193` · lente **bugs-estado** · **CONFIRMADO**

**Efeito no negócio.** Chamadas atendidas de verdade não entram no histórico nem nos relatórios: tempo falado, produtividade do agente e qualquer métrica derivada ficam zeradas para discagem SIP.

**Problema.** O único ponto do app que promove uma chamada SIP de saída para `active` é o poll de `UnifiedSoftphone.tsx:193-197` (`rg -n "updateCallStatus\(" src` confirma: só `:194` faz isso para SIP de saída). Esse `setInterval` é criado dentro de `handleStartCall` e lê `sipCall.status` de uma closure congelada: `useSipCall` devolve um objeto literal novo a cada render com `status` vindo de `useState` (`src/hooks/useSipCall.ts:474-477`), então o valor capturado nunca muda. Se no clique o ramal estava registrado, o próprio primeiro tick cai no ramo `['registered','disconnected','error'].includes(status)` (`:195`) e mata o intervalo em 500 ms. Em `PhoneDialer` a situação é pior: o fluxo SIP de saída só marca `ringing` (`src/pages/PhoneDialer.tsx:178-183`) e não existe nenhuma transição para `active`. Sem `active`, `useMultiChannelCall.ts:218-246` não chama `startSession` (nenhuma linha em `call_sessions`) nem `startDurationTimer`.

**Como falha.** Agente disca pelo softphone, o cliente atende e fala 5 minutos -> a tela continua em 'Chamando', o cronômetro fica 00:00 e nenhum registro é criado em `call_sessions`; no fim, `endCall` fecha uma chamada que para o sistema nunca foi atendida.

**Correção.** Trocar o poll por sincronização declarativa do estado real do SIP, ao lado do sync de mudo que já existe em `UnifiedSoftphone.tsx:108-111`: `useEffect(() => { if (currentCall?.channel === 'sip' && sipCall.status === 'active' && currentCall.status !== 'active') updateCallStatus('active', currentCall.id); }, [sipCall.status, currentCall?.id, currentCall?.status, currentCall?.channel, updateCallStatus]);` — `useSipCall.ts:320` já põe `status: 'active'` no evento `confirmed`. Aplicar o mesmo efeito em `PhoneDialer`, que hoje não tem nenhum.

**Checagem independente.** Mecanismo confere linha a linha. `useSipCall.ts:474-477` devolve `{ ...state, ...controls, ... }` — objeto novo a cada render com `status` copiado do useState, logo o `setInterval` de `UnifiedSoftphone.tsx:193-196` lê um valor congelado no clique; com o ramal já registrado o primeiro tick cai em `['registered','disconnected','error']` (`:195`) e mata o intervalo. `rg -n "updateCallStatus\(" src` devolve só `:114` (webrtc), `:174` (wavoip), `:185`/`:192` (connecting/ringing) e `:194` — nenhum outro ponto promove SIP de saída. Em `PhoneDialer.tsx:178` só há `ringing`; o único `updateCallStatus('active')` do arquivo (`:266`) está em `handleAccept`, que só roda em chamada *entrante* (`sip.answerCall()`). Sem 'active', `useMultiChannelCall.ts:217-246` não chama `startSession` nem `startDurationTimer(targetId)`. Componente é montado de verdade: `src/pages/Calls.tsx:50`. Única imprecisão: `useSipCall.ts:320` põe `status:'active'` no handler de **'accepted'**, não de 'confirmed' (a linha citada está certa, o nome do evento não).


### 6. Comando de voz é reexecutado a cada render do contexto de chamada (a cada 1 s em chamada ativa)

`src/components/voice/VoiceAssistantDialog.tsx:118` · lente **bugs-estado** · **CONFIRMADO**

**Efeito no negócio.** Quem usa o assistente de voz tem o microfone piscando ligado/desligado na frente do cliente e pode ver o sistema repetir a ligação para o mesmo número várias vezes — além de gravação desnecessária no perfil a cada segundo.

**Problema.** `VoiceAssistantDialog.tsx:118-120` executa `handleIntent(lastCommand.command)` com deps `[lastCommand, handleIntent]`. `handleIntent` depende de `onIntent` (`:115`), que é `handleVoiceIntent` de `src/pages/PhoneDialer.tsx:206-235`, cujas deps incluem `call`, `sip`, `current` e `startCall`. Esses valores trocam de identidade em todo render: `useMultiChannelCall` devolve objeto literal sem `useMemo` (`src/hooks/useMultiChannelCall.ts:439-448`) e `useSipCall` idem (`useSipCall.ts:474`). E `CallProvider` re-renderiza 1x por segundo durante chamada ativa, pelo cronômetro de `src/hooks/useCallTimers.ts:17-23` (e mais 1x/s em espera, `:39-47`). `lastCommand` nunca é limpo (`src/hooks/useVoiceCommand.ts:46` é o único `setLastCommand`) e o diálogo fica montado mesmo fechado (`PhoneDialer.tsx:392`), então o efeito replica o comando inteiro — inclusive `recordCommand`, que grava `voice_command_history` em `user_profiles` a cada replay (`src/hooks/useVoicePreferences.ts:172-179`).

**Como falha.** Agente em chamada diz 'Ativar mudo' uma vez -> o microfone passa a ser alternado a cada segundo (`PhoneDialer.tsx:217-223` recalcula `!current.isMuted` e chama `sip.toggleMute` + `call.toggleMute`). Com 'Ligar para 11 98765-4321', o replay chama `startCall` de novo assim que `dialingRef` é liberado, abrindo chamadas repetidas para o mesmo número até bater `limiteDeChamadas` (`useMultiChannelCall.ts:165`), com toast de erro em sequência.

**Correção.** Marcar o comando como consumido e tirar `handleIntent` das deps: `const intentRef = useRef(handleIntent); intentRef.current = handleIntent; const consumidoRef = useRef<unknown>(null); useEffect(() => { if (!lastCommand?.command || consumidoRef.current === lastCommand) return; consumidoRef.current = lastCommand; intentRef.current(lastCommand.command); }, [lastCommand]);`

**Checagem independente.** Cadeia confirmada linha a linha. VoiceAssistantDialog.tsx:118-120 `useEffect(() => { if (lastCommand?.command) handleIntent(lastCommand.command); }, [lastCommand, handleIntent])`, sem guarda de `open` e sem marcar o comando como consumido. handleIntent e useCallback com dep `onIntent` (:115). onIntent = handleVoiceIntent de PhoneDialer.tsx:206-235, deps `[call, current, lastDialed, navigate, sip, startCall]` (:234); `call` vem de useCallContext (PhoneDialer.tsx:50) e CallContext.tsx:13-14 faz `const value = useMultiChannelCall(preDialCheck)` passado direto ao Provider — sem useMemo — e useMultiChannelCall.ts:439-448 retorna objeto literal. useCallTimers.ts:18-24 roda `setActiveCalls` a cada 1000 ms em chamada ativa, logo novo value de contexto, novo `call`, novo handleIntent, efeito reexecuta. `lastCommand` so e escrito em useVoiceCommand.ts:46 (nunca limpo) e o dialogo fica montado mesmo fechado (PhoneDialer.tsx:392 `<VoiceAssistantDialog open={assistantOpen} ...>`, fora de qualquer condicional). recordCommand grava voice_command_history via pushToProfile (useVoicePreferences.ts:172-179).


### 7. Página de Impacto Financeiro mostra R$ 0,00 de receita e lucro quando a consulta falha

`src/pages/FinancialImpact.tsx:35` · lente **estados-vazios** · **CONFIRMADO**

**Efeito no negócio.** O dono abre a tela de dinheiro e lê "receita zero, lucro zero" quando na verdade o sistema só não conseguiu ler os dados. Ou ele toma um susto com um número falso, ou — pior — acredita que o mês foi zerado e decide em cima disso.

**Problema.** A página só desestrutura `{ data, isLoading }` do hook (`:35`) — não lê `error`. O hook propaga a falha (`src/hooks/useFinancialImpact.ts:90-91`: `if (currentRes.error) throw currentRes.error`), então em caso de erro o React Query deixa `data === undefined` e `isLoading === false` após esgotar as tentativas. Os 6 KPIs são montados com fallback fixo `?? 0` (`:41-46`): `brl(summary?.total_revenue_cents ?? 0)`, `brl(summary?.total_cost_cents ?? 0)`, `brl(summary?.total_profit_cents ?? 0)`, `${summary?.roi_percent ?? 0}%`, `String(summary?.total_deals_won ?? 0)`, `brl(summary?.cac_cents ?? 0)`. O skeleton só cobre `isLoading` (`:119`), nunca o erro. O gráfico cai no mesmo caso: `chartData` vira `[]` (`:49`) e o `LineChart` renderiza eixos vazios (`:130-145`). Não existe nenhum ramo de erro na página inteira (152 linhas).

**Como falha.** RLS nega a leitura, a RPC muda de assinatura ou a rede cai. O usuário abre /financial-impact, o skeleton pisca e some, e a tela fica: Receita R$ 0,00 (+0%), Custo R$ 0,00 (+0%), Lucro R$ 0,00 (+0%), ROI 0% (+0pp), Deals ganhos 0, CAC R$ 0,00 — com o gráfico em branco e nenhuma mensagem de erro. Indistinguível de um período real sem faturamento.

**Correção.** Ler `error` do hook e cortar a página antes dos KPIs, no mesmo padrão já usado em `src/pages/QueueMetricsDashboard.tsx:54-61` (que diz explicitamente "nenhum número é exibido aqui, nem zero"):

```tsx
const { data, isLoading, error, refetch } = useFinancialImpact(days);
...
if (error) {
  return (
    <NeonPageLayout>
      <NeonPageHeader title="Impacto Financeiro" icon={<DollarSign />} />
      <EmptyErrorState
        title="Não foi possível carregar o impacto financeiro"
        description={(error as Error).message}
        hint='Nenhum valor é exibido aqui, nem zero: a leitura falhou — não houve faturamento zero.'
        onRetry={() => refetch()}
      />
    </NeonPageLayout>
  );
}
```
Trocar também os `?? 0` por `null` + traço (`—`) quando `summary` for `undefined`, para que ausência de dado nunca vire o número 0.

**Checagem independente.** Linha 35 é `const { data, isLoading } = useFinancialImpact(days);` — sem `error`. `grep -n 'error\|Error' src/pages/FinancialImpact.tsx` não devolve NENHUMA ocorrência no arquivo inteiro (152 linhas, confirmado por `wc -l`), então não existe ramo de erro. O hook propaga mesmo: useFinancialImpact.ts:89-90 (`if (currentRes.error) throw currentRes.error; if (previousRes.error) throw previousRes.error;`), sem `retry: false`. Os 6 KPIs com `?? 0` estão em :41-46 e o skeleton só cobre isLoading (:119, :130). Rota existe e é supervisor/admin: protectedRoutes.tsx:204.


### 8. Painel de bloqueios de acesso afirma "0 bloqueios" quando a consulta de segurança falha

`src/pages/BlockedAccessLogs.tsx:61` · lente **estados-vazios** · **CONFIRMADO**

**Efeito no negócio.** A tela de segurança passa a dizer que ninguém tentou acessar o sistema indevidamente, justamente quando ela parou de enxergar. Um ataque em andamento fica invisível e não gera nenhum chamado — é um alarme que nunca toca.

**Problema.** O hook engole o erro: `src/hooks/useBlockedAccessLogs.ts:90-93` faz `catch (error) { logger.error(...); toast.error('Erro ao carregar histórico de bloqueios'); }` e **não** expõe nenhum campo `error` no retorno (`:120-125`), deixando `logs` como `[]`. Os KPIs são derivados direto desse array vazio (`:116-118`: `const totalBlocks = logs.length`, `uniqueIPs = new Set(...).size`, `uniqueCountries = new Set(...).size`) e a página os imprime sem nenhum gate de `loading` ou erro (`:61`, `:71`, `:81`). Os dois gráficos (`:97` `<BarChart data={dailyStats}>` e `:118` `<Pie data={countryStats}>`) também não têm estado vazio nem de erro — renderizam eixos/pizza em branco.

**Como falha.** A policy de RLS de `blocked_access_logs` nega a leitura para o papel do usuário (ou a consulta expira). O toast de erro aparece por ~4 segundos e some. A partir daí a tela mostra permanentemente: "Total de Bloqueios: 0 — nos últimos 7 dias", "IPs Únicos: 0", "Países: 0", com os dois gráficos vazios. Os mesmos zeros também aparecem durante todo o carregamento inicial, antes de qualquer resposta.

**Correção.** Expor o erro no hook e deixar o número ausente em vez de zero:

```ts
// useBlockedAccessLogs.ts
const [erro, setErro] = useState<string | null>(null);
// no catch:
setErro(error instanceof Error ? error.message : 'Falha ao carregar bloqueios');
// no retorno:
return { ..., erro, totalBlocks: erro ? null : logs.length, uniqueIPs: erro ? null : ..., uniqueCountries: erro ? null : ... };
```
Na página, renderizar `{totalBlocks ?? '—'}` e inserir, acima dos cards, o `EmptyErrorState` já usado em `src/pages/QueueMetricsDashboard.tsx:54-61`. Adicionar guarda `dailyStats.length === 0` / `countryStats.length === 0` nos dois gráficos.

**Checagem independente.** `useBlockedAccessLogs.ts:90-93` tem exatamente o catch descrito (logger.error + toast, sem setar estado de erro) e o retorno `:119-126` não expõe nenhum campo de erro; `totalBlocks = logs.length` em `:116`. A página imprime `{totalBlocks}` em `:61`, `{uniqueIPs}` em `:71`, `{uniqueCountries}` em `:81`, sem nenhum gate — o único uso de `loading` acima dos cards é o spinner do botão Atualizar (`:46-47`) e o `loading ?` da tabela (`:216`). Como `useState(true)` inicia `loading` em true (`:36`), os três zeros também aparecem durante todo o carregamento. Gráficos em `:97` e `:118` sem estado vazio. Rota real e só admin: `protectedRoutes.tsx:189`.


### 9. Whitelist de IP e geo-blocking só valem para quem usa a tela de login

`src/pages/Login.tsx:84` · lente **seguranca-front** · **CONFIRMADO**

**Efeito no negócio.** A trava de IP que a empresa acha que protege o sistema não protege: com a senha certa, dá para entrar de qualquer lugar do mundo e baixar dados de clientes, e o painel de bloqueios não acusa nada.

**Problema.** O fluxo cria a sessão primeiro e só depois valida o IP: `signIn(email, password)` em Login.tsx:84, `validateIP()` em Login.tsx:92 e, quando reprovado, `await signOut()` em Login.tsx:106. Ou seja, o token já foi emitido pelo servidor antes de qualquer checagem; o bloqueio é um `signOut()` executado pelo próprio navegador da vítima. Como `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` vão no bundle (src/integrations/supabase/client.ts:6-7), quem chamar `supabase.auth.signInWithPassword` direto nunca passa por Login.tsx. O mesmo vale para o lockout de tentativas (`checkLockout` em Login.tsx:75, antes do signIn). A edge `validate-ip` em si falha fechado (src/hooks/useIPValidation.ts:18-26) — o furo não é a edge, é o ponto onde ela é chamada.

**Como falha.** Credencial de um agente vaza (phishing, senha reusada). O atacante está em IP de fora da whitelist. Ele não abre a tela de login: roda `supabase.auth.signInWithPassword({email, password})` com a chave publishable que está no JS público. Recebe um JWT válido e lê tudo que a RLS libera para aquele usuário (histórico de chamadas, contatos, gravações). As telas /ip-whitelist e /blocked-access-logs continuam mostrando que o IP está bloqueado e nenhum registro de acesso bloqueado é gerado, porque quem grava isso é o front.

**Correção.** A decisão de IP/geo tem que acontecer antes de o token existir ou invalidar a sessão no servidor — não dá para corrigir só no front. Mínimo no front: trocar a ordem é impossível (a edge exige sessão), então a correção é mover a checagem para um Auth Hook / `before user created`-equivalente ou para uma edge de login própria, e no cliente parar de prometer o bloqueio. Enquanto isso não existe, `signOut()` deve ser `supabase.auth.signOut({ scope: 'global' })` em Login.tsx:106 para pelo menos revogar a sessão emitida (hoje o refresh token local é limpo, mas a sessão não é derrubada globalmente).

**Checagem independente.** Ordem confirmada linha a linha: :75 `checkLockout(email)`, :84 `const { data, error } = await signIn(email, password);`, :92 `const ipResult = await validateIP();`, :106 `await signOut(); setIpBlocked(true);` — o token é emitido antes de qualquer checagem de IP e o bloqueio é um signOut local (sem `{ scope: 'global' }`; nenhum `scope` aparece no arquivo). As chaves vão mesmo no bundle: client.ts:6-7 lê `VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLISHABLE_KEY` do `import.meta.env`, e não há wrapper que limite `signInWithPassword`. A edge realmente falha fechado: useIPValidation.ts:17-20 e :24-26 devolvem `{ allowed: false, indeterminate: true }`. Única parte não verificável neste escopo: o quanto a RLS libera depois do JWT emitido (supabase/ fora do escopo, sem MCP de SQL).


## Importantes

### 10. Sidebar recolhida: todos os links de navegação ficam sem nome acessível

`src/components/layout/AppSidebar.tsx:227` · lente **acessibilidade** · **PARCIAL**
· gravidade original *critico*, ajustada pelo refutador para *importante*

**Efeito no negócio.** Com o menu lateral encolhido, quem usa leitor de tela ou comando de voz perde o menu inteiro: ouve só 'link, link, link' e não consegue chegar a nenhuma tela do sistema.

**Problema.** Em `NavItem`, o texto do link está dentro de `{!collapsed && (<>...<span className="font-medium flex-1">{item.title}</span>...</>)}` (AppSidebar.tsx:227-252). Com a sidebar recolhida (`const collapsed = state === 'collapsed'`, AppSidebar.tsx:294; ramo `if (collapsed)` de `NavGroup` em AppSidebar.tsx:161-171), o `<NavLink>` passa a conter apenas `<Icon className="h-4 w-4 shrink-0 ..." />` (AppSidebar.tsx:223) — um `<svg>` do lucide, sem `aria-label`, sem `<title>`, sem `sr-only`. O wrapper `SidebarMenuButton` só injeta tooltip quando recebe a prop `tooltip` (`if (!tooltip) { return button; }`, src/components/ui/sidebar.tsx:464-466) e `AppSidebar.tsx:208` usa `<SidebarMenuButton asChild>` sem essa prop. O estado recolhido é persistido em cookie pelo provider shadcn, então não é transitório. Viola WCAG 2.4.4 (Link Purpose) e 4.1.2 (Name, Role, Value).

**Como falha.** Usuário recolhe a sidebar pelo botão de toggle (o estado fica salvo) e navega com leitor de tela ou lista de links. Em vez de 'Principal', 'CRM', 'Segurança', 'Administração' etc., ouve 'link' repetido dezenas de vezes, sem nenhuma forma de saber qual é qual. O mesmo vale para navegação por voz ('clique em Contatos' não encontra alvo).

**Correção.** Adicionar nome acessível ao link no estado recolhido. Diff mínimo em `src/components/layout/AppSidebar.tsx:209-213`, no `<NavLink>`:
```tsx
<NavLink
  to={item.url}
  aria-label={collapsed ? item.title : undefined}
  {...prefetchHandlers(item.url)}
```
Alternativa equivalente (mantém tooltip visual já previsto pelo primitivo): trocar `AppSidebar.tsx:208` para `<SidebarMenuButton asChild tooltip={item.title}>`, que o Radix Tooltip liga via `aria-describedby` e exibe só quando `state === 'collapsed'` (src/components/ui/sidebar.tsx:477).

**Checagem independente.** Os fatos de codigo estao todos certos: AppSidebar.tsx:227 abre `{!collapsed && (` e o texto `<span className="font-medium flex-1">{item.title}</span>` so existe dentro dele; recolhido sobra apenas `<Icon className="h-4 w-4 shrink-0 ..." />` da :223, e lucide-react 0.577 injeta `aria-hidden: "true"` quando o svg nao tem filhos nem prop de a11y (node_modules/lucide-react/dist/esm/Icon.js:69 `...!children && !hasA11yProp(rest) && { "aria-hidden": "true" }`), ou seja o link fica sem conteudo acessivel nenhum. sidebar.tsx:462-464 confirma `if (!tooltip) { return button; }` e AppSidebar.tsx:208 usa `<SidebarMenuButton asChild>` sem tooltip; `<Sidebar collapsible="icon">` na :319 mantem os icones visiveis e focaveis (nao e offcanvas), e o toggle existe em AppLayout.tsx:60. Rebaixo a gravidade: o estado recolhido nao e o padrao (`SidebarProvider defaultOpen={true}`, AppLayout.tsx:42) — so atinge quem recolheu o menu, e so em leitor de tela/voz.


### 11. 42 toggles (Switch) sem nome acessível — inclusive 7 na tela de Configurações

`src/pages/Settings.tsx:284` · lente **acessibilidade** · **PARCIAL**
· gravidade original *critico*, ajustada pelo refutador para *importante*

**Efeito no negócio.** Quem usa leitor de tela não consegue configurar notificações, conformidade nem metas: os botões de liga/desliga são anunciados sem nome, então o usuário muda opções no escuro e pode desligar alerta de chamada perdida sem perceber.

**Problema.** `Switch` é `SwitchPrimitives.Root` do Radix (src/components/ui/switch.tsx:10-24): renderiza um `<button role="switch">` cujo único filho é o `Thumb`, um `<span>` vazio (switch.tsx:18-22). Sem `id` ligado a um `<label htmlFor>`, sem `aria-label` e sem `aria-labelledby`, o controle não tem nome acessível. Em `src/pages/Settings.tsx` os 7 switches (linhas 284, 299, 314, 329, 405, 418, 431) têm o texto num `<Label>` irmão sem `htmlFor` (ex.: `<Label className="text-base">Chamadas recebidas</Label>` na linha 279 e `<Switch` na 284, dentro de `<div className="flex items-center justify-between">`). Varredura em todo `src/` (excluindo `src/components/ui/**`, `__tests__`, `coverage/`): 42 ocorrências de `<Switch` sem `id`/`aria-label`/`aria-labelledby`, em 17 arquivos — maiores: Settings.tsx (7), notification-center/PreferencesPanel.tsx (6), dashboard/DashboardGoalsSettings.tsx (4), compliance/ComplianceSettings.tsx (4), IPWhitelist.tsx (3), HoldAlertSettings.tsx (3), compliance/calling-hours/RegionFormDialog.tsx (3). Viola WCAG 4.1.2 e 1.3.1.

**Como falha.** Usuário de leitor de tela abre /settings, aba Notificações, e tabula pelos toggles. Ouve 'botão de alternância, desativado' quatro vezes seguidas, sem nenhuma indicação de qual é 'Chamadas recebidas', 'Chamadas perdidas', 'Mensagens de voz' ou 'Som de notificação'. Ao ligar um deles, não tem como confirmar o que acabou de ligar.

**Correção.** Ligar o rótulo visível ao controle. Padrão mínimo, aplicado em cada par (exemplo em `src/pages/Settings.tsx:279` e `:284`):
```tsx
<Label htmlFor="notif-chamadas-recebidas" className="text-base">Chamadas recebidas</Label>
...
<Switch id="notif-chamadas-recebidas" ... />
```
Onde não há rótulo visível, usar `aria-label` direto no `<Switch>`. Mesmo tratamento nos outros 16 arquivos da lista.

**Checagem independente.** Fatos confirmados: switch.tsx:10-24 e SwitchPrimitives.Root do Radix com unico filho SwitchPrimitives.Thumb (:18-22, span vazio) — sem id/aria-label nao ha nome acessivel. Settings.tsx:279 `<Label className="text-base">Chamadas recebidas</Label>` sem htmlFor e :284 `<Switch` sem id/aria-label, dentro de `<div className="flex items-center justify-between...">` (:277). Contei com script proprio (excluindo src/components/ui/** e __tests__): 65 <Switch> no total, 42 sem id/aria-label/aria-labelledby, e a quebra por arquivo bate exatamente com a reportada (Settings 7, PreferencesPanel 6, DashboardGoalsSettings 4, ComplianceSettings 4, IPWhitelist 3, HoldAlertSettings 3, RegionFormDialog 3). Unico ajuste: gravidade. Nada quebra para o resto dos usuarios — o rotulo visivel esta ao lado e a tela funciona; e falha WCAG 4.1.2/1.3.1 que atinge so leitor de tela, logo 'importante', nao 'critico'.


### 12. ESLint declara a11y zerada em src/, mas as regras não enxergam Label/Input/Switch — gate falso-verde

`eslint.config.js:41` · lente **acessibilidade** · **PARCIAL**
· gravidade original *critico*, ajustada pelo refutador para *importante*

**Efeito no negócio.** O sistema diz que a acessibilidade está em dia e o CI confirma — mas a checagem não olha os componentes que o projeto realmente usa. Toda nova tela entra com o mesmo defeito e ninguém é avisado.

**Problema.** `eslint.config.js:39-45` afirma: "A contagem em `src` zerou (2026-12-08), então as regras passam a barrar a CI: nova ocorrência quebra o build", com `jsx-a11y/control-has-associated-label`, `jsx-a11y/alt-text` e `jsx-a11y/label-has-associated-control` em `error` para `**/*.{ts,tsx}` (eslint.config.js:87). Só que não há bloco `settings['jsx-a11y'].components` nem as opções `labelComponents`/`controlComponents` em lugar nenhum do arquivo (`rg -n "settings|components" eslint.config.js` → só linhas 83, 86, 108, nenhuma de configuração do plugin). O schema da regra confirma que essas listas existem e vêm vazias por padrão (`node -e` sobre `node_modules/eslint-plugin-jsx-a11y/lib/rules/label-has-associated-control.js` → `labelComponents`, `controlComponents` como arrays opcionais). Como o repo usa exclusivamente `<Label>`, `<Input>`, `<Switch>`, `<Textarea>` e `<SelectTrigger>` (e nunca `<label>`/`<input>` minúsculos), as três regras não inspecionam nada. Prova direta: `npx eslint src/pages/Settings.tsx src/pages/Cadences.tsx src/pages/Voicemail.tsx src/pages/SecurityDashboard.tsx` → **saída vazia, 0 erros**, nos mesmos arquivos que concentram 7 switches sem nome, 12 pares Label→Input órfãos e 7 Cards clicáveis sem teclado. O zero do comentário é o zero de uma regra cega, não de um código limpo.

**Como falha.** Um agente ou dev adiciona mais um `<div><Label>X</Label><Input/></div>` sem associação. O CI passa verde, a PR é mergeada, e o AGENTS.md/eslint.config.js continuam afirmando que a contagem está zerada. A dívida cresce sem nenhum sinal.

**Correção.** Mapear os componentes para os primitivos HTML, para que as três regras voltem a ter efeito. Em `eslint.config.js`, dentro do bloco que já aplica `...a11yRules` (linha 87), acrescentar ao objeto de configuração:
```js
settings: {
  "jsx-a11y": {
    components: {
      Input: "input",
      Textarea: "textarea",
      Label: "label",
      Switch: "input",
      Checkbox: "input",
      SelectTrigger: "select",
    },
  },
},
```
e passar `["error", { labelComponents: ["Label"], controlComponents: ["Input", "Textarea", "Switch", "Checkbox", "SelectTrigger"], assert: "either" }]` em `label-has-associated-control`. Rodar antes de commitar: a contagem real sobe para ~87 + 42, então o gate precisa voltar a `warn` (ou ganhar baseline) até os achados 2 e 3 serem corrigidos — e o comentário das linhas 39-41 precisa ser reescrito, porque hoje afirma um estado que a medição não sustenta.

**Checagem independente.** O núcleo se sustenta: não há bloco `settings` em lugar nenhum (`grep -n "settings" eslint.config.js` só acha `react-hooks/static-components` em :83 e `react-refresh/only-export-components` em :86), as três regras entram como `error` via `...a11yRules` em `:87`, e `npx eslint src/pages/Settings.tsx src/pages/Cadences.tsx src/pages/Voicemail.tsx src/pages/SecurityDashboard.tsx` sai vazio com exit 0 — rodei. O bloco `:108-112` ainda desliga as três regras em `src/components/ui/**`, o que reforça o ponto. MAS a premissa de que o repo 'usa exclusivamente <Label>/<Input> e nunca minúsculos' é falsa: `rg -n "<label\b|<input\b" src --glob '!src/components/ui/**'` acha JSX minúsculo em `CallHistory.tsx:136,161,173,185,197`, `Alerts.tsx:51,63,86`, `CallLibrary.tsx` (4), `RoutingRules.tsx` (2), `SLAPolicies.tsx` (2) e outros — todos com `htmlFor`, ou seja, a regra inspeciona esses casos e não acha violação. O zero não é 100% cego. Gravidade: o defeito não produz nenhum comportamento errado em runtime (é gate de processo), então 'critico' está inflado.


### 13. Tema escuro (padrão): text-muted-foreground reprova no contraste AA — 1695 usos

`src/index.css:122` · lente **acessibilidade** · **CONFIRMADO**

**Efeito no negócio.** O texto secundário do sistema inteiro (descrição de cada opção, horário, legenda de número) fica cinza demais no tema escuro padrão e some para quem tem visão reduzida ou está em ambiente claro.

**Problema.** `--muted-foreground: 230 10% 48%` no bloco `.dark` (src/index.css:122) contra `--card: 232 30% 9%` (:106), `--background: 232 35% 5%` (:103) e `--muted: 232 25% 12%` (:121). Calculado pela fórmula WCAG (luminância relativa, sRGB):
- sobre `card`: **3.93:1**
- sobre `background`: **4.18:1**
- sobre `muted`: **3.68:1**
Todos abaixo do mínimo de 4.5:1 para texto normal (WCAG 1.4.3 AA). O tema escuro é o padrão: `src/contexts/ThemeContext.tsx:20` → `return (stored === 'light' || stored === 'dark') ? stored : 'dark'`. `tailwind.config.ts` mapeia a classe em `hsl(var(--muted-foreground))`. Uso medido: `rg -o '\btext-muted-foreground\b' src` (sem coverage/__tests__) = **1695 ocorrências** — é a classe de texto mais usada do projeto, aplicada a descrições de card, legendas de métrica, timestamps e textos de apoio de formulário (ex.: src/pages/Settings.tsx:280, src/pages/HoldAlertSettings.tsx:279, src/components/dashboard/AgentsList.tsx:76). No tema claro o mesmo token passa (4.89:1 sobre background, 5.56:1 sobre card), então o defeito é específico do tema que vem ligado por padrão.

**Como falha.** Qualquer usuário abre o sistema (tema escuro por padrão) numa tela de dashboard ou de configurações e tenta ler a linha de apoio abaixo de cada título — 'Notificar quando receber uma nova chamada', o horário da chamada, o nome do departamento do ramal. Com visão reduzida, luz ambiente forte ou monitor de baixo contraste, esse texto some no fundo.

**Correção.** Clarear o token no bloco escuro. Em `src/index.css:122`, trocar `--muted-foreground: 230 10% 48%;` por `--muted-foreground: 230 12% 62%;` — que dá 6.3:1 sobre `card` e 5.9:1 sobre `muted`, mantendo a hierarquia visual em relação a `--foreground: 230 15% 93%`. Mudança de uma linha, sem tocar nos 1695 usos.

**Checagem independente.** Tokens conferem: index.css:103 `--background: 232 35% 5%`, :106 `--card: 232 30% 9%`, :121 `--muted: 232 25% 12%`, :122 `--muted-foreground: 230 10% 48%`. Refiz a conta de luminancia WCAG: muted-foreground L=0.1715; card L=0.00634 -> 3.93:1; background L=0.00300 -> 4.18:1; muted L=0.01019 -> 3.68:1 — os tres valores batem com os reportados e ficam abaixo de 4.5:1. Padrao escuro confirmado em ThemeContext.tsx:20 `return (stored === 'light' || stored === 'dark') ? stored : 'dark'`. Contagem conferida: `rg -o '\btext-muted-foreground\b' src` sem coverage/covout/__tests__ = 1695.


### 14. Tema claro: text-warning, text-success e text-primary reprovam feio no contraste (1.56:1 a 2.01:1)

`src/index.css:44` · lente **acessibilidade** · **CONFIRMADO**

**Efeito no negócio.** No tema claro, os avisos amarelos e verdes (alerta de espera longa, 'ativar MFA', limites de SLA) ficam quase invisíveis sobre o fundo branco. Quem precisa do aviso não o enxerga.

**Problema.** No bloco `:root` (tema claro): `--primary: 185 100% 45%` (src/index.css:20), `--success: 160 100% 40%` (:40), `--warning: 45 100% 50%` (:44). Como cor de texto sobre `--card: 0 0% 100%` (:13) e sobre os fundos tingidos que o próprio repo usa (`bg-warning/5`, `bg-warning/10`, `bg-success/5`), o contraste calculado é:
- `text-warning` sobre `bg-warning/10` em card branco: **1.56:1** (src/pages/HoldAlertSettings.tsx:277 — `<span className="font-semibold text-warning">⚠️ Tempo de Espera Elevado</span>` dentro de `<div className="rounded-lg border border-warning/30 bg-warning/10 p-4">` na linha 274)
- `text-warning` sobre `bg-warning/5`: **1.61:1** (src/pages/SecurityDashboard.tsx:116 — `<AlertTitle className="text-warning">Ativar MFA</AlertTitle>` dentro de `<Alert className="border-warning/30 bg-warning/5">`)
- `text-success` sobre `bg-success/5`: **2.01:1** (src/pages/SecurityDashboard.tsx:125, `<AlertTitle className="text-success">Excelente!</AlertTitle>`)
- `text-primary` sobre card branco: **1.84:1**
- `text-destructive` sobre `bg-destructive/10`: **3.49:1**
Mínimo AA é 4.5:1 (WCAG 1.4.3). Uso medido em `src/`: text-warning 245, text-success 236, text-primary 426, text-destructive 398. O tema claro é alcançável pelo toggle (`src/contexts/ThemeContext.tsx:48`). No tema escuro esses mesmos tokens passam (11.8:1, 11.3:1, 13.4:1) — o defeito é só no claro.

**Como falha.** Usuário troca para o tema claro e abre /hold-alert-settings ou /security-dashboard. Os textos de alerta — 'Tempo de Espera Elevado', 'Limite Warning' com o valor em amarelo, 'Ativar MFA' — ficam amarelo-claro sobre fundo quase branco, praticamente ilegíveis mesmo com visão normal. São justamente os textos que sinalizam risco.

**Correção.** Escurecer os tokens só no bloco claro `:root` de `src/index.css`, mantendo o matiz:
```css
--primary: 185 100% 28%;   /* linha 20 — 4.6:1 sobre branco */
--success: 160 100% 26%;   /* linha 40 */
--warning: 45 100% 30%;    /* linha 44 */
--destructive: 350 90% 42%;/* linha 36 */
```
Se o amarelo vivo for requisito de marca para preenchimento (badge/fundo), manter `--warning` como está e criar `--warning-text: 45 100% 30%`, usando a nova variável apenas onde a cor vira texto (HoldAlertSettings.tsx:197, 277; SecurityDashboard.tsx:116, 122). Decisão de produto: vale confirmar com o dono antes, porque muda a identidade visual do tema claro.

**Checagem independente.** Tokens conferidos no bloco `:root` (index.css:8): --card 0 0% 100% (:13), --primary 185 100% 45% (:20), --destructive 350 90% 55% (:36), --success 160 100% 40% (:40), --warning 45 100% 50% (:44). Refiz as contas de luminancia WCAG e batem com as reportadas: text-warning sobre bg-warning/10 em card branco = 1.57:1; sobre bg-warning/5 = 1.61:1; text-success sobre bg-success/5 = 2.01:1; text-primary sobre branco = 1.85:1; text-destructive sobre bg-destructive/10 = 3.49:1. Usos conferidos linha a linha: HoldAlertSettings.tsx:274 `bg-warning/10` + :277 `<span className="font-semibold text-warning">⚠️ Tempo de Espera Elevado</span>`; SecurityDashboard.tsx:116 `<Alert className="border-warning/30 bg-warning/5">` com `<AlertTitle className="text-warning">Ativar MFA</AlertTitle>`; :125 `bg-success/5` com `<AlertTitle className="text-success">Excelente!</AlertTitle>`. Tema claro e alcancavel: ThemeContext.tsx:48 toggleTheme e :31-35 so adiciona/remove a classe `dark` (index.css:101 `.dark`), logo `:root` e o claro. Nao achei nada que refute.


### 15. 16 Cards/linhas de tabela clicáveis sem acesso por teclado — 4 deles sem nenhuma alternativa

`src/pages/Voicemail.tsx:95` · lente **acessibilidade** · **CONFIRMADO**

**Efeito no negócio.** Quem usa só teclado não consegue filtrar a caixa postal, abrir um fluxo de chamada para editar, nem editar artigo da base de conhecimento. São funções inteiras que simplesmente não existem para esse usuário.

**Problema.** `Card` é uma `<div>` pura (`src/components/ui/card.tsx:48-55`: `<div ref={ref} className={...} {...props} />`) e `TableRow` um `<tr>`. Dezesseis usos recebem `onClick` sem `role`, `tabIndex` nem `onKeyDown` — ou seja, não entram na ordem de tabulação e não respondem a Enter/Espaço (WCAG 2.1.1 Keyboard, 4.1.2). Lista completa (`rg --pcre2 --multiline '<(Card|TableRow|CardHeader|CardContent|CardTitle)(?![^>]*role=)(?:[^>]|\n)*?onClick='` em `src/`, fora de `src/components/ui/**`): Voicemail.tsx:95, 106, 117; SecurityDashboard.tsx:96, 99, 102, 105; CallFlowDesigner.tsx:285-288; Knowledge.tsx:153-157; QRProvisioning.tsx:312-315; CallLibrary.tsx:204-207; PredictiveDialerPanel.tsx:216; ContactCard.tsx:57-59; MultilingualDashboardCard.tsx:47; ExtensionsTable.tsx:67-70. Destes, quatro são becos sem saída — não existe outro controle que dispare a mesma ação:
- **Voicemail.tsx:95/106/117**: `setFilter('all'|'unread'|'urgent')` só é chamado nesses três Cards (`rg -n 'setFilter' src/pages/Voicemail.tsx` → linhas 40, 95, 106, 117). Não há Select, Tabs nem botão equivalente.
- **CallFlowDesigner.tsx:288**: `setSelectedFlow(flow.id)` só aparece aí (`rg -n 'setSelectedFlow'` → 179, 236 (reset para null), 288). Abrir um fluxo para editar é impossível pelo teclado.
- **Knowledge.tsx:157**: `onClick={() => (isEditor ? setEditing(a) : setViewingId(a.id))}` — o botão interno 'Ler artigo' (linha 191) só chama `setViewingId`, então para quem é editor não há caminho de teclado para **editar** um artigo.
- **QRProvisioning.tsx:312-315**: aplicar um preset (porta/transporte/SRTP) só por clique.
Os demais têm alternativa e são de gravidade menor: CallLibrary.tsx:207 duplica o `<Select>` da linha 101; PredictiveDialerPanel.tsx:216 duplica o `<Select>` da 158; ExtensionsTable.tsx:70 tem 'Ver detalhes' no DropdownMenu (linha 126); ContactCard.tsx:59 tem 'Ver detalhes' no DropdownMenu (linha 122); SecurityDashboard.tsx:96-105 repete os mesmos 4 destinos nos botões de 'Quick Actions' (linha 177). Note que o repo **já tem o helper pronto e testado** — `activateOnKey` em `src/lib/a11y-clickable.ts:27-33` (trata Enter e Espaço, com `event.target !== event.currentTarget` para não roubar clique de filho) — e ele foi aplicado em ~12 divs (ActiveCallsList.tsx, CallSessionsList.tsx, AddContactsDialog.tsx, TabContents.tsx, ContactAlertsDropdown.tsx, UnifiedNotificationDropdown.tsx, VirtualTimeline.tsx:191-196). A passada anterior procurou por `<div`/`<tr` literais e passou batido em `<Card`/`<TableRow`.

**Como falha.** Usuário que navega só por teclado (ou com leitor de tela) abre /voicemail. Tabula pela página inteira: passa pelo cabeçalho, pelos botões de cada mensagem, e nunca para nos três cartões 'Total / Não Lidas / Urgentes'. Como são o único filtro da tela, ele fica preso na lista completa, sem conseguir ver só as não lidas. Em /call-flow-designer o bloqueio é pior: nenhum fluxo pode ser aberto para edição sem mouse.

**Correção.** Aplicar o helper que já existe no repo. Em cada um dos 16 pontos, acrescentar três atributos (exemplo em `src/pages/Voicemail.tsx:95`):
```tsx
import { activateOnKey } from '@/lib/a11y-clickable';
...
<Card
  role="button"
  tabIndex={0}
  onKeyDown={activateOnKey}
  aria-label="Filtrar: todas as mensagens"
  className="cursor-pointer hover:shadow-md"
  onClick={() => setFilter('all')}
>
```
Prioridade pelos 4 becos sem saída: Voicemail.tsx:95/106/117, CallFlowDesigner.tsx:285, Knowledge.tsx:153, QRProvisioning.tsx:312. Nos cartões de filtro de Voicemail e CallLibrary, `role="radio"`/`aria-pressed` comunicaria melhor o estado selecionado que `role="button"`.

**Checagem independente.** Voicemail.tsx:95/106/117 são `<Card className="cursor-pointer hover:shadow-md" onClick={() => setFilter(...)}>` sem role/tabIndex/onKeyDown, e `grep -n setFilter` devolve só 40 (useState), 95, 106, 117 — nenhum Select/Tabs/botão alternativo. Card é `<div>` puro: ui/card.tsx:48-55. Rodei o regex e a lista de 16 pontos se reproduz inteira (ExtensionsTable 67-70, ContactCard 57-59, PredictiveDialerPanel 216, MultilingualDashboardCard 47, CallFlowDesigner 285-288, CallLibrary 204-207, Knowledge 153-157, QRProvisioning 312-315, SecurityDashboard 96/99/102/105, Voicemail 95/106/117). Becos sem saída conferidos um a um: `setSelectedFlow` só em CallFlowDesigner.tsx:179 (useState), 236 (reset para null) e 288 (o onClick do Card de :285); Knowledge.tsx:157 é `onClick={() => (isEditor ? setEditing(a) : setViewingId(a.id))}` e o botão 'Ler artigo' de :191 só chama `setViewingId`, logo editar não tem caminho de teclado. Helper existente confirmado em a11y-clickable.ts:27-33, com preventDefault e guarda `event.target !== event.currentTarget`.


### 16. Botão de favoritar invisível e focável dentro do link de navegação

`src/components/layout/AppSidebar.tsx:237` · lente **acessibilidade** · **CONFIRMADO**

**Efeito no negócio.** Ao navegar pelo menu com Tab, o foco desaparece da tela a cada item (cai num botão de estrela invisível). O usuário se perde e desiste de usar o menu sem mouse.

**Problema.** Dois defeitos no mesmo elemento (src/components/layout/AppSidebar.tsx:236-251):
1. **Foco invisível**: quando o item não é favorito, a classe é `"opacity-0 group-hover/nav:opacity-50 hover:!opacity-100 text-muted-foreground"` (linha 245-247) — não há variante `focus-visible:opacity-100`. O `:focus-visible` global (`src/index.css:342-345`: `@apply outline-none ring-2 ring-ring/60 ring-offset-2` + `box-shadow`) desenha o anel via box-shadow, que também é afetado pelo `opacity: 0` do elemento. Resultado: o botão recebe foco de teclado e nada aparece na tela. Viola WCAG 2.4.7 (Focus Visible).
2. **Aninhamento inválido**: é um `<button>` (linha 236) dentro de `<NavLink>` (linha 209), que renderiza `<a>`. HTML não permite conteúdo interativo dentro de `<a>`; a árvore de acessibilidade resultante é indefinida por navegador, e o `e.preventDefault(); e.stopPropagation();` (linhas 238-239) só compensa o clique de mouse.
O botão aparece em **todo** item de navegação não-recolhido (`NavItem` é o render de cada link, AppSidebar.tsx:199).

**Como falha.** Usuário navegando por teclado tabula da logo para o menu. Após cada link do menu, o foco cai num elemento totalmente invisível (o botão de estrela). A tela não muda nada, o leitor de tela anuncia 'Adicionar Contatos aos favoritos, botão' vindo do nada, e quem é só sighted-keyboard perde completamente onde está. Isso se repete item a item, dezenas de vezes, antes de chegar ao conteúdo da página.

**Correção.** Duas linhas. Em `src/components/layout/AppSidebar.tsx:246`, acrescentar a variante de foco à classe do estado não-favorito:
```tsx
: "opacity-0 group-hover/nav:opacity-50 hover:!opacity-100 focus-visible:opacity-100 focus-visible:!opacity-100 text-muted-foreground"
```
E tirar o botão de dentro do `<a>`: mover o `<button>` para fora do `<NavLink>`, como irmão dentro do `<SidebarMenuItem>` (AppSidebar.tsx:207) — o primitivo `SidebarMenuAction` (src/components/ui/sidebar.tsx:484-500) existe exatamente para isso, já é posicionado em absolute e tem `focus-visible:ring-2`.

**Checagem independente.** Os dois defeitos existem, mas a linha do `<button>` é **237**, não 236 (236 é o `)}` que fecha o badge de conflitos). A classe do estado não-favorito está numa única linha, a **245**: `"opacity-0 group-hover/nav:opacity-50 hover:!opacity-100 text-muted-foreground"` — sem variante `focus-visible:` (a correção cita :246). O `:focus-visible` global está mesmo em `src/index.css:342-345` com `ring-2` + `box-shadow`, ambos afetados pelo `opacity:0`, e `group-hover` não dispara com foco de teclado. O aninhamento também confere: `<button>` (237) dentro de `<NavLink>` (209), com `preventDefault`/`stopPropagation` em 239-240, e o botão renderiza em todo item não-recolhido (`NavItem` em `:199`). O primitivo sugerido existe: `SidebarMenuAction` em `src/components/ui/sidebar.tsx:481-510`, `absolute` + `focus-visible:ring-2`.


### 17. Overlay de conquista cobre a tela sem papel de diálogo, sem Escape e sem gestão de foco

`src/components/gamification/AchievementCelebration.tsx:60` · lente **acessibilidade** · **CONFIRMADO**

**Efeito no negócio.** Quando aparece a animação de conquista, o usuário de teclado ou leitor de tela fica com a tela travada: Escape não fecha e o botão de fechar não recebe foco. No meio de um atendimento, isso é a fila parada.

**Problema.** `AchievementCelebration` monta `<div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">` (linha 60) com um backdrop `pointer-events-auto` cobrindo a tela inteira (linhas 62-69, `onClick={handleClose}` na 67). Não há `role="dialog"`, `aria-modal`, `aria-labelledby`, handler de `Escape`, foco inicial no card, nem devolução do foco ao fechar — `rg -n 'role="dialog"|aria-modal|Escape|keydown' src/components/gamification/AchievementCelebration.tsx` não retorna nada. O backdrop tem `onClick` mas nenhum `role`/`tabIndex`/`onKeyDown`, então fechar por clique no fundo é exclusivo do mouse. Contraste com `src/components/voice/VoiceAssistantDialog.tsx`, que no mesmo repo faz tudo certo: `role="dialog"` + `aria-modal="true"` + `aria-label` (linhas 298-300), foco inicial (`containerRef.current?.focus()`, linha 183), trap de Tab (linhas 231-253), Escape (linha 221) e restauração do foco (linha 202). Viola WCAG 4.1.2 e 2.1.2 (No Keyboard Trap / fechamento).

**Como falha.** Agente ganha um badge durante o expediente. O overlay cobre a tela toda. Quem usa leitor de tela não recebe nenhum anúncio (sem role, sem aria-live) e não entende por que os cliques pararam de funcionar. Quem usa teclado aperta Escape e nada acontece; para fechar precisa tabular desde o início do documento até o botão X, que está no final da árvore e sem foco programático.

**Correção.** Trocar o overlay manual pelo `Dialog` do shadcn (que já traz foco preso, Escape e `aria-modal` via Radix), ou replicar o que `VoiceAssistantDialog.tsx:183-266` faz. Mínimo imediato em `src/components/gamification/AchievementCelebration.tsx`: no card da linha 89 adicionar `role="dialog" aria-modal="true" aria-labelledby="achv-title" tabIndex={-1}` com `ref` focado no mount, pôr `id="achv-title"` no título do badge, e um `useEffect` com `document.addEventListener('keydown', e => e.key === 'Escape' && handleClose())`. O backdrop da linha 62 deve receber `aria-hidden="true"` (o fechamento por Escape e pelo botão X passa a cobrir o teclado).

**Checagem independente.** AchievementCelebration.tsx:60 e `<div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">`, backdrop nas :62-69 com `pointer-events-auto` e `onClick={handleClose}` na :67, card na :89. `rg -n 'role="dialog"|aria-modal|Escape|keydown'` no arquivo nao retorna nada. Nao e componente morto: AchievementNotificationProvider.tsx:18 o renderiza quando `latestAchievement` existe, e o provider esta montado em App.tsx:86-114, envolvendo todas as rotas. O contraste com VoiceAssistantDialog confere: la ha `if (!open) return` + Escape em :219-221 e foco/portal em :178-180.


### 18. Alerta de tempo em espera não dispara: o intervalo de 1 s é destruído e recriado a cada tick

`src/hooks/useHoldReminder.ts:135` · lente **bugs-estado** · **CONFIRMADO**

**Efeito no negócio.** Cliente esquecido em espera não gera nenhum aviso ao agente nem ao supervisor — o alerta de espera existe na tela de configuração mas não funciona na prática.

**Problema.** `useHoldReminder.ts:135-138` cria `window.setInterval(..., 1000)` com deps `[playHoldReminder, checkHoldAlerts]`. As duas funções dependem de `activeCalls` (`:121` e `:133`), que é um array novo a cada `setActiveCalls`. Durante uma chamada em espera há DOIS temporizadores de 1 s mexendo em `activeCalls`: o de duração, que `toggleHold` não para (`src/hooks/useMultiChannelCall.ts:355-371` só chama `startHoldTimer`), e o de espera (`src/hooks/useCallTimers.ts:39-47`). Ou seja, o intervalo de 1 s é limpo em média a cada ~500 ms e quase nunca chega a disparar o callback — justamente `checkHoldAlerts`, que é quem avisa ao passar do limiar de espera. O comentário em `:38-40` mostra que um problema vizinho (E245) já foi tratado, mas as deps do efeito continuam variando a cada tick.

**Como falha.** Cliente é colocado em espera e o limiar está em 60 s -> o cronômetro de espera sobe na tela, mas `playHoldReminder`/`checkHoldAlerts` praticamente não rodam: não toca o bipe, não sai o toast '⚠️ Alerta de Tempo em Espera' nem o crítico, e `activeAlerts` (consumido em `src/components/calls/ActiveCallsIndicator.tsx:39`) fica vazio.

**Correção.** Guardar as duas funções em refs e deixar o efeito sem deps: `const lembreteRef = useRef(playHoldReminder); lembreteRef.current = playHoldReminder; const alertasRef = useRef(checkHoldAlerts); alertasRef.current = checkHoldAlerts; useEffect(() => { const id = window.setInterval(() => { lembreteRef.current(); alertasRef.current(); }, 1000); return () => clearInterval(id); }, []);`

**Checagem independente.** useHoldReminder.ts:135-138 e exatamente `useEffect(() => { intervalRef.current = window.setInterval(() => { playHoldReminder(); checkHoldAlerts(); }, 1000); ... }, [playHoldReminder, checkHoldAlerts])`. checkHoldAlerts tem dep `activeCalls` em :121 e playHoldReminder em :133 — conferidos. useCallTimers.ts:17-23 faz `setActiveCalls(prev => prev.map(...))`, que devolve array NOVO a cada tick mesmo sem mudanca de valor, e useCallTimers.ts:39-47 (hold) idem. useMultiChannelCall.ts:355-371 (toggleHold) so chama startHoldTimer(id) e nao para o timer de duracao, entao com a chamada em espera ha dois setInterval de 1 s desalinhados mexendo em activeCalls: o efeito e limpo nos dois offsets e nunca completa 1000 ms. Consumidor real existe: ActiveCallsIndicator.tsx:39 `const holdReminder = useHoldReminder(activeCalls)`.


### 19. Card "Fila de Atendimento" fica travado no esqueleto de carregamento para sempre quando a RPC falha

`src/components/dashboard/QueueStatus.tsx:11` · lente **estados-vazios** · **CONFIRMADO**

**Efeito no negócio.** O supervisor não enxerga quantas pessoas estão esperando na fila e nem sabe que o painel quebrou — acha que ainda está carregando. Chamadas podem ficar acumuladas em espera sem ninguém perceber.

**Problema.** A guarda é `if ((isLoading || !stats) && !stats)` (`:11`), que se reduz logicamente a `if (!stats)`. O hook `useQueueStatsData` (`src/hooks/useDashboardData.ts:114-125`) propaga o erro (`:120` `if (error) throw error`), então numa falha `stats` permanece `undefined` indefinidamente e o componente retorna o bloco de `<Skeleton>` (`:19-25`) em todo render. O componente nunca desestrutura `isError`/`error` — não há ramo de erro. Como `refetchInterval` é 15 s (`useDashboardData.ts:123`), a cada 15 s ele tenta de novo e falha de novo, sem jamais mudar de aparência.

**Como falha.** A RPC `get_queue_stats` retorna erro (RLS, função renomeada, timeout). O supervisor abre /dashboard e o card "Fila de Atendimento" exibe barras cinzas de carregamento para sempre, sem nenhuma mensagem. Ele conclui que a página está lenta e fica esperando.

**Correção.** Separar as três condições e tratar o erro:

```tsx
const { data: stats, isLoading, isFetching, error, refetch } = useQueueStatsData();
if (isLoading) return <SkeletonCard />;
if (error) return (
  <Card><CardHeader><CardTitle className="text-lg font-semibold">Fila de Atendimento</CardTitle></CardHeader>
    <CardContent className="text-sm text-destructive">
      Não foi possível ler a fila: {(error as Error).message}
      <Button size="sm" variant="outline" onClick={() => refetch()}>Tentar novamente</Button>
    </CardContent></Card>
);
```
Depois disso os `stats?.` do segundo bloco (`:42-88`) podem virar `stats.` direto, já que ali `stats` é garantido.

**Checagem independente.** QueueStatus.tsx:11 e exatamente `if ((isLoading || !stats) && !stats) {`, que reduz a `!stats`; a desestruturacao da :9 e `{ data: stats, isLoading, isFetching }` — nenhum `error`/`isError` no arquivo. useDashboardData.ts:118-121 faz `supabase.rpc('get_queue_stats')` e `if (error) throw error`, entao em falha `data` fica undefined para sempre e o bloco de Skeleton (:19-25) volta em todo render; refetchInterval 15 s na :123. Componente montado em Index.tsx:152 (/dashboard).


### 20. Gráfico de volume afirma "não há chamadas nas últimas 24 horas" quando a leitura falhou

`src/components/dashboard/CallVolumeChart.tsx:26` · lente **estados-vazios** · **CONFIRMADO**

**Efeito no negócio.** O painel afirma que não entrou nem saiu nenhuma chamada no dia. Quem lê isso conclui que a operação parou, quando na verdade foi o painel que parou de ler.

**Problema.** `hasData` é calculado como `volumeData?.some(...)` (`:11`), logo vira `undefined` quando a consulta falha. O gate de carregamento é `isLoading && !volumeData` (`:19`), que fica falso após o erro. O fluxo então cai no ramo `!hasData` (`:26`) e renderiza um `EmptyState` com o texto afirmativo "Sem dados de volume / Não há chamadas registradas nas últimas 24 horas para exibir no gráfico." (`:30-31`). O hook propaga o erro (`src/hooks/useDashboardData.ts:106-107`: `if (error) throw error`) e o componente nunca lê `error`/`isError`.

**Como falha.** A RPC `get_call_volume_stats` falha. No /dashboard o card "Volume de Chamadas" mostra o ícone de gráfico e a frase "Não há chamadas registradas nas últimas 24 horas" — uma afirmação factual falsa, não um aviso de erro.

**Correção.** Adicionar o ramo de erro antes do ramo de vazio, mantendo o `EmptyState` apenas para vazio verdadeiro (`volumeData` definido e sem volume):

```tsx
const { data: volumeData, isLoading, isFetching, error } = useCallVolumeData();
...
{isLoading && !volumeData ? <Skeletons /> :
 error ? <EmptyErrorState title="Não foi possível carregar o volume" description={(error as Error).message}
   hint='Gráfico vazio não significa "nenhuma chamada": a leitura falhou.' /> :
 !hasData ? <EmptyState ... /> : <Chart />}
```

**Checagem independente.** CallVolumeChart.tsx:9 desestrutura so `{ data: volumeData, isLoading, isFetching }` — `error`/`isError` nunca sao lidos. :11 `const hasData = volumeData?.some(...)` vira undefined em falha; :19 o gate e `isLoading && !volumeData`; :26 `) : !hasData ? (`; :28-33 renderiza o EmptyState com title "Sem dados de volume" e description "Nao ha chamadas registradas nas ultimas 24 horas para exibir no grafico." (:30-31). useDashboardData.ts:106 tem `if (error) throw error` dentro do queryFn de useCallVolumeData, entao o erro nao vira dado vazio. Montado em producao: src/pages/Index.tsx:150 dentro do widget 'call-volume'.


### 21. Lista de agentes do dashboard afirma "não há agentes cadastrados" quando a RPC falha

`src/components/dashboard/AgentsList.tsx:114` · lente **estados-vazios** · **CONFIRMADO**

**Efeito no negócio.** O painel diz que a empresa não tem nenhum agente. Além de parecer um sistema quebrado, esconde que todos os agentes sumiram da visão do supervisor por falha de leitura, não por ausência de cadastro.

**Problema.** O componente só lê `{ data: agents, isLoading }` (`:93`). O hook `useAgentsListData` propaga o erro (`src/hooks/useDashboardData.ts:73-77`: `dashboardLog.error('fetch agents failed', error); throw error;`). Numa falha, `agents` fica `undefined` e `isLoading` falso, então a condição `!agents || agents.length === 0` (`:114`) é satisfeita pelo ramo `!agents` e renderiza o `EmptyState` com o texto "Nenhum agente disponível / Não há agentes cadastrados no sistema." (`:117-118`). O mesmo `!agents` que significa "erro" está colado ao `length === 0` que significa "vazio de verdade".

**Como falha.** A RPC `get_agents_with_active_calls` falha por RLS ou assinatura. No /dashboard o card "Agentes" afirma que não existe nenhum agente cadastrado no sistema — mesmo com a equipe inteira logada e atendendo.

**Correção.** Distinguir os três estados, igual ao padrão já aplicado em `src/pages/AgentRanking.tsx:76-80` (que usa o hint "Ranking vazio não significa 'nenhum agente produziu nada': a leitura das chamadas falhou"):

```tsx
const { data: agents, isLoading, error } = useAgentsListData();
if (isLoading) return <SkeletonCard />;
...
{error ? <EmptyErrorState title="Não foi possível carregar os agentes" description={(error as Error).message} />
 : agents.length === 0 ? <EmptyState title="Nenhum agente disponível" ... />
 : agents.map(...)}
```

**Checagem independente.** AgentsList.tsx:93 = `const { data: agents, isLoading } = useAgentsListData();` e :114 = `{!agents || agents.length === 0 ? (` com o EmptyState "Nenhum agente disponível" / "Não há agentes cadastrados no sistema." em :117-118. `grep -n 'error\|Error'` no arquivo não devolve nada — não há tratamento. O hook lança: useDashboardData.ts:74-77 (`dashboardLog.error('fetch agents failed', error); throw error;`). Componente é montado de fato em Index.tsx:170, que é a rota /dashboard (protectedRoutes.tsx:112), igual ao cenário descrito.


### 22. Métricas de Espera mostram 0% de hold e 0 chamadas em falha; o hook não consegue nem reportar erro

`src/hooks/useHoldMetrics.ts:98` · lente **estados-vazios** · **CONFIRMADO**

**Efeito no negócio.** A tela afirma que nenhum cliente ficou esperando no telefone no período. É exatamente o número que o dono usaria para dizer que o atendimento está saudável, e ele pode estar medindo um painel cego.

**Problema.** O hook dispara três consultas que propagam erro (`:33`, `:44`, `:53` — todas `if (error) throw error`), mas o objeto de retorno (`:98-105`) não contém nenhum campo `error` ou `isError`: expõe só `agentMetrics, dailyMetrics, pieData, totalHoldTimeOverall, totalHoldCountOverall, avgHoldTimeOverall, totalCallsOverall, holdRateOverall, bestPerformer, worstPerformer, isLoading`. Estruturalmente o consumidor não tem como saber que falhou. Todos os agregados usam fallback zero: `totalHoldTimeOverall = holdEvents?.reduce(...) || 0` (`:85`), `totalCallsOverall = callSessions?.length || 0` (`:88`), `holdRateOverall = totalCallsOverall > 0 ? ... : 0` (`:90`). A página imprime esses zeros sem gate (`src/pages/HoldMetrics.tsx:50`, `:54`, `:58`, `:62`) e os blocos de gráfico só oferecem "Nenhum dado disponível para o período" (`:94`) e "Sem dados para o período" (`:156`).

**Como falha.** A leitura de `hold_events` falha. A tela /hold-metrics mostra "Tempo Total em Espera: 0s em 0 chamadas", "Taxa de Hold: 0% das chamadas usaram hold" e "Nenhum dado disponível para o período" — nenhum sinal de erro em lugar nenhum.

**Correção.** Expor o erro no hook e deixar os agregados nulos quando houver falha:

```ts
// useHoldMetrics.ts — as três queries já são useQuery; capturar os erros:
const error = holdEventsError ?? callSessionsError ?? agentsError;
return { ..., error, isLoading: loadingHoldEvents || loadingCallSessions };
```
Na página, cortar antes dos cards com `EmptyErrorState` (mesmo padrão de `src/pages/ExecutiveDashboard.tsx:52-58`) e renderizar `—` no lugar de `0` quando `error` estiver presente.

**Checagem independente.** Todas as linhas citadas batem: `if (error) throw error` em `:33`, `:44`, `:53`; fallback zero em `:85` (`|| 0`), `:88` e `:90`; o `return` de `:98-105` lista apenas os 11 campos citados — nenhum `error`/`isError`, e `isLoading` só agrega os dois loadings. Na página, `HoldMetrics.tsx:50`, `:54`, `:58` e `:62` renderizam os agregados sem gate de erro, e os dois blocos de gráfico só distinguem loading de 'Nenhum dado disponível' (`:94`) e 'Sem dados para o período' (`:156`). Com react-query, query que lança deixa `data` undefined e `isPending` false, então o caminho descrito é o que de fato acontece.


### 23. Ranking financeiro por agente diz "Sem dados no período" quando a consulta falha

`src/components/financial/AgentFinancialLeaderboard.tsx:53` · lente **estados-vazios** · **CONFIRMADO**

**Efeito no negócio.** O dono conclui que nenhum agente fechou negócio no período. Como a página toda está zerada de forma coerente, não há nada que levante a suspeita de que foi falha técnica.

**Problema.** O componente lê apenas `{ data, isLoading }` (`:19`). Em falha, `data` fica `undefined`, `rows` vira array vazio e a condição `rows.length === 0` (`:53`) renderiza o texto "Sem dados no período selecionado." (`:55`). Não há referência a `error`/`isError` em nenhum ponto do arquivo. Fica na mesma página de `FinancialImpact`, então em uma falha de banco a tela inteira (KPIs zerados + gráfico vazio + ranking "sem dados") concorda entre si num retrato falso.

**Como falha.** Falha na leitura do ranking financeiro. O bloco mostra "Sem dados no período selecionado." e o botão de exportar CSV, quando clicado, responde com o toast "Sem dados no período para exportar" (`:24`) — dois reforços da mesma informação errada.

**Correção.** ```tsx
const { data, isLoading, error } = useAgentFinancialLeaderboard(days);
...
{isLoading ? <Skeleton /> :
 error ? <p className="text-sm text-destructive">Não foi possível carregar o ranking: {(error as Error).message}</p> :
 rows.length === 0 ? <p>Sem dados no período selecionado.</p> : <Table />}
```
E bloquear o export com mensagem de erro em vez de "sem dados" quando `error` existir.

**Checagem independente.** AgentFinancialLeaderboard.tsx:19 le so `{ data, isLoading }`, :20 `const rows = data ?? []`, :53 `) : rows.length === 0 ? (` e :55 o texto 'Sem dados no período selecionado.'; o toast 'Sem dados no período para exportar' esta na :24. `rg error|isError` no arquivo nao retorna nada. Montado em FinancialImpact.tsx:149, entao a tela existe e e alcancavel.


### 24. Painel de risco de churn afirma "nenhum sinal ativo" depois que o toast de erro some

`src/components/accounts/ChurnSignalsPanel.tsx:26` · lente **estados-vazios** · **CONFIRMADO**

**Efeito no negócio.** A tela garante que nenhum cliente está em risco de cancelar, quando na verdade o sistema não conseguiu verificar. Clientes prestes a sair deixam de ser trabalhados porque o painel disse que estava tudo bem.

**Problema.** `useChurnRisk` captura a falha e avisa só por toast — `src/hooks/useChurnRisk.ts:36-41`: `catch (err) { logger.error(...); toast.error('Falha ao carregar sinais de churn'); }` — e o retorno (`:65`) é `{ signals, loading, refresh: load, resolve }`, sem campo de erro. `signals` permanece `[]`. O painel então entra no ramo `signals.length === 0` (`:26`) e exibe o card afirmativo "Nenhum sinal de churn ativo no momento." (`:29`). O toast é a única indicação de falha e dura poucos segundos; o estado de repouso da tela é a afirmação falsa.

**Como falha.** A leitura de `churn_risk_signals` falha (RLS/rede). O toast vermelho aparece e some. Quem chegar na aba depois disso — ou quem virar para outra aba e voltar — vê apenas "Nenhum sinal de churn ativo no momento."

**Correção.** ```ts
// useChurnRisk.ts
const [error, setError] = useState<string | null>(null);
// no try: setError(null);  no catch: setError(err instanceof Error ? err.message : 'Falha ao carregar sinais de churn');
return { signals, loading, error, refresh: load, resolve };
```
```tsx
// ChurnSignalsPanel.tsx, antes do length === 0
if (error) return (
  <Card><CardContent className="p-6 text-center text-sm text-destructive">
    Não foi possível verificar o risco de churn: {error}
    <Button size="sm" variant="outline" onClick={refresh}>Tentar novamente</Button>
  </CardContent></Card>
);
```

**Checagem independente.** useChurnRisk.ts:36-41 e literalmente `catch (err) { logger.error('useChurnRisk load failed', err); toast.error('Falha ao carregar sinais de churn'); } finally { setLoading(false); }` — sem setState de erro — e :65 retorna `{ signals, loading, refresh: load, resolve }`, sem campo de erro. signals fica [] (:22). ChurnSignalsPanel.tsx:19 so consome `{ signals, loading, resolve }`; :26 `if (signals.length === 0)` e :29 exibe "Nenhum sinal de churn ativo no momento.". Montado em src/pages/Accounts.tsx:78. Todas as linhas citadas conferem.


### 25. Dashboard baixa 116,9 kB gzip de recharts mesmo com os gráficos escondidos

`src/pages/Index.tsx:8` · lente **performance** · **PARCIAL**
· gravidade original *critico*, ajustada pelo refutador para *importante*

**Efeito no negócio.** A tela inicial do sistema demora vários segundos a mais para abrir em conexão fraca ou celular, e carrega o código dos gráficos mesmo para quem escondeu os gráficos.

**Problema.** `src/pages/Index.tsx:8` importa `CallVolumeChart` e `:13` importa `HoldTrendChart` de forma estática; ambos importam recharts (`src/components/dashboard/CallVolumeChart.tsx`, `src/components/dashboard/HoldTrendChart.tsx` estão na lista de importadores estáticos de recharts). `scripts/bundle-budget.json` mede `CartesianChart.js` em 116,9 kB gzip / 401 kB raw e `Index.js` em 36 kB gzip — ou seja, entrar em `/dashboard` transfere ~153 kB gzip, sendo 76% disso a biblioteca de gráficos. Pior: a página tem widgets ligáveis/desligáveis (`src/pages/Index.tsx:118`, `layout.filter((w) => w.visible).map(...)`) e os gráficos ficam dentro de um widget (`:150`); quem desliga o widget já pagou o download. O resto do dashboard segue o padrão correto — as 97 rotas de `src/routes/protectedRoutes.tsx` usam `React.lazy`; o furo é dentro do chunk da rota.

**Como falha.** Agente abre `/dashboard` com o widget de gráficos desligado no layout salvo → o navegador ainda baixa e avalia 401 kB de recharts antes da tela ficar utilizável; em 4G isso são segundos de tela em branco/esqueleto, repetidos a cada deploy novo (hash do chunk muda).

**Correção.** Trocar os dois imports por lazy + Suspense dentro do widget: `const CallVolumeChart = lazy(() => import('@/components/dashboard/CallVolumeChart'));` (idem `HoldTrendChart`), envolvendo o bloco de `:150` em `<Suspense fallback={<Skeleton className="h-[300px]" />}>`. Assim recharts só desce quando o widget está visível.

**Checagem independente.** Fatos todos conferidos: `Index.tsx:8` importa `CallVolumeChart` e `:13` `HoldTrendChart`, estáticos; ambos importam recharts (`CallVolumeChart.tsx:5`, `HoldTrendChart.tsx:4`); `scripts/bundle-budget.json` tem `CartesianChart.js` 116,9/401 kB e `Index.js` 36 kB; não há `lazy`/`Suspense` em `Index.tsx` (grep vazio); os widgets são filtrados por `visible` em `:118` e `CallVolumeChart` fica dentro do widget 'call-volume' em `:150`. Nenhum outro componente sempre montado do dashboard puxa recharts (StatsCard, RecentCalls, AgentsList, QueueStatus, ActiveCallsRealtime: 0 ocorrências), então a correção por lazy funciona. Dois ajustes: `HoldTrendChart` está no widget 'active-calls' (`:141`), outro widget, não no de `:150`; e a gravidade — é degradação de tempo de carga, sem nada quebrado nem errado na tela, o que no critério do repo é 'importante', não 'critico'.


### 26. Toda página autenticada relê as tabelas call_alerts e contact_alerts inteiras a cada 30 s

`src/hooks/useAlerts.ts:100` · lente **performance** · **PARCIAL**
· gravidade original *critico*, ajustada pelo refutador para *importante*

**Efeito no negócio.** O sistema fica lento e consome dados/custo de banco o tempo todo em todas as telas, mesmo quando ninguém está olhando os alertas — e a conta do Supabase cresce com o tamanho do histórico de alertas, não com o uso.

**Problema.** `src/components/layout/AppLayout.tsx:94` monta `<UnifiedNotificationDropdown />` em todas as telas protegidas (fora do Popover, portanto sempre ativo). Esse componente importa `useAlerts` (`src/components/notifications/UnifiedNotificationDropdown.tsx:16`). Em `src/hooks/useAlerts.ts:100` a leitura é `.from('call_alerts').select('*').order('created_at', ...)` — sem filtro de data e sem `.limit()`; em `:105` é `.from('contact_alerts').select('*, contact:contacts(name, company)')`, também sem limite e ainda com join embutido. E `:59-62` agenda `setInterval` de 30 s que refaz as duas. O próprio repo documenta o teto de 1000 linhas do PostgREST em `src/hooks/useRecordings.ts:55` ("sem .range() o PostgREST corta em 1000 linhas"), logo cada ciclo pode trazer 2×1000 linhas completas. Os canais realtime declarados em `:49-56` estão inertes (comentário em `:57`), então o intervalo é o caminho real.

**Como falha.** Supervisor deixa o sistema aberto em `/contacts` por 8 horas sem tocar no sino de notificações → 960 pares de requests que baixam as duas tabelas de alertas por inteiro (até 1000 linhas cada, com join em contacts), consumindo banda do navegador e quota de leitura do Supabase, para preencher um badge de contagem.

**Correção.** No `useAlerts`, limitar as duas leituras ao que o sino precisa: `.select('id, severity, alert_type, title, message, is_read, created_at').gte('created_at', seteDiasAtras).limit(50)` em `:100` e o equivalente em `:105`; para o badge usar `select('*', { count: 'exact', head: true })` (padrão já usado em `src/hooks/useRealtimeHoldAlerts.ts:212`). A versão sem limite pode ficar só na página `/alerts`.

**Checagem independente.** Fatos corretos: useAlerts.ts:100 `.from('call_alerts').select('*').order(...)` e :105 `.from('contact_alerts').select('*, contact:contacts(name, company)').order(...)`, ambos sem filtro de data e sem `.limit()`; setInterval de 30_000 nas :59-62; comentario das :57-58 diz que `postgres_changes` nunca dispara, entao o intervalo e o caminho real; UnifiedNotificationDropdown.tsx:16/29 usa o hook e AppLayout.tsx:94 o monta fora do Popover em toda tela protegida. As referencias de apoio tambem batem: useRecordings.ts:55 traz o comentario do teto de 1000 linhas e useRealtimeHoldAlerts.ts:212 usa `select('*', { count: 'exact', head: true })`. Rebaixo a gravidade: e custo de banda/quota e render, nenhuma funcionalidade quebra para o usuario — nao e 'critico' no criterio do repo.


### 27. SupervisorPanel é montado para viewer e agent no dashboard e dispara polls de 20 s e 30 s

`src/pages/Index.tsx:161` · lente **performance** · **PARCIAL**
· gravidade original *critico*, ajustada pelo refutador para *importante*

**Efeito no negócio.** Usuários comuns deixam o sistema fazendo consultas de supervisor o dia inteiro: consome banco e deixa o dashboard mais pesado, sem entregar nada a eles.

**Problema.** `src/pages/Index.tsx:161` renderiza `<SupervisorPanel />` sem nenhuma checagem de papel, dentro do widget `callbacks`. A rota `/dashboard` aceita todos os papéis (`src/routes/protectedRoutes.tsx:112`: `roles: ["viewer", "agent", "supervisor", "admin"]`). `src/components/supervisor/SupervisorPanel.tsx:12` chama `useSupervisorPanel()` direto — não há `return null` por papel (o único `role` no arquivo é `role="alert"` de acessibilidade, `:20`). O hook (`src/hooks/useSupervisorPanel.ts:200,203`) agenda `setInterval(fetchQueueMetrics, 30000)` e `setInterval(... fetchActiveCalls(); fetchActiveBargeIn() ..., 20000)`; `fetchActiveCalls` em `:140` faz `call_sessions.select('*').eq('status','active')` sem `.limit()`, e `fetchQueueMetrics` (`:156-162`) encadeia três awaits em série.

**Como falha.** Viewer abre `/dashboard` e deixa aberto → a cada 20 s saem 2 requests e a cada 30 s mais 3 em série de dados de supervisão que ele não tem permissão de ver; a RLS devolve vazio ou erro e o painel ainda assim repete o ciclo indefinidamente.

**Correção.** Gatear por papel antes de montar: em `src/pages/Index.tsx:161`, `{(profile?.role === 'supervisor' || profile?.role === 'admin') && <SupervisorPanel />}` (o `profile` já está em escopo, `:36`) — e, de preferência, tornar `SupervisorPanel` lazy para o código também sair do chunk `Index.js`.

**Checagem independente.** Todos os fatos tecnicos conferem: Index.tsx:161 `<SupervisorPanel />` sem checagem de papel dentro do widget 'callbacks' (:157); o widget nasce visivel (useDashboardLayout.ts:27 `{ id: 'callbacks', visible: true }`); protectedRoutes.tsx:112 libera /dashboard para viewer/agent/supervisor/admin; SupervisorPanel.tsx:12 chama useSupervisorPanel() direto e o unico `role` do arquivo e `role="alert"` (:20); useSupervisorPanel.ts:200 `setInterval(fetchQueueMetrics, 30000)` e :203 `setInterval(() => { fetchActiveCalls(); fetchActiveBargeIn(); }, 20000)`; :140 `call_sessions.select('*').eq('status','active')` sem .limit(); fetchQueueMetrics encadeia awaits em serie (:157-161). O que esta inflado e a gravidade: nada quebra e nada vaza (a RLS e quem decide); o efeito e desperdicio de requests e um card de supervisao com alerta de erro para quem nao deveria ve-lo. 'importante', nao 'critico'.


### 28. Dashboard executivo: 5 consultas em série, duas sem filtro de período, repetidas a cada 60 s

`src/hooks/useExecutiveDashboard.ts:115` · lente **performance** · **CONFIRMADO**

**Efeito no negócio.** O painel executivo demora cinco vezes mais do que precisava para carregar e, quando a base cresce, passa a mostrar números cortados — um painel caro e ao mesmo tempo não confiável.

**Problema.** `src/hooks/useExecutiveDashboard.ts:115-125` faz cinco round-trips sequenciais com `await`, todos independentes entre si: `call_sessions.select('*')` (`:115`), `call_summaries.select('*')` (`:119`), `call_alerts.select('*')` (`:120`), `agent_goals.select('*')` (`:121`) e `hold_events.select('*')` (`:123`). Nenhum tem `.limit()`. `call_summaries` e `agent_goals` não recebem sequer o filtro de data — são sempre a tabela inteira (teto de 1000 linhas do PostgREST) — e com `period === 'all'` as outras também perdem o `gte` (`:116`, `:124`). Depois disso, o filtro cruzado é feito no cliente (`:141-142`: `new Set(sessions.map(...))` + `summaries.filter(...)`). E `:261` agenda `setInterval(() => { void fetchAllMetrics(); }, 60_000)`, refazendo o bloco inteiro a cada minuto.

**Como falha.** Supervisor abre `/executive` com o período 'all' → cinco idas ao banco encadeadas (a latência soma, ~5× o RTT) trazendo todas as tabelas, e a tela repete isso a cada 60 s enquanto ficar aberta; com histórico grande o resultado vem truncado em 1000 linhas e os números mostrados ficam errados além de lentos.

**Correção.** Paralelizar e limitar: trocar os cinco `await` por um `const [sessions, summaries, alerts, goals, holds] = await Promise.all([...])`, aplicar o mesmo `dateFilter` a `call_summaries` e `agent_goals`, e substituir o filtro de `:141-142` por `.in('call_session_id', sessionIds)` no próprio PostgREST. Para `period === 'all'`, agregar no banco (RPC/view) em vez de baixar as linhas.

**Checagem independente.** Todas as linhas conferem: :115 `call_sessions.select('*')` com gte condicional em :116, :119 `call_summaries.select('*')` sem filtro de data, :120 `call_alerts.select('*').eq('is_read', false)` sem filtro de data, :121 `agent_goals.select('*')` sem filtro, :123 `hold_events.select('*')` com gte condicional em :124 — cinco `await` separados e sequenciais, nenhum `.limit()`. Filtro cruzado no cliente em :141-142 (`new Set(sessions.map(s => s.id))` + `summaries?.filter(...)`). :261 `const poll = setInterval(() => { void fetchAllMetrics(); }, 60_000);`. O período 'all' é selecionável de verdade: ExecutiveDashboard.tsx:88 `<SelectItem value="all">Todo período</SelectItem>`; rota /executive em protectedRoutes.tsx:172. Só o teto de 1000 linhas do PostgREST é padrão de servidor, não verificável daqui.


### 29. jspdf (136 kB gzip) é baixado ao entrar em duas rotas, mesmo sem exportar nada

`src/lib/security-alerts-export.ts:2` · lente **performance** · **CONFIRMADO**

**Efeito no negócio.** Duas telas administrativas demoram vários segundos a mais para abrir porque carregam o gerador de PDF antecipadamente, mesmo quando ninguém vai gerar PDF.

**Problema.** `scripts/bundle-budget.json` mede `jspdf.es.min.js` em 136 kB gzip / 415 kB raw — o maior chunk do projeto. Ele entra por import estático em duas cadeias: (a) `src/pages/admin/SecurityAlerts.tsx:15` → `src/hooks/useAlertsExport.ts:8` → `src/lib/security-alerts-export.ts:2-3` (`import jsPDF from "jspdf"` + `import autoTable from "jspdf-autotable"`, mais `papaparse` em `:1`); (b) `src/pages/NetworkDiagnostics.tsx:27` → `src/components/network/ExecutiveSummaryDialog.tsx:3` (`import { jsPDF } from 'jspdf'`), que ainda arrasta `react-markdown` em `:2`. Chunk separado não significa carregamento sob demanda: como o import é estático, o navegador baixa o chunk junto com o da rota.

**Como falha.** Admin abre `/admin/security-alerts` só para ler os alertas e nunca clica em exportar → baixa 415 kB (136 kB gzip) de gerador de PDF que nunca será executado, somados aos 39 kB gzip da própria página (`SecurityAlerts.js` no orçamento).

**Correção.** Mover o import para dentro do handler: em `src/lib/security-alerts-export.ts` trocar os imports de topo por `const { default: jsPDF } = await import('jspdf'); const { default: autoTable } = await import('jspdf-autotable');` dentro da função que gera o PDF; em `ExecutiveSummaryDialog.tsx` fazer `const { jsPDF } = await import('jspdf')` dentro do `onClick` de download.

**Checagem independente.** Cadeia (a): `SecurityAlerts.tsx:15` importa `useAlertsExport`, que importa `@/lib/security-alerts-export` (o `from` fecha em `useAlertsExport.ts:8`, statement nas linhas 4-8), e o lib tem `import Papa from "papaparse"` em `:1`, `import jsPDF from "jspdf"` em `:2` e `jspdf-autotable` em `:3` — tudo estático, topo de arquivo. Cadeia (b): `NetworkDiagnostics.tsx:27` → `ExecutiveSummaryDialog.tsx:3` (`import { jsPDF } from 'jspdf'`) com `react-markdown` em `:2`. Os números batem com `scripts/bundle-budget.json`: `jspdf.es.min.js` 136/415 kB (maior chunk do arquivo) e `SecurityAlerts.js` 39/118 kB. Gravidade 'importante' coerente: a meta do próprio repo é <200 kB gzip por rota (`_meta.meta_produto`) e `NetworkDiagnostics.js` (66) + jspdf (136) já estoura sozinha.


### 30. Histórico de alertas renderiza todas as linhas sem virtualização, com a lista já existente no repo

`src/pages/AlertHistory.tsx:114` · lente **performance** · **CONFIRMADO**

**Efeito no negócio.** A tela de histórico de alertas congela ao abrir e a cada mudança de filtro em operações com volume — a sensação é de sistema travado.

**Problema.** `src/hooks/useAlertHistory.ts:43-48` lê `call_alerts.select('*')` com filtro de data mas sem `.limit()` (teto de 1000 linhas do PostgREST), e `:84` deriva `filteredAlerts` com `alerts.filter(...)` no corpo do hook, sem `useMemo` — refeito a cada render. `src/pages/AlertHistory.tsx:114` então faz `filteredAlerts.map(...)` sem corte nenhum dentro de um `ScrollArea` de 400 px (`:110`): cada item monta ~8 nós (ícone, 2 badges, título, mensagem, data). Até ~8.000 nós de DOM para mostrar ~5 de cada vez. O repo já tem `src/components/ui/VirtualList.tsx` e o usa em três lugares (`src/components/call-history/CallSessionsList.tsx:124`, `src/components/contacts/ContactHistoryTab.tsx:26`, `src/components/dialer/AddContactsDialog.tsx:198`) — aqui ficou de fora.

**Como falha.** Supervisor abre `/alert-history` com intervalo de 90 dias numa operação movimentada → mil alertas viram ~8 mil nós de DOM; a aba trava por segundos ao montar e cada troca de filtro (severidade/tipo/status) recalcula o filtro e remonta tudo.

**Correção.** Trocar o `map` de `:114` pelo componente já existente: `<VirtualList items={filteredAlerts} estimateSize={96} height="400px" keyExtractor={(a) => a.id} renderItem={(alert) => (...)} />`; e envolver o filtro de `useAlertHistory.ts:84` em `useMemo(..., [alerts, severityFilter, typeFilter, statusFilter])`.

**Checagem independente.** AlertHistory.tsx:110 abre `<ScrollArea className="h-[400px]">` e :114 e `{filteredAlerts.map(alert => (` sem corte; cada item monta icone + 2 badges + titulo + mensagem + data (:115-122). useAlertHistory.ts:43-48 le `call_alerts.select('*')` com gte/lte e sem `.limit()`, e :84 `const filteredAlerts = alerts.filter(...)` esta no corpo do hook, sem useMemo. VirtualList existe (src/components/ui/VirtualList.tsx:16) e e usado em CallSessionsList.tsx:124, ContactHistoryTab.tsx:26 e AddContactsDialog.tsx:198 — os tres endereços citados conferem.


### 31. Duas edges de IA são chamadas com a chave pública no lugar do token do usuário

`src/components/ai/AICallAnalysis.tsx:99` · lente **seguranca-front** · **CONFIRMADO**

**Efeito no negócio.** A análise de chamada por IA e a transcrição ao vivo podem ser usadas por qualquer um que abra o site, sem fazer login, gastando a cota paga de IA da empresa — e não dá para rastrear quem usou.

**Problema.** `AICallAnalysis.tsx:99` e `useLiveTranscription.ts:58` mandam `Authorization: Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` — a chave anônima que está no bundle — em vez do access token da sessão. O padrão correto já existe no mesmo repositório em 4 outros pontos: `src/components/ai/live-call/useLiveInsights.ts:41-56`, `src/components/network/SlaReportCards.tsx:55-59`, `src/hooks/useVoipCapacityRecommendations.ts:30-34` e `src/hooks/useVoipQualityForecast.ts:57-61`, todos com `getSession()` + `access_token` no Authorization e a chave pública só no header `apikey`. Consequência no front: a requisição chega ao servidor como chamada anônima, então nenhuma checagem por usuário/papel é possível do outro lado, e o `auth.uid()` não existe para a função.

**Como falha.** Qualquer pessoa na internet lê a chave publishable no JS do app (ela é pública por desenho) e dispara `POST /functions/v1/analyze-call` e `POST /functions/v1/voice-transcribe` em volume, com transcrição/áudio próprios. Cada chamada consome o provedor de IA pago na conta da empresa, sem login e sem vínculo com nenhum usuário — e, para o time, não há como saber quem gastou, porque a chamada é anônima. Pelo lado do usuário legítimo: um `viewer` sem direito a análise de IA consegue a mesma resposta que um supervisor, já que a identidade nunca é enviada.

**Correção.** Igualar ao padrão dos outros quatro pontos:
```ts
const { data: { session } } = await supabase.auth.getSession();
if (!session) return; // ou erro de sessão expirada
headers: {
  'Content-Type': 'application/json',
  Authorization: `Bearer ${session.access_token}`,
  apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
}
```
(O lado da edge — `verify_jwt` dessas duas funções — está fora do que eu podia ler nesta varredura; confira no painel se elas estão com `verify_jwt = false`.)

**Checagem independente.** AICallAnalysis.tsx:99 e exatamente `'Authorization': \`Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}\`` no POST para /functions/v1/analyze-call (:94), e esta montado em producao (src/pages/AIAssistant.tsx:79). O segundo ponto existe e esta na linha citada (58), mas o CAMINHO esta errado: nao e src/hooks/useLiveTranscription.ts (nao existe), e src/components/calls/live-transcription/useLiveTranscription.ts:58 — `headers: { Authorization: \`Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}\` }` no POST para /functions/v1/voice-transcribe (:55). Os 4 pontos de referencia com o padrao correto conferem: useLiveInsights.ts:41-42 (getSession + access_token), SlaReportCards.tsx:55,58, useVoipCapacityRecommendations.ts:30,34, useVoipQualityForecast.ts:57,61. A parte do verify_jwt da edge continua NAO VERIFICADA (supabase/ fora do escopo desta varredura).


### 32. Segredo HMAC do webhook de alertas guardado em localStorage em texto puro

`src/lib/security-alerts-webhook.ts:107` · lente **seguranca-front** · **CONFIRMADO**

**Efeito no negócio.** A chave que prova para o sistema externo que o alerta veio mesmo do Hello fica salva em claro no navegador de quem configurou — quem usar a mesma máquina pode forjar alertas assinados. E o envio hoje não chega ao destino de qualquer jeito.

**Problema.** `saveWebhookSecret` grava o segredo compartilhado do receptor em `localStorage` sob a chave `security-alerts:webhook-secret` (linhas 5 e 107-115) e `loadWebhookSecret` o lê (linha 101). O campo é mascarado na tela (`type="password"` em src/components/security-alerts/WebhookConfigDialog.tsx:141), mas o valor fica em claro no navegador sem prazo de validade, e a fila de reenvio o relê em background (src/lib/security-alerts-webhook-queue.ts:12). Isso contraria a regra do AGENTS.md de segredo só em env/secret do serviço. Agravante de projeto: a assinatura e o POST saem do navegador para um host externo (`fetch(url, ...)` na linha 269), mas a CSP de produção só permite `connect-src 'self' https://*.supabase.co ...` (vercel.json, header Content-Security-Policy) — o destino do webhook não está na lista, então o envio é barrado pelo próprio navegador e a fila só acumula.

**Como falha.** O admin configura o webhook numa estação compartilhada do time de suporte. O segredo fica em `localStorage` daquele perfil de navegador: o próximo usuário da máquina (ou qualquer script que um dia rode na origem) lê `localStorage.getItem('security-alerts:webhook-secret')` e passa a assinar payloads falsos de `security_alerts.export` que o receptor aceitará como autênticos. E, na prática, o admin nunca vai notar que o segredo circulou, porque os envios reais aparecem como falha de rede no histórico (CSP bloqueia o destino) e ele vai culpar o receptor.

**Correção.** Tirar o segredo (e o envio) do navegador: a configuração vira linha de tabela e o POST vira edge function, com o segredo em `supabase secrets set`. Correção paliativa imediata, se o envio tiver de continuar no front: não persistir o segredo (manter só em memória na sessão do diálogo, pedindo a cada envio) e remover a chave existente no load — `window.localStorage.removeItem(SECRET_KEY)` — para limpar o que já está gravado nas máquinas.

**Checagem independente.** security-alerts-webhook.ts:5 `const SECRET_KEY = "security-alerts:webhook-secret";`, :98-105 `loadWebhookSecret` com `getItem(SECRET_KEY)` em :101, :107-115 `saveWebhookSecret` com `setItem` em :112 — texto puro, sem validade. O POST para host externo é :269 `await fetch(url, { method: "POST", ... })`. A CSP confere: vercel.json:51 traz `connect-src 'self' https://*.supabase.co wss://*.supabase.co https://fonts.googleapis.com https://fonts.gstatic.com https://api.pwnedpasswords.com` — nenhum host de webhook arbitrário. Correção de linha: a fila relê o segredo em security-alerts-webhook-queue.ts:154 (`const secret = loadWebhookSecret();`); :12 é só o fecho do import. Observação lateral: esse campo específico ESTÁ rotulado corretamente (WebhookConfigDialog.tsx:138 tem `htmlFor="webhook-secret"` e o Input :140-141 tem `id`), então ele não entra no achado de acessibilidade. Ressalva: qual trilha serve produção (Vercel ou Lovable) é NÃO VERIFICADO pelo próprio AGENTS.md, então o agravante da CSP vale só se vercel.json for a trilha ativa.


### 33. Barra de chamada ativa: botão "Encerrar" sai da tela no celular

`src/components/calls/ActiveCallBar.tsx:291` · lente **ux-responsivo-seo** · **PARCIAL**
· gravidade original *critico*, ajustada pelo refutador para *importante*

**Efeito no negócio.** Quem atende pelo celular não consegue desligar a ligação pela tela: a chamada fica aberta consumindo minutos da operadora e travando o ramal do agente até ele descobrir que precisa arrastar a tela de lado.

**Problema.** A linha de controles (`<div className="flex items-center gap-2">`, linha 291) não tem `flex-wrap` nem nenhum wrapper com `overflow-x`: `rg -n "flex-wrap|overflow" src/components/calls/ActiveCallBar.tsx` devolve 0 resultados. Todos os filhos são `Button`, e `buttonVariants` fixa `whitespace-nowrap` (src/components/ui/button.tsx:9), então nenhum encolhe abaixo do conteúdo. Conteúdo mínimo da linha: "Transcrição" + "IA" + 2 divisores + 3 botões `size="icon"` (h-10 w-10 cada, button.tsx:44) + "Encerrar" (linha 365) ≈ 500 px, dentro de um contêiner de ~312 px num viewport de 360 px (a barra usa `px-6`, linha 222). O pai da linha é `flex items-center justify-between` (linha 234) com o bloco de informações da chamada à esquerda, o que piora. Como "Encerrar" é o último item, é o primeiro a transbordar; não há `overflow-x: hidden` global (`rg -n "overflow-x" src/index.css` = 0), então o recurso vira rolagem horizontal da página inteira.

**Como falha.** Agente atende uma chamada pelo celular (viewport 360 px). A barra de chamada ativa aparece no topo. Ele vê "Transcrição" e "IA", mas o botão vermelho "Encerrar" está fora da borda direita — para desligar precisa arrastar a página inteira para o lado, ou não encontra o botão.

**Correção.** Na linha 291, trocar `flex items-center gap-2` por `flex items-center gap-2 flex-wrap justify-end` e, na linha 234, trocar `flex items-center justify-between` por `flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between`. Alternativa mínima: deixar só os ícones no celular escondendo o rótulo (`<span className="hidden sm:inline">Transcrição</span>`).

**Checagem independente.** Os fatos conferem: ActiveCallBar.tsx:291 e `<div className="flex items-center gap-2">`, `rg -n 'flex-wrap|overflow' src/components/calls/ActiveCallBar.tsx` devolve 0 resultados, o arquivo nao tem NENHUMA classe responsiva (`grep sm:|md:|lg:|useIsMobile` = 0), o pai na :234 e `flex items-center justify-between`, a barra usa `px-6` na :222, e o conteudo da linha e 2 botoes `size="sm"` com texto + 3 `size="icon"` + 'Encerrar' na :365. button.tsx:9 fixa `whitespace-nowrap` no cva e :44 `icon: "h-10 w-10"`. A barra fica em AppLayout.tsx:100, fora do `<main>` que tem `overflow-auto` (:103). Rebaixo a gravidade: sem overflow-hidden no caminho, o transbordo gera rolagem horizontal do documento — 'Encerrar' sai do campo de visao inicial, mas nao fica inacessivel, entao nao e 'critico'.


### 34. Remover IP da whitelist global não pede confirmação

`src/pages/IPWhitelist.tsx:132` · lente **ux-responsivo-seo** · **PARCIAL**
· gravidade original *critico*, ajustada pelo refutador para *importante*

**Efeito no negócio.** Um clique errado pode trancar a equipe inteira para fora do sistema, sem aviso e sem como desfazer. O time fica sem atender até alguém com outro acesso recadastrar o IP.

**Problema.** `onClick={() => removeGlobalIP(ip.id)}` dispara o delete direto (linha 132); o mesmo na aba de usuário (linha 187, `removeUserIP`). O hook não confirma nada: `src/hooks/useIPWhitelist.ts:108-115` vai direto em `supabase.from('ip_whitelist').delete().eq('id', id)` e só então mostra `toast.success('IP removido da whitelist')`. `rg -c 'confirm\(|AlertDialog' src/pages/IPWhitelist.tsx` = 0. Não há undo. É inconsistente com o resto do repo, que já usa AlertDialog para deleção (Voicemail.tsx:181, CallFlowDesigner.tsx:324, HolidaysManager.tsx:157).

**Como falha.** Admin abre "Whitelist de IPs" para conferir a lista, toca/clica na lixeira da linha errada (coluna de ações de 80 px, `w-[80px]`, linha 126) e o IP do escritório some na hora. Com a restrição por IP ligada, todo mundo que acessa por aquele IP é barrado no próximo login — inclusive o próprio admin, se ele sair da sessão.

**Correção.** Envolver os dois botões (linhas 132 e 187) em `AlertDialog`, igual ao padrão já usado em `src/pages/Voicemail.tsx:181-204`: `AlertDialogTitle` "Remover este IP da whitelist?" + descrição dizendo que quem acessa por esse IP perde o acesso no próximo login, `AlertDialogCancel` e `AlertDialogAction` chamando `removeGlobalIP(ip.id)`.

**Checagem independente.** Fatos confirmados: IPWhitelist.tsx:132 `onClick={() => removeGlobalIP(ip.id)}` e :187 `onClick={() => removeUserIP(ip.id, selectedUserId)}` disparam o delete no clique; useIPWhitelist.ts:108-115 vai direto em `supabase.from('ip_whitelist').delete().eq('id', id)` e so entao `toast.success('IP removido da whitelist')`; `rg -c 'confirm\(|AlertDialog' src/pages/IPWhitelist.tsx` = 0. Os precedentes citados existem: Voicemail.tsx:181, CallFlowDesigner.tsx:324, HolidaysManager.tsx:157 todos com <AlertDialog>. Dois ajustes: a coluna `w-[80px]` esta em :124 (cabecalho), nao em :126; e os botoes ja tem aria-label ("Remover o IP da lista global" / "Remover o IP do usuario"), o que reduz o risco de clique as cegas. Gravidade: delete admin sem desfazer e serio, mas e uma tela so de admin e o bloqueio por IP e opt-in por usuario (useIPWhitelist.ts:117-125 toggleUserRestriction) — 'importante', nao 'critico'.


### 35. Menu inferior do celular sem filtro de papel e com rótulo errado

`src/components/layout/MobileBottomNav.tsx:6` · lente **ux-responsivo-seo** · **NÃO VERIFICADO**

**Efeito no negócio.** No celular o menu oferece telas que a pessoa não pode abrir: ela toca, leva "Acesso negado" e fica presa numa página sem menu. E o botão "Dashboard" abre o discador, não o painel — o agente acha que o sistema está com defeito.

**Problema.** `mobileNavItems` (linhas 6-12) é uma lista fixa, sem nenhuma leitura de `routeRoles` nem de `profile.role` — ao contrário da sidebar, que filtra (`src/components/layout/AppSidebar.tsx:285-288`, `filterItemsByRole` usando `routeRoles` de `src/routes/protectedRoutes.tsx:219`). Os destinos exigem papéis: `/settings` só `admin` (protectedRoutes.tsx:133); `/calls`, `/contacts` e `/history` exigem `agent|supervisor|admin` (linhas 114, 115, 119). `ProtectedRoute` redireciona para `/unauthorized` quando o papel não bate (src/components/auth/ProtectedRoute.tsx:231-240), e `/unauthorized` é rota pública (publicRoutes.tsx:25), ou seja, renderiza **sem** o AppLayout — o usuário perde a sidebar e o próprio menu inferior. Além disso o item 1 é `{ title: 'Dashboard', url: '/' }` (linha 7), mas `/` renderiza `PhoneDialer` (protectedRoutes.tsx:111); o Dashboard de verdade é `/dashboard` (linha 112), e a sidebar chama `/` de "Discador" (AppSidebar.tsx:16).

**Como falha.** Agente (papel `agent`) abre o sistema no celular e toca em "Config" no menu de baixo: cai na tela "Acesso negado", sem menu nenhum para voltar. Um `viewer` toca em "Chamadas", "Contatos" ou "Histórico" e cai na mesma tela em 3 dos 5 itens. E qualquer usuário que toque em "Dashboard" abre o discador.

**Correção.** Importar `routeRoles` e `useAuthContext` e filtrar a lista como a sidebar faz: `const itens = mobileNavItems.filter(i => { const r = routeRoles[i.url]; return !r?.length || (profile?.role && r.includes(profile.role)); })`. E corrigir a linha 7 para `{ title: 'Discador', url: '/', icon: PhoneOutgoing }` (ou apontar para `/dashboard` mantendo o rótulo).


### 36. 54 de 65 diálogos sem altura máxima: botão de salvar fica fora da tela

`src/components/ui/dialog.tsx:39` · lente **ux-responsivo-seo** · **CONFIRMADO**

**Efeito no negócio.** Em mais de 50 janelas do sistema (criar campanha, cadastrar regra, agendar turno) o botão de salvar pode ficar fora da tela em celular ou notebook de tela baixa: a pessoa preenche tudo e não consegue concluir.

**Problema.** `DialogContent` define `fixed left-[50%] top-[50%] ... w-full max-w-lg translate-x-[-50%] translate-y-[-50%]` (linha 39) sem nenhum `max-h` nem `overflow-y`, e não há regra global compensando (`rg -n "max-h|dialog" src/index.css` = 0). Como o elemento é `fixed` e centrado por translate, conteúdo mais alto que a viewport sai pelas duas pontas e a página não rola até ele. Medido: `rg -c "<DialogContent" src` = 65 ocorrências, e só 11 trazem `max-h`. Exemplo concreto: `src/components/dialer/CreateCampaignDialog.tsx:105` (`sm:max-w-lg`) tem cabeçalho + descrição + 6 campos + textarea + `DialogFooter` (linhas 116-233) ≈ 630 px de altura com `p-6`. O próprio repo já tem o padrão certo em `src/components/queues/QueueFormDialog.tsx:87` (`max-h-[85vh] overflow-y-auto`) — é inconsistência, não decisão de design.

**Como falha.** Supervisor abre "Nova Campanha" num celular (área útil ~600 px de altura). Preenche nome, descrição, modo, chamadas simultâneas, timeout e horário; o botão "Criar Campanha" está abaixo da borda inferior e a janela não rola. Não dá para salvar.

**Correção.** Na linha 39 de `src/components/ui/dialog.tsx`, acrescentar `max-h-[90dvh] overflow-y-auto` ao `cn(...)` base. Um diff de 1 linha resolve os 54 casos de uma vez e não quebra os 11 que já declaram `max-h` (a classe local vence pelo `cn`).

**Checagem independente.** `dialog.tsx:39` é exatamente `"fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4"` — sem `max-h` e sem `overflow-y` em nenhuma das linhas do `cn` (39-48). `rg -n "max-h|dialog" src/index.css` devolve 0, confirmando que não há regra global compensando. A contagem bate: fora de `src/components/ui/**` há 64 ocorrências de `<DialogContent`, das quais 11 trazem `max-h` na própria tag — ou seja, 53 sem, praticamente o '54 de 65' relatado.


### 37. Exclusões sem confirmação em regras de compliance, turnos, metas e coaching

`src/components/compliance/ComplianceRulesPanel.tsx:94` · lente **ux-responsivo-seo** · **NÃO VERIFICADO**

**Efeito no negócio.** Um toque acidental apaga um turno da escala, uma regra de compliance (horário permitido de ligação, por exemplo) ou uma meta, sem perguntar nada e sem como voltar atrás. A regra de compliance apagada deixa de bloquear ligações fora do horário legal.

**Problema.** Quatro telas apagam registro em um clique, sem AlertDialog e sem `confirm()` (medido: `rg -c 'confirm\(|AlertDialog'` = 0 em cada arquivo, e os hooks também não confirmam): regra de compliance — `ComplianceRulesPanel.tsx:94` `onClick={() => remove(r.id)}`, hook em `src/hooks/useComplianceRules.ts` (mutationFn vai direto em `.delete()`); turno da escala — `src/pages/Scheduling.tsx:188` `onClick={() => deleteShift(s.id)}`, num botão de 24 px de altura (`className="h-6 flex-1 text-destructive"`) dentro de um grid com rolagem horizontal (`min-w-[800px]`, linha 168); meta do dashboard — `src/components/dashboard/DashboardGoalsSettings.tsx:84`, hook `src/hooks/useDashboardGoals.ts` com `.delete().eq('id', id)`; recomendação de coaching — `src/components/coaching/CoachingPanel.tsx:363`, hook `src/hooks/useCoaching.ts` com `.delete()`. Frase-chave de voz tem o mesmo padrão (`src/pages/VoiceSecurity.tsx:125`).

**Como falha.** Na escala semanal (Scheduling) no celular, o grid tem 800 px e rola na horizontal; o usuário arrasta para ver sexta-feira e o dedo cai no botão "Remover" de 24 px de um turno. O turno some na hora, sem pergunta e sem desfazer. Mesma coisa ao tocar na lixeira de uma regra de compliance.

**Correção.** Aplicar em cada um dos 5 pontos o `AlertDialog` que o repo já usa (modelo em `src/pages/Voicemail.tsx:181-204`). Em `Scheduling.tsx:188`, além da confirmação, subir o alvo de toque de `h-6` para pelo menos `h-9`.


### 38. Painel "Análise ao Vivo" com largura fixa de 420 px e sobreposto pelo menu do celular

`src/components/ai/LiveCallAnalysis.tsx:74` · lente **ux-responsivo-seo** · **PARCIAL**

**Efeito no negócio.** A análise de IA da chamada fica ilegível no celular — pedaço cortado na lateral, pedaço escondido atrás do menu. O agente não aproveita a sugestão durante a ligação.

**Problema.** Quando `inline` é falso (o padrão, linha 50) o card recebe `fixed bottom-4 right-4 z-50` (linha 73) e `isExpanded ? 'w-[420px]' : 'w-[320px]'` (linha 74), sem `max-w-[...vw]`. `ActiveCallBar.tsx:379` monta o componente sem passar `inline`, e `ActiveCallBar` está no layout de todas as telas protegidas (`src/components/layout/AppLayout.tsx`, `<ActiveCallBar />`), sem nenhum corte por breakpoint. Em 360 px de viewport, 420 + 16 de `right-4` = 436 px: a borda esquerda do painel fica em −76 px. Além disso `bottom-4` coloca a base do painel a 16 px do fim da viewport, onde está o `MobileBottomNav` (`fixed bottom-0 ... z-50`, `src/components/layout/MobileBottomNav.tsx:19`) — mesmo `z-50` e depois no DOM, então o menu cobre a base do painel. Comparar com `src/components/conversation-intelligence/BattleCardAlert.tsx:63`, que faz certo: `w-[380px] max-w-[92vw]`.

**Como falha.** Agente em chamada no celular ativa o botão "IA" na barra de chamada e expande o painel: o conteúdo da esquerda (nome do contato, sentimento) fica cortado fora da tela, e a parte de baixo do painel some atrás do menu inferior.

**Correção.** Na linha 74, trocar por `!inline && (isExpanded ? 'w-[420px] max-w-[calc(100vw-2rem)]' : 'w-[320px] max-w-[calc(100vw-2rem)]')` e, na linha 73, usar `fixed bottom-20 right-4 z-50 md:bottom-4` para não ficar atrás do `MobileBottomNav`.

**Checagem independente.** O texto do achado chegou truncado ("Quando `inline` e falso (o padrao, lin"), entao so pude conferir a parte citavel. A linha esta errada: :73 e `inline ? 'w-full' : 'fixed bottom-4 right-4 z-50'`; a largura fixa esta em :74 `!inline && (isExpanded ? 'w-[420px]' : 'w-[320px]')`. O default de inline confere (:50 `inline = false`) e isExpanded nasce true (:57), e o caminho real do softphone nao passa inline (ActiveCallBar.tsx:379-387) — so CallSimulation.tsx:246 passa `inline={true}`. A sobreposicao e plausivel: MobileBottomNav.tsx:19 e `fixed bottom-0 ... z-50 ... md:hidden`, mesmo z-index do painel. Nao da para confirmar o resto do achado sem o texto completo.


### 39. Compartilhar /pricing ou /vs/3cplus mostra sempre o mesmo card, e a URL canônica cai no login

`index.html:8` · lente **ux-responsivo-seo** · **NÃO VERIFICADO**

**Efeito no negócio.** Todo link de marketing compartilhado (planos, comparativo com o 3C Plus) aparece com o mesmo texto e a mesma imagem — o visitante não sabe o que vai abrir. E o endereço principal do site leva para a tela de login em vez da página de vendas, jogando fora o tráfego de busca e de anúncio.

**Problema.** `index.html` fixa `<link rel="canonical" href="https://callcenterpro.app/" />` (linha 8) e as tags `og:title`/`og:description`/`og:image`/`twitter:*` (linhas 12-33). As páginas de marketing só mexem no título e na description **em runtime**: `src/pages/marketing/MarketingLayout.tsx:30-33` faz `document.title = title` e atualiza apenas `meta[name="description"]` — nenhuma tag `og:*`, nenhum `canonical`, nenhum `og:url`. Não há pré-render: `rg -n "prerender|ssg|vite-plugin" vite.config.ts` = 0 resultados, e `vercel.json` reescreve `/(.*)` para `/index.html`. Pior: `/` não existe em `publicRoutes` (`src/routes/publicRoutes.tsx:18-31`) — a raiz cai no `/*` protegido (`src/App.tsx`, `<Route path="/*">` com `ProtectedRoute`) e é redirecionada para `/login`; a landing pública é `/landing` (publicRoutes.tsx:25).

**Como falha.** Vendedor manda o link `https://callcenterpro.app/pricing` no WhatsApp: a prévia mostra o título e a imagem genéricos da home, não "Planos". E quem clica no resultado do Google para a URL canônica `https://callcenterpro.app/` cai na tela de login, não na página de vendas.

**Correção.** Duas coisas: (1) publicar a landing também em `/` adicionando `{ path: "/", element: Landing }` em `src/routes/publicRoutes.tsx` antes do `/*` protegido (ou mudar o `canonical` do index.html para `https://callcenterpro.app/landing`); (2) estender `MarketingLayout` para atualizar também `og:title`, `og:description`, `og:url` e o `<link rel="canonical">` no mesmo `useEffect` da linha 30, e — como os raspadores de prévia não executam JS — gerar as páginas de marketing com pré-render (`vite-plugin-prerender` ou arquivos HTML estáticos para `/landing`, `/pricing`, `/vs/3cplus`).


### 40. Aba do navegador mostra "VoIP Panel", o produto se chama "CallCenter Pro"

`src/hooks/usePageTitle.ts:3` · lente **ux-responsivo-seo** · **NÃO VERIFICADO**

**Efeito no negócio.** O nome do produto aparece errado em todas as abas e no histórico do navegador — parece outro sistema, e o cliente que procura "CallCenter Pro" no histórico não acha.

**Problema.** `const APP_NAME = 'VoIP Panel'` (linha 3) e o título vira `${title} | ${APP_NAME}` (linha 11). Em todo o resto o produto é "CallCenter Pro": `index.html:6` (`<title>CallCenter Pro – Gestão Inteligente de Call Center</title>`), `public/manifest.json:2` (`"name": "CallCenter Pro"`), o manifest embutido em base64 no `index.html:28`, o cabeçalho público (`src/pages/marketing/MarketingLayout.tsx:44`) e a tela de login (`src/pages/Login.tsx:126`). O hook é usado em 133 arquivos de `src/pages` (`rg -l "usePageTitle" src/pages | wc -l`).

**Como falha.** Usuário abre o login (aba: "Login | VoIP Panel"), entra e navega: toda aba e todo item do histórico do navegador diz "VoIP Panel", enquanto a tela, o ícone instalado e a página pública dizem "CallCenter Pro".

**Correção.** Em `src/hooks/usePageTitle.ts:3`, `const APP_NAME = 'CallCenter Pro';`. Um caractere de escopo, 133 telas corrigidas.


### 41. Ações de chamada com alvo de toque de 28 px, incluindo "Encerrar a chamada"

`src/components/calls/ActiveCallsIndicator.tsx:159` · lente **ux-responsivo-seo** · **NÃO VERIFICADO**

**Efeito no negócio.** O agente derruba a ligação do cliente tentando colocá-la em espera. O cliente precisa ligar de novo e entra no fim da fila.

**Problema.** Na lista de chamadas ativas, 4 botões de ação ficam lado a lado com `size="icon" className="h-7 w-7"` = 28 px: "Transferir chamada" (linha 159), "Colocar em espera" (linha 160), "Encerrar a chamada" (linha 161) e, no modo transferência, "Confirmar"/"Cancelar" (linhas 169-170). O `gap` entre eles é o padrão do container. O mínimo recomendado para toque é 44 px; o próprio `size="icon"` do design system já é 40 px (`src/components/ui/button.tsx:44`), e as classes locais o reduzem. `rg -c 'size="icon"[^>]*h-[67] w-[67]' src` = 20 ocorrências no repo; a de maior risco é esta, porque "Encerrar" fica encostado em "Espera".

**Como falha.** Agente com duas chamadas ativas no celular quer colocar a primeira em espera e toca em "Pause". Com 28 px de alvo e o botão vermelho de desligar a 4 px de distância, ele encerra a chamada do cliente por engano — sem confirmação, porque `onEndCall(call.id)` dispara direto (linha 161).

**Correção.** Nas linhas 159-161 e 169-170, trocar `h-7 w-7` por `h-9 w-9 md:h-7 md:w-7` (36 px no toque, tamanho atual no desktop) e, para o botão da linha 161 especificamente, exigir confirmação — ou um `AlertDialog` como em `src/pages/Voicemail.tsx:181`, ou um segundo toque.


## Nits

### 42. Animações infinitas fora da regra de prefers-reduced-motion

`src/index.css:751` · lente **acessibilidade** · **PARCIAL**

**Efeito no negócio.** Quem liga 'reduzir movimento' no celular ou computador continua vendo a tela do assistente de voz pulsando e os alertas piscando — pode causar enjoo e dor de cabeça em quem é sensível a isso.

**Problema.** O bloco `@media (prefers-reduced-motion: reduce)` (src/index.css:751-763) zera apenas classes utilitárias próprias do projeto: `.animate-pulse-slow`, `.animate-ring`, `.animate-shimmer`, `.animate-count`, `.animate-slide-up`, `.animate-bounce-in`, `.animate-glow-pulse`, `.hover-lift`, `.skeleton::after`, `.status-dot-online`, `.border-neon-animated`, `.card-shine::before`, `.stagger-section > *`, `.page-enter`. Fica de fora: as utilitárias nativas do Tailwind — `animate-pulse` (64 usos), `animate-bounce` (4), `animate-ping` (5) — e o framer-motion, com 24 ocorrências de `repeat: Infinity` em 14 arquivos (`rg -c 'repeat: Infinity' src`). Casos concretos de movimento persistente em tela cheia ou em alerta: `src/components/voice/VoiceAssistantDialog.tsx:302-304` (backdrop pulsando a cada 6,6 s, `repeat: Infinity`, cobrindo `inset-0`), `src/components/agent/BargeInNotification.tsx:126`, `src/components/calls/live-transcription/TranscriptionHeader.tsx:22`, `src/pages/HoldAlertSettings.tsx:276, 287` (`animate-pulse` nos blocos de alerta). Não há `useReducedMotion` do framer em nenhum arquivo (`rg -n 'useReducedMotion' src` → vazio). WCAG 2.2.2 (Pause, Stop, Hide) cobre conteúdo em movimento que inicia sozinho e dura mais de 5 s.

**Como falha.** Usuário com sensibilidade vestibular liga 'reduzir movimento' no sistema operacional e abre o assistente de voz: o fundo da tela inteira continua pulsando indefinidamente, e os alertas de espera continuam piscando. A preferência do sistema é respeitada em parte da interface e ignorada justamente nos elementos maiores.

**Correção.** Estender o bloco de `src/index.css:751` para alcançar as utilitárias do Tailwind:
```css
.animate-pulse, .animate-bounce, .animate-ping { animation: none; }
```
(`animate-spin`, com 169 usos, é quase todo spinner de carregamento transitório — pode ficar fora.) Para o framer-motion, usar `const reduzir = useReducedMotion()` em `src/components/voice/VoiceAssistantDialog.tsx` e trocar `repeat: Infinity` por `repeat: reduzir ? 0 : Infinity` nas transições das linhas 304 e 330-333.

**Checagem independente.** O nucleo e verdadeiro: index.css:751-764 zera so utilitarias proprias (.animate-pulse-slow, .animate-ring, .animate-shimmer, .animate-count, .animate-slide-up, .animate-bounce-in, .animate-glow-pulse, .hover-lift/.hover-scale, .skeleton::after, .status-dot-online, .border-neon-animated, .card-shine::before, .stagger-section > *, .page-enter/.step-pop/.nav-progress-*) e nao alcanca animate-pulse/bounce/ping do Tailwind; `rg -n 'useReducedMotion' src` = 0 ocorrencias, confirmado. MAS o numero esta errado: `rg -c 'repeat: Infinity' src` devolve 24 ocorrencias em 4 arquivos (VoiceAssistantOrb 3, VoiceAssistantDialog 3, overlay/VoiceVisualEffects 6, overlay/VoiceOrb 12), nao 14 arquivos. Tambem: a linha do backdrop pulsante e VoiceAssistantDialog.tsx:307 (`transition={{ duration: 6.6, repeat: Infinity, ... }}`), nao 302-304. E os 'casos de alerta' citados sao pontinhos de 8 px com animate-pulse (BargeInNotification.tsx:126 `h-2 w-2 rounded-full bg-destructive animate-pulse`; TranscriptionHeader.tsx:22 idem), nao 'alertas piscando' — so o backdrop inset-0 do assistente de voz e movimento grande de verdade.


### 43. role="button" que responde a Enter mas não a Espaço

`src/components/conversation-intelligence/KeyMomentsTimeline.tsx:83` · lente **acessibilidade** · **CONFIRMADO**

**Efeito no negócio.** Na análise de uma ligação, apertar Espaço num momento-chave rola a página em vez de pular o áudio para ali. Pequeno, mas confunde e faz perder o ponto que estava sendo ouvido.

**Problema.** `src/components/conversation-intelligence/KeyMomentsTimeline.tsx:74-84`: a `<div>` tem `role="button"` (linha 81), `tabIndex={0}` (82) e `onKeyDown={(e) => { if (e.key === 'Enter') onSeek?.(m.timestamp_seconds); }}` (83) — só trata Enter. Pela ARIA Authoring Practices, `role="button"` deve ser acionável por Enter **e** Espaço, e Espaço precisa de `preventDefault()` para não rolar a página. É o único ponto do repo que implementou o keydown à mão em vez de usar `activateOnKey` (src/lib/a11y-clickable.ts:27-33), que já trata os dois e tem teste em src/lib/__tests__/a11y-clickable.test.ts.

**Como falha.** Usuário de teclado navega pela linha do tempo de momentos-chave de uma ligação, foca um momento e aperta Espaço — o reflexo padrão para 'botão'. Em vez de pular o áudio para aquele instante, a página rola para baixo e o item sai da tela.

**Correção.** Trocar o handler pelo helper que já existe, em `src/components/conversation-intelligence/KeyMomentsTimeline.tsx:83`:
```tsx
import { activateOnKey } from '@/lib/a11y-clickable';
...
onKeyDown={activateOnKey}
```

**Checagem independente.** KeyMomentsTimeline.tsx:74-84: role="button" em :81, tabIndex={0} em :82 e :83 `onKeyDown={(e) => { if (e.key === 'Enter') onSeek?.(m.timestamp_seconds); }}` — só Enter, sem Espaço e sem preventDefault. É montado de fato: CallDetailDialog.tsx:263. O helper activateOnKey (a11y-clickable.ts:27-33) trata Enter e Espaço com preventDefault, como afirmado. Gravidade nit está correta.


### 44. Heatmap de recomendações desenha linhas com menos de 24 células, desalinhadas do cabeçalho de horas

`src/components/network/RecommendationInsightsCard.tsx:49` · lente **estados-vazios** · **PARCIAL**
· gravidade original *importante*, ajustada pelo refutador para *nit*

**Efeito no negócio.** O mapa de "em que dia e hora os problemas aparecem" mostra os horários errados. Quem usa isso para decidir escala de plantão ou janela de manutenção escolhe o horário errado.

**Problema.** O cabeçalho do heatmap renderiza sempre 24 colunas fixas (`:189`: `Array.from({ length: 24 }).map((_, h) => ...)`), mas cada linha de dia renderiza só as células que vieram no payload: `heatmapByDow` inicializa `grid[d] = []` para os 7 dias (`:51`) e depois só faz push do que existe em `data.heatmap` (`:52`), e a linha mapeia `(heatmapByDow[dow] ?? []).map(...)` (`:198`). Logo o número de quadrados por linha é igual ao número de células retornadas para aquele dia, não 24. Um dia ausente do payload vira uma linha com o rótulo ("Dom") e nenhum quadrado. O próprio componente trata `count === 0` com cor própria (`:206-208`), o que mostra que o autor esperava receber células zeradas — se o backend agrega por `GROUP BY` (não verificado: `supabase/` está fora do escopo desta revisão), elas não chegam.

**Como falha.** Em uma semana com ações de recomendação só em dias úteis e em horários comerciais: as linhas Dom e Sáb aparecem vazias (só o rótulo) e as linhas de Seg a Sex mostram, digamos, 9 quadrados cada, encostados à esquerda sob as horas 0–8. O usuário lê o gráfico como "os problemas acontecem de madrugada", quando na verdade aconteceram às 9h–17h.

**Correção.** Montar a grade sempre com 24 posições e fazer lookup por hora, em vez de iterar o payload:

```tsx
const heatmapByDow = useMemo(() => {
  const grid: Record<number, number[]> = {};
  for (let d = 0; d < 7; d++) grid[d] = Array<number>(24).fill(0);
  (data?.heatmap ?? []).forEach(c => { if (grid[c.dow]) grid[c.dow][c.hour] = c.count; });
  return grid;
}, [data]);
```
e na linha: `{(heatmapByDow[dow] ?? []).map((count, hour) => ( ... ))}`. Assim toda linha tem 24 colunas e fica alinhada ao cabeçalho, com os zeros desenhados na cor já prevista em `:206`.

**Checagem independente.** O código é exatamente o descrito: :49 `const heatmapByDow = useMemo`, :51 `for (let d = 0; d < 7; d++) grid[d] = [];`, :52 push só do que veio, :189 cabeçalho com `Array.from({ length: 24 })`, :198 `(heatmapByDow[dow] ?? []).map(...)`, :206-208 cor própria para `count === 0`. Mas o gatilho não foi verificado e não é verificável neste escopo: o payload vem da edge `voip-recommendation-insights` (useVoipRecommendationInsights.ts:35), e supabase/ está fora da revisão — se a função devolver as 168 células, não há desalinhamento nenhum. Além disso o único ponto de montagem é NetworkDiagnostics.tsx:193, rota /network-diagnostics restrita a supervisor/admin (protectedRoutes.tsx:199), tela de diagnóstico, não de decisão de escala. Fragilidade real, impacto condicional e não comprovado → nit.


### 45. Botão "Ver histórico completo de ações" não faz nada quando o painel vizinho está carregando ou em erro

`src/components/network/RecommendationInsightsCard.tsx:94` · lente **estados-vazios** · **CONFIRMADO**

**Efeito no negócio.** Um botão do painel simplesmente não responde ao clique, sem explicar por quê. O usuário clica várias vezes achando que a tela travou.

**Problema.** `openHistory` (`:94-97`) não abre nada por si: procura no DOM o botão de outro componente e clica nele — `document.querySelector<HTMLButtonElement>('[data-rec-history-trigger]'); trigger?.click();`. Esse atributo existe só em `src/components/network/RecommendationHistoryDrawer.tsx:93`, renderizado dentro de `VoipRecommendationsPanel` (`:275`). Mas esse painel tem retornos antecipados para carregamento e erro (`src/components/network/VoipRecommendationsPanel.tsx:240-252` devolve o card "Erro ao carregar recomendações" sem o drawer). Como os dois painéis usam consultas diferentes — insights vem da edge `voip-recommendation-insights` (`src/hooks/useVoipRecommendationInsights.ts:34`) e as recomendações vêm de outro hook —, um pode ter sucesso enquanto o outro falha. O `?.` engole o caso e o clique vira um no-op silencioso.

**Como falha.** Em /network-diagnostics, a consulta de insights responde mas a de recomendações falha. O painel de baixo mostra "Erro ao carregar recomendações" (e, portanto, nenhum gatilho de histórico no DOM). O usuário clica em "Ver histórico completo de ações" no card de cima e absolutamente nada acontece — sem drawer, sem aviso, sem toast.

**Correção.** Trocar o acoplamento via DOM por estado compartilhado — subir o controle de abertura do drawer para `NetworkDiagnostics.tsx` e passar como prop para os dois componentes (`<RecommendationInsightsCard onOpenHistory={() => setHistoryOpen(true)} />` e `<RecommendationHistoryDrawer open={historyOpen} onOpenChange={setHistoryOpen} />`), de modo que o drawer seja montado pela página e não dependa do estado de carregamento do painel de recomendações. Se a refatoração não couber agora, no mínimo dar retorno ao usuário: `if (!trigger) { toast.error('Histórico indisponível: o painel de recomendações não carregou'); return; }`.

**Checagem independente.** `openHistory` está em `:94-97` com o `document.querySelector('[data-rec-history-trigger]')` + `trigger?.click()` descrito, e é o `onClick` do botão 'Ver histórico completo de ações' (`:221`/`:224`). O atributo existe num só lugar: `RecommendationHistoryDrawer.tsx:93`, e esse drawer é montado num só lugar: `VoipRecommendationsPanel.tsx:275` — depois dos retornos antecipados de loading e de erro (`:240-252`, card 'Erro ao carregar recomendações'). As duas fontes são mesmo independentes (`useVoipRecommendationInsights.ts:34` invoca a edge; o painel usa `useVoipRecommendations`, importado em `NetworkDiagnostics.tsx:28`) e os dois componentes convivem na mesma página (`NetworkDiagnostics.tsx:193` e `:196`). Gravidade nit está correta.


### 46. Tela de bloqueios baixa até 365 dias de log para exibir 50 linhas

`src/hooks/useBlockedAccessLogs.ts:87` · lente **performance** · **PARCIAL**
· gravidade original *importante*, ajustada pelo refutador para *nit*

**Efeito no negócio.** Escolher um período longo na tela de bloqueios trava a página e gasta banda com dados que nem aparecem.

**Problema.** `src/hooks/useBlockedAccessLogs.ts:81-87` faz `blocked_access_logs.select('*')` entre `startOfDay(startDate)` e hoje, sem `.limit()`, onde `startDate` vem de `safeParseInt(dateRange, { min: 1, max: 365, fallback: 7 })` (`:80`) — ou seja, o usuário pode pedir um ano inteiro de log de acesso bloqueado. A tela, em `src/pages/BlockedAccessLogs.tsx:229`, renderiza `filteredLogs.slice(0, 50)`: as outras 950 linhas (teto do PostgREST) são baixadas, filtradas e descartadas. Além disso `:100-112` do hook calcula `filteredLogs` com `logs.filter(...)` no corpo, sem `useMemo`, e `:118-120` recalcula três `Set`/contagens sobre `logs` a cada render.

**Como falha.** Admin seleciona 365 dias em `/blocked-access-logs` → o navegador baixa até 1000 registros completos de bloqueio (IP, e-mail, país, cidade, motivo) e mostra 50; cada letra digitada na busca refaz o filtro sobre o array inteiro mais os três `Set` de estatística.

**Correção.** Pedir ao banco o que a tela mostra: acrescentar `.limit(50)` (ou `.range(0, 49)` com paginação) em `:87` e calcular as estatísticas por `count`/agregação em vez de baixar as linhas; envolver `filteredLogs` (`:100`) e os contadores (`:118-120`) em `useMemo`.

**Checagem independente.** O cenario central esta ERRADO: o usuario nao consegue pedir 365 dias. BlockedAccessLogs.tsx:37-43 so oferece `<SelectItem value="7|14|30|90">` — o teto da tela e 90 dias; o 365 e apenas o `max` do safeParseInt em useBlockedAccessLogs.ts:80, inalcancavel pela interface. O resto procede: :81-86 faz select('*') por intervalo sem .limit(); a tela mostra `filteredLogs.slice(0, 50)` em BlockedAccessLogs.tsx:229; :100-112 filtra no corpo do componente sem useMemo. Dois ajustes de endereco: os contadores/Set estao em :116-118 (totalBlocks, uniqueIPs, uniqueCountries), nao 118-120. E o proprio texto de vazio da tela (:225) diz que a tabela so recebe registro com o bloqueio por IP ligado — ou seja, na pratica o volume tende a zero, o que derruba o 'trava a pagina'.


### 47. Métricas de espera recalculam agentes × sessões a cada render, sem useMemo

`src/hooks/useHoldMetrics.ts:58` · lente **performance** · **PARCIAL**
· gravidade original *importante*, ajustada pelo refutador para *nit*

**Efeito no negócio.** A tela de tempo em espera trava por instantes ao abrir e a cada troca de período de 7/30/90 dias.

**Problema.** `src/hooks/useHoldMetrics.ts:39-49` roda `agents.map(agent => { callSessions.filter(...); holdEvents.filter(...) })` direto no corpo do hook — custo O(agentes × sessões) a cada render, sem `useMemo`. `:70-83` repete o padrão com `for (let i = daysBack - 1; i >= 0; i--)` filtrando `holdEvents` por dia (O(dias × eventos), até 90 × 1000). As três consultas que alimentam isso (`:30-31` `hold_events.select('*')`, `:41-42` `call_sessions.select('*')`, `:52` `agents.select('*')`) não têm `.limit()`, com janela de até 90 dias. Como nada é memoizado, `agentMetrics`, `dailyMetrics` e `pieData` são arrays novos a cada render, e `src/pages/HoldMetrics.tsx:97` ainda refiltra inline (`agentMetrics.filter(a => a.holdCount > 0)`) antes de passar ao `<BarChart data=...>`, invalidando qualquer memo interno do recharts.

**Como falha.** Supervisor abre `/hold-metrics` em 90 dias com 20 agentes e 1000 sessões → ~20 mil iterações no primeiro render e de novo a cada troca de período ou re-render do pai, com os três gráficos recalculando por identidade nova de `data`.

**Correção.** Envolver as derivações em `useMemo`: `const agentMetrics = useMemo(() => agents?.map(...) ?? [], [agents, callSessions, holdEvents])` e o mesmo para `dailyMetrics`/`pieData`; indexar `callSessions`/`holdEvents` por `agent_name` num `Map` único em vez de um `filter` por agente; e passar ao `BarChart` um array memoizado em vez do `.filter` inline de `HoldMetrics.tsx:97`.

**Checagem independente.** A linha citada está errada: :39 é o `queryKey: ['callSessionsWithHold', dateRange]` da segunda query. O `agents?.map(...)` com os dois `filter` internos fica em :58-68, o laço diário em :71-82, e `pieData` em :96. As demais referências batem (hold_events :30, call_sessions :41, agents :52, HoldMetrics.tsx:97 com `agentMetrics.filter(a => a.holdCount > 0)` inline no `<BarChart data=...>`), e `grep -n useMemo` no hook não devolve nada — a ausência de memoização é real. Mas o custo alegado é inflado: 20 agentes × 1000 sessões ≈ 20 mil comparações de string, ordem de sub-milissegundo em JS; não existe evidência de 'travar por instantes' e nada foi medido. Defeito de higiene, não de performance percebida.


### 48. Métricas de fila: quatro consultas em série a cada 60 s

`src/hooks/useQueueMetrics.ts:145` · lente **performance** · **PARCIAL**
· gravidade original *importante*, ajustada pelo refutador para *nit*

**Efeito no negócio.** O painel de filas demora quatro vezes mais para atualizar do que precisaria — num painel de operação em tempo real, é a diferença entre ver a fila agora e ver a fila de um segundo atrás.

**Problema.** `src/hooks/useQueueMetrics.ts:145-153` encadeia quatro `await` independentes: `call_sessions.select('status')` (`:145`), `agents.select('status')` (`:146`), `call_sessions.select('duration_seconds, hold_time_seconds, status')` da última hora (`:148`) e `queue_metrics_settings` (`:152`). Nenhuma depende do resultado da anterior — só `limiarSegundos` (`:156`) é usado depois. `:238` agenda `setInterval(() => { if (isVisibleRef.current) fetchMetrics(); }, SAFETY_POLL_MS)` com `SAFETY_POLL_MS = 60_000` (`:25`). Mesmo padrão em `src/hooks/useIPWhitelist.ts:50-53` (quatro em série, incluindo `user_profiles.select('id, email, full_name')` sem limite) e `src/hooks/useSecurityDashboard.ts:53-55` (três em série).

**Como falha.** Supervisor deixa `/queue-dashboard` aberto no telão da operação → a cada 60 s a atualização leva ~4× a latência de rede em vez de ~1×; num RTT de 300 ms são 1,2 s de atraso por ciclo, e os cartões ficam com número velho nesse intervalo.

**Correção.** Em `useQueueMetrics.ts:145-153`, substituir pelos mesmos quatro por `const [ativos, agentes, recentes, settings] = await Promise.all([...])`. Aplicar o mesmo em `useIPWhitelist.ts:50-53` e `useSecurityDashboard.ts:53-55` — todos já checam os erros em bloco depois (ex.: `useIPWhitelist.ts:56`), então o `Promise.all` não muda a lógica de erro.

**Checagem independente.** Linhas exatas: os quatro `await` independentes estão em `:145` (`call_sessions.select('status')`), `:146` (`agents`), `:148` (`call_sessions` da última hora) e `:152-153` (`queue_metrics_settings`), com `limiarSegundos` só em `:156`; `SAFETY_POLL_MS = 60_000` em `:25` e o `setInterval` em `:238`. Os espelhos também conferem: `useIPWhitelist.ts:50-53` (quatro em série, `user_profiles.select('id, email, full_name')` sem limite, erros agregados em `:56`) e `useSecurityDashboard.ts:53-55`. Nada a refutar no mecanismo. Mas a gravidade: o efeito é ~3 RTT extras uma vez por minuto (≈1,2 s no cenário de 300 ms) num painel que já aceita 60 s de defasagem como rede de segurança — e o caminho principal é o realtime com debounce de 1 s (`:23-24`), não o poll. Isso é 'nit', não 'importante'.


### 49. Tela inicial (/) carrega o assistente de voz inteiro, usado só ao clicar no orbe

`src/pages/PhoneDialer.tsx:20` · lente **performance** · **CONFIRMADO**

**Efeito no negócio.** A tela de discagem, que é a mais usada do dia, fica um pouco mais lenta para abrir por causa de um recurso opcional de voz.

**Problema.** `src/pages/PhoneDialer.tsx:20` importa estaticamente `VoiceAssistantDialog` (631 linhas, o 2º maior componente do repo) e `:21` o `VoiceAssistantOrb`. O diálogo só aparece sob clique — `:392` passa `open={assistantOpen}` e o JSX interno é guardado por `{open && (` (`src/components/voice/VoiceAssistantDialog.tsx:290`), com os efeitos também protegidos por `if (!open) return` (`:180`, `:219`). Ele arrasta `FloatingParticles`, `VoiceOrb`, `SpectrumWaveform` (`:9-11`) e os hooks `useVoiceCommand`/`useVoicePreferences` (`:5-6`). `/` é a rota padrão de todos os papéis (`src/routes/protectedRoutes.tsx:111`). NÃO VERIFICADO: o tamanho em kB — `scripts/bundle-budget.json` mede `PhoneDialer.js` em 28 kB gzip mas não tem chunk nomeado para esse subconjunto, e não rodei build. O custo de runtime com o diálogo fechado é baixo (os efeitos saem cedo); o desperdício é de download/parse.

**Como falha.** Agente abre o sistema e cai em `/` para discar, sem nunca usar comando de voz → o chunk da rota inclui o diálogo de voz, as partículas e o espectro de áudio, aumentando o tempo até a primeira discagem possível.

**Correção.** `const VoiceAssistantDialog = lazy(() => import('@/components/voice/VoiceAssistantDialog').then(m => ({ default: m.VoiceAssistantDialog })));` e envolver `:392` em `{assistantOpen && <Suspense fallback={null}><VoiceAssistantDialog ... /></Suspense>}` — o mesmo padrão que `src/components/layout/AppLayout.tsx:25-27` já usa para o `SipProvider`.

**Checagem independente.** PhoneDialer.tsx:20 importa `VoiceAssistantDialog` estaticamente e :21 o `VoiceAssistantOrb`; `wc -l` do dialogo = 631 linhas; o JSX interno e guardado por `{open && (` na VoiceAssistantDialog.tsx:290 e os efeitos por `if (!open) return` nas :180 e :219; os pesados `FloatingParticles`/`VoiceOrb`/`SpectrumWaveform` entram nas :9-11 e os hooks de voz nas :5-6. `/` e rota de todos os papeis em protectedRoutes.tsx:111. O padrao de lazy citado existe mesmo em AppLayout.tsx:25-27 (`const SipProvider = lazy(() => import('@/contexts/SipContext')...)`). O proprio achado ja marca o kB como NAO VERIFICADO, e nit e a gravidade certa.


### 50. CallContext entrega objeto novo a cada render e o relógio de 1 s mora dentro do provider global

`src/contexts/CallContext.tsx:13` · lente **performance** · **CONFIRMADO**

**Efeito no negócio.** Durante chamadas longas o app gasta CPU continuamente redesenhando telas por causa do cronômetro, o que esquenta o notebook do agente e pode atrapalhar o áudio em máquinas fracas.

**Problema.** `src/contexts/CallContext.tsx:13-14` passa direto ao `Provider` o retorno de `useMultiChannelCall`, que em `src/hooks/useMultiChannelCall.ts:439-448` é um literal de objeto com 30 campos, sem `useMemo`. O provider envolve o app inteiro (`src/App.tsx:61`). Durante uma chamada, `src/hooks/useCallTimers.ts:17-23` dispara `setActiveCalls` a cada 1000 ms (e `useMultiChannelCall.ts:401` faz o mesmo para a conferência), então o provider re-renderiza 1×/s e todos os consumidores de `useCallContext` (7 arquivos) re-renderizam junto. Memoizar o objeto sozinho não resolveria — o estado muda de fato a cada tique; a causa é o contador de duração viver no estado do provider global em vez de num componente folha.

**Como falha.** Agente em chamada de 10 minutos com o softphone aberto → 600 re-renders dos consumidores do contexto (incluindo `PhoneDialer` e `ActiveCallBar`) só para atualizar o mostrador de segundos.

**Correção.** Tirar o tique do estado compartilhado: guardar só `startedAt` em `activeCalls` e calcular a duração num componente folha (`<CallDuration startedAt={...} />`) com seu próprio `setInterval`, ou manter o contador num `useRef` + `useSyncExternalStore` por chamada. O `useMemo` no valor do contexto só ajuda depois disso.

**Checagem independente.** CallContext.tsx:13-14 passa direto `const value = useMultiChannelCall(preDialCheck)` ao Provider, sem useMemo; useMultiChannelCall.ts:439-448 retorna literal de objeto grande sem memo. O provider envolve o app: App.tsx:61 `<CallProvider>` acima de `<Routes>` (:67). useCallTimers.ts:17-23 dispara setActiveCalls a cada 1000 ms e useMultiChannelCall.ts:401 faz o mesmo para a conferencia (`conferenceDurationRef.current = window.setInterval(... setConference ..., 1000)`). Consumidores reais de useCallContext (fora de teste): CallPark.tsx:47, PhoneDialer.tsx:50, SipContext.tsx:23, usePredictiveDialer.ts:200, ActiveCallBar.tsx:58, UnifiedSoftphone.tsx:70 — 6 arquivos mais o proprio contexto (o achado disse 7, bate se contar CallContext.tsx). O diagnostico de que memoizar sozinho nao resolve esta certo: o estado muda de fato a cada tique.


### 51. Grant de reautenticação é aceito sem assinatura quando o campo diz "unsigned"

`src/contexts/ReauthContext.tsx:158` · lente **seguranca-front** · **PARCIAL**
· gravidade original *importante*, ajustada pelo refutador para *nit*

**Efeito no negócio.** A senha que o sistema pede de novo antes de mexer em 2FA, passkey ou sessões pode ser pulada. Quem conseguir 2 minutos na máquina de um admin desliga a verificação em duas etapas da conta sem saber a senha dele.

**Problema.** `readGrant` só confere o HMAC quando a assinatura é diferente da constante literal `UNSIGNED` (`const UNSIGNED = "unsigned"` na linha 32): `if (parsed.signature !== UNSIGNED) { ...verifica... }` na linha 158 e `return parsed` na 169. Qualquer objeto gravado em `sessionStorage` sob `reauth_grant:<userId>` com `signature: "unsigned"` e `expiresAt` no futuro passa direto. Pior: mesmo com a verificação, o material da chave é `${userId}:${nonce}` (linha 134/160) e o `nonce` é guardado ao lado do grant em `reauth_nonce:<userId>`, então o HMAC também é reproduzível por quem tem acesso ao storage. O comentário das linhas 74-78 diz que a assinatura existe justamente para "detectar edição manual do grant" — é exatamente isso que o atalho `unsigned` desfaz.

**Como falha.** Estação de trabalho destravada por 2 minutos (ou um XSS futuro). O atacante abre o console e roda `sessionStorage.setItem('reauth_grant:<id-do-usuario>', JSON.stringify({userId:'<id>',action:null,verifiedAt:Date.now(),expiresAt:Date.now()+300000,nonce:'0',signature:'unsigned'}))`, recarrega e entra em /two-factor-auth. `needsReauth` devolve false, o diálogo de senha não aparece e `handleDisableFactor` (src/pages/TwoFactorAuth.tsx:104-105) desativa o segundo fator; em /passkeys, `handleRemove` (src/components/auth/PasskeyManager.tsx:75-78) apaga as passkeys. Mesma coisa para revogar sessões (src/pages/SessionManagement.tsx:71,78).

**Correção.** Remover o atalho: tratar `UNSIGNED` como grant inválido em vez de válido.
```ts
// ReauthContext.tsx:158
if (parsed.signature === UNSIGNED) { storage.removeItem(`${GRANT_PREFIX}:${userId}`); return null; }
const expected = await signPayload(/* ...igual... */);
if (expected !== parsed.signature) { /* descarta */ }
```
E, para as ações que não passam por `signInWithPassword`/MFA do Supabase, a confirmação precisa ser exigida no servidor (AAL2 na edge), porque o grant no storage nunca será prova de nada.

**Checagem independente.** O código é como descrito: `const UNSIGNED = "unsigned"` em `:32`, `if (parsed.signature !== UNSIGNED)` em `:158`, `return parsed` em `:169`, e o grant lido alimenta `setLastVerified` (`:202-205`) → `needsReauth` (`:211-216`) → `requestReauth` (`:221`), então um grant forjado com `expiresAt` futuro realmente pula o diálogo de senha de `withReauth` em `TwoFactorAuth.tsx:104-105` e `PasskeyManager.tsx:75-78`. Duas correções importantes. (1) `UNSIGNED` não é atalho: é o fallback de `signPayload` quando `crypto.subtle` não existe ou lança (`:82-84` e `:96-97`) — tratá-lo como inválido é fail-closed e aceitável, mas a premissa de 'atalho gratuito' está errada. (2) A gravidade não se sustenta no cenário apresentado: o próprio achado admite que o material da chave é `${userId}:${nonce}` com o nonce guardado ao lado do grant, então quem tem console no storage reproduz o HMAC válido em três linhas — a correção proposta não fecha o cenário, e esse mesmo atacante já tem o token da sessão para chamar a API direto. O defeito real é a ausência de confirmação no servidor, que o achado cita só no fim. As linhas de material de chave são 131 (writeGrant) e 161 (readGrant), não 134/160.


### 52. Link com `?auto=1` disca sozinho, sem clique, e não há tela que gere esse link

`src/pages/PhoneDialer.tsx:201` · lente **seguranca-front** · **PARCIAL**
· gravidade original *importante*, ajustada pelo refutador para *nit*

**Efeito no negócio.** Um link clicado faz o telefone do agente ligar sozinho para o número que o atacante escolheu — conta de telefonia e áudio do ambiente do agente vazando, com a ligação registrada no nome dele.

**Problema.** O efeito das linhas 194-204 lê `number` da query e, se `auto` for `1`, chama `startCall(number, nome)` sem nenhum gesto do usuário. `grep` por produtores desse link em todo o `src/` não devolve nada (só o comentário da linha 192), então nenhuma tela do próprio sistema usa o parâmetro — a única forma de acioná-lo é alguém montar a URL. A rota `/` é liberada para `viewer, agent, supervisor, admin` (src/routes/protectedRoutes.tsx:111). O `preDialCheck` (linha 161) barra DNC e fora de horário, mas não barra um número arbitrário dentro da janela permitida. O mesmo padrão de entrada externa no hook de deep link é explicitamente o oposto: "a ligacao NAO disca sozinha — quem clica no Hello aperta o botao" (src/hooks/useDeepLinkTelefone.ts:11-12).

**Como falha.** O atacante manda ao agente, por WhatsApp ou e-mail, um link `https://<app>/?number=<numero-premium>&auto=1`. O agente, já logado, clica. A sessão SIP abre e disca para o número do atacante sem confirmação, com o microfone do agente aberto; o registro fica no histórico como chamada feita por ele. Repetindo o link (ou com vários agentes) vira custo de tarifação.

**Correção.** Tirar o auto-discar do parâmetro de URL: manter o preenchimento (`setInput`) e exigir o clique.
```ts
// PhoneDialer.tsx:201 — remover a linha
// if (searchParams.get('auto') === '1') void startCall(number, nome);
```
Se alguma tela precisar discar direto no futuro, passar por `navigate('/', { state: { number, auto: true } })`, que não é forjável por link externo.

**Checagem independente.** A premissa central esta ERRADA. O repo tem sim produtor desse link: src/lib/dialerLink.ts:15 `if (options.autoDial) params.set('auto', '1')`, chamado por src/pages/Contacts.tsx:183 `navigate(dialerUrl(contact.phone, contact.name, { autoDial: true }))` e por src/components/callbacks/ScheduledCallbacksList.tsx:108 (mesma forma) — o auto-discar e feature usada por dois botoes ('Ligar' no contato e 'Ligar agora' no retorno), com testes que o cobrem (Contacts.ligar.test.tsx:85, ScheduledCallbacksList.ligarAgora.test.tsx:72, PhoneDialer.discagemExterna.test.tsx:86). A correcao proposta (apagar a linha 201) quebraria as duas telas. O codigo citado existe: PhoneDialer.tsx:194-204, com `if (searchParams.get('auto') === '1') void startCall(number, nome)` na :201, e a rota `/` liberada a viewer/agent/supervisor/admin em protectedRoutes.tsx:111. Sobra so o risco residual de um link externo forjado — e o proprio efeito limpa a query logo depois (:203) e passa por preDialCheck (:161).


### 53. `meeting_url` vinda do banco é aberta sem validar o protocolo

`src/pages/VideoConference.tsx:33` · lente **seguranca-front** · **CONFIRMADO**

**Efeito no negócio.** O botão de entrar na reunião pode levar para um site falso se alguém adulterar o link da sala no banco.

**Problema.** `window.open(conf.meeting_url, '_blank', 'noopener,noreferrer')` na linha 33 usa o valor de `video_conferences.meeting_url` sem checar o esquema. O próprio arquivo já grava uma URL derivada e confiável na linha 41 (`https://meet.jit.si/...`), mas a coluna é gravável pelo cliente (linha 43-50, update direto na tabela), então o valor aberto não é necessariamente o que esta tela escreveu. O repo já tem o validador pronto: `isValidHttpUrl` em src/lib/security-alerts-webhook.ts:117.

**Como falha.** Um usuário com permissão de escrita em `video_conferences` (ou um import/integração futura) troca `meeting_url` por `http://site-de-phishing/meet-jitsi`. O colega clica em "Entrar" na reunião que estava na agenda dele e cai numa página que imita o Jitsi pedindo login. O `noopener` evita o controle da aba de origem, mas não evita o destino.

**Correção.** Validar antes de abrir, nas duas chamadas (linhas 33 e 56):
```ts
if (!/^https:\/\//.test(conf.meeting_url)) { toast.error('Link de reunião inválido'); return; }
window.open(conf.meeting_url, '_blank', 'noopener,noreferrer');
```

**Checagem independente.** `window.open(conf.meeting_url, '_blank', 'noopener,noreferrer')` está mesmo em `:33`, sem checagem de esquema; a URL derivada e confiável é montada em `:41` e gravada pelo update do cliente em `:43-50`; o segundo `window.open(meetingUrl, ...)` em `:56` usa o valor local e é seguro. Gravidade nit está correta — e vale registrar que quem pode gravar `video_conferences` depende da RLS, que é NÃO VERIFICADO nesta sessão (sem MCP de SQL para `cfmlmcdyjuotqobjapng`). Única imprecisão: `isValidHttpUrl` está em `src/lib/security-alerts-webhook.ts:118`, não :117.


### 54. Contêiner aninhado come 112 px de largura no celular; seletor de 260 px não cabe

`tailwind.config.ts:11` · lente **ux-responsivo-seo** · **NÃO VERIFICADO**

**Efeito no negócio.** Em celular, quase um terço da largura da tela é margem vazia, e em telas como o Discador Preditivo os controles transbordam para o lado — o usuário precisa arrastar a página de lado para usar o filtro.

**Problema.** `container: { center: true, padding: "2rem" }` (linhas 9-11) aplica 32 px de cada lado em **todos** os breakpoints, sem override por tela. O `AppLayout` já envolve o conteúdo em `<div className="container max-w-7xl py-6">` (`src/components/layout/AppLayout.tsx`), e 35 arquivos de página abrem **outro** `container` dentro dele (`rg -c 'className="container' src/pages | wc -l` = 35), p.ex. `src/pages/PredictiveDialer.tsx:57` (`container mx-auto p-6 space-y-6`). Em 360 px: 360 − 64 (container externo) − 48 (`p-6` interno, que vence o padding do container por estar na layer de utilities) = 248 px úteis. Dentro desse espaço, `PredictiveDialer.tsx:71` coloca `<SelectTrigger className="w-[260px]">` e, ao lado dele, no mesmo `flex gap-2 items-center` sem `flex-wrap` (linha 69), o botão "Aplicar pacing agora". `SelectTrigger` tem `[&>span]:line-clamp-1` mas não `min-w-0` (`src/components/ui/select.tsx:20`).

**Como falha.** Supervisor abre "Discador Preditivo" no celular: o seletor de campanha (260 px) é mais largo que a área de conteúdo (248 px) e o botão "Aplicar pacing agora" ao lado empurra a linha para fora, gerando rolagem lateral na página inteira.

**Correção.** Em `tailwind.config.ts:11`, trocar `padding: "2rem"` por `padding: { DEFAULT: "1rem", sm: "1.5rem", lg: "2rem" }`. Em `src/pages/PredictiveDialer.tsx:69`, acrescentar `flex-wrap` ao div e, na linha 71, trocar `w-[260px]` por `w-full sm:w-[260px]`.


### 55. Página 404 em inglês e com link que recarrega o app inteiro

`src/pages/NotFound.tsx:21` · lente **ux-responsivo-seo** · **NÃO VERIFICADO**

**Efeito no negócio.** Numa tela de erro — justo onde o usuário já está perdido — o texto aparece em inglês, e o único botão recarrega o sistema inteiro, podendo derrubar uma ligação em curso.

**Problema.** Num app todo em pt-BR (`index.html:2` tem `lang="pt-BR"`), a tela 404 mostra `Oops! Page not found` (linha 21) e `Return to Home` (linha 23). O link é `<a href="/">` (linha 22), não `<Link to="/">` do react-router — ou seja, navegação com recarga completa: baixa o bundle de novo, refaz o `AuthProvider` e perde o estado em memória (inclusive a chamada ativa do `CallProvider`, montado em `src/App.tsx`). O título da aba, esse sim, está certo (`usePageTitle('Página Não Encontrada')`, linha 7).

**Como falha.** Usuário logado clica num link antigo e cai no 404: vê duas frases em inglês no meio de um sistema em português; clica em "Return to Home" e o app recarrega do zero, derrubando a chamada que estava em andamento.

**Correção.** Linhas 21-23: `<p ...>Essa página não existe.</p>` e trocar o `<a href="/">Return to Home</a>` por `<Link to="/">Voltar ao início</Link>` (o `Link` já não é importado nesse arquivo — adicionar em `import { useLocation, Link } from "react-router-dom"`, linha 1).


### 56. index.html sem <link rel="icon"> e sem apple-touch-icon

`index.html:28` · lente **ux-responsivo-seo** · **NÃO VERIFICADO**

**Efeito no negócio.** Instalado no celular, o app fica com ícone borrado ou genérico na tela de início — parece atalho improvisado, não sistema da empresa.

**Problema.** O `<head>` declara `theme-color` e um `manifest` embutido em base64 (linha 28) mas nenhum `<link rel="icon">` nem `<link rel="apple-touch-icon">` — verificado lendo o arquivo inteiro (`cat index.html`, 40 linhas). O arquivo existe (`public/favicon.ico`) e os navegadores desktop caem no `/favicon.ico` por convenção, mas o iOS não: sem `apple-touch-icon` ele usa uma captura da tela ao adicionar à tela de início. O manifest também aponta um único ícone de 64 px (`public/manifest.json:8-12`), sem `purpose: "maskable"` nem tamanho de 192/512 px, que é o que o Android pede para instalar.

**Como falha.** Usuário adiciona o sistema à tela de início do iPhone: o atalho fica com uma miniatura borrada da página em vez do ícone do produto. No Android, a instalação usa um ícone de 64 px esticado.

**Correção.** No `<head>` do `index.html`, acrescentar `<link rel="icon" href="/favicon.ico" sizes="any" />` e `<link rel="apple-touch-icon" href="/apple-touch-icon.png" />`, e publicar em `public/` um PNG de 180 px (apple-touch) mais 192 px e 512 px com `"purpose": "maskable any"` no `public/manifest.json`.


## O que foi lido, por lente

### bugs-estado

Seis defeitos de estado/efeito confirmados lendo o código, cinco deles críticos. Três páginas quebram sempre que abrem (/alerts, /dialer, callbacks na home e em /callbacks) pela mesma causa: hook com canal Supabase realtime de nome fixo instanciado por dois componentes montados ao mesmo tempo — provei com a própria lib instalada que `supabase.channel(topico)` reaproveita o canal e que o segundo `.on('postgres_changes')` lança exceção. Além disso, chamada SIP de saída atendida nunca vira 'ativa' (sem linha em `call_sessions` e sem cronômetro), comando de voz é reexecutado a cada segundo durante chamada ativa, e o alerta de tempo em espera praticamente nunca dispara. Nenhum desses casos é coberto pelos testes: os testes existentes mockam os hooks inteiros.

Li ~42 arquivos de `src/` por inteiro ou nos trechos relevantes: hooks (useSessionManager, useVoicePreferences, useVoiceCommand, useMultiChannelCall, useCallTimers, useSipCall, useAgentStatus, usePredictiveDialer, useSecurityNotifications, useHoldReminder, useSupervisorPanel, useCallSearch, useGamification, useNetworkMonitor, useAlerts, useScheduledCallbacks, useNotifications, useTrackers, useCallPlaylists, useDealForecast, useScorecards), componentes (VoiceAssistantDialog, UnifiedSoftphone, UnifiedNotificationDropdown, ScheduledCallbacksList, ScheduleCallbackDialog, PredictiveDialerPanel, CreateCampaignDialog, ChatConversation, QueueAudioLibrary, AppLayout), páginas (PhoneDialer, Login, Alerts, Callbacks, Index, CallLibrary, Scorecards, NotificationCenter) e contextos (CallContext, SipContext), mais `main.tsx`, `App.tsx`, `routes/protectedRoutes.tsx` e `integrations/supabase/client.ts`. Varreduras com rg em `src/hooks` (195 entradas), `src/components`, `src/pages`, `src/contexts`: contagem de `useEffect`/`useLayoutEffect` por arquivo, todos os 35 arquivos com `.channel(`, todos os arquivos com `setInterval`/`setTimeout`, balanço `addEventListener` x `removeEventListener`, `key={index}` (99 ocorrências, todas conferidas por amostragem — as que vi são skeletons e badges estáticos, sem bug), e `setLoading(true)` sem `finally` (11 arquivos, 5 lidos). Também li a implementação de `@supabase/realtime-js` e `@supabase/phoenix` em `node_modules` e rodei um script em `/tmp/claude-0/s/587619370042/scratchpad/proof.mjs` que reproduz o reaproveitamento de canal e a exceção. Ficou de fora por tempo: a maior parte dos ~1160 arquivos restantes de `src/` (em especial `src/components/ui`, gráficos/dashboards, e o corpo de render da maioria das páginas), `tests/e2e/` e — por instrução explícita — `supabase/` por completo. Não editei, não comitei e não rodei nada que mexa na árvore de trabalho.

### estados-vazios

O repo já corrigiu os casos que o `ESTADO_ATUAL.md` §3 R3/R4 aponta: o botão \"Criar Dados\" está atrás de `import.meta.env.DEV` (`src/hooks/useAgentRanking.ts:304` + `src/pages/AgentRanking.tsx:48-53`), o \"Criar Testes\" exige DEV **e** papel (`src/components/alerts/CallAlertsList.tsx:62`), e `QueueTrendChart`, `SystemIntegrityDashboard` e `HoldTrendChart` hoje leem dado real com estado vazio honesto e ramo de erro. Também não achei nada nos eixos clássicos: zero `TODO/FIXME/WIP` em `src/`, zero `onClick={() => {}}`/`onClick={undefined}`, todos os 15 `<form>` com `onSubmit`, e todo `<Button>` sem handler que verifiquei estava dentro de `DialogTrigger asChild`/`PopoverTrigger` (checados um a um em BattleCards, Deals, VideoConference, Scheduling×2, CallFlowDesigner, Skills, Cadences, AuditLogs, SecurityAuditDashboard). `src/data/mockData.ts` (300 linhas de dado falso) não tem nenhum consumidor — é código morto, não painel decorativo. O `Math.random()` que resta é partícula visual, id de requisição ou jitter de retry.\n\nO que sobrou é **um único defeito sistêmico, repetido em 8 telas**: falha de leitura é renderizada como fato — ou como o número 0, ou como \"não há nada aqui\". A causa raiz é sempre a mesma: o consumidor desestrutura só `{ data, isLoading }` e cai no ramo de vazio quando `data` fica `undefined`, ou o hook captura o erro em `catch` e devolve array vazio sem expor campo `error`. Medi 29 hooks em `src/hooks/` com `catch` e retorno sem `error`; abri e confirmei o impacto em 3 deles (`useChurnRisk`, `useBlockedAccessLogs`, `useHoldMetrics`).\n\nOs dois piores são de decisão de negócio direta: `/financial-impact` afirma \"Receita R$ 0,00, Lucro R$ 0,00, ROI 0%\" e `/blocked-access-logs` afirma \"Total de Bloqueios: 0 nos últimos 7 dias\" — ambos sem nenhum aviso de erro na tela. Vale notar que o repo **já tem o padrão certo escrito**: `src/pages/QueueMetricsDashboard.tsx:54-61` diz literalmente \"nenhuma leitura bem-sucedida até agora — por isso nenhum número é exibido aqui, nem zero\", e `src/pages/AgentRanking.tsx:76-80` usa o hint \"Ranking vazio não significa 'nenhum agente produziu nada'\". A correção é propagar esse padrão, não inventá-lo.

**Varredura automática** sobre os 1207 arquivos de `src/` (com `coverage/` e `covout/` excluídos; `supabase/` ignorado por completo, conforme instruído): `TODO|FIXME|WIP` (0 ocorrências fora de testes), `Math.random()` (39 ocorrências, todas classificadas), `mock|Mock|MOCK` (11), `onClick={() => {}}`/`onClick={undefined}` (0), `<Button>` sem handler via regex multiline PCRE2 (40 candidatos), `<form` (15, todos com `onSubmit`), arrays literais com nome de dado (13), páginas que desestruturam `error` de hook (9), componentes com hook de dados e zero menção a `error` (60), e um laço sobre os 94 arquivos de `src/hooks/` cruzando `catch` com ausência de `error` no retorno (29 positivos).\n\n**Arquivos lidos de fato — 36**, inteiros ou em trechos citados: 13 páginas (`FinancialImpact` 152 linhas inteiras, `BlockedAccessLogs` :50-120, `HoldMetrics` :30-70, `AgentRanking` :1-80, `ExternalRecordingsImport` 117 inteiras, `Cadences` :300-330, `AuditLogs` :268-280, `admin/SecurityAuditDashboard` :300-310, `BattleCards`/`Deals`/`VideoConference`/`Scheduling`/`CallFlowDesigner`/`Skills` em trechos de contexto, `Index` :150-170), 11 componentes (`QueueStatus` e `QueueTrendChart` e `HoldTrendChart` e `ChurnSignalsPanel` e `RecommendationInsightsCard` inteiros; `CallVolumeChart` :1-60, `AgentsList` :90-129, `SystemIntegrityDashboard` :1-120, `VoipRecommendationsPanel` :100-200 e :240-300, `AgentFinancialLeaderboard`, `RecommendationHistoryDrawer` :93) e 8 hooks (`useChurnRisk` e `useVoipRecommendationInsights` inteiros, `useDashboardData` :68-134, `useHoldMetrics` :70-105, `useAgentRanking` :250-360, `useBlockedAccessLogs`, `useFinancialImpact`, `useAgentFinancialLeaderboard` nos pontos de erro). Mais 7 páginas conferidas só no plumbing de erro (`Colaboradores`, `ConcurrencyConflicts`, `admin/ClientErrors`, `CallLibrary`, `SlaViolations`, `ExecutiveDashboard`, `QueueMetricsDashboard`) — todas tratam erro corretamente.\n\n**Ficou de fora por tempo:** (1) dos 29 hooks com `catch` sem `error` no retorno, abri o consumidor de apenas 3 — os outros 26 (`useAccounts`, `useRenewals`, `useCoaching`, `useSurveys`, `useNotifications`, `usePermissions`, `useRecordings`, `useSupervisorPanel`, `useLDAPSync`, `useRateLimitData`, `useScheduledCallbacks`, `useContactInsights`, `useKeyMoments`, `useAccountJourney`, `useCulturalHints`, `useLiveTranslation`, `useSessionManager`, `useAlertHistory`, `useGoalViolations`, `useAlerts`, `useMultiChannelCall`, `usePredictiveDialer`, `useWhatsappRewrite`, `useAudioOutputDevices`, `useHoldReminder`, `useCallAnalytics`) são candidatos ao mesmo defeito mas estão **NÃO VERIFICADOS** — não afirmo que falham, só que a estrutura é a mesma; (2) não abri as 89 páginas restantes de `src/pages/` (li 20 de 102 entradas) nem os subdiretórios `src/pages/admin/`, `call-analytics/`, `marketing/` além dos 3 arquivos citados; (3) não avaliei `src/components/ui/**` (primitivas shadcn) nem o eixo \"cria mas não edita/exclui\" de forma sistemática — só verifiquei que os botões de editar/excluir existem e têm handler nas telas que abri (`Cadences`, `Trackers`, `SuccessPlans`, `Voicemail`, `CallFlowDesigner`); (4) nada foi executado: não rodei `type-check`, `eslint` nem `vitest`, porque nenhum achado depende de saída de build — todos citam `arquivo:linha` lido. O ponto do payload do heatmap (achado 9) depende de código em `supabase/`, que está fora do escopo: marquei explicitamente como não verificado na descrição.

### acessibilidade

O repo já passou por uma rodada séria de acessibilidade — existe `src/lib/a11y-clickable.ts` com helper testado, `:focus-visible` global em `src/index.css:342`, skip link funcionando (`AppLayout.tsx:51` + `main#main-content` na 103), `role=\"navigation\"` na sidebar, 311 `aria-label`, zero `<Button size=\"icon\">` sem rótulo, zero `<DialogContent>` sem `<DialogTitle>`, zero tabela sem `<TableHead>`, zero `tabIndex` positivo, e `VoiceAssistantDialog.tsx` com trap de foco exemplar. O que ficou são buracos sistemáticos que a passada anterior não alcançou, todos verificáveis por leitura: (1) com a sidebar recolhida, **todo** link de navegação perde o nome acessível, porque o texto está dentro de `{!collapsed && ...}` e nenhum `tooltip` foi passado ao `SidebarMenuButton`; (2) 42 `<Switch>` e 87 pares `<Label>`→`<Input>` sem nenhuma associação, porque o padrão manual `<div><Label>X</Label><Input/></div>` não usa `htmlFor`/`id` — inclui os campos de ativação de 2FA e os 7 toggles da tela de Configurações; (3) o gate de ESLint que declara \"a contagem em src zerou\" é falso-verde: as regras `jsx-a11y` não têm `labelComponents`/`controlComponents` configurados, então não enxergam `<Label>`/`<Input>`/`<Switch>`, e `npx eslint src/pages/Settings.tsx` devolve 0 erros sobre 7 switches sem nome; (4) contraste reprovando nos dois temas por motivos diferentes — `text-muted-foreground` a 3.93:1 no escuro (que é o padrão, 1695 usos) e `text-warning`/`text-success`/`text-primary` entre 1.56:1 e 2.01:1 no claro, justamente nos textos de alerta; (5) 16 `<Card>`/`<TableRow>` clicáveis sem teclado, dos quais 4 são becos sem saída (filtro da caixa postal, abrir fluxo de chamada para editar, editar artigo da base, aplicar preset de QR). A correção dos itens 1, 2, 6, 8 e 11 é mecânica e usa padrões que já existem no próprio repo; os itens 5 e 6 são mudança de token de cor em `src/index.css` (o do tema claro mexe na identidade visual e vale confirmar com o dono); o item 4 é o que impede a dívida de voltar a crescer silenciosamente.

Varredura por grep/ripgrep sobre **todo** o `src/` (763 arquivos `.tsx` + `.ts`), excluindo `**/__tests__/**`, `coverage/` e `covout/`; `supabase/` foi ignorado por completo conforme instruído. Nenhuma escrita, nenhum comando que toque a árvore (só `rg`, `sed -n`, `awk`, `cat`, `npx eslint`, `node` sobre scripts em `/tmp/claude-0/s/587619370042/scratchpad/`).

**Lidos de fato (32 arquivos, trecho ou íntegra):** src/components/ui/card.tsx, label.tsx, switch.tsx, sidebar.tsx, calendar.tsx; src/components/layout/AppSidebar.tsx, NeonPageHeader.tsx; src/components/security-alerts/VirtualTimeline.tsx; src/components/gamification/AchievementCelebration.tsx; src/components/voice/VoiceAssistantDialog.tsx; src/components/contacts/ContactCard.tsx; src/components/admin/extensions/ExtensionsTable.tsx; src/components/contacts/CreateContactDialog.tsx; src/components/dialer/PredictiveDialerPanel.tsx; src/components/conversation-intelligence/KeyMomentsTimeline.tsx; src/components/dashboard/AgentsList.tsx; src/components/calls/softphone/HeaderDropdowns.tsx; src/pages/SecurityDashboard.tsx, Voicemail.tsx, Cadences.tsx, Knowledge.tsx, CallLibrary.tsx, CallFlowDesigner.tsx, QRProvisioning.tsx, Settings.tsx, HoldAlertSettings.tsx, two-factor/SmsCard.tsx, two-factor/TotpCard.tsx; src/contexts/ThemeContext.tsx; src/lib/a11y-clickable.ts; src/index.css; tailwind.config.ts; eslint.config.js.

**Comandos cuja saída sustenta os números:** `rg --pcre2 --multiline` para os 87 pares Label→Input e os 16 Card/TableRow com `onClick` sem `role`; `awk BEGIN{RS="<"}` por arquivo para os 42 `<Switch>` e os 95 `<SelectTrigger>` sem rótulo; `rg -o '\btext-X\b' | wc -l` para os contadores de classe (muted-foreground 1695, primary 426, destructive 398, warning 245, success 236, info 38; animate-pulse 64, animate-spin 169, animate-bounce 4, animate-ping 5); `rg -c 'repeat: Infinity'` = 24; `npx eslint src/pages/{Settings,Cadences,Voicemail,SecurityDashboard}.tsx` = saída vazia; `node` sobre `node_modules/eslint-plugin-jsx-a11y/.../label-has-associated-control.js` para o schema das opções; dois scripts próprios de contraste WCAG (HSL→sRGB→luminância relativa, com blend alfa para os fundos `bg-*/5` e `bg-*/10`).

**Também verificado e sem achado** (reportado aqui para não parecer lacuna): 0 `<Button size="icon">` sem `aria-label`/`title` fora de `src/components/ui/sidebar.tsx` (que usa `<span className="sr-only">Toggle Sidebar</span>`, linha 241); 0 `<Button>` contendo só um ícone sem rótulo; apenas 2 `<img>` no repo, ambos com `alt` (TotpCard.tsx:45, ProfileSettings.tsx:57) e o QR tem o segredo em texto ao lado (linha 51); 0 `<DialogContent>` sem `<DialogTitle>` no mesmo arquivo; 0 arquivo com `<TableBody>` sem `<TableHead>`; 0 `tabIndex` positivo; 0 `aria-hidden` em `<button>`/`<a>`/`<Link>`; `aria-selected` só em `src/components/ui/calendar.tsx` (primitivo); os `rounded-full bg-success|warning|destructive` que pareciam indicador só-por-cor têm texto ao lado em todos os 16 casos inspecionados (AgentsList.tsx:71 tem até `aria-label={status.label}`); `outline-none` fora de `src/index.css:343` aparece só em primitivos shadcn que já têm `focus:bg-accent`/`focus-visible:ring`.

**Fora do escopo por tempo:** (a) nenhuma verificação em runtime — não rodei axe-core, nem leitor de tela, nem navegador, então ordem de foco real e comportamento de `aria-live` não foram observados, só lidos; (b) ordem de heading entre arquivos: `CardTitle` renderiza `<h3>` (card.tsx:66) e `NeonPageHeader` renderiza `<h1>` (linha 18), o que produz salto h1→h3 em praticamente toda página — não reportei como achado por ser comportamento do primitivo shadcn e de impacto baixo, mas não medi página a página; (c) `tests/e2e/` não foi lido; (d) `src/pages/marketing/**` e `src/components/chat-widget/**` entraram só nas varreduras automáticas, sem leitura dirigida; (e) não auditei contraste de estados `hover`/`disabled` nem dos 3 blocos de "skin" (`.skin-midnight` etc., src/index.css:185+), que redefinem `--primary` e podem ter o mesmo problema do tema claro; (f) não conferi foco dentro de diálogos aninhados (Dialog sobre Dialog).

### performance

O roteamento está certo: 97 de 98 rotas protegidas e as 12 públicas usam `React.lazy` (a única exceção, `CallHistoryAlias`, é um `<Navigate>` de 10 linhas), e `vite.config.ts` separa 8 grupos de vendor. Os problemas de performance estão todos DENTRO dos chunks de rota e nos hooks: (1) `/dashboard` importa recharts estaticamente e paga 116,9 kB gzip medidos mesmo com o widget de gráficos desligado; (2) `useAlerts`, montado em TODA tela autenticada pelo sino de notificações do `AppLayout`, relê `call_alerts` e `contact_alerts` inteiras — sem filtro de data e sem `limit` — a cada 30 s; (3) `SupervisorPanel` é renderizado sem filtro de papel no dashboard, deixando viewer e agent rodando polls de supervisão de 20 s/30 s; (4) cinco hooks encadeiam consultas independentes em série em vez de `Promise.all` (o pior é o dashboard executivo, com 5 awaits + duas tabelas sem filtro, repetidos a cada 60 s); (5) jspdf, o maior chunk do projeto com 136 kB gzip, entra por import estático em duas rotas que raramente exportam PDF. Fora da lente, nada relevante: só 2 `<img>` no repo inteiro, nenhum `lodash`, nenhum barrel de `components/ui`, imports de `date-fns`/`lucide-react`/`recharts` todos nomeados (tree-shakeable), e `Contacts`/`Recordings`/`Inbox`/`AppSidebar` estão corretamente paginados e memoizados.

LIDOS (arquivo inteiro ou o trecho citado): 3 arquivos de rota (`protectedRoutes.tsx` 221 linhas, `publicRoutes.tsx` 33, `CallHistoryAlias.tsx` 10), `src/App.tsx` (132 linhas, inteiro), `vite.config.ts` (inteiro), `scripts/bundle-budget.json` (inteiro), `package.json` (inteiro), os 6 contextos de `src/contexts/` (ThemeContext e CallContext e AuthContext inteiros; Reauth/SessionExpiry/Sip por grep de `value=`/`useMemo`), `AppLayout.tsx` (119 linhas, inteiro), `GlobalServices.tsx` (inteiro), `AppSidebar.tsx` (por grep de memo/filter/import), `PageTransition.tsx`, `NavigationProgress.tsx`, `src/pages/Index.tsx` (trechos 1-45 e 60-175), `PhoneDialer.tsx` (1-45 + grep), `VoiceAssistantDialog.tsx` (1-40 + grep de guardas de `open`), `VirtualList.tsx`, e ~22 hooks (useExecutiveDashboard, useHoldMetrics, useBlockedAccessLogs, useAlerts, useAlertHistory, useQueueMetrics, useSupervisorPanel, useSecurityDashboard, useIPWhitelist, useActiveCallsRealtime, useHoldSoundAlert, useCallTimers, useMultiChannelCall, useNotifications, useContactAlerts, useRealtimeHoldAlerts, useRecordings, useContacts, entre outros) nos trechos de consulta/intervalo. Mais 8 páginas de lista (AlertHistory, BlockedAccessLogs, Inbox, SlaViolations, Recordings, Contacts, AuditLogs, HoldMetrics) nos trechos de render. Total: ~55 arquivos.

VARRIDOS POR SCRIPT/GREP (repositório todo, 1207 arquivos versionados em `src/`, excluindo `__tests__` e `src/test/`): (a) 170 ocorrências de `select('*')`, das quais 99 sem `limit/range/single/maybeSingle` na mesma cadeia — tabela completa com arquivo:linha gerada em `/tmp/claude-0/s/587619370042/scratchpad/scan.mjs`; (b) cadeias de 3+ `await` em série → 7 arquivos (`/tmp/claude-0/s/587619370042/scratchpad/wf.mjs`); (c) importadores de recharts (33 arquivos), framer-motion (12 reais, 2 falsos positivos que só citam a lib em comentário), jspdf (3), `react-virtual`/`VirtualList` (4 usos), `lodash` (0), `import * as` (só pacotes Radix individuais, sem problema de lib inteira), `<img>` (2).

FORA POR TEMPO: (1) não rodei `bun run type-check`, `eslint` nem `vitest` — a lente é de leitura e nenhum achado depende de execução; (2) NÃO rodei build e não há `dist/`, então todo número de kB citado vem de `scripts/bundle-budget.json` (medido em 2026-12-12 pelo próprio repo), nunca de medição minha — onde não havia chunk medido eu marquei NÃO VERIFICADO (achado do assistente de voz); (3) `supabase/` ignorado por completo, conforme instruído; (4) dos 99 `select('*')` sem limite, verifiquei 14 lendo o código; os outros 85 estão na lista do script mas não foram confirmados em leitura e por isso não viraram achado; (5) não auditei `src/components/ui/sidebar.tsx` (640 linhas) nem os ~300 componentes de formulário/diálogo — o chunk de entrada está em 103,8 kB gzip contra meta de 200, então não era prioridade.

### seguranca-front

Seis achados na lente de segurança do front, nenhum deles de XSS: o `src/` não tem um único `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `postMessage` nem cliente admin/`service_role`. O que aparece é controle de acesso confiado ao navegador. O mais grave: a whitelist de IP/geo é aplicada DEPOIS de o login já ter emitido o token (Login.tsx:84 antes de 92), então quem chamar `signInWithPassword` direto com a chave publishable do bundle entra de qualquer IP; o painel de bloqueios não registra nada. Em seguida: o grant de reautenticação aceita `signature: "unsigned"` sem conferir HMAC (ReauthContext.tsx:158), o que permite desligar 2FA e apagar passkeys sem digitar a senha; `/?number=X&auto=1` disca sozinho sem nenhum clique e nenhuma tela do sistema gera esse link (PhoneDialer.tsx:201); duas edges de IA são chamadas com a chave anônima em vez do token do usuário, enquanto outras quatro no mesmo repo usam o token (AICallAnalysis.tsx:99, useLiveTranscription.ts:58); e o segredo HMAC do webhook de alertas é persistido em claro no localStorage (security-alerts-webhook.ts:107).

Varri os 1207 arquivos versionados de `src/` por `rg` para cada padrão da lente (dangerouslySetInnerHTML, innerHTML/insertAdjacentHTML/document.write/srcdoc, target="_blank"/_blank, localStorage/sessionStorage, postMessage, eval/new Function, service_role/SERVICE_ROLE, createClient, `eyJ...` e api key hardcoded, upload/accept/FileReader, window.location/href/searchParams/redirect, href dinâmico). Li por inteiro ou em trechos 29 arquivos: src/routes/protectedRoutes.tsx (221 linhas, completo), src/routes/publicRoutes.tsx (completo), src/App.tsx (1-120), src/components/auth/ProtectedRoute.tsx (completo), src/hooks/useAuth.ts (completo), src/hooks/auth/useAuthProfile.ts e useAuthState.ts (completos), src/contexts/ReauthContext.tsx (1-260), src/pages/Login.tsx (39-120), src/pages/PhoneDialer.tsx (120-230), src/hooks/useDeepLinkTelefone.ts (1-60 e 100-200), src/integrations/supabase/client.ts (completo), src/lib/security-alerts-webhook.ts (1-130 e 195-275), src/lib/security-alerts-webhook-history.ts e -queue.ts, src/lib/chat-widget/embed.ts e client.ts (1-80), src/components/chat-widget/ChatConversation.tsx (1-60), src/pages/VideoConference.tsx (1-70), src/hooks/useAvatar.ts (1-110), src/hooks/useQueueAudioPrompts.ts (40-100), src/hooks/useAgentStatus.ts (140-185), src/components/ai/AICallAnalysis.tsx (85-115), src/components/calls/live-transcription/useLiveTranscription.ts (40-80), src/components/auth/PasswordStrength.tsx (trecho HIBP), src/hooks/useIPValidation.ts (completo), src/pages/TwoFactorAuth.tsx (95-130), src/components/auth/PasskeyManager.tsx (55-90), src/lib/pendingCallWrites.ts (1-45), src/components/security-alerts/WebhookConfigDialog.tsx (grep de inputs), mais index.html e vercel.json (CSP e headers, completos). Cruzei menu x rotas por diff de listas (`comm` entre as 100 urls de AppSidebar.tsx e os paths de protectedRoutes.tsx): saída vazia, nenhum item de menu aponta para rota fora da tabela e o filtro do menu deriva de `routeRoles` (AppSidebar.tsx:285-288), ou seja, não há o caso "menu escondido, rota aberta". Negativos verificados: nenhum JWT/`service_role`/api key hardcoded em `src/`; `new Function` só em teste (src/lib/__tests__/performance-optimizations.test.ts:103); o único `target="_blank"` em JSX tem `rel="noopener noreferrer"` (ChatWidgetSettings.tsx:60) e os três `window.open` passam `noopener,noreferrer`; o check de senha vazada usa k-anonymity correto (só o prefixo SHA-1, PasswordStrength.tsx:33-36). Ficou de fora: `supabase/` inteiro por instrução (logo, `verify_jwt` das edges e a RLS efetiva são NÃO VERIFICADOS — o achado 4 depende disso para medir o impacto final), `tests/e2e/`, os ~40 arquivos de `src/**/__tests__/`, e a leitura linha a linha dos ~1170 arquivos restantes de `src/` que só passaram pelos greps da lente. Também não rodei type-check/eslint/vitest: a varredura foi só de leitura. Nota sobre o achado 5 e a CSP: qual trilha serve produção (Lovable ou Vercel) é NÃO VERIFICADO pelo AGENTS.md, então o `vercel.json` só vale se a Vercel estiver servindo — se for a outra trilha, não há CSP nenhuma aplicada, e aí o segredo em localStorage fica exposto a qualquer script injetado, sem a mitigação de `script-src 'self'`.

### ux-responsivo-seo

12 achados na lente UX/responsividade/SEO, nenhum deles genérico: 2 críticos (botão \"Encerrar\" da barra de chamada sai da tela no celular; remoção de IP da whitelist global sem confirmação), 7 importantes (menu inferior do celular sem filtro de papel e com rótulo errado; 54 de 65 diálogos sem altura máxima, deixando o botão de salvar fora da tela; 5 exclusões em um clique sem confirmação; painel de IA com largura fixa de 420 px; páginas de marketing sem og/canonical próprios e raiz canônica caindo no login; nome do produto errado na aba; alvos de toque de 28 px ao lado do botão de desligar) e 3 nits (contêiner aninhado comendo 112 px no celular, 404 em inglês com recarga total, ausência de link de favicon/apple-touch-icon). O que NÃO achei problema, e conferi: todas as 10 tabelas com `<table>` cru têm wrapper `overflow-x-auto`; o `Table` do design system já embrulha em `overflow-auto` (src/components/ui/table.tsx:7); os formulários de autenticação (Login, Register, ForgotPassword, ResetPassword) têm estado de envio com botão desabilitado e, no Register, erro inline por campo; a sidebar filtra itens por papel corretamente; a tela `/unauthorized` é bem feita (diz qual tela, qual papel falta e qual o seu).

Li, total ou parcialmente, cerca de 50 arquivos de `src/` mais 5 de configuração (index.html, vercel.json, tailwind.config.ts, public/robots.txt, public/manifest.json), sobre uma base de 1207 arquivos versionados em `src/` (`git ls-files src | wc -l`). Varri por grep o `src/` inteiro (excluindo `coverage/`, `covout/` e `__tests__/`) para: larguras/min-widths fixas em px, `<table>` cru, `DialogContent` com e sem `max-h` (65 vs 11), botões `submit` sem `disabled`, alvos de toque `h-6/h-7`, `AlertDialog`/`confirm()` em deleções, `document.title`/`usePageTitle`, `container`, painéis `fixed` com largura em px, `FormMessage` e `aria-invalid`. Diretórios cobertos por leitura dirigida: `src/routes/` (3 arquivos), `src/components/layout/` (AppLayout, MobileBottomNav, AppSidebar), `src/components/ui/` (table, dialog, sheet, button, select, card, sidebar, toast, breadcrumb-nav), `src/components/auth/ProtectedRoute.tsx`, `src/components/calls/` (ActiveCallBar, ActiveCallsIndicator), `src/pages/marketing/` (MarketingLayout + 3 páginas), e ~25 das 96 páginas de `src/pages/`. Ficou de fora: (1) `supabase/` inteiro, por instrução; (2) a leitura linha a linha das outras ~71 páginas de `src/pages/` e da maioria dos ~700 componentes — foram cobertos só pelos greps acima, então pode haver mais casos dos mesmos padrões; (3) `tests/e2e/`. Ressalva de método, para não contar suposição como fato: NÃO rodei o app nem abri navegador — as medidas de largura e altura (os ~500 px da barra de chamada, os ~630 px do diálogo de campanha, os 248 px úteis em 360 px) são calculadas a partir das classes Tailwind lidas no código, não medidas em tela. A direção de cada achado (transborda / não cabe / não rola) vem direto do CSS ausente (`flex-wrap`, `overflow`, `max-h`), esse sim verificado por grep com contagem zero; os números em pixels são estimativa. Também não rodei `bun run type-check`, `eslint` nem `vitest`: a tarefa é só de leitura e nenhum arquivo foi alterado.

## Limites desta auditoria

- Nada foi executado contra o app rodando: sem navegador, sem Lighthouse, sem axe. Todo achado de
  acessibilidade e de responsividade vem de leitura de código e de classe Tailwind, não de medição em tela.
- Nenhum veredito sobre banco: RLS efetiva, dados e migrations aplicadas seguem **NÃO VERIFICADO**
  (o host do projeto oficial é bloqueado pela rede deste ambiente).
- Tamanhos de bundle citados foram medidos por leitura de `scripts/bundle-budget.json` e do grafo de
  imports; não houve `bun run build` nesta sessão.
- 8 achados da lente UX/SEO não passaram pela refutação: estão marcados **NÃO VERIFICADO** e devem ser
  reconferidos antes de virar tarefa.

