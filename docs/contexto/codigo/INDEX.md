# Contexto do projeto para agentes de IA

GERADO AUTOMATICAMENTE por scripts/ai-context/gerar.mjs — não editar à mão; será sobrescrito.
Publicado em `docs/contexto/codigo/` na branch `contexto` (gerada, nunca abra PR dela) a cada push em `main` e a cada 10 minutos pelo workflow `contexto.yml`; índice único das três fontes em `docs/contexto/00-INDEX.md`. Gere local com `node scripts/ai-context/gerar.mjs`. Commit-base: `dad74c1b4250770d66dc37b4c1c5f39bbec8678b` (2027-01-01T20:17:39-03:00).

## Como usar (leia antes de planejar ou executar qualquer tarefa)
1. **Tela/rota/menu** → `rotas.json` (url/vista/menu → arquivo → hooks → tabelas → edges; `rotas_http_backend` para APIs) e `modulos.json` (módulo inteiro + dependências entre módulos).
2. **Hook/serviço/lógica** → `hooks.json`, `logica.json` (quem usa, o que toca, se tem teste).
3. **Edge function / serverless** → `edge-functions.json` (verify_jwt, tabelas, env, quem chama, órfãs).
4. **Banco** → `banco.json` (colunas, RLS, policies, índices, FKs, triggers, cron jobs, buckets, drift migration×types, uso no código) — visão do código; para o banco vivo use o MCP.
5. **Antes de criar arquivo** → `convencoes.json` (onde ficam as coisas, nomenclatura, alias), `componentes.json` (nomes duplicados, órfãos), `grafo.json` (hubs, ciclos de import) e `grafo-graphify.json` (grafo por AST: comunidades, símbolos mais chamados, comunidade de cada arquivo).
6. **CI/scripts/deploy/env/integrações/permissões/flags** → `ferramentas.json` e `scripts.json`.
7. **Antes de abrir PR** → `testes.json` (o que tem e não tem teste, onde os testes ficam), `baseline.json` (alertas, TODOs, hotspots, últimos commits).
Os JSONs são grandes: filtre com `grep`/`jq` pelo caminho/arquivo/tabela da sua tarefa; não carregue tudo.

## Stack
- linguagens: TypeScript (1728), SQL (575), Markdown (191), JavaScript (55), JSON (16), YAML (13), Python (9), Shell (5)
- linguagem_principal: TypeScript
- framework: React
- backend_http: n/d
- bundler: Vite
- roteador: react-router
- banco: Supabase
- testes: vitest, playwright
- ui: tailwind, radix/shadcn
- estado: react-query
- gerenciador_pacotes: bun
- node: >=20.19.0
- python: n/d
- deploy: vercel
- monorepo: n/d
- pastas_fonte: src

## Números
| item | qtd |
|---|---|
| arquivos_total | 2611 |
| arquivos_codigo | 1791 |
| linhas_codigo | 239029 |
| rotas | 110 |
| rotas_http_backend | 11 |
| vistas_por_id | 0 |
| itens_menu | 103 |
| modulos | 88 |
| componentes | 467 |
| hooks | 221 |
| edge_functions | 100 |
| tabelas | 191 |
| migrations | 412 |
| cron_jobs | 36 |
| testes | 787 |
| workflows | 12 |
| scripts | 56 |
| docs_md | 191 |

## Onde ficam as coisas
- telas: src/pages (108), src/routes (1)
- componentes: src/components (327), src/pages (132), src/contexts (6)
- hooks: src/hooks (200), src/components (12), src/contexts (6)
- servicos_logica: src/lib (94), src/integrations (3), scripts/carga-ligacoes-bitrix (2)
- testes: co-localizado (__tests__) (629), tests/ (19), co-localizado (*.test) (16)
- edge_functions: supabase/functions
- migrations: supabase/migrations
- scripts: scripts/ci (18), scripts/diagnostico (12), scripts/inventario (7)
- docs: docs (6), (raiz) (5), .github (1)
- nomenclatura: {"componentes":"PascalCase (91%)","hooks":"use + PascalCase","servicos":"camelCase (51%)","edge_functions":"kebab-case (100%)","tabelas":"snake_case (90%)"}
- instruções para agentes no repo: AGENTS.md, CLAUDE.md

## Módulos (menu → domínio)
| módulo | itens de menu | telas/rotas | arquivos | hooks locais | edges | tabelas |
|---|---|---|---|---|---|---|
| components/admin | 0 | 0 | 26 | 22 | 2 | 13 |
| components/ai | 0 | 0 | 7 | 3 | 2 | 3 |
| components/auth | 0 | 0 | 8 | 13 | 3 | 6 |
| components/calls | 0 | 0 | 26 | 49 | 18 | 29 |
| components/compliance | 0 | 0 | 19 | 3 | 0 | 8 |
| components/contacts | 0 | 0 | 14 | 6 | 2 | 4 |
| components/conversation-intelligence | 0 | 0 | 7 | 5 | 2 | 5 |
| components/dashboard | 0 | 0 | 12 | 19 | 2 | 8 |
| components/dialer | 0 | 0 | 16 | 25 | 6 | 20 |
| components/executive | 0 | 0 | 18 | 29 | 6 | 22 |
| components/gamification | 0 | 0 | 8 | 3 | 0 | 7 |
| components/layout | 0 | 0 | 9 | 264 | 76 | 160 |
| components/navigation | 0 | 0 | 5 | 0 | 0 | 0 |
| components/network | 0 | 0 | 17 | 17 | 15 | 3 |
| components/observability | 0 | 0 | 6 | 0 | 0 | 0 |
| components/queue-alerts | 0 | 0 | 8 | 1 | 0 | 1 |
| components/queues | 0 | 0 | 7 | 23 | 6 | 20 |
| components/ranking | 0 | 0 | 6 | 1 | 0 | 5 |
| components/security-alerts | 0 | 0 | 11 | 0 | 0 | 0 |
| components/settings | 0 | 0 | 7 | 8 | 2 | 5 |
| components/supervisor | 0 | 0 | 11 | 3 | 0 | 6 |
| components/ui | 0 | 0 | 42 | 7 | 0 | 0 |
| components/voice | 0 | 0 | 7 | 4 | 2 | 1 |
| contexts | 0 | 0 | 6 | 21 | 6 | 16 |
| hooks | 0 | 0 | 194 | 247 | 61 | 138 |
| hooks/auth | 0 | 0 | 5 | 5 | 1 | 2 |
| lib | 0 | 0 | 65 | 144 | 35 | 85 |
| lib/validation | 0 | 0 | 5 | 7 | 1 | 0 |
| pages | 90 | 96 | 96 | 228 | 76 | 149 |
| pages/admin | 9 | 9 | 18 | 44 | 5 | 21 |
| pages/call-analytics | 0 | 0 | 7 | 1 | 0 | 2 |
| pages/marketing | 2 | 4 | 4 | 0 | 0 | 0 |
| pages/roles | 0 | 0 | 6 | 1 | 0 | 3 |
| pages/two-factor | 0 | 0 | 5 | 0 | 0 | 0 |
| routes | 0 | 1 | 3 | 251 | 78 | 158 |

