<!-- Gerado por scripts/inventario/gerar-catalogo-edges.mjs — nao editar a mao. -->

# Catálogo de edge functions

Fonte: leitura de `supabase/functions/*/index.ts` no próprio repositório. Cada coluna é derivada do código,
não de documentação — por isso o arquivo é regenerável e verificável por CI.

Gerar de novo: `node scripts/inventario/gerar-catalogo-edges.mjs`  
Conferir se está atualizado: `node scripts/inventario/gerar-catalogo-edges.mjs --check`

## Resumo

- **100** edge functions
- **17** públicas (sem leitura de JWT no código)
- **81** exigem usuário autenticado
- **2** exigem papel admin/supervisor
- **6** sem chamador no repositório (invocadas por cron, webhook externo ou uso manual)

## Colunas

| Coluna | Significado |
| --- | --- |
| **Auth** | `publico` = não lê JWT; `autenticado` = `auth.getUser()`; `admin/supervisor` = além do usuário, checa papel |
| **service_role** | o código usa `SUPABASE_SERVICE_ROLE_KEY` (bypassa RLS) |
| **Zod** | o corpo é validado por schema (`validateBody`/Zod) |
| **rate** | aplica `checkRateLimit*` |
| **Chamadores** | `src` / `mig` / `edge` / `e2e` (`e2e/` e `tests/e2e`) = onde a função é invocada |
| **Segredos** | variáveis lidas além das três do Supabase |

## Catálogo

