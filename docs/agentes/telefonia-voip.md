# Telefonia (SIP / WebRTC / WhatsApp) — referência para agentes

Ler quando mexer em chamada, softphone, ramal, fila, BLF, tronco, gravação ou métrica de chamada.

## O que é real e o que não é

| Camada | Estado | Evidência |
|---|---|---|
| **SIP** | **real** — `jssip` de fato integrado: `JsSIP.UA`, `JsSIP.WebSocketInterface`, `RTCSession` | `src/hooks/useSipCall.ts:4-6,50,153` |
| **WebRTC / ICE** | **real** — STUN Google + Cloudflare fixos; **TURN só existe se as 3 envs estiverem setadas** | `src/lib/webrtc-config.ts:5-20` |
| **WhatsApp (Wavoip)** | **não implementado** — `wavoip-call/index.ts` devolve **501 `NOT_IMPLEMENTED`** após autenticar; nenhum provedor foi integrado. Antes devolvia `connected: true`/`callId` fabricados sem nenhum fetch, e o softphone pintava "conectado/chamando" sem chamada existente. O hook (`useWavoipCall.ts`) agora propaga o texto do 501 na tela | leitura dos dois arquivos |
| **ElevenLabs (voz)** | `src/lib/elevenlabs-stub.ts:12-13` devolve `status:'disconnected'` / `isSpeaking:false` constantes e é consumido em produção por `UnifiedSoftphone.tsx:3` | — |
| **IA de conversa (Gemini via Lovable)** | **real** — requisições HTTP genuínas ao `ai.gateway.lovable.dev` com `LOVABLE_API_KEY` | ver `lovable-deploy.md` |

**Regra:** não descreva fluxo de WhatsApp ou de voz ElevenLabs como funcionando. Ao mexer neles, diga ao dono
que a camada é stub antes de propor fix em cima.

## Rotas do domínio

`/` → **PhoneDialer** (não é o dashboard; o dashboard é `/dashboard`). Demais:
`/calls`, `/call-history`, `/history`, `/call-park`, `/call-queues`, `/call-flow-designer`, `/call-library`,
`/blf`, `/dialer`, `/dialer/predictive`, `/callbacks`, `/recordings`, `/hold-metrics`, `/hold-alerts`,
`/hold-settings`, `/ranking`, `/observability`, `/analytics`, e as admin `/admin/extensions` e
`/admin/voip-trunks`.

Guarda de rota em `src/routes/protectedRoutes.tsx` (94 rotas) e `publicRoutes.tsx` (11). O menu usa o
mesmo filtro: `AppSidebar.tsx` importa `routeRoles` de `protectedRoutes.tsx` e aplica `filterItemsByRole`
(`:283-288`) a cada grupo de navegação antes de renderizar — item com `roles:` só aparece para quem tem o
papel. **(Corrigido por outro agente em algum ponto após a redação original desta nota; verificado em
2026-12-11 — não reabra isso sem reconferir o código.)**

## ✅ Fios de dados que estavam quebrados — já religados, não reabrir sem reconferir

As duas seções abaixo descreviam bugs reais quando esta nota foi escrita. Ambos **já foram corrigidos** por
outro agente antes de 2026-12-11 (confirmado lendo o código atual, não apenas o changelog). Mantidas aqui só
para quem for procurar o histórico — não trate como pendência.

### 1. Barra de chamada ativa — já consome estado compartilhado

`ActiveCallBar.tsx` não tem mais `useState` local para `call`: a chamada vem de
`useCallContext().activeCalls` (`rawCall = activeCalls.find(c => c.id === activeCallId) ?? null`), com o
comentário `// call é derivado do contexto compartilhado — sem estado local`. `startSession` é acionado por
`useMultiChannelCall.updateCallStatus` (etapa E058, ver comentário no arquivo). Transcrição ao vivo,
`NextBestActionPanel` e `CrmSuggestionsCard` estão alcançáveis.

### 2. Métrica de espera (hold) — já grava `call_session_id`/`agent_name` reais