## Rotas (url → arquivo)
- `/` [tela] → src/pages/marketing/Landing.tsx
- `/*` [tela] → src/pages/NotFound.tsx
- `/accounts` [tela] → src/pages/Accounts.tsx
- `/admin/client-errors` [tela] → src/pages/admin/ClientErrors.tsx
- `/admin/database-health` [tela] → src/pages/admin/DatabaseHealth.tsx
- `/admin/extensions` [tela] → src/pages/admin/ExtensionsAdmin.tsx
- `/admin/security-alerts` [tela] → src/pages/admin/SecurityAlerts.tsx
- `/admin/security-audit` [tela] → src/pages/admin/SecurityAuditDashboard.tsx
- `/admin/slo` [tela] → src/pages/admin/SloDashboard.tsx
- `/admin/voice-quality` [tela] → src/pages/admin/VoiceQuality.tsx
- `/admin/voip-trunks` [tela] → src/pages/admin/VoipTrunksAdmin.tsx
- `/admin/webhook-health` [tela] → src/pages/admin/WebhookHealth.tsx
- `/agent-assist` [tela] → src/pages/AgentAssist.tsx
- `/ai` [tela] → src/pages/AIAssistant.tsx
- `/alert-history` [tela] → src/pages/AlertHistory.tsx
- `/alerts` [tela] → src/pages/Alerts.tsx
- `/analytics` [tela] → src/pages/CallAnalytics.tsx
- `/audit-logs` [tela] → src/pages/AuditLogs.tsx
- `/battle-cards` [tela] → src/pages/BattleCards.tsx
- `/blf` [tela] → src/pages/BlfBoard.tsx
- `/blocked-access-logs` [tela] → src/pages/BlockedAccessLogs.tsx
- `/cadences` [tela] → src/pages/Cadences.tsx
- `/call-flow-designer` [tela] → src/pages/CallFlowDesigner.tsx
- `/call-history` [tela] → src/routes/CallHistoryAlias.tsx
- `/call-library` [tela] → src/pages/CallLibrary.tsx
- `/call-park` [tela] → src/pages/CallPark.tsx
- `/call-queues` [tela] → src/pages/CallQueues.tsx
- `/callbacks` [tela] → src/pages/Callbacks.tsx
- `/calls` [tela] → src/pages/Calls.tsx
- `/chat-widget` [tela] → src/pages/ChatWidget.tsx
- `/coaching` [tela] → src/pages/Coaching.tsx
- `/colaboradores` [tela] → src/pages/Colaboradores.tsx
- `/compliance` [tela] → src/pages/Compliance.tsx
- `/concurrency-conflicts` [tela] → src/pages/ConcurrencyConflicts.tsx
- `/contacts` [tela] → src/pages/Contacts.tsx
- `/contacts/insights` [tela] → src/pages/ContactInsights.tsx
- `/dashboard` [tela] → src/pages/Index.tsx
- `/deals` [tela] → src/pages/Deals.tsx
- `/dialer` [tela] → src/pages/Dialer.tsx
- `/dialer/predictive` [tela] → src/pages/PredictiveDialer.tsx
- `/discador` [tela] → src/pages/PhoneDialer.tsx
- `/executive` [tela] → src/pages/ExecutiveDashboard.tsx
- `/external-recordings-import` [tela] → src/pages/ExternalRecordingsImport.tsx
- `/financial-impact` [tela] → src/pages/FinancialImpact.tsx
- `/forgot-password` [tela] → src/pages/ForgotPassword.tsx
- `/gamification` [tela] → src/pages/Gamification.tsx
- `/geo-blocking` [tela] → src/pages/GeoBlocking.tsx
- `/history` [tela] → src/pages/CallHistory.tsx
- `/hold-alerts` [tela] → src/pages/HoldAlerts.tsx
- `/hold-metrics` [tela] → src/pages/HoldMetrics.tsx
- `/hold-settings` [tela] → src/pages/HoldAlertSettings.tsx
- `/hot-desking` [tela] → src/pages/HotDesking.tsx
- `/inbox` [tela] → src/pages/Inbox.tsx
- `/ip-whitelist` [tela] → src/pages/IPWhitelist.tsx
- `/knowledge` [tela] → src/pages/Knowledge.tsx
- `/landing` [tela] → src/pages/marketing/Landing.tsx
- `/ldap-sync` [tela] → src/pages/LDAPSync.tsx
- `/learning` [tela] → src/pages/Learning.tsx
- `/login` [tela] → src/pages/Login.tsx
- `/marketplace` [tela] → src/pages/Marketplace.tsx
- `/meeting-summaries` [tela] → src/pages/MeetingSummaries.tsx
- `/multi-device-ring` [tela] → src/pages/MultiDeviceRing.tsx
- `/network-diagnostics` [tela] → src/pages/NetworkDiagnostics.tsx
- `/notifications` [tela] → src/pages/NotificationCenter.tsx
- `/number-porting` [tela] → src/pages/NumberPorting.tsx
- `/observability` [tela] → src/pages/ObservabilityDashboard.tsx
- `/onboarding` [tela] → src/pages/Onboarding.tsx
- `/outbound-compliance` [tela] → src/pages/OutboundCompliance.tsx
- `/passkeys` [tela] → src/pages/Passkeys.tsx
- `/password-reset-approval` [tela] → src/pages/PasswordResetApproval.tsx
- `/permissions` [tela] → src/pages/Permissions.tsx
- `/pricing` [tela] → src/pages/marketing/Pricing.tsx
- `/qr-provisioning` [tela] → src/pages/QRProvisioning.tsx
- `/queue-dashboard` [tela] → src/pages/QueueMetricsDashboard.tsx
- `/queue-metrics-settings` [tela] → src/pages/QueueMetricsAlertSettings.tsx
- `/ranking` [tela] → src/pages/AgentRanking.tsx
- `/rate-limit` [tela] → src/pages/RateLimitDashboard.tsx
- `/recordings` [tela] → src/pages/Recordings.tsx
- `/register` [tela] → src/pages/Register.tsx
- `/renewals` [tela] → src/pages/Renewals.tsx
- `/reports` [tela] → src/pages/Reports.tsx
- `/reset-password` [tela] → src/pages/ResetPassword.tsx
- `/ring-groups` [tela] → src/pages/RingGroups.tsx
- `/roles` [tela] → src/pages/Roles.tsx
- `/routing-rules` [tela] → src/pages/RoutingRules.tsx
- `/scheduling` [tela] → src/pages/Scheduling.tsx
- `/scorecards` [tela] → src/pages/Scorecards.tsx
- `/security` [tela] → src/pages/SecurityDashboard.tsx
- `/security-monitoring` [tela] → src/pages/SecurityMonitoring.tsx
- `/security-report` [tela] → src/pages/SecurityReport.tsx
- `/sessions` [tela] → src/pages/SessionManagement.tsx
- `/settings` [tela] → src/pages/Settings.tsx
- `/shift-swap-suggestions` [tela] → src/pages/ShiftSwapSuggestions.tsx
- `/skills` [tela] → src/pages/Skills.tsx
- `/sla-policies` [tela] → src/pages/SLAPolicies.tsx
- `/sla-violations` [tela] → src/pages/SlaViolations.tsx
- `/status` [tela] → src/pages/Status.tsx
- `/success-plans` [tela] → src/pages/SuccessPlans.tsx
- `/toll-free-numbers` [tela] → src/pages/TollFreeNumbers.tsx
- `/topic-detection` [tela] → src/pages/TopicDetection.tsx
- `/trackers` [tela] → src/pages/Trackers.tsx
- `/translation-center` [tela] → src/pages/TranslationCenter.tsx
- `/two-factor-auth` [tela] → src/pages/TwoFactorAuth.tsx
- `/unauthorized` [tela] → src/pages/Unauthorized.tsx
- `/verify-email` [tela] → src/pages/VerifyEmail.tsx
- `/video-conference` [tela] → src/pages/VideoConference.tsx
- `/virtual-fax` [tela] → src/pages/VirtualFax.tsx
- `/voice-security` [tela] → src/pages/VoiceSecurity.tsx
- `/voicemail` [tela] → src/pages/Voicemail.tsx
- `/vs/3cplus` [tela] → src/pages/marketing/VsThreeCPlus.tsx

