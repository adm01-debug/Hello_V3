<!-- Gerado por scripts/inventario/gerar-catalogo-edges.mjs — nao editar a mao. -->

# Catálogo de edge functions

Fonte: leitura de `supabase/functions/*/{index,handler,schema}.ts` no próprio repositório. Cada coluna é derivada do código,
não de documentação — por isso o arquivo é regenerável e verificável por CI.

Gerar de novo: `node scripts/inventario/gerar-catalogo-edges.mjs`  
Conferir se está atualizado: `node scripts/inventario/gerar-catalogo-edges.mjs --check`

## Resumo

- **100** edge functions
- **38** públicas (sem leitura de JWT no código)
- **60** exigem usuário autenticado
- **2** exigem papel admin/supervisor
- **2** sem chamador no repositório (invocadas por cron, webhook externo ou uso manual)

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
| `analyze-call` | — | autenticado | — | sim | sim | src 3 / mig 0 / edge 1 / e2e 1 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 162 |
| `analyze-contact-profile` | — | autenticado | sim | sim | sim | src 1 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 137 |
| `analyze-live-utterance` | — | autenticado | sim | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 284 |
| `analyze-sentiment` | `Deno.serve`, e nao o `serve` do std: o teste de acesso pega o handler por `capturarHandler`. | autenticado | sim | sim | sim | src 1 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 138 |
| `analyze-talk-ratio` | — | publico | — | sim | — | src 3 / mig 0 / edge 0 / e2e 0 | — | 181 |
| `approve-password-reset` | — | publico | sim | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | `APP_SITE_URL` | 137 |
| `auto-scorecard` | Auto-Scorecard — Gera scorecard automático via IA para chamadas com resumo | publico | sim | sim | sim | src 0 / mig 2 / edge 3 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 282 |
| `chat-widget-session` | — | publico | sim | sim | sim | src 2 / mig 0 / edge 2 / e2e 0 | — | 252 |
| `chatbot-respond` | — | publico | sim | sim | sim | src 2 / mig 0 / edge 1 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 288 |
| `check-alerts` | — | publico | sim | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 121 |
| `check-calling-hours` | Edge function ausente: existiam apenas os testes. Sem ela o discador nao tinha | autenticado | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 51 |
| `check-contact-alerts` | — | autenticado | sim | — | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 100 |
| `check-dnc` | Edge function ausente: existiam apenas os testes. As regras de negocio | autenticado | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 49 |
| `check-goals` | — | publico | sim | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 287 |
| `check-hold-alerts` | — | header-only | sim | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 114 |
| `check-queue-metrics` | — | autenticado | sim | — | — | src 1 / mig 1 / edge 0 / e2e 0 | — | 260 |
| `cleanup-lock-conflicts` | Desativada de proposito: conflito de edicao e registro e nao se apaga (regra do dono, 12/2026). | publico | — | — | — | src 0 / mig 1 / edge 0 / e2e 0 | — | 16 |
| `cleanup-recordings` | Desativada de proposito: gravacao de ligacao nao se apaga (regra do dono, 12/2026). | publico | — | — | — | src 0 / mig 1 / edge 0 / e2e 0 | — | 22 |
| `compute-account-health` | Compute account health score 0-100 from deterministic signals | autenticado | sim | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 176 |
| `compute-adherence` | — | autenticado | — | sim | — | src 1 / mig 0 / edge 1 / e2e 0 | — | 101 |
| `compute-best-time` | — | autenticado | sim | sim | — | src 1 / mig 0 / edge 2 / e2e 0 | — | 141 |
| `compute-deal-health` | — | publico | sim | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 112 |
| `data-lake-flush` | edge-public-ok — invocado por cron (`pg_cron` com service_role) ou admin autenticado. | header-only | sim | sim | — | src 0 / mig 2 / edge 1 / e2e 0 | — | 190 |
| `database-backup` | Transporte: so registra o corpo. Ver `handler.ts`. | publico | sim | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 76 |
| `database-cleanup` | Transporte: so registra o corpo. Ver `handler.ts`. | publico | sim | — | — | src 0 / mig 0 / edge 0 / e2e 0 | — | 60 |
| `detect-churn-risk` | Detect churn risk signals deterministically + persist + bump churn score | autenticado | sim | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 194 |
| `detect-key-moments` | — | autenticado | sim | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 201 |
| `dialer-pacing-tick` | Tick do discador preditivo — invocado por pg_cron a cada minuto ou manualmente. | autenticado | sim | — | — | src 2 / mig 1 / edge 0 / e2e 0 | — | 74 |
| `elevenlabs-conversation-token` | — | autenticado | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | `ELEVENLABS_AGENT_ID`, `ELEVENLABS_API_KEY` | 101 |
| `embed-kb-article` | — | publico | sim | sim | sim | src 2 / mig 0 / edge 1 / e2e 0 | `OPENROUTER_API_KEY` | 179 |
| `enforce-sla` | Transporte da enforce-sla: o corpo vive em `handler.ts`, que e importavel em teste | header-only | sim | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 233 |
| `enroll-voice` | — | publico | sim | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | — | 170 |
| `eventos-despachante` | Edge `eventos-despachante`: entrega a outbox aos destinos, assinada. | publico | sim | — | — | src 0 / mig 0 / edge 1 / e2e 0 | `PROMO_EVENTOS_CRON_SECRET` | 42 |
| `export-data-lake` | — | publico | — | — | — | src 0 / mig 0 / edge 0 / e2e 0 | — | 38 |
| `extract-crm-fields` | — | autenticado | sim | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 205 |
| `forecast-call-volume` | — | autenticado | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 86 |
| `forecast-deals` | — | autenticado | sim | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 89 |
| `fuzz-test-runner` | — | autenticado | sim | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 142 |
| `generate-coaching` | — | autenticado | sim | sim | sim | src 1 / mig 1 / edge 1 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 284 |
| `generate-coaching-plan` | Coaching Copilot — Gera plano semanal de coaching baseado nas últimas chamadas do agente | header-only | — | sim | sim | src 1 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 115 |
| `generate-coaching-track` | — | header-only | sim | — | — | src 1 / mig 1 / edge 0 / e2e 0 | — | 167 |
| `generate-meeting-summary` | — | autenticado | sim | sim | sim | src 3 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 278 |
| `generate-summary` | — | autenticado | — | sim | sim | src 1 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 100 |
| `global-load-test` | — | autenticado | sim | — | — | src 2 / mig 0 / edge 0 / e2e 0 | `ALLOW_LOAD_TEST` | 154 |
| `health-check` | Health check consolidado — endpoint publico de status dos componentes (so leitura agregada) | publico | sim | — | — | src 3 / mig 0 / edge 0 / e2e 0 | — | 194 |
| `ldap-sync` | — | publico | sim | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | `LDAP_ALLOW_SELF_SIGNED` | 380 |
| `login-attempt` | — | publico | sim | sim | sim | src 5 / mig 0 / edge 1 / e2e 1 | — | 154 |
| `notify-blocked-ip` | — | publico | — | sim | sim | src 1 / mig 0 / edge 0 / e2e 0 | `ADMIN_EMAIL`, `FROM_EMAIL`, `RESEND_API_KEY` | 228 |
| `notify-new-device` | — | publico | — | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `FROM_EMAIL`, `RESEND_API_KEY` | 261 |
| `ocr-virtual-fax` | `Deno.serve` no lugar do `serve` do std: o harness de teste (`capturarHandler`) so | autenticado | sim | sim | sim | src 2 / mig 0 / edge 2 / e2e 0 | `OPENROUTER_API_KEY` | 134 |
| `ouvir-gravacao` | Ouvir gravacao: unico caminho ate o audio de uma ligacao. | publico | sim | sim | — | src 2 / mig 0 / edge 1 / e2e 0 | — | 98 |
| `process-digest` | — | publico | sim | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 93 |
| `realtime-analysis` | — | autenticado | — | sim | sim | src 1 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 135 |
| `record-consent` | Transporte da record-consent: o corpo vive em `handler.ts`, que e importavel em teste | publico | sim | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 161 |
| `redact-sensitive-audio` | `Deno.serve` no lugar do `serve` do std: o teste de acesso que a main trouxe | autenticado | sim | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | — | 164 |
| `request-password-reset` | — | publico | sim | sim | sim | src 1 / mig 0 / edge 0 / e2e 0 | — | 177 |
| `rls-audit` | RLS Audit — Relatorio de RLS nas tabelas criticas. Restrito a admin/supervisor. | publico | sim | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 97 |
| `score-call` | — | autenticado | sim | sim | sim | src 1 / mig 0 / edge 5 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 150 |
| `score-call-attempt` | — | autenticado | sim | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 165 |
| `search-calls` | — | autenticado | — | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 223 |
| `send-notification` | — | admin/supervisor | sim | sim | — | src 2 / mig 0 / edge 1 / e2e 0 | — | 258 |
| `send-survey` | Transporte da send-survey: o corpo vive em `handler.ts`, que e importavel em teste | publico | sim | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 85 |
| `sip-config` | — | publico | sim | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | `SIP_PASSWORD`, `SIP_SERVER`, `SIP_USERNAME` | 166 |
| `suggest-shift-swaps` | — | admin/supervisor | sim | — | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 111 |
| `sync-crm-queue` | — | autenticado | sim | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 136 |
| `teams-fetch-recordings` | — | autenticado | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | `MS_CLIENT_ID`, `MS_CLIENT_SECRET`, `MS_TENANT_ID` | 207 |
| `transcribe-recording` | — | autenticado | sim | sim | — | src 2 / mig 0 / edge 1 / e2e 0 | `ELEVENLABS_API_KEY` | 239 |
| `translate-summary` | — | publico | sim | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 97 |
| `translate-utterance` | — | autenticado | sim | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 88 |
| `turn-credentials` | TURN credentials — credencial efemera para o relay do softphone (etapa 024). | publico | — | — | — | src 2 / mig 0 / edge 0 / e2e 0 | `TURN_SHARED_SECRET`, `TURN_URL` | 64 |
| `validate-geo` | — | autenticado | sim | — | sim | src 2 / mig 0 / edge 0 / e2e 0 | `IP_API_KEY` | 222 |
| `validate-ip` | — | publico | sim | — | — | src 3 / mig 0 / edge 0 / e2e 1 | — | 108 |
| `verify-voice` | — | publico | sim | sim | sim | src 3 / mig 0 / edge 0 / e2e 0 | — | 100 |
| `voice-command` | — | publico | sim | sim | sim | src 1 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 90 |
| `voice-transcribe` | — | autenticado | — | — | — | src 2 / mig 0 / edge 0 / e2e 0 | `ELEVENLABS_API_KEY` | 134 |
| `voip-anomaly-detector` | — | autenticado | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 191 |
| `voip-anomaly-remediation` | Edge Function: voip-anomaly-remediation | autenticado | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 293 |
| `voip-capacity-forecast` | — | autenticado | sim | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 179 |
| `voip-capacity-recommendations` | — | autenticado | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 213 |
| `voip-diagnostic-voice-qa` | Edge Function: voip-diagnostic-voice-qa (Onda 20) | autenticado | — | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 223 |
| `voip-executive-narrative` | Edge Function: voip-executive-narrative (Onda 20) | autenticado | — | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 210 |
| `voip-executive-summary` | Edge Function: voip-executive-summary | autenticado | sim | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 250 |
| `voip-failover-notifier` | — | header-only | sim | sim | — | src 0 / mig 0 / edge 1 / e2e 0 | — | 82 |
| `voip-load-test` | — | autenticado | sim | — | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 129 |
| `voip-quality-alerts-summary` | Edge Function: voip-quality-alerts-summary | header-only | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 108 |
| `voip-quality-forecast` | — | autenticado | — | — | — | src 1 / mig 0 / edge 1 / e2e 0 | — | 245 |
| `voip-quality-heatmap` | Edge Function: voip-quality-heatmap | header-only | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 116 |
| `voip-recommendation-history` | Edge Function: voip-recommendation-history | autenticado | — | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 125 |
| `voip-recommendation-insights` | Edge Function: voip-recommendation-insights | autenticado | — | — | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 252 |
| `voip-recommendation-simulate` | Edge Function: voip-recommendation-simulate | autenticado | — | sim | — | src 2 / mig 0 / edge 1 / e2e 0 | — | 281 |
| `voip-recommendations` | Edge Function: voip-recommendations | autenticado | sim | — | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 299 |
| `voip-sla-report` | Edge Function: voip-sla-report | header-only | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 120 |
| `voip-trunks-healthcheck` | — | header-only | sim | — | — | src 1 / mig 0 / edge 0 / e2e 0 | `FAILOVER_NOTIFY_TOKEN` | 386 |
| `voip-trunks-manage` | — | publico | sim | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 204 |
| `wavoip-call` | edge-stub-ok: NÃO implementa a API Wavoip — e não finge que implementa. | autenticado | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 65 |
| `webauthn-authenticate` | — | publico | sim | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `WEBAUTHN_ALLOWED_ORIGINS` | 232 |
| `webauthn-challenge` | Emite o desafio de autenticacao WebAuthn para um login SEM sessao ativa. | publico | sim | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | — | 137 |
| `webhook-handler` | — | publico | sim | sim | — | src 2 / mig 0 / edge 2 / e2e 0 | — | 238 |
| `whatsapp-inbound` | edge-public-ok — webhook do provedor de WhatsApp; autenticidade provada por HMAC | publico | sim | sim | — | src 0 / mig 0 / edge 2 / e2e 0 | — | 310 |
| `whatsapp-rewrite` | — | autenticado | — | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 169 |