`useMultiChannelCall.ts:358` insere `hold_events` com `call_session_id: callSessionId` e
`agent_name: agentName || null` (não mais hardcoded nulo), e `setCallDbSession` (`:397`) está em uso real.
Em produção (2026-12-11), `select count(*) from hold_events` = **0 linhas no total** (nenhuma nula, nenhuma
em aberto) — consistente com 0 chamadas desde 22/11 (tronco placeholder), não com a cadeia quebrada descrita
antes. Quando o tronco real voltar, confira de novo com uma chamada de teste.

## Botões de dados de teste — estado atual (um já corrigido, um ainda exposto)

| Botão | Onde | Estado em 2026-12-11 |
|---|---|---|
| **"Criar Dados"** | `src/pages/AgentRanking.tsx:47`, rota `/ranking` | **Já corrigido**: envolvido em `{import.meta.env.DEV && (...)}` — não renderiza em produção. Só existe em build de desenvolvimento. |
| **"Criar Testes"** | `components/alerts/CallAlertsList.tsx:63` → `useAlerts.ts:234-262`, rota `/alerts` | **Ainda visível em produção**, mas a rota já exige `roles: ["supervisor", "admin"]` (`protectedRoutes.tsx:122`) — não é mais acessível a agente comum. `createTestAlerts` já trata erro com `toast.error` em vez de fingir sucesso (`useAlerts.ts:251,261`). Só falta, se o dono quiser, um gate `import.meta.env.DEV` igual ao do ranking — não fiz essa mudança sozinho porque altera comportamento visível ao supervisor/admin em produção sem pedido explícito. |

## Gravação de ligação — quem ouve (26/12/2026)

- Atendente ouve as próprias, gestor (`supervisor`) as da equipe, `admin` (diretoria e administrador) todas. Desligado
  no DP ou com papel desativado, nenhuma. Ninguém baixa nem copia, áudio ou texto; nada se apaga nem troca de dono.
  Quem decide é o banco; a tela não filtra por papel.
- **Lista:** view `gravacoes_lista`. **Áudio:** só pela edge `ouvir-gravacao` (link de 60 s), que registra a escuta em
  `gravacao_escutas`. `storage.from('call-recordings').createSignedUrl` não funciona para nenhum papel.
  Na tela, use `carregarGravacao` (`src/lib/recordings/ouvirGravacao.ts`), único arquivo que pede a escuta: traz o áudio
  para a memória e devolve `liberar()`. Chame só quando a pessoa clicar em ouvir; abrir a tela não é escuta.
- **Transcrever** (edge `transcribe-recording`) envia o áudio à ElevenLabs, autorizado pelo dono em 26/12/2026. Só quem
  pode ouvir; o pedido fica em `gravacao_escutas` (`finalidade = 'transcrever'`). O texto fica em `call_transcriptions`
  com `gravacao_id`, segue o acesso do áudio e não se apaga; repetir devolve o texto guardado, e pedido simultâneo
  recebe 409: um envio por gravação. Precisa do secret `ELEVENLABS_API_KEY`. Transcrever o acervo antigo em massa tem custo: só com o dono.
- **Automática e teto do mês:** toda ligação nova com áudio é transcrita pela tarefa `transcrever-novas`, a cada 5 minutos.
  O teto (`system_settings`, chave `transcricao_teto_mensal`, em US$) vale também para o clique. Passou do teto, a gravação
  fica `sem_texto` e um clique no mês seguinte transcreve. Cada envio é uma linha em `transcricao_gastos`. Os administradores
  recebem um aviso perto do teto e outro ao atingir.
- De quem é a ligação: `atendente_ref` (`agente:<id>` ou `bitrix:<id>`), preenchido pelo banco: pela tela, quem está
  logado; pelo servidor, o código ou `ramal:<número>`, nunca o nome. O nome vem do código. Equipe: superior no
  DP (`rh_colaboradores_espelho.supervisor_origem_id`), em qualquer nível abaixo.