## Rotas HTTP de backend
- `GET /{t}` → scripts/ai-context/cenarios.mjs
- `GET /a` → scripts/ai-context/cenarios.mjs
- `GET /a` → scripts/ai-context/cenarios.mjs
- `POST /b` → scripts/ai-context/cenarios.mjs
- `POST /b` → scripts/ai-context/cenarios.mjs
- `DELETE /c` → scripts/ai-context/cenarios.mjs
- `PUT /d` → scripts/ai-context/cenarios.mjs
- `GET /items` → scripts/ai-context/gerar.unit.mjs
- `GET /u` → scripts/ai-context/cenarios.mjs
- `GET /users` → scripts/ai-context/cenarios.mjs
- `POST /users/:id` → scripts/ai-context/cenarios.mjs

## Vistas por id (menu/ViewRouter → arquivo)
- (nenhum)

## Edge functions
- `analyze-call` — tabelas: -; chamada por 1 arquivo(s) do front
- `analyze-contact-profile` — tabelas: contact_interactions, contacts; chamada por 1 arquivo(s) do front
- `analyze-live-utterance` — tabelas: compliance_rules, live_assist_signals, objection_library; chamada por 1 arquivo(s) do front
- `analyze-sentiment` — tabelas: call_summaries; chamada por 1 arquivo(s) do front
- `analyze-talk-ratio` — tabelas: -; chamada por 2 arquivo(s) do front
- `approve-password-reset` (verify_jwt=false) — tabelas: audit_logs, password_reset_requests; chamada por 1 arquivo(s) do front
- `auto-scorecard` (verify_jwt=false) — tabelas: call_scorecards, call_sessions, scorecard_criteria, scorecard_responses, scorecard_templates; chamada por 0 arquivo(s) do front, por SQL/cron
- `chat-widget-session` (verify_jwt=false) — tabelas: agents, chat_sessions, conversation_messages, conversations, routing_rules; chamada por 1 arquivo(s) do front
- `chatbot-respond` — tabelas: bot_conversations, chat_sessions, conversation_messages, conversations, kb_articles, system_settings; chamada por 1 arquivo(s) do front
- `check-alerts` — tabelas: call_alerts; chamada por 1 arquivo(s) do front
- `check-calling-hours` — tabelas: -; chamada por 1 arquivo(s) do front
- `check-contact-alerts` — tabelas: contact_alerts, contacts; chamada por 2 arquivo(s) do front
- `check-dnc` — tabelas: -; chamada por 1 arquivo(s) do front
- `check-goals` — tabelas: call_alerts, call_sessions, dashboard_goals, goal_violations, queue_metrics_settings; chamada por 1 arquivo(s) do front
- `check-hold-alerts` — tabelas: call_alerts, hold_alert_settings, hold_events; chamada por 1 arquivo(s) do front
- `check-queue-metrics` (verify_jwt=false) — tabelas: call_alerts, call_sessions, queue_metrics_settings; chamada por 1 arquivo(s) do front
- `cleanup-lock-conflicts` (verify_jwt=false) — tabelas: -; chamada por 0 arquivo(s) do front, por SQL/cron
- `cleanup-recordings` (verify_jwt=false) — tabelas: -; chamada por 0 arquivo(s) do front, por SQL/cron
- `compute-account-health` — tabelas: accounts, call_sessions, call_summaries, churn_risk_signals, survey_responses; chamada por 1 arquivo(s) do front
- `compute-adherence` — tabelas: agent_shifts, agent_status_history; chamada por 1 arquivo(s) do front
- `compute-best-time` — tabelas: contact_engagement_patterns, contacts; chamada por 1 arquivo(s) do front
- `compute-deal-health` — tabelas: call_key_moments, call_sessions, call_summaries, deals; chamada por 1 arquivo(s) do front
- `data-lake-flush` (verify_jwt=false) — tabelas: data_lake_exports, user_profiles; chamada por 0 arquivo(s) do front, por SQL/cron
- `database-backup` — tabelas: audit_logs; chamada por 1 arquivo(s) do front
- `database-cleanup` — tabelas: audit_logs; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `detect-churn-risk` — tabelas: accounts, call_key_moments, call_sessions, call_summaries, churn_risk_signals; chamada por 1 arquivo(s) do front
- `detect-key-moments` — tabelas: call_key_moments; chamada por 2 arquivo(s) do front
- `dialer-pacing-tick` (verify_jwt=false) — tabelas: -; chamada por 1 arquivo(s) do front, por SQL/cron
- `elevenlabs-conversation-token` — tabelas: -; chamada por 1 arquivo(s) do front
- `embed-kb-article` — tabelas: kb_articles; chamada por 1 arquivo(s) do front
- `enforce-sla` — tabelas: calling_hours_config, conversations, holidays, notifications, sla_policies; chamada por 1 arquivo(s) do front
- `enroll-voice` — tabelas: voice_prints; chamada por 1 arquivo(s) do front
- `eventos-despachante` (verify_jwt=false) — tabelas: -; chamada por 0 arquivo(s) do front
- `export-data-lake` — tabelas: -; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `extract-crm-fields` — tabelas: contacts, crm_field_suggestions; chamada por 2 arquivo(s) do front
- `forecast-call-volume` — tabelas: call_sessions; chamada por 1 arquivo(s) do front
- `forecast-deals` — tabelas: deals; chamada por 1 arquivo(s) do front
- `fuzz-test-runner` (verify_jwt=false) — tabelas: user_roles; chamada por 1 arquivo(s) do front
- `generate-coaching` — tabelas: agent_goals, agents, call_sessions, call_summaries, call_transcriptions, coaching_recommendations, coaching_timestamps; chamada por 1 arquivo(s) do front, por SQL/cron
- `generate-coaching-plan` — tabelas: call_sessions; chamada por 1 arquivo(s) do front
- `generate-coaching-track` (verify_jwt=false) — tabelas: agents, call_sessions, coaching_assignments, notifications, user_profiles; chamada por 1 arquivo(s) do front, por SQL/cron
- `generate-meeting-summary` — tabelas: call_sessions, call_transcriptions, meeting_summaries; chamada por 2 arquivo(s) do front
- `generate-summary` — tabelas: -; chamada por 1 arquivo(s) do front
- `global-load-test` — tabelas: -; chamada por 1 arquivo(s) do front
- `health-check` (verify_jwt=false) — tabelas: notification_preferences, notifications, user_roles, voip_trunk_health_checks, webhook_flush_metrics; chamada por 3 arquivo(s) do front
- `ldap-sync` (verify_jwt=false) — tabelas: audit_logs, contacts, system_settings; chamada por 1 arquivo(s) do front
- `login-attempt` (verify_jwt=false) — tabelas: -; chamada por 2 arquivo(s) do front
- `notify-blocked-ip` — tabelas: -; chamada por 1 arquivo(s) do front
- `notify-new-device` — tabelas: -; chamada por 1 arquivo(s) do front
- `ocr-virtual-fax` — tabelas: virtual_fax; chamada por 1 arquivo(s) do front
- `ouvir-gravacao` — tabelas: -; chamada por 1 arquivo(s) do front
- `process-digest` — tabelas: notification_preferences, notifications; chamada por 1 arquivo(s) do front
- `realtime-analysis` — tabelas: -; chamada por 1 arquivo(s) do front
- `record-consent` — tabelas: consent_records, user_profiles; chamada por 1 arquivo(s) do front
- `redact-sensitive-audio` — tabelas: call_transcriptions, redaction_log; chamada por 1 arquivo(s) do front
- `request-password-reset` (verify_jwt=false) — tabelas: password_reset_requests, security_alerts; chamada por 1 arquivo(s) do front
- `rls-audit` — tabelas: rls_audit_logs; chamada por 1 arquivo(s) do front
- `score-call` — tabelas: call_scorecards, call_sessions, call_summaries, call_transcripts_searchable, scorecard_criteria, scorecard_responses; chamada por 1 arquivo(s) do front
- `score-call-attempt` — tabelas: contact_engagement_patterns; chamada por 1 arquivo(s) do front
- `search-calls` — tabelas: call_key_moments, call_transcripts_searchable; chamada por 1 arquivo(s) do front
- `send-notification` — tabelas: notification_preferences, notifications; chamada por 1 arquivo(s) do front
- `send-survey` — tabelas: survey_responses, surveys; chamada por 1 arquivo(s) do front
- `sip-config` — tabelas: agent_trunk_assignments, user_profiles; chamada por 1 arquivo(s) do front
- `suggest-shift-swaps` — tabelas: agent_shifts, agent_weekly_stats, shift_swap_suggestions, user_roles; chamada por 1 arquivo(s) do front
- `sync-crm-queue` (verify_jwt=false) — tabelas: crm_sync_queue; chamada por 1 arquivo(s) do front
- `teams-fetch-recordings` — tabelas: -; chamada por 1 arquivo(s) do front
- `transcribe-recording` (verify_jwt=false) — tabelas: call_transcriptions, tracker_matches, trackers; chamada por 1 arquivo(s) do front
- `translate-summary` — tabelas: call_summaries; chamada por 1 arquivo(s) do front
- `translate-utterance` — tabelas: call_translations; chamada por 1 arquivo(s) do front
- `turn-credentials` — tabelas: -; chamada por 1 arquivo(s) do front
- `validate-geo` — tabelas: geo_access_logs, geo_restrictions, geo_settings, security_alerts; chamada por 2 arquivo(s) do front
- `validate-ip` — tabelas: blocked_access_logs, ip_whitelist, user_allowed_ips, user_ip_restrictions; chamada por 1 arquivo(s) do front
- `verify-voice` — tabelas: call_sessions, fraud_signals, voice_prints; chamada por 1 arquivo(s) do front
- `voice-command` — tabelas: -; chamada por 1 arquivo(s) do front
- `voice-transcribe` — tabelas: -; chamada por 2 arquivo(s) do front
- `voip-anomaly-detector` — tabelas: call_quality_metrics; chamada por 1 arquivo(s) do front
- `voip-anomaly-remediation` — tabelas: voip_recommendation_actions; chamada por 1 arquivo(s) do front
- `voip-capacity-forecast` — tabelas: call_sessions; chamada por 1 arquivo(s) do front
- `voip-capacity-recommendations` — tabelas: agents; chamada por 1 arquivo(s) do front
- `voip-diagnostic-voice-qa` — tabelas: call_quality_metrics, voip_quality_alerts, voip_recommendation_actions; chamada por 1 arquivo(s) do front
- `voip-executive-narrative` — tabelas: call_quality_metrics, voip_quality_alerts, voip_recommendation_actions; chamada por 1 arquivo(s) do front
- `voip-executive-summary` — tabelas: call_quality_metrics, call_sessions, voip_quality_alerts; chamada por 1 arquivo(s) do front
- `voip-failover-notifier` (verify_jwt=false) — tabelas: agent_trunk_assignments, notifications, voip_trunks; chamada por 0 arquivo(s) do front
- `voip-load-test` — tabelas: call_quality_metrics; chamada por 0 arquivo(s) do front — **ÓRFÃ**
- `voip-quality-alerts-summary` — tabelas: voip_quality_alerts; chamada por 1 arquivo(s) do front
- `voip-quality-forecast` — tabelas: call_quality_metrics; chamada por 1 arquivo(s) do front
- `voip-quality-heatmap` — tabelas: call_quality_metrics; chamada por 1 arquivo(s) do front
- `voip-recommendation-history` — tabelas: voip_recommendation_actions; chamada por 1 arquivo(s) do front
- `voip-recommendation-insights` — tabelas: call_quality_metrics, voip_recommendation_actions; chamada por 1 arquivo(s) do front
- `voip-recommendation-simulate` — tabelas: call_quality_metrics, voip_quality_alerts; chamada por 1 arquivo(s) do front
- `voip-recommendations` — tabelas: call_quality_metrics, call_sessions, voip_quality_alerts; chamada por 1 arquivo(s) do front
- `voip-sla-report` — tabelas: call_quality_metrics; chamada por 1 arquivo(s) do front
- `voip-trunks-healthcheck` — tabelas: agent_trunk_assignments, voip_trunk_health_checks, voip_trunks; chamada por 1 arquivo(s) do front
- `voip-trunks-manage` — tabelas: agent_trunk_assignments, call_control_audit_logs, voip_trunks; chamada por 1 arquivo(s) do front
- `wavoip-call` — tabelas: -; chamada por 1 arquivo(s) do front
- `webauthn-authenticate` (verify_jwt=false) — tabelas: audit_logs, user_passkeys, webauthn_challenges; chamada por 1 arquivo(s) do front
- `webauthn-challenge` (verify_jwt=false) — tabelas: user_passkeys, user_profiles, webauthn_challenges; chamada por 1 arquivo(s) do front
- `webhook-handler` (verify_jwt=false) — tabelas: audit_logs; chamada por 0 arquivo(s) do front
- `whatsapp-inbound` (verify_jwt=false) — tabelas: agents, contacts, conversation_messages, conversations, routing_rules; chamada por 0 arquivo(s) do front
- `whatsapp-rewrite` — tabelas: -; chamada por 1 arquivo(s) do front