## Funções sem chamador no repositório

Invocadas fora do repositório (cron, webhook de terceiro) ou disponíveis apenas para operação manual.

- `database-cleanup` — Transporte: so registra o corpo. Ver `handler.ts`.
- `export-data-lake`

## Funções públicas que usam `service_role`

Combinam ausência de checagem de JWT no código com bypass de RLS. Cada uma precisa de outro controle
(segredo compartilhado, assinatura HMAC, rate limit ou origem restrita) — e é onde uma auditoria de
exposição deve começar.

- `approve-password-reset`
- `auto-scorecard` (rate limit aplicado)
- `chat-widget-session` (rate limit aplicado)
- `chatbot-respond` (rate limit aplicado)
- `check-alerts`
- `check-goals`
- `compute-deal-health`
- `database-backup`
- `database-cleanup`
- `embed-kb-article` (rate limit aplicado)
- `enroll-voice` (rate limit aplicado)
- `eventos-despachante`
- `health-check`
- `ldap-sync`
- `login-attempt` (rate limit aplicado)
- `ouvir-gravacao`
- `process-digest`
- `record-consent`
- `request-password-reset` (rate limit aplicado)
- `rls-audit`
- `send-survey`
- `sip-config`
- `translate-summary` (rate limit aplicado)
- `validate-ip`
- `verify-voice` (rate limit aplicado)
- `voice-command` (rate limit aplicado)
- `voip-trunks-manage`
- `webauthn-authenticate` (rate limit aplicado)
- `webauthn-challenge` (rate limit aplicado)
- `webhook-handler`
- `whatsapp-inbound`