- Arquivo: `recordings/<ligação>/<nome>` ou `recordings/<nome>`, nome simples. O banco recusa outro formato e só aceita
  registro de quem enviou o arquivo.
- Ligações antigas (`origem_sistema = 'bitrix'`): `scripts/carga-ligacoes-bitrix/README.md`. Só aparecem em
  `gravacoes_lista`: `call_sessions` não as devolve ao cliente, então ranking, metas e relatórios contam só o Hello.
  Função nova que some `call_sessions` no banco precisa de `origem_sistema is distinct from 'bitrix'`. Não saem no
  barramento.
- **Ligação não se apaga**, com ou sem áudio: `ligacao_arquivar(id, motivo)` tira das telas e dos relatórios por
  atendente, com motivo e autor; `ligacoes_arquivadas()` lista e `ligacao_reabrir(id, motivo)` desfaz. Gestor da equipe
  e admin. Na tela: Histórico, detalhe da chamada e botão Arquivadas. O servidor também precisa de motivo e autor.
- **Tudo o que foi dito segue a regra do áudio**, gravado ou ao vivo: `call_transcriptions`,
  `call_transcripts_searchable`, `call_summaries`, `call_analyses`, `call_key_moments`, `call_translations`,
  `live_assist_signals`, `meeting_summaries` e `tracker_matches`. No banco, `ligacao_ouvivel(id)`. Tabela nova com texto de
  ligação entra na mesma regra; função nova lê com a sessão de quem pede, não com a chave de serviço.
- **Sem vínculo login, ramal e pessoa do DP, o gestor só vê o próprio.** Sumiu texto para alguém: confira o vínculo antes.
- **Fax** (`virtual_fax` e o arquivo): autor, gestor dele e admin, por `pessoa_visivel(usuario)`. O banco preenche o autor.
- **Histórico por equipe:** `call_sessions` e 17 tabelas que saem dela têm a regra `historico_por_equipe`. Gestor sem equipe
  no DP vê só o próprio, e a tela avisa (`AvisoDeEquipe`, `minha_equipe()`). A equipe aparece sozinha quando o DP preenche
  o superior. Quem criou a ligação pela tela a vê (`criada_por`). Tabela nova com dado de ligação entra na mesma regra.
- **Exportação** (`data-lake-exports`): a rotina diária `data-lake-flush-daily`, que copiava ligações para
  arquivo, está **pausada** pela migration `20261229120000_exportacao_diaria_parada.sql`; os arquivos
  antigos ficam onde estão.
**Exportação** (`data-lake-exports`): só administrador envia e lê. **Estacionada** (`parked_calls`): quem atende vê
  enquanto espera; depois, os envolvidos, o gestor deles e admin.
- **Desligado no DP perde o papel de gestor** (`user_roles.is_active`) quando o espelho atualiza. Volta é manual, em Papéis.
- Volta das duas migrations: `supabase/voltas/20261227_gravacoes.sql`. Não reabre áudio nem texto: sem a frente, ninguém
  ouve.
- Prova: `supabase/tests/gravacoes_acesso_por_papel_rls_test.sql`.

### Ordem de entrada (cada passo só depois do anterior)

O merge publica sozinho as funções alteradas (`deploy-edge.yml`), uma por vez em ordem alfabética, e para na primeira
que falhar. Por isso o banco vem antes do merge: `migrations.yml` aceita a branch da PR no campo `ref`.

1. Secret `SUPABASE_ACCESS_TOKEN` do GitHub válido.
2. *Deploy edge function* com `cleanup-recordings` e `sync-crm-queue`, da `main`.
3. Despublicar `bitrix-api`, que saiu do repositório: abre a vaga de `ouvir-gravacao` (o plano limita a quantidade).
4. *Aplicar migration* com `ref` = branch da PR, uma de cada vez: `dry-run` e `APLICAR` da `20261227010000`; só então
   `dry-run` e `APLICAR` da `20261227011000`. O `dry-run` da segunda falha enquanto a primeira não estiver aplicada, porque
   usa colunas e funções dela: é esperado, não é defeito.
5. Merge. Confira no resumo do deploy: `generate-meeting-summary`, `ocr-virtual-fax`, `ouvir-gravacao`,
   `redact-sensitive-audio`, `score-call` e `transcribe-recording`.
6. Secret `ELEVENLABS_API_KEY` no Supabase e, por último, a carga (`scripts/carga-ligacoes-bitrix/README.md`).

Se o merge vier antes do passo 4, nada abre: `ouvir-gravacao`, `transcribe-recording` e `generate-meeting-summary`
dependem de função do banco e, sem ela, respondem erro sem assinar, baixar, enviar nem gravar nada (há teste para isso).

## Painéis que eram número inventado — maioria já religada ou removida

Verificação em 2026-12-11, arquivo por arquivo (não confie na lista antiga sem reconferir):

| Componente citado antes | Estado atual |
|---|---|
| `dashboard/PerformanceNarrative.tsx` | **Não existe mais no repo** (removido). |
| `executive/SecurityAuditCard.tsx` | **Não existe mais no repo** (removido). |
| `dashboard/SystemIntegrityDashboard.tsx` | **Já real**: busca health check de verdade (`HealthCheckResponse` com `trunks`/`webhooks`/`database`, `uptime_pct`/`latency_ms`) e lê `rls_enabled` por tabela via Supabase — não é mais array literal. |
| `supervisor/QueueTrendChart.tsx` | **Já real**: usa `useQueueMetrics().realtimeData`, sem `Math.random()`; mostra "Aguardando dados de chamadas em tempo real…" quando vazio em vez de inventar número. |
| `pages/SecurityReport.tsx` + `security-report-data.ts` | O arquivo `security-report-data.ts` **não existe mais**; não confirmei byte a byte o `.txt` exportado por `SecurityReport.tsx` nesta rodada — se for mexer nessa página, releia antes de assumir que ainda tem número fixo. |
| `pages/Status.tsx` | **Já real**: "Todos os sistemas operacionais" só aparece quando `overallOk` (todos os serviços com uptime medido ≥99%); há estados separados para `loading`, `error`, degradado e "sem medição no período". |

## KPI de recomendação VoIP — já corrigido (etapa 030)

`components/network/VoipRecommendationsPanel.tsx` (moveu de `components/voip/`): o comentário no código
(`:108-110`) confirma a correção — ação `acknowledge` agora grava `acknowledged_at` de verdade em
`voip_quality_alerts` em vez de só registrar `outcome:'applied'` no histórico sem o alerta fechar.
`handleApply` só chama `recordAction(rec, 'applied')` **depois** de `executeAction` ter sucesso; erro cai em
`recordAction(rec, 'dismissed', ...)`. Não verifiquei nesta rodada se `voip-anomaly-remediation` (edge,
ações `force_codec_opus_low` etc.) ainda marca `outcome:'auto_applied'` sem executar — confira o `index.ts`
antes de usar esse KPI específico como evidência.

## Hooks que pareciam dormentes — todos têm consumidor hoje

A lista antiga de "zero consumidores" estava desatualizada. Verificação em 2026-12-11:

| Hook | Consumidor | Rota |
|---|---|---|
| `useAdherence` | `scheduling/AdherencePanel.tsx` | `/scheduling` |
| `useChatbot` | `pages/Inbox.tsx:74` | `/inbox` |
| `useChurnRisk` | `accounts/ChurnSignalsPanel.tsx` | `/accounts` |
| `useCallPlaylists` | `call-library/CallPlaylistsPanel.tsx` | `/call-library` |
| `useCoachingAssignments` | `coaching/CoachingAssignmentsPanel.tsx` | `/coaching` |
| `useComplianceRules` | `compliance/ComplianceRulesPanel.tsx` | `/compliance` |
| `useScorecards` | `pages/Scorecards.tsx` | `/scorecards` |
| `useSurveys` | `call-library/SurveysPanel.tsx` | `/call-library` |
| `useNotifications` | `notifications/UnifiedNotificationDropdown.tsx` | `AppLayout` (todas as páginas) |
| conferência de chamada | não existe hook separado `useMultiChannelCallConference`; a lógica está dentro de `useMultiChannelCall.ts` e a gravação de conferência em `useConferenceRecording.ts`, consumido por `UnifiedSoftphone.tsx:67` | softphone |