## Cron jobs (pg_cron / vercel)
- `cadence-tick` */15 * * * * (20261128100000_cadence_tick_motor.sql)
- `cleanup-lock-conflicts-weekly` 0 3 * * 0 → edge cleanup-lock-conflicts (20261205160000_jobs_sem_host_literal_restantes.sql)
- `cleanup-recordings-daily` 45 3 * * * → edge cleanup-recordings (20261205160000_jobs_sem_host_literal_restantes.sql)
- `crm-sync-queue` */5 * * * * (20261128123000_crm_sync_queue_cron_guard.sql)
- `cron-watchdog-hourly` 5 * * * * (20261129220000_queue_health_watchdog.sql)
- `daily-cleanup-old-logs` 15 3 * * * (20261212150000_reagendar_jobs_manutencao.sql)
- `daily-indices-sem-uso` 50 3 * * * (20261212150000_reagendar_jobs_manutencao.sql)
- `data-lake-flush-daily` 0 3 * * * → edge data-lake-flush (20261205150000_jobs_sem_host_literal.sql)
- `deal-pipeline-snapshot-daily` 5 3 * * * (20261126120000_deal_pipeline_snapshots.sql)
- `dialer-pacing-tick` * * * * * → edge dialer-pacing-tick (20261205160000_jobs_sem_host_literal_restantes.sql)
- `enforce-sla` */10 * * * * (20261205001000_enforce_sla_cron.sql)
- `generate-coaching-tracks-daily` 15 3 * * * → edge generate-coaching-track (20261205160000_jobs_sem_host_literal_restantes.sql)
- `hello-eventos-despachante-1min` * * * * * (20261219234500_barramento_kit_01922_eventos.sql)
- `purge-webhook-inbox` 20 4 * * * (20261129240000_webhook_inbox.sql)
- `quarterly-reset-index-stats` 0 6 1 1,4,7,10 * (20261212150000_reagendar_jobs_manutencao.sql)
- `queue-metrics-check` */5 * * * * (20261205140000_queue_metrics_cron_sem_host_literal.sql)
- `retencao_logs_diaria` 20 4 * * * (20261205005000_retencao_logs_por_classe.sql)
- `retencao-logs-diaria` 5 4 * * * (20261204240000_retencao_logs_em_lotes.sql)
- `sync-colaboradores-dp-hourly` 20 * * * * (20261212180000_sync_colaboradores_dp_no_banco.sql)
- `sync-colaboradores-dp-limpar-respostas` 25 * * * * (20261206210000_espelho_colaboradores_dp.sql)
- `transcrever-novas` */5 * * * * (20261227070000_transcricao_automatica.sql)
- `vacuum-hot-audit-logs` 30 4 * * 0 (20261212150000_reagendar_jobs_manutencao.sql)
- `vacuum-hot-call-control-audit-logs` 48 4 * * 0 (20261212150000_reagendar_jobs_manutencao.sql)
- `vacuum-hot-call-quality-metrics` 34 4 * * 0 (20261212150000_reagendar_jobs_manutencao.sql)
- `vacuum-hot-call-sessions` 40 4 * * 0 (20261212150000_reagendar_jobs_manutencao.sql)
- `vacuum-hot-dialer-queue` 42 4 * * 0 (20261212150000_reagendar_jobs_manutencao.sql)
- `vacuum-hot-login-attempts` 46 4 * * 0 (20261212150000_reagendar_jobs_manutencao.sql)
- `vacuum-hot-notifications` 38 4 * * 0 (20261212150000_reagendar_jobs_manutencao.sql)
- `vacuum-hot-performance-metrics` 32 4 * * 0 (20261212150000_reagendar_jobs_manutencao.sql)
- `vacuum-hot-rate-limit-logs` 36 4 * * 0 (20261212150000_reagendar_jobs_manutencao.sql)
- `vacuum-hot-voip-quality-alerts` 44 4 * * 0 (20261212150000_reagendar_jobs_manutencao.sql)
- `voip-trunks-healthcheck` */5 * * * * (20261205002000_trunk_health_cron.sql)
- `weekly-bloat-monitor` 0 5 * * 0 (20261212150000_reagendar_jobs_manutencao.sql)
- `weekly-idle-index-monitor` 30 5 * * 0 (20261212150000_reagendar_jobs_manutencao.sql)
- `weekly-pgss-reset` 0 4 * * 0 (20261212150000_reagendar_jobs_manutencao.sql)
- `weekly-vacuum-analyze-hot-tables` 30 4 * * 0 (20260711194708_409831f1-bcdb-4529-ae31-eece4fe2a6e2.sql)

