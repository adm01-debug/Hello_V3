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
| `analyze-call` | — | autenticado | — | sim | sim | src 3 / mig 0 / edge 2 / e2e 1 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 163 |
| `analyze-contact-profile` | — | autenticado | — | sim | sim | src 1 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 138 |
| `analyze-live-utterance` | — | autenticado | — | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 285 |
| `analyze-sentiment` | `Deno.serve`, e nao o `serve` do std: o teste de acesso pega o handler por `capturarHandler`. | autenticado | — | sim | sim | src 1 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 139 |
| `analyze-talk-ratio` | — | publico | — | sim | — | src 3 / mig 0 / edge 0 / e2e 0 | — | 181 |
| `approve-password-reset` | — | publico | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | `APP_SITE_URL` | 138 |
| `auto-scorecard` | Auto-Scorecard — Gera scorecard automático via IA para chamadas com resumo | publico | — | sim | sim | src 0 / mig 2 / edge 3 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 283 |
| `chat-widget-session` | — | publico | — | sim | sim | src 2 / mig 0 / edge 2 / e2e 0 | — | 253 |
| `chatbot-respond` | — | publico | — | sim | sim | src 2 / mig 0 / edge 1 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 289 |
| `check-alerts` | — | publico | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 122 |
| `check-calling-hours` | Edge function ausente: existiam apenas os testes. Sem ela o discador nao tinha | autenticado | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 52 |
| `check-contact-alerts` | — | autenticado | — | — | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 101 |
| `check-dnc` | Edge function ausente: existiam apenas os testes. As regras de negocio | autenticado | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 50 |
| `check-goals` | — | publico | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 288 |
| `check-hold-alerts` | — | header-only | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 115 |
| `check-queue-metrics` | — | autenticado | — | — | — | src 1 / mig 1 / edge 0 / e2e 0 | — | 261 |
| `cleanup-lock-conflicts` | Desativada de proposito: conflito de edicao e registro e nao se apaga (regra do dono, 12/2026). | publico | — | — | — | src 0 / mig 1 / edge 0 / e2e 0 | — | 16 |
| `cleanup-recordings` | Desativada de proposito: gravacao de ligacao nao se apaga (regra do dono, 12/2026). | publico | — | — | — | src 0 / mig 1 / edge 0 / e2e 0 | — | 22 |
| `compute-account-health` | Compute account health score 0-100 from deterministic signals | autenticado | — | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 177 |
| `compute-adherence` | — | autenticado | — | sim | — | src 1 / mig 0 / edge 1 / e2e 0 | — | 102 |
| `compute-best-time` | — | autenticado | — | sim | — | src 1 / mig 0 / edge 2 / e2e 0 | — | 142 |
| `compute-deal-health` | — | publico | — | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 113 |
| `data-lake-flush` | edge-public-ok — invocado por cron (`pg_cron` com service_role) ou admin autenticado. | header-only | — | sim | — | src 0 / mig 2 / edge 2 / e2e 0 | — | 191 |
| `database-backup` | Transporte: so registra o corpo. Ver `handler.ts`. | publico | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 77 |
| `database-cleanup` | Transporte: so registra o corpo. Ver `handler.ts`. | publico | — | — | — | src 0 / mig 0 / edge 0 / e2e 0 | — | 61 |
| `detect-churn-risk` | Detect churn risk signals deterministically + persist + bump churn score | autenticado | — | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 195 |
| `detect-key-moments` | — | autenticado | — | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 202 |
| `dialer-pacing-tick` | Tick do discador preditivo — invocado por pg_cron a cada minuto ou manualmente. | autenticado | — | — | — | src 2 / mig 1 / edge 0 / e2e 0 | — | 75 |
| `elevenlabs-conversation-token` | — | autenticado | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | `ELEVENLABS_AGENT_ID`, `ELEVENLABS_API_KEY` | 102 |
| `embed-kb-article` | — | publico | — | sim | sim | src 2 / mig 0 / edge 1 / e2e 0 | `OPENROUTER_API_KEY` | 180 |
| `enforce-sla` | Transporte da enforce-sla: o corpo vive em `handler.ts`, que e importavel em teste | header-only | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 234 |
| `enroll-voice` | — | publico | — | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | — | 171 |
| `eventos-despachante` | Edge `eventos-despachante`: entrega a outbox aos destinos, assinada. | publico | — | — | — | src 0 / mig 0 / edge 2 / e2e 0 | `PROMO_EVENTOS_CRON_SECRET` | 43 |
| `export-data-lake` | — | publico | — | — | — | src 0 / mig 0 / edge 0 / e2e 0 | — | 38 |
| `extract-crm-fields` | — | autenticado | — | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 206 |
| `forecast-call-volume` | — | autenticado | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 87 |
| `forecast-deals` | — | autenticado | — | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 90 |
| `fuzz-test-runner` | — | autenticado | — | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 146 |
| `generate-coaching` | — | autenticado | — | sim | sim | src 1 / mig 1 / edge 1 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 285 |
| `generate-coaching-plan` | Coaching Copilot — Gera plano semanal de coaching baseado nas últimas chamadas do agente | header-only | — | sim | sim | src 1 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 116 |
| `generate-coaching-track` | — | header-only | — | — | — | src 1 / mig 1 / edge 0 / e2e 0 | — | 168 |
| `generate-meeting-summary` | — | autenticado | — | sim | sim | src 3 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 279 |
| `generate-summary` | — | autenticado | — | sim | sim | src 1 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 101 |
| `global-load-test` | — | autenticado | — | — | — | src 2 / mig 0 / edge 0 / e2e 0 | `ALLOW_LOAD_TEST` | 155 |
| `health-check` | Health check consolidado — endpoint publico de status dos componentes (so leitura agregada) | publico | — | — | — | src 3 / mig 0 / edge 0 / e2e 0 | — | 195 |
| `ldap-sync` | — | publico | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | `LDAP_ALLOW_SELF_SIGNED` | 381 |
| `login-attempt` | — | publico | — | sim | sim | src 5 / mig 0 / edge 2 / e2e 1 | `IP_API_KEY` | 217 |
| `notify-blocked-ip` | — | publico | — | sim | sim | src 1 / mig 0 / edge 0 / e2e 0 | `ADMIN_EMAIL`, `FROM_EMAIL`, `RESEND_API_KEY` | 228 |
| `notify-new-device` | — | publico | — | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `FROM_EMAIL`, `RESEND_API_KEY` | 261 |
| `ocr-virtual-fax` | `Deno.serve` no lugar do `serve` do std: o harness de teste (`capturarHandler`) so | autenticado | — | sim | sim | src 2 / mig 0 / edge 2 / e2e 0 | `OPENROUTER_API_KEY` | 135 |
| `ouvir-gravacao` | Ouvir gravacao: unico caminho ate o audio de uma ligacao. | publico | — | sim | — | src 2 / mig 0 / edge 1 / e2e 0 | — | 99 |
| `process-digest` | — | publico | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 94 |
| `realtime-analysis` | — | autenticado | — | sim | sim | src 1 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 136 |
| `record-consent` | Transporte da record-consent: o corpo vive em `handler.ts`, que e importavel em teste | publico | — | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 162 |
| `redact-sensitive-audio` | `Deno.serve` no lugar do `serve` do std: o teste de acesso que a main trouxe | autenticado | — | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | — | 165 |
| `request-password-reset` | — | publico | — | sim | sim | src 1 / mig 0 / edge 0 / e2e 0 | — | 178 |
| `rls-audit` | RLS Audit — Relatorio de RLS nas tabelas criticas. Restrito a admin/supervisor. | publico | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 98 |
| `score-call` | — | autenticado | — | sim | sim | src 1 / mig 0 / edge 5 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 151 |
| `score-call-attempt` | — | autenticado | — | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 166 |
| `search-calls` | — | autenticado | — | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 224 |
| `send-notification` | — | admin/supervisor | — | sim | — | src 2 / mig 0 / edge 1 / e2e 0 | — | 259 |
| `send-survey` | Transporte da send-survey: o corpo vive em `handler.ts`, que e importavel em teste | publico | — | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 86 |
| `sip-config` | — | publico | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | `SIP_PASSWORD`, `SIP_SERVER`, `SIP_USERNAME` | 167 |
| `suggest-shift-swaps` | — | admin/supervisor | — | — | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 112 |
| `sync-crm-queue` | — | autenticado | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 137 |
| `teams-fetch-recordings` | — | autenticado | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | `MS_CLIENT_ID`, `MS_CLIENT_SECRET`, `MS_TENANT_ID` | 208 |
| `transcribe-recording` | — | autenticado | sim | sim | — | src 2 / mig 0 / edge 2 / e2e 0 | `ELEVENLABS_API_KEY` | 240 |
| `translate-summary` | — | publico | — | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 98 |
| `translate-utterance` | — | autenticado | — | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 89 |
| `turn-credentials` | TURN credentials — credencial efemera para o relay do softphone (etapa 024). | publico | — | — | — | src 2 / mig 0 / edge 0 / e2e 0 | `TURN_SHARED_SECRET`, `TURN_URL` | 64 |
| `validate-geo` | — | autenticado | — | — | sim | src 2 / mig 0 / edge 3 / e2e 0 | `IP_API_KEY` | 223 |
| `validate-ip` | — | publico | — | — | — | src 3 / mig 0 / edge 4 / e2e 1 | — | 109 |
| `verify-voice` | — | publico | — | sim | sim | src 3 / mig 0 / edge 0 / e2e 0 | — | 101 |
| `voice-command` | — | publico | — | sim | sim | src 1 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 91 |
| `voice-transcribe` | — | autenticado | — | — | — | src 2 / mig 0 / edge 0 / e2e 0 | `ELEVENLABS_API_KEY` | 135 |
| `voip-anomaly-detector` | — | autenticado | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 192 |
| `voip-anomaly-remediation` | Edge Function: voip-anomaly-remediation | autenticado | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 294 |
| `voip-capacity-forecast` | — | autenticado | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 180 |
| `voip-capacity-recommendations` | — | autenticado | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 218 |
| `voip-diagnostic-voice-qa` | Edge Function: voip-diagnostic-voice-qa (Onda 20) | autenticado | — | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 224 |
| `voip-executive-narrative` | Edge Function: voip-executive-narrative (Onda 20) | autenticado | — | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 211 |
| `voip-executive-summary` | Edge Function: voip-executive-summary | autenticado | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 251 |
| `voip-failover-notifier` | — | header-only | — | sim | — | src 0 / mig 0 / edge 2 / e2e 0 | — | 83 |
| `voip-load-test` | — | autenticado | — | — | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 130 |
| `voip-quality-alerts-summary` | Edge Function: voip-quality-alerts-summary | header-only | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 109 |
| `voip-quality-forecast` | — | autenticado | — | — | — | src 1 / mig 0 / edge 2 / e2e 0 | — | 246 |
| `voip-quality-heatmap` | Edge Function: voip-quality-heatmap | header-only | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 117 |
| `voip-recommendation-history` | Edge Function: voip-recommendation-history | autenticado | — | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 126 |
| `voip-recommendation-insights` | Edge Function: voip-recommendation-insights | autenticado | — | — | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 253 |
| `voip-recommendation-simulate` | Edge Function: voip-recommendation-simulate | autenticado | — | sim | — | src 2 / mig 0 / edge 1 / e2e 0 | — | 282 |
| `voip-recommendations` | Edge Function: voip-recommendations | autenticado | — | — | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 300 |
| `voip-sla-report` | Edge Function: voip-sla-report | header-only | — | sim | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 121 |
| `voip-trunks-healthcheck` | — | header-only | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | `FAILOVER_NOTIFY_TOKEN` | 393 |
| `voip-trunks-manage` | — | publico | — | sim | — | src 2 / mig 0 / edge 0 / e2e 0 | — | 205 |
| `wavoip-call` | edge-stub-ok: NÃO implementa a API Wavoip — e não finge que implementa. | autenticado | — | — | — | src 1 / mig 0 / edge 0 / e2e 0 | — | 66 |
| `webauthn-authenticate` | — | publico | — | sim | sim | src 2 / mig 0 / edge 1 / e2e 0 | `IP_API_KEY`, `WEBAUTHN_ALLOWED_ORIGINS` | 265 |
| `webauthn-challenge` | Emite o desafio de autenticacao WebAuthn para um login SEM sessao ativa. | publico | — | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | — | 138 |
| `webhook-handler` | — | publico | — | sim | — | src 2 / mig 0 / edge 2 / e2e 0 | — | 239 |
| `whatsapp-inbound` | edge-public-ok — webhook do provedor de WhatsApp; autenticidade provada por HMAC | publico | — | sim | — | src 0 / mig 0 / edge 3 / e2e 0 | — | 311 |
| `whatsapp-rewrite` | — | autenticado | — | sim | sim | src 2 / mig 0 / edge 0 / e2e 0 | `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY` | 170 |

## Funções sem chamador no repositório

Invocadas fora do repositório (cron, webhook de terceiro) ou disponíveis apenas para operação manual.

- `database-cleanup` — Transporte: so registra o corpo. Ver `handler.ts`.
- `export-data-lake`

## Funções públicas que usam `service_role`

Combinam ausência de checagem de JWT no código com bypass de RLS. Cada uma precisa de outro controle
(segredo compartilhado, assinatura HMAC, rate limit ou origem restrita) — e é onde uma auditoria de
exposição deve começar.

Nenhuma.