Não há mais hook órfão conhecido nesta lista. Se encontrar um novo candidato, confirme com `grep -rn
"\bNOME_DO_HOOK\b" src` antes de declarar órfão — import dinâmico/lazy não aparece em busca ingênua.

## TURN — degradação silenciosa

`VITE_TURN_URL`, `VITE_TURN_USER`, `VITE_TURN_CRED` **não estão em `.env.example`** e, sem as três,
`getIceServers()` devolve só STUN: chamada atrás de NAT simétrico falha sem mensagem. Ao diagnosticar "a
chamada não conecta para alguns usuários", **confira TURN antes de mexer em SIP**.


# Arquitetura de telefonia VoIP — dono do ciclo de vida da chamada

> **Decisão tomada:** `useMultiChannelCall` é o único dono do ciclo de vida da chamada ativa.
> **Commit de referência:** `7df1b5b` · **Data:** 2026-11-23

---

## 1. Quem é o dono do ciclo de vida da chamada

**`src/hooks/useMultiChannelCall.ts`** (`useMultiChannelCall`)

Razão: é o hook consumido diretamente pelo softphone em uso (`UnifiedSoftphone.tsx:36`),
quem controla as transições de estado (`initiateCall`, `updateCallStatus`, `endCall`),
e quem já mantém `activeCalls`, transferência e conferência.

Os outros dois candidatos não são o dono:
- **`useSipCall`** (`src/hooks/useSipCall.ts`) — é o driver de protocolo jssip, exclusivamente
  responsável pela conexão de rede. Não sabe nada de regras de negócio.
- **`ActiveCallBar`** (`src/components/calls/ActiveCallBar.tsx`) — componente visual com estado
  local `useState<ActiveCall | null>(null)` que nada popula. É consumidor, não produtor de estado.

---

## 2. Ponto exato do INSERT em `call_sessions`

Transição de **qualquer status → `active`** em `useMultiChannelCall.updateCallStatus`.

**Por que:** a chamada só está atendida quando `status === 'active'`. Gravar em `connecting` ou
`ringing` inflaria a tabela com tentativas não atendidas, invalidando a taxa de abandono (A-027)
e o nível de serviço (A-028).

Implementado em: `useMultiChannelCall.ts`, dentro de `updateCallStatus`, via `useCallSession.startSession`.

---

## 3. Ponto exato do UPDATE de encerramento

**`useMultiChannelCall.endCall`** — quando a chamada é removida de `activeCalls`.

Status de encerramento:
- `completed` — chamada atendida e encerrada (`call.status === 'active'` ou `'on-hold'` antes de terminar)
- `missed` — chamada não atendida (removida antes de atingir `active`)
- `abandoned` — cancelada na fila (ringing longo → endCall sem transição para active)

A grafia exata foi confirmada com `grep -rn "'abandoned'\|'missed'\|'completed'" src/ supabase/` —
não há CHECK na coluna (A-126, etapa 147 adiciona); erro de grafia só aparece como métrica errada.

---

## 4. Quem passa a consumir `useCallSession`

Exclusivamente `useMultiChannelCall`. O hook é chamado internamente:

```typescript
// src/hooks/useMultiChannelCall.ts
const { startSession, endSession } = useCallSession();
const { profile } = useAuthContext();
```

`ActiveCallBar` continua importando `useCallSession` para o `addTranscript`/`addAnalysis` usados na
barra de pós-chamada (`CrmSuggestionsCard`), mas **não** chama mais `startSession`/`endSession`
(esses ramos nunca eram atingidos porque `call` era sempre `null`).

---

## 5. Contrato das etapas 057–065

| Etapa | O que faz | Arquivo principal |
|---|---|---|
| 057 | Garante `dbSessionId?: string` no tipo `CallSession` + teste | `useMultiChannelCall.ts` |
| 058 | Chama `startSession` na transição para `active` + `setCallDbSession` | `useMultiChannelCall.ts` |
| 059 | Chama `endSession` em `endCall` com duração e status correto | `useMultiChannelCall.ts` |
| 060 | Faz `ActiveCallBar` consumir a chamada de `useMultiChannelCall` | `ActiveCallBar.tsx` |
| 061 | Religar transcrição ao vivo | `ActiveCallBar.tsx` / `useLiveTranscription` |

---

## 6. Barreira de compliance na discagem (etapas 034–037)

A regra de DNC e horário legal vale para **discar**, não para atender. Estado atual:

| Nível | Onde | Estado |
|---|---|---|
| Barreira única no cliente | `useMultiChannelCall.initiateCall` (etapa 034) | ativo — `skipComplianceCheck` só é usado no fluxo de chamada recebida (`PhoneDialer.tsx`) |
| Discador preditivo | `usePredictiveDialer.dialContact` (etapa 036) | ativo — contato recusado sai da fila como `skipped` com `result = 'compliance: …'` |
| Fail-closed nos três níveis | `useDNCCompliance` + `check_calling_hours` (etapa 035) | ativo desde 25/11/2026 — erro de leitura reprova a discagem; sem `calling_hours_config` ativa a função SQL também recusa (prova: `supabase/tests/calling_hours_fail_closed_rls_test.sql`) |

**O que ainda não existe (etapa 037, decisão pendente do dono):** a regra vive inteiramente no
navegador. O `jssip` fala direto com o tronco SIP, então um cliente modificado, uma aba antiga em
cache ou um erro de deploy contornam a barreira. As duas opções, com custo:

- **(a) Autorização de discagem por edge** — uma edge function emite um token de curta duração por
  número discado, depois de checar DNC/horário no servidor; o softphone precisa do token para
  iniciar. Fecha o furo para o cliente, **não** para quem tiver a credencial SIP, e adiciona
  latência a cada discagem (caminho mais sensível do produto).
- **(b) Política no tronco SIP** — bloqueio de prefixo/horário no provedor. Fecha de verdade, mas
  é configuração do provedor, não código, e depende do contrato atual.

Recomendação registrada: **(a) + (b)**. Nada foi implementado; até a decisão, 034–036 são a
mitigação e é isso que está em produção.

**Atualização 2026-12-12 — tronco real medido de verdade, e o transporte estava errado.**

`voip_trunks` tem um tronco real (FaleFacilVoip, `sip.falefacilvoip.com.br`), com a senha só no
Vault (`vault_secret_name`). Medições desta data, feitas fora da aplicação:

- DNS: `sip.falefacilvoip.com.br` → `186.226.58.207` (`sip2` → `.161`, `sip3` → `.136`); o host é
  Asterisk PBX 13.35.0.
- **TCP 5060/5061/5062/5080/5090: timeout** — o provedor não serve SIP por TCP; só 80/443 abrem.
- **UDP 5060 responde**: `OPTIONS` devolve `SIP/2.0 404 Not Found` (e `401 Unauthorized` em `sip3`), e um
  `REGISTER` com digest MD5 e a credencial real do ramal `5694504` devolve **`SIP/2.0 200 OK`** com
  `Contact: <sip:5694504@...;expires=120>`. A credencial é válida e o ramal registra.
- **O caminho do softphone também está fechado**: `useSipCall.ts:177` monta `wss://<server>:8089/ws`, e
  **8089/8088/7443/5063 morrem em timeout** no host do provedor. Sem WSS não existe `REGISTER` a partir do
  navegador, ou seja **a telefonia SIP não funciona hoje em nenhum cliente, e não é bug do app**: o
  provedor precisa liberar TCP 5060 (SIP/TCP), 5061 (SIP/TLS) ou 8089 (WSS) no firewall dele. A 5060/UDP
  só serve para tronco trunk-to-trunk, não para WebRTC.