## Integrações externas
- SDKs: Supabase, react-query, zod
- hosts mais citados: test.invalid, hello-v3.vercel.app, cfmlmcdyjuotqobjapng.supabase.co, mock.supabase.co, lovable.dev, api.deepseek.com, banco.invalid, exemplo.invalid, exemplo.test, openrouter.ai, api.elevenlabs.io, api.resend.com, x.supabase.co, callcenterpro.app, ex.com
- webhooks recebidos: approve-password-reset, auto-scorecard, chat-widget-session, check-queue-metrics, cleanup-lock-conflicts, cleanup-recordings, data-lake-flush, dialer-pacing-tick, eventos-despachante, fuzz-test-runner, generate-coaching-track, health-check, ldap-sync, login-attempt, request-password-reset, sync-crm-queue, transcribe-recording, voip-failover-notifier, webauthn-authenticate, webauthn-challenge, webhook-handler, whatsapp-inbound
- env de integração (só nomes): CLEANUP_CRON_TOKEN, COACHING_CRON_TOKEN, DATA_LAKE_CRON_TOKEN, DEEPSEEK_API_KEY, DIALER_CRON_TOKEN, ELEVENLABS_AGENT_ID, ELEVENLABS_API_KEY, EMAIL_WEBHOOK_SECRET, FAILOVER_NOTIFY_TOKEN, IP_API_KEY, MS_CLIENT_ID, MS_CLIENT_SECRET, OPENROUTER_API_KEY, PROMO_EVENTOS_CRON_SECRET, QUEUE_METRICS_CRON_TOKEN, RECORDINGS_CRON_TOKEN, RESEND_API_KEY, SUPABASE_ACCESS_TOKEN, TESTE_CRON_TOKEN, TURN_SHARED_SECRET, WAVOIP_TOKEN, WAVOIP_WEBHOOK_SECRET, WEBHOOK_ENFORCE_EMAIL_INBOUND_SIGNATURE