| Função | Descrição (do código) | Auth | service_role | Zod | rate | Chamadores | Segredos | Linhas |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `analyze-call` | — | autenticado | — | sim | sim | src 2 / mig 0 / edge 1 / e2e 1 | `OPENROUTER_API_KEY` | 152 |
| `analyze-contact-profile` | — | autenticado | sim | — | sim | src 1 / mig 0 / edge 0 / e2e 0 | `OPENROUTER_API_KEY` | 101 |
| `analyze-live-utterance` | — | autenticado | sim | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `OPENROUTER_API_KEY` | 225 |
| `analyze-sentiment` | — | autenticado | sim | — | sim | src 1 / mig 0 / edge 0 / e2e 0 | `OPENROUTER_API_KEY` | 90 |
| `analyze-talk-ratio` | — | publico | — | — | — | src 3 / mig 0 / edge 0 / e2e 0 | — | 136 |
| `approve-password-reset` | — | autenticado | sim | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 161 |
| `auto-scorecard` | Auto-Scorecard — Gera scorecard automático via IA para chamadas com resumo | publico | sim | — | — | src 0 / mig 2 / edge 3 / e2e 0 | `OPENROUTER_API_KEY` | 225 |
| `bitrix-api` | — | autenticado | — | — | sim | src 4 / mig 0 / edge 3 / e2e 0 | `BITRIX_WEBHOOK_URL` | 286 |
| `chat-widget-session` | — | publico | sim | — | sim | src 0 / mig 0 / edge 1 / e2e 0 | — | 199 |
| `chatbot-respond` | — | publico | sim | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `OPENROUTER_API_KEY` | 294 |
| `check-alerts` | — | autenticado | sim | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 115 |
| `check-calling-hours` | Edge function ausente: existiam apenas os testes. Sem ela o discador nao tinha | autenticado | — | sim | — | src 0 / mig 0 / edge 0 / e2e 0 | — | 51 |
| `check-contact-alerts` | — | autenticado | sim | — | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 100 |
| `check-dnc` | Edge function ausente: existiam apenas os testes. As regras de negocio | autenticado | — | sim | — | src 0 / mig 0 / edge 0 / e2e 0 | — | 49 |
| `check-goals` | — | autenticado | sim | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 300 |
| `check-hold-alerts` | — | autenticado | sim | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 127 |
| `check-queue-metrics` | — | autenticado | sim | — | — | src 1 / mig 0 / edge 0 / e2e 0 | `QUEUE_METRICS_CRON_TOKEN` | 254 |
| `cleanup-lock-conflicts` | — | header-only | sim | — | — | src 0 / mig 1 / edge 0 / e2e 0 | `CLEANUP_CRON_TOKEN` | 103 |
| `cleanup-recordings` | Retencao das gravacoes de chamada (item C2 de docs/audits/pendencias-2026-07.md). | header-only | sim | — | — | src 0 / mig 1 / edge 0 / e2e 0 | `RECORDINGS_CRON_TOKEN` | 115 |
| `compute-account-health` | Compute account health score 0-100 from deterministic signals | autenticado | sim | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 178 |
| `compute-adherence` | — | autenticado | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 96 |
| `compute-best-time` | — | autenticado | sim | — | — | src 1 / mig 0 / edge 2 / e2e 0 | `OPERATION_TIME_ZONE` | 91 |
| `compute-deal-health` | — | autenticado | sim | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 115 |
| `data-lake-flush` | edge-public-ok — invocado por cron (`pg_cron` com service_role) ou admin autenticado. | header-only | sim | sim | — | src 0 / mig 3 / edge 1 / e2e 0 | `DATA_LAKE_CRON_TOKEN` | 187 |
| `database-backup` | — | autenticado | sim | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 101 |
| `database-cleanup` | — | autenticado | sim | — | — | src 1 / mig 0 / edge 2 / e2e 0 | — | 112 |
| `detect-churn-risk` | Detect churn risk signals deterministically + persist + bump churn score | autenticado | sim | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 196 |
| `detect-key-moments` | — | autenticado | sim | — | — | src 2 / mig 0 / edge 0 / e2e 0 | `OPENROUTER_API_KEY` | 192 |
| `dialer-pacing-tick` | Tick do discador preditivo — invocado por pg_cron a cada minuto ou manualmente. | autenticado | sim | — | — | src 1 / mig 1 / edge 0 / e2e 0 | `DIALER_CRON_TOKEN` | 68 |
| `elevenlabs-conversation-token` | — | autenticado | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | `ELEVENLABS_AGENT_ID`, `ELEVENLABS_API_KEY` | 94 |
| `email-inbound` | — | publico | sim | — | — | src 0 / mig 0 / edge 0 / e2e 0 | `WEBHOOK_ENFORCE_EMAIL_INBOUND_SIGNATURE` | 249 |
| `embed-kb-article` | — | publico | sim | — | sim | src 1 / mig 0 / edge 0 / e2e 0 | `OPENROUTER_API_KEY` | 120 |
| `enforce-sla` | — | autenticado | sim | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 223 |
| `enroll-voice` | — | autenticado | sim | — | sim | src 2 / mig 0 / edge 0 / e2e 0 | — | 108 |
| `export-data-lake` | — | autenticado | sim | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 86 |
| `extract-crm-fields` | — | autenticado | sim | — | sim | src 2 / mig 0 / edge 0 / e2e 0 | `OPENROUTER_API_KEY` | 175 |
| `forecast-call-volume` | — | autenticado | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 85 |
| `forecast-deals` | — | autenticado | sim | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 89 |
| `fuzz-test-runner` | — | autenticado | sim | sim | — | src 0 / mig 0 / edge 0 / e2e 0 | — | 143 |
| `generate-coaching` | — | autenticado | sim | sim | — | src 1 / mig 1 / edge 0 / e2e 0 | `OPENROUTER_API_KEY` | 282 |
| `generate-coaching-plan` | Coaching Copilot — Gera plano semanal de coaching baseado nas últimas chamadas do agente | header-only | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | `OPENROUTER_API_KEY` | 127 |
| `generate-coaching-track` | — | header-only | sim | — | — | src 1 / mig 1 / edge 0 / e2e 0 | `COACHING_CRON_TOKEN` | 164 |
| `generate-meeting-summary` | — | autenticado | sim | sim | sim | src 3 / mig 0 / edge 0 / e2e 0 | `OPENROUTER_API_KEY` | 303 |
| `generate-summary` | — | autenticado | — | sim | sim | src 1 / mig 0 / edge 0 / e2e 0 | `OPENROUTER_API_KEY` | 100 |
| `global-load-test` | — | autenticado | sim | — | — | src 0 / mig 0 / edge 0 / e2e 0 | — | 140 |
| `health-check` | Health check consolidado — endpoint publico de status dos componentes (so leitura agregada) | publico | sim | — | — | src 3 / mig 0 / edge 0 / e2e 0 | — | 168 |
| `ldap-sync` | — | autenticado | sim | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | `LDAP_ALLOW_SELF_SIGNED` | 383 |
| `login-attempt` | — | publico | sim | — | sim | src 2 / mig 0 / edge 0 / e2e 0 | — | 69 |
| `notify-blocked-ip` | — | publico | — | — | sim | src 1 / mig 0 / edge 0 / e2e 0 | `ADMIN_EMAIL`, `FROM_EMAIL`, `RESEND_API_KEY` | 152 |
| `notify-new-device` | — | publico | — | — | sim | src 2 / mig 0 / edge 0 / e2e 0 | `FROM_EMAIL`, `RESEND_API_KEY` | 175 |
| `ocr-virtual-fax` | — | autenticado | sim | sim | — | src 1 / mig 0 / edge 1 / e2e 0 | `OPENROUTER_API_KEY` | 105 |
| `process-digest` | — | autenticado | sim | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 107 |
| `realtime-analysis` | — | autenticado | — | — | sim | src 1 / mig 0 / edge 0 / e2e 0 | `OPENROUTER_API_KEY` | 103 |
| `record-consent` | — | autenticado | sim | — | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 104 |
| `redact-sensitive-audio` | — | autenticado | sim | — | sim | src 2 / mig 0 / edge 0 / e2e 0 | — | 125 |
| `request-password-reset` | — | publico | sim | — | sim | src 1 / mig 0 / edge 0 / e2e 0 | — | 132 |
| `rls-audit` | RLS Audit — Relatorio de RLS nas tabelas criticas. Restrito a admin/supervisor. | publico | sim | — | — | src 0 / mig 0 / edge 0 / e2e 0 | — | 90 |
| `score-call` | — | autenticado | sim | sim | — | src 1 / mig 0 / edge 3 / e2e 0 | `OPENROUTER_API_KEY` | 145 |
| `score-call-attempt` | — | autenticado | sim | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 118 |
| `search-calls` | — | autenticado | — | — | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 138 |
| `send-notification` | — | admin/supervisor | sim | — | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 151 |
| `send-survey` | Send a survey trigger record (in-app notification) — channel delivery handled elsewhere | autenticado | sim | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 108 |
| `sip-config` | — | autenticado | sim | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | `SIP_PASSWORD`, `SIP_SERVER`, `SIP_USERNAME` | 165 |
| `suggest-shift-swaps` | — | admin/supervisor | sim | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 111 |
| `sync-crm-queue` | — | autenticado | sim | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 144 |
| `teams-fetch-recordings` | — | autenticado | sim | — | — | src 1 / mig 0 / edge 0 / e2e 0 | `MS_CLIENT_ID`, `MS_CLIENT_SECRET`, `MS_TENANT_ID` | 191 |
| `transcribe-recording` | — | autenticado | sim | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | `ELEVENLABS_API_KEY` | 187 |
| `translate-summary` | — | autenticado | sim | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | `OPENROUTER_API_KEY` | 115 |
| `translate-utterance` | — | autenticado | sim | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | `OPENROUTER_API_KEY` | 95 |
| `turn-credentials` | TURN credentials — credencial efemera para o relay do softphone (etapa 024). | publico | — | — | — | src 2 / mig 0 / edge 0 / e2e 0 | `TURN_SHARED_SECRET`, `TURN_URL` | 64 |
| `validate-geo` | — | autenticado | sim | — | sim | src 2 / mig 0 / edge 0 / e2e 0 | `IP_API_KEY` | 222 |
| `validate-ip` | — | autenticado | sim | — | — | src 3 / mig 0 / edge 0 / e2e 0 | — | 119 |
| `verify-voice` | — | autenticado | sim | sim | sim | src 3 / mig 0 / edge 0 / e2e 0 | — | 97 |
| `voice-command` | — | autenticado | sim | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | `OPENROUTER_API_KEY` | 117 |
| `voice-transcribe` | — | autenticado | — | — | — | src 2 / mig 0 / edge 0 / e2e 0 | `ELEVENLABS_API_KEY` | 134 |
| `voip-anomaly-detector` | — | autenticado | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 194 |
| `voip-anomaly-remediation` | Edge Function: voip-anomaly-remediation | autenticado | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 256 |
| `voip-capacity-forecast` | — | autenticado | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 173 |
| `voip-capacity-recommendations` | — | autenticado | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 201 |
| `voip-diagnostic-voice-qa` | Edge Function: voip-diagnostic-voice-qa (Onda 20) | autenticado | — | — | — | src 2 / mig 0 / edge 0 / e2e 0 | `OPENROUTER_API_KEY` | 198 |
| `voip-executive-narrative` | Edge Function: voip-executive-narrative (Onda 20) | autenticado | — | — | — | src 2 / mig 0 / edge 0 / e2e 0 | `OPENROUTER_API_KEY` | 167 |
| `voip-executive-summary` | Edge Function: voip-executive-summary | autenticado | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 239 |
| `voip-failover-notifier` | — | header-only | sim | sim | — | src 0 / mig 0 / edge 1 / e2e 0 | — | 74 |
| `voip-load-test` | — | autenticado | sim | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 129 |
| `voip-quality-alerts-summary` | Edge Function: voip-quality-alerts-summary | header-only | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 108 |
| `voip-quality-forecast` | — | autenticado | — | — | — | src 1 / mig 0 / edge 1 / e2e 0 | — | 248 |
| `voip-quality-heatmap` | Edge Function: voip-quality-heatmap | header-only | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 116 |
| `voip-recommendation-history` | Edge Function: voip-recommendation-history | autenticado | — | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 125 |
| `voip-recommendation-insights` | Edge Function: voip-recommendation-insights | autenticado | — | — | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 223 |
| `voip-recommendation-simulate` | Edge Function: voip-recommendation-simulate | autenticado | — | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 218 |
| `voip-recommendations` | Edge Function: voip-recommendations | autenticado | — | — | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 282 |
| `voip-sla-report` | Edge Function: voip-sla-report | header-only | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 120 |
| `voip-trunks-healthcheck` | — | autenticado | sim | — | — | src 1 / mig 0 / edge 0 / e2e 0 | `FAILOVER_NOTIFY_TOKEN` | 191 |
| `voip-trunks-manage` | — | autenticado | sim | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 217 |
| `wavoip-call` | edge-stub-ok: NÃO implementa a API Wavoip. Os 4 `case` devolvem objetos fabricados sem | autenticado | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | `WAVOIP_TOKEN` | 121 |
| `webauthn-authenticate` | — | publico | sim | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `WEBAUTHN_ALLOWED_ORIGINS` | 232 |
| `webauthn-challenge` | Emite o desafio de autenticacao WebAuthn para um login SEM sessao ativa. | publico | sim | — | sim | src 2 / mig 0 / edge 0 / e2e 0 | — | 85 |
| `webhook-handler` | — | publico | sim | — | — | src 2 / mig 0 / edge 1 / e2e 0 | — | 135 |
| `whatsapp-inbound` | edge-public-ok — webhook do provedor de WhatsApp; autenticidade provada por HMAC | publico | sim | sim | — | src 0 / mig 0 / edge 1 / e2e 0 | `WEBHOOK_ENFORCE_WAVOIP_SIGNATURE` | 221 |
| `whatsapp-rewrite` | — | autenticado | — | — | sim | src 2 / mig 0 / edge 0 / e2e 0 | `OPENROUTER_API_KEY` | 138 |

## Funções sem chamador no repositório

Invocadas fora do repositório (cron, webhook de terceiro) ou disponíveis apenas para operação manual.

- `check-calling-hours` — Edge function ausente: existiam apenas os testes. Sem ela o discador nao tinha
- `check-dnc` — Edge function ausente: existiam apenas os testes. As regras de negocio
- `email-inbound`
- `fuzz-test-runner`
- `global-load-test`
- `rls-audit` — RLS Audit — Relatorio de RLS nas tabelas criticas. Restrito a admin/supervisor.

## Funções públicas que usam `service_role`

Combinam ausência de checagem de JWT no código com bypass de RLS. Cada uma precisa de outro controle
(segredo compartilhado, assinatura HMAC, rate limit ou origem restrita) — e é onde uma auditoria de
exposição deve começar.

- `auto-scorecard`
- `chat-widget-session` (rate limit aplicado)
- `chatbot-respond` (rate limit aplicado)
- `email-inbound`
- `embed-kb-article` (rate limit aplicado)
- `health-check`
- `login-attempt` (rate limit aplicado)
- `request-password-reset` (rate limit aplicado)
- `rls-audit`
- `webauthn-authenticate` (rate limit aplicado)
- `webauthn-challenge` (rate limit aplicado)
- `webhook-handler`
- `whatsapp-inbound`