- Consequência prática: o tronco estava cadastrado como `transport='tcp'` e a edge
  `voip-trunks-healthcheck` só media TCP, caía no consolo HTTP e marcava `degraded` eterno num tronco
  que responde UDP. O transporte do tronco foi corrigido para `udp` e a edge ganhou medição de datagrama
  SIP (`medirSipUdp`), com teste de servidor UDP real.
- **Mas o runtime das edges não expõe UDP**: em produção a chamada devolve
  `Deno.listenDatagram is not a function` (medido em 2026-12-12 invocando a edge). Portanto o `degraded`
  continua sendo limitação de método, não defeito do tronco — e não existe hoje, de dentro do
  Supabase, como medir SIP/UDP. Quem prova saúde real do tronco é o `REGISTER` do softphone; enquanto o
  provedor não liberar WSS/TCP, não há o que medir de nenhum dos dois lados.
- **O registro do health check passou a dizer "não medido" em vez de "porta bloqueada".** A primeira
  versão da correção gravava `reachable: true` e `error_message: "porta SIP inalcancavel: Deno.listenDatagram
  is not a function"` — afirmava bloqueio sem nenhum pacote ter saído e marcava o host como alcançável
  pelo consolo HTTP. Desde 10:15 de 2026-12-12 as linhas de `voip_trunk_health_checks` saem com
  `reachable: false`, latência 0 e `error_message: "runtime sem UDP (Deno.listenDatagram indisponivel)"`,
  com motivo "medicao SIP indisponivel neste runtime; tronco nao verificado". Medicao de verdade
  (TCP/TLS, ou UDP num runtime que exponha `listenDatagram`) segue com o comportamento antigo.

**Medição 2026-12-12: não existe hoje nenhum caminho de discagem no servidor.** `grep -rn "gateway-dial"`
em código e config devolve **0 ocorrências** — a edge citada em versões antigas da etapa 162 nunca existiu — e a
única edge de discagem, `wavoip-call`, responde **501** porque nenhum provedor de WhatsApp-Voz está integrado
(`supabase/functions/wavoip-call/index.ts`, `edge-stub-ok`). A discagem real acontece no navegador
(`useSipCall.startCall`), onde a barreira roda em três camadas: `src/lib/dialer/dialing-gate.ts` (etapa 297,
fail-closed: consulta `check-dnc` e `check-calling-hours` em paralelo e bloqueia se qualquer uma falhar),
`PhoneDialer.preDialCheck` (`useDNCCompliance`) e `useMultiChannelCall`. Consequência para a decisão: a opção (a)
é **construção nova**, não ajuste de uma edge existente, porque não há edge no caminho de saída; e nenhuma das
três camadas atuais resiste a um cliente modificado.

**O que continua valendo da análise de compliance:** a opção (a) fecha só o lado do cliente da nossa
aplicação — quem tiver a credencial SIP direta continua fora dela. Implementá-la sozinha, sem (b),
daria falsa sensação de barreira "no servidor" sem fechar o risco real. Por isso ela continua
**não implementada**.

O bloqueio da opção (b) também não mudou: **não há acesso ao painel/API do provedor** — a credencial
fornecida é só de registro SIP (usuário/senha do ramal), não um login administrativo da operadora
para configurar bloqueio de prefixo/horário. A etapa 037/162 segue aberta; a decisão do dono continua
entre (1) conseguir acesso ao painel da FaleFacilVoip para configurar a política no tronco, ou (2)
aceitar o risco residual documentado acima e registrar essa aceitação, em vez de implementar uma
mitigação parcial que pareça mais forte do que é.

**Correção de fato da versão anterior desta nota:** ela dizia que o tronco havia respondido `healthy` e
que "a porta 5060 está bloqueada para saída neste sandbox". As duas coisas estavam erradas — o
`healthy` nunca aconteceu (o registro em `voip_trunks` mostrava `degraded`), e a 5060/UDP sai normalmente
deste ambiente; o que não responde é a 5060/**TCP**, por escolha do provedor.