## Permissões / papéis
- papéis no código: admin (47), agent (38), alert (26), user (24), button (18), system (17), supervisor (12), status (7), viewer (7), group (6), img (6), dialog (5), article (3), authenticated (3), checkbox (2), customer (2), navigation (2), region (2), string (2), tab (2), combobox (1), god (1), link (1), log (1), menuitem (1), owner (1), progressbar (1), radio (1), searchbox (1), switch (1), tablist (1)
- enums de papel: app_role: admin|supervisor|agent|viewer
- guards: src/components/auth/ProtectedRoute.tsx · rotas protegidas: 0 · públicas: /, /*, /accounts, /admin/client-errors, /admin/database-health, /admin/extensions, /admin/security-alerts, /admin/security-audit, /admin/slo, /admin/voice-quality, /admin/voip-trunks, /admin/webhook-health, /agent-assist, /ai, /alert-history, /alerts, /analytics, /audit-logs, /battle-cards, /blf, /blocked-access-logs, /cadences, /call-flow-designer, /call-history, /call-library, /call-park, /call-queues, /callbacks, /calls, /chat-widget, /coaching, /colaboradores, /compliance, /concurrency-conflicts, /contacts, /contacts/insights, /dashboard, /deals, /dialer, /dialer/predictive, /discador, /executive, /external-recordings-import, /financial-impact, /forgot-password, /gamification, /geo-blocking, /history, /hold-alerts, /hold-metrics, /hold-settings, /hot-desking, /inbox, /ip-whitelist, /knowledge, /landing, /ldap-sync, /learning, /login, /marketplace, /meeting-summaries, /multi-device-ring, /network-diagnostics, /notifications, /number-porting, /observability, /onboarding, /outbound-compliance, /passkeys, /password-reset-approval, /permissions, /pricing, /qr-provisioning, /queue-dashboard, /queue-metrics-settings, /ranking, /rate-limit, /recordings, /register, /renewals, /reports, /reset-password, /ring-groups, /roles, /routing-rules, /scheduling, /scorecards, /security, /security-monitoring, /security-report, /sessions, /settings, /shift-swap-suggestions, /skills, /sla-policies, /sla-violations, /status, /success-plans, /toll-free-numbers, /topic-detection, /trackers, /translation-center, /two-factor-auth, /unauthorized, /verify-email, /video-conference, /virtual-fax, /voice-security, /voicemail, /vs/3cplus
- feature flags: novo-inbox

## Alertas (baseline.json → alertas)
- rotas_sem_arquivo: 0
- componentes_ambiguos: 0
- menu_sem_destino: 2 — ex.: FAQ -> /landing#faq, Soluções -> /landing#solucoes
- edges_orfas: 3 — ex.: database-cleanup, export-data-lake, voip-load-test
- edges_chamadas_sem_pasta: 0
- tabelas_sem_rls: 3 — ex.: migration_rollbacks, transcricao_gastos, transcricao_meses
- tabelas_usadas_sem_definicao: 0
- tabelas_com_drift_migration_vs_types: 0
- rpcs_sem_definicao: 3 — ex.: tarefas_api_atualizar, tarefas_api_listar, tarefas_processar_evento
- componentes_orfaos: 0
- componentes_com_nome_duplicado: 3 — ex.: KpiCards, Skeleton, Toaster
- scripts_orfaos: 0
- env_usadas_nao_declaradas: 1 — ex.: DEV
- ciclos_de_import: 2
- possiveis_segredos_no_codigo: 0

## Grafo de código (graphify)
- 15278 nós · 38152 arestas · 1296 comunidades · grafo do commit `dad74c1b`
- comunidades maiores: comBackendFalso (390), lucide-react (353), vitest (310), usePageTitle (267), react (248), buildCorsHeaders (237), cn (210), supabase/client.ts (205), supabase (201), A-283 — Extração de campos CRM sem gatilho manual (171), Onda 6 — Performance (236–258, 23 etapas) (152), @tanstack/react-query (148)
- símbolos mais chamados: cn() (src/lib/utils.ts), usePageTitle() (src/hooks/usePageTitle.ts), comBackendFalso() (supabase/functions/_shared/testing/backend-falso.ts), buildCorsHeaders() (supabase/functions/_shared/cors.ts), safeFormatDatePtBR() (src/lib/safe-date.ts), chaveServico() (supabase/functions/_shared/chaves.ts), useAuthContext() (src/contexts/AuthContext.tsx), getCorrelationId() (supabase/functions/_shared/errors.ts), q() (scripts/supabase_snapshot/snapshot.py), safeFormatDistanceToNow() (src/lib/safe-date.ts), internalErrorResponse() (supabase/functions/_shared/errors.ts), traceHeaders() (src/lib/tracing.ts)
- consulta local: `graphify query "<pergunta>"`, `graphify path "<A>" "<B>"`, `graphify explain "<X>"`

## Hotspots (arquivos mais alterados, 90 dias)
- docs/qa/05-PROGRESSO.md (59)
- docs/edge-functions/README.md (46)
- supabase/migrations/manifest.json (30)
- docs/audits/auditoria-pendencias-2026-12-05.md (20)
- docs/qa/04-PLANO.md (17)
- .github/workflows/ci.yml (15)
- package.json (12)
- docs/agentes/telefonia-voip.md (11)
- src/integrations/supabase/types.ts (10)
- src/pages/Recordings.tsx (10)
- .env.example (9)
- bun.lock (9)
- docs/agentes/banco.md (9)
- src/pages/HoldMetrics.tsx (8)
- .github/workflows/deploy-edge.yml (7)

## Workflows
- `banco-virgem.yml` — Banco virgem (recriar do zero) (pull_request, workflow_dispatch)
- `cancel-runs-obsoletos.yml` — Cancelar runs obsoletos (workflow_run)
- `ci.yml` — CI (pull_request, push)
- `contexto.yml` — Contexto para agentes de IA (10 min) (push, schedule, workflow_dispatch; cron 3 * * * *)
- `deploy-edge-functions.yml` — Deploy edge function (workflow_dispatch)
- `deploy-edge.yml` — Deploy edge functions (push, workflow_dispatch)
- `deploy-watchdog.yml` — Deploy Watchdog (schedule, workflow_dispatch; cron */30 * * * *)
- `inventario-estado-semanal.yml` — Inventário do estado real (semanal) (schedule, workflow_dispatch; cron 23 10 * * 1)
- `migrations.yml` — Aplicar migration (manual) (pull_request, schedule, workflow_dispatch; cron 0 12 * * 1)
- `prova-login.yml` — Prova de login (workflow_dispatch)
- `prova-ramal.yml` — Prova do ramal (workflow_dispatch)
- `remover-edge-function.yml` — Remover edge function publicada (workflow_dispatch)

