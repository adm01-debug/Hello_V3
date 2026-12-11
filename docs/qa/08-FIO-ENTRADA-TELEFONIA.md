# Chamadas que não voltaram a ser gravadas — o fio de entrada da telefonia

> **Para quem decide, não para quem programa.** Entre 22/11/2026 e hoje (05/12/2026) o
> sistema não gravou **nenhuma chamada nova**. Não é queda de servidor: os robôs do banco,
> os alertas e o CRM continuam rodando normalmente. O que parou foi o pedaço que percebe
> "atendeu" e "desligou" numa ligação feita pelo navegador do atendente.

Este documento fecha a **etapa 068** e responde ao item 3 do "Próximos passos" entregue
em 05/12/2026 (ligações não gravadas desde 22/11). Evidência medida em produção hoje.

## 1. O que está medido, número por número

| Medição (produção, 05/12/2026 23:10 UTC) | Valor |
|---|---:|
| Chamadas gravadas em `call_sessions` | **101** (100 de maio, 1 de novembro) |
| Chamada mais recente | **2026-11-22 06:13** — há 13 dias |
| Chamadas nos últimos 7 dias | **0** |
| Chamadas nos últimos 30 dias | **0** |
| `conversation_messages` | 0 |
| `call_summaries` | 0 |
| `hold_events` | **0** (não há órfão a tratar — ver §4) |
| Última gravação de auditoria | 2026-12-04 12:19 (o sistema estava sendo usado) |
| Último login de usuário | 2026-12-05 23:06 (hoje, minutos antes desta medição) |
| Robôs do banco nas últimas 7 dias | 4.042 execuções, **0 falhas** |

Leitura: o produto **foi usado hoje** (login e auditoria recentes), mas **não houve
ligação capturada**. Portanto não é abandono — é um fio que arrebentou.

## 2. O que continua funcionando

- `dialer-pacing-tick`, `queue-metrics-check`, `crm-sync-queue`, `cron-watchdog-hourly`,
  `cadence-tick`, `retencao-logs-diaria`, `cleanup-recordings-daily`,
  `generate-coaching-tracks-daily`, `data-lake-flush-daily`: todos verdes.
- `call_alerts` gerou 13 alertas nos últimos dias (`service_level_low`, 7 críticos) —
  a vigilância está de pé, só não há chamada para ela vigiar.
- `rate_limit_logs` (15.239 linhas) e `client_errors` (1.521) provam que o app recebe
  tráfego.

## 3. A causa raiz, com o arquivo e a linha

O único caminho de código do produto que **cria** uma chamada no banco é
`src/hooks/useCallSession.ts:50` (`insert` em `call_sessions`). Ele é chamado por
`src/hooks/useMultiChannelCall.ts:250` dentro de `updateCallStatus`, e **apenas** quando
o status muda para `'active'`.

Quem pede `'active'` em produção é a tela da central:
`src/pages/PhoneDialer.tsx:294` — `onAccept` → `sip.answerCall()` → se `ok`,
`call.updateCallStatus('active')`.

Logo:

1. Se o navegador **não atende** a ligação por SIP, `answerCall()` devolve `false`,
   `updateCallStatus('active')` nunca roda e **nada é gravado**. O `endCall` seguinte
   (linha 285) só age `if (ended.dbSessionId && currentSession)` — sem sessão, o
   encerramento também é descartado em silêncio.
2. Isso é exatamente a assinatura do banco: chamadas antigas entram como `ringing` e,
   sem transição para `active`, morrem sem linha. O log tem um aviso previsto para
   isso — `'startSession returned null — call_sessions não gravado'` (linha 260) — mas
   esse ramo só é alcançado **se** `updateCallStatus('active')` for chamado; se o
   atendimento nem chega lá, não há aviso nenhum.

Consequência em cascata (por que as outras tabelas estão em zero): sem `call_sessions`
não existe `call_session_id` para pendurar `conversation_messages`, `call_summaries`,
`hold_events`, nem transcrição. É uma única raiz, não quatro problemas.