## Scripts npm
- `dev`: `vite`
- `build`: `vite build`
- `build:dev`: `vite build`
- `preview`: `vite preview`
- `lint`: `eslint .`
- `lint:fix`: `eslint . --fix`
- `type-check`: `tsc --noEmit`
- `contexto:ia`: `node scripts/ai-context/gerar.mjs --out docs/contexto/codigo`
- `contexto:ia:test`: `node --test scripts/ai-context/gerar.unit.mjs`
- `contexto:regras`: `python3 scripts/regras_negocio/generate.py --repo . --out docs/contexto/regras --profile regras --schema-snapshot docs/contexto/supabase --index-path docs/contexto/00-INDEX.md --no-pointer`
- `contexto:regras:test`: `python3 scripts/regras_negocio/test_generate.py`
- `contexto:banco`: `python3 scripts/supabase_snapshot/snapshot.py`
- `contexto:banco:test`: `python3 scripts/supabase_snapshot/test_snapshot.py`
- `inventario:rotas`: `node scripts/inventario/gerar-rotas.mjs`
- `inventario:edges`: `node scripts/inventario/gerar-repo.mjs`
- `inventario:banco`: `node scripts/inventario/gerar-banco.mjs`

## Documentos (raiz e docs/)
- `.github/SECURITY.md` — Security Policy (35 linhas)
- `AGENTS.md` — AGENTS.md — Hello V3 (173 linhas)
- `CLAUDE.md` (2 linhas)
- `ESTADO_ATUAL.md` — Estado Atual do Sistema — Auditoria de Estado (351 linhas)
- `README.md` — 📞 Bitrix Call Connect - VoIP Enterprise & AI Intelligence (79 linhas)
- `SYSTEM_FEATURES.md` — 📋 Levantamento Completo de Funcionalidades do Sistema (362 linhas)
- `docs/BANCO-FORA-DO-AR.md` — Banco fora do ar — as 26 migrations recentes da main, medidas pelo objeto (126 linhas)
- `docs/CONTEXTO-PARA-AGENTES.md` — Contexto para agentes de IA — leia ANTES de qualquer tarefa (41 linhas)
- `docs/LEVANTA_FUNCIONALIDADES_SISTEMA.md` — 📊 Inventário Exaustivo de Funcionalidades e Roadmap - VoIP Enterprise (84 linhas)
- `docs/auditoria-branches-261231.md` — Auditoria de branches remotas: 31/12/2026 (106 linhas)
- `docs/bitrix-mapeamento-champions-singu.md` — Hello_V3 — Mapeamento Bitrix24 → Champions + Singu (291 linhas)
- `docs/prod-readiness.md` (97 linhas)
- subpastas de docs/: docs/adr (53), docs/plano-execucao-2026-12-25 (27), docs/qa (20), docs/estado (19), docs/pendencias (12), docs/agentes (8), docs/audits (7), docs/audit (5), docs/auditoria-design (4), docs/runbooks (3), docs/contexto (2), docs/analises (1), docs/arquivo (1), docs/banco (1), docs/contratos (1), docs/db (1), docs/edge-functions (1), docs/garimpo (1), docs/observabilidade (1), docs/resgate-bd-docker (1)


## Últimos commits
- 2027-01-01 `dad74c1` docs(banco): conciliacao das 30 migrations da main com a producao (#1103)
- 2027-01-01 `2ecda35` fix(e527): dialogo de confirmacao dentro da tela e ajustes de contraste e celular (#1102)
- 2027-01-01 `1324085` fix(auth): passkey aceita a assinatura real do aparelho (E195/AUT-3) (#1097)
- 2027-01-01 `5781609` fix(permissoes): separador fora do uuid e conferencia de linhas gravadas (E196/AUTZ-4) (#1100)
- 2027-01-01 `3d978a1` fix(a11y): fechamento da E527, contraste, foco, celular e confirmacao de exclusao (#1099)
- 2027-01-01 `cda64b5` test(e424): cobre consentimento, adiamento, falha e concorrencia na fila da campanha (#1098)
- 2027-01-01 `6160ace` fix(e039): historico de ligacoes segue a equipe das gravacoes (#1096)
- 2026-12-31 `f5c99f4` ci(guards): liga as travas de contrato e de verify_jwt das edge functions (#1090)
- 2026-12-31 `1267c9c` fix(edge): trava de IP e pais no login antes de emitir o token (#1095)
- 2026-12-31 `cac01e6` fix(e424): numero bloqueado com formatacao diferente deixa de ser discado (#1094)
- 2026-12-31 `4bef5c0` fix(e527): rotulo do codigo SMS e teto de linhas no historico de bloqueios (#1093)
- 2026-12-31 `26f3432` fix(e527): dashboard executivo filtra resumos no banco e historico de alertas mostra erro de leitura (#1092)
- 2026-12-31 `384e695` usar as chaves novas do Supabase (#1083)
- 2026-12-31 `c9b8737` fix(supervisor): sair da chamada, busca por origem e som das notificacoes (#1089)
- 2026-12-31 `3dd2f1e` feat(gamificacao): gestor direto e administrador dao e tiram medalha na tela (#1088)

## Arquivos deste diretório
- `docs/contexto/codigo/rotas.json`
- `docs/contexto/codigo/modulos.json`
- `docs/contexto/codigo/componentes.json`
- `docs/contexto/codigo/hooks.json`
- `docs/contexto/codigo/edge-functions.json`
- `docs/contexto/codigo/banco.json`
- `docs/contexto/codigo/ferramentas.json`
- `docs/contexto/codigo/scripts.json`
- `docs/contexto/codigo/testes.json`
- `docs/contexto/codigo/logica.json`
- `docs/contexto/codigo/grafo.json`
- `docs/contexto/codigo/grafo-arestas.json`
- `docs/contexto/codigo/convencoes.json`
- `docs/contexto/codigo/grafo-graphify.json`
- `docs/contexto/codigo/baseline.json`
- `docs/contexto/codigo/manifest.json` (commit, data, hashes, erros — único arquivo com data/hora)