## 4. Etapa 068 — decisão sobre os `hold_events` órfãos

A 068 pedia decidir o que fazer com `hold_events` gravados apontando para chamada
inexistente. **Medição de hoje: a tabela tem 0 linhas.** Não existe órfão a apagar,
reapontar ou auditar. A proteção contra novos órfãos já está no código
(`useMultiChannelCall.ts:328`: sem `dbSessionId` o evento **não** é gravado). Decisão:
**nada a fazer, etapa fechada por medição.** Se voltar a aparecer linha, é sinal de
regressão nessa guarda e o alerta está no código.

## 5. O que falta para a chamada voltar a ser gravada

Há dois lados e **os dois precisam de decisão sua** porque envolvem custo ou contrato
de terceiro:

- **Lado A — o atendente atende?** Se hoje ninguém consegue atender pela central (SIP
  sem credencial ou provedor sem tronco ativo), não há fix de código que resolva:
  depende do tronco da etapa 037 (provedor/contrato).
- **Lado B — fio à prova de falha.** Mesmo sem SIP, uma ligação que **chegou** deveria
  ficar registrada (status `missed`/`abandoned`), para não haver buraco de dados e para
  o relatório de nível de serviço não mentir. Hoje isso não acontece: sem
  `updateCallStatus('active')` nada é criado. Corrigir é código meu, ~20 linhas em
  `useMultiChannelCall.ts`, sem migration no banco.

Recomendação registrada: **executar o lado B** (garante o registro de toda chamada, mesmo
perdida) e tratá-lo junto com a decisão 037/162, que resolve o lado A.

**Atualização 07/12: Lado B feito** (PR #652). `useMultiChannelCall.endCall` passou a
inserir em `call_sessions` quando a chamada termina sem sessão aberta — `missed` se
chegou a `ringing`, `abandoned` caso contrário. Nenhuma migration: o CHECK
`call_sessions_status_check` já aceitava os dois status e `direction` tem default
`'inbound'`. O teste `callLifecycle-integration.test.tsx` que afirmava o contrário
("sem INSERT se encerrada antes de ativa") codificava o bug e foi substituído por dois
testes do comportamento correto. **Só o Lado A continua pendente** de decisão sua.

Medição de hoje (07/12), confirmando o Lado A parado: `call_sessions` 101 linhas
(100% `completed`, última em 22/11) e **zero** em `call_summaries`,
`call_quality_metrics`, `conversation_messages`, `hold_events` e `voip_quality_alerts`.
O único tronco em `voip_trunks` é `Tronco Principal Teste` (`sip.exemplo.com`,
placeholder) com `last_health_status = 'offline'` desde 22/11 06:13. Nenhum dado de
qualidade VoIP entra enquanto o tronco real não for cadastrado.

**Atualizado 2026-12-11**: o tronco real foi cadastrado (FaleFacilVoip,
`sip.falefacilvoip.com.br`, transporte `tcp`, senha só no Vault) e o placeholder foi
desativado (`is_active = false`, linha preservada para histórico). O health check de
alcançabilidade HTTP já responde `healthy`; falta a confirmação de um `REGISTER` SIP
real, que só acontece quando um agente abrir o softphone na aplicação — a partir daí
`call_sessions`/`call_summaries`/`hold_events` voltam a receber dado de uma chamada de
operação normal. `max_channels` do tronco foi cadastrado como `1` por falta de
confirmação do contrato; ajustar se o plano contratado permitir mais canais
simultâneos.

## 6. Como isto é conferido depois

- No banco: `select max(started_at) from call_sessions` deve ficar a menos de 24h de hoje
  depois de qualquer dia com atendimento; e `select count(*) from call_sessions where
  status in ('missed','abandoned')` deve sair de zero no primeiro dia com ligação perdida.
- No app: fazer uma ligação de teste pelo `PhoneDialer` e ver a linha aparecer em
  Segurança → auditoria e em Relatórios → chamadas.