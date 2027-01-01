# 11 · GLOSSÁRIO, DADOS DE REFERÊNCIA E LACUNAS

> Gerado automaticamente por AI Context Sync v1.3.2 · commit `1267c9cf65` · branch `main` · 2027-01-01 00:35 UTC
> Não edite à mão — regras humanas vão em `manual/`.

## Glossário do domínio (entidades do sistema)

| Termo | Significado / valores | Tamanho | Origem |
|---|---|---|---|
| `_c` | _(sem COMMENT ON TABLE — significado não documentado)_ | 1 colunas | migration |
| `_r` | _(sem COMMENT ON TABLE — significado não documentado)_ | 2 colunas | migration |
| `_s` | _(sem COMMENT ON TABLE — significado não documentado)_ | 4 colunas | migration |
| `account_journey_history` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `account_lockouts` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `accounts` | _(sem COMMENT ON TABLE — significado não documentado)_ | 22 colunas | migration |
| `acesso_auditoria` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `acesso_delegacao` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `acesso_papeis` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `acesso_usuario` | _(sem COMMENT ON TABLE — significado não documentado)_ | 14 colunas | migration |
| `active_sessions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `agendador_historico` | Execucoes antigas do pg_cron. Uma linha por dia, rotina e resultado; as listas guardam cada execucao, na mesma ordem. | 14 colunas | migration |
| `agent_badges` | _(sem COMMENT ON TABLE — significado não documentado)_ | 5 colunas | migration |
| `agent_devices` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `agent_goals` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `agent_ring_settings` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `agent_shifts` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `agent_skills` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `agent_status_history` | Transicoes de agents.status (etapa 296). Fonte de compute-adherence para minutos reais em atendimento; escrita exclusiva do gatilho trg_agents_status_history. | 6 colunas | migration |
| `agent_trunk_assignments` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `agent_weekly_stats` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `agents` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `ai_call_triage` | Etapa 164: triagem feita pelo analista sobre a analise de IA de uma transcricao (resolvida ou com retorno agendado). Uma linha por transcricao e analista. | 10 colunas | migration |
| `audit_logs` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `badges` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `barge_in_sessions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `battle_card_triggers` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `battle_cards` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `bitrix_departments` | _(sem COMMENT ON TABLE — significado não documentado)_ | 4 colunas | migration |
| `bitrix_users` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `blocked_access_logs` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `bot_conversations` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `cadence_enrollments` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `cadence_step_runs` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `cadence_steps` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `cadences` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `call_alerts` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `call_analyses` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `call_control_audit_logs` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `call_flows` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `call_key_moments` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `call_park_orbits` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `call_playlists` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `call_quality_metrics` | _(sem COMMENT ON TABLE — significado não documentado)_ | 21 colunas | migration |
| `call_queue_members` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `call_queues` | _(sem COMMENT ON TABLE — significado não documentado)_ | 25 colunas | migration |
| `call_recordings` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `call_records` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `call_scorecards` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `call_sessions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 21 colunas | migration |
| `call_summaries` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `call_transcriptions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `call_transcripts_searchable` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `call_translations` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `calling_hours_config` | _(sem COMMENT ON TABLE — significado não documentado)_ | 15 colunas | migration |
| `chat_sessions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `chave_mestra_alvo` | Declaração deste sistema (E039): qual tabela local é qual entidade do ecossistema. Só esta tabela muda de repo para repo. | 3 colunas | migration |
| `chave_mestra_registro` | Catálogo das chaves do dono (E039). Uma linha por entidade do ecossistema: qual coluna leva a chave, de que tipo e de qual sistema-dono. | 6 colunas | migration |
| `churn_risk_signals` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `client_errors` | Erros nao tratados do navegador (etapa 230 / A-097). Alimentada por src/lib/errorReporter.ts, lida em /admin/client-errors. | 11 colunas | migration |
| `coaching_assignments` | _(sem COMMENT ON TABLE — significado não documentado)_ | 15 colunas | migration |
| `coaching_recommendations` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `coaching_timestamps` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `compliance_rules` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `compliance_settings` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `consent_history` | _(sem COMMENT ON TABLE — significado não documentado)_ | 14 colunas | migration |
| `consent_records` | _(sem COMMENT ON TABLE — significado não documentado)_ | 16 colunas | migration |
| `contact_alerts` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `contact_engagement_patterns` | _(sem COMMENT ON TABLE — significado não documentado)_ | 16 colunas | migration |
| `contact_interactions` | Historico de interacoes por contato (chamada, e-mail, WhatsApp...). Estrutura que existia so em producao; migration criada na etapa 134. | 13 colunas | migration |
| `contacts` | _(sem COMMENT ON TABLE — significado não documentado)_ | 17 colunas | migration |
| `contratos_produzidos` | _(sem COMMENT ON TABLE — significado não documentado)_ | 5 colunas | migration |
| `conversation_messages` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `conversations` | _(sem COMMENT ON TABLE — significado não documentado)_ | 21 colunas | migration |
| `crm_field_suggestions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 14 colunas | migration |
| `crm_sync_queue` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `cultural_hints` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `customer_journey_stages` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `dashboard_goals` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `data_lake_exports` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `deal_pipeline_snapshots` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `deal_revenue_snapshots` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `deals` | _(sem COMMENT ON TABLE — significado não documentado)_ | 20 colunas | migration |
| `dialer_campaigns` | _(sem COMMENT ON TABLE — significado não documentado)_ | 22 colunas | migration |
| `dialer_favorites` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `dialer_queue` | _(sem COMMENT ON TABLE — significado não documentado)_ | 16 colunas | migration |
| `dnc_import_logs` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `dnc_list` | _(sem COMMENT ON TABLE — significado não documentado)_ | 14 colunas | migration |
| `email_tickets` | _(sem COMMENT ON TABLE — significado não documentado)_ | 14 colunas | migration |
| `entity_versions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `esperado_col` | _(sem COMMENT ON TABLE — significado não documentado)_ | 5 colunas | migration |
| `esperado_idx` | _(sem COMMENT ON TABLE — significado não documentado)_ | 5 colunas | migration |
| `esperado_pol` | _(sem COMMENT ON TABLE — significado não documentado)_ | 5 colunas | migration |
| `evento_destinos` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `evento_inbox` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `evento_inbox_erros` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `evento_publicacao_falha` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `financial_impact_daily` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | types.ts |
| `fraud_signals` | _(sem COMMENT ON TABLE — significado não documentado)_ | 14 colunas | migration |
| `gate_ctx` | _(sem COMMENT ON TABLE — significado não documentado)_ | 2 colunas | migration |
| `geo_access_logs` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `geo_restrictions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `geo_settings` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `goal_violations` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `gravacao_escutas` | Quem ouviu (ou tentou ouvir) qual gravacao e quando. So recebe linha nova; nada e alterado nem apagado. | 11 colunas | migration |
| `gravacao_transcricoes` | Situacao da transcricao de cada gravacao. Garante um envio so ao servico externo por vez. | 6 colunas | migration |
| `gravacoes_lista` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | types.ts |
| `hold_alert_settings` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `hold_events` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `holidays` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `hot_desking_stations` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `ia_uso_diario` | Chamadas de IA por funcao e dia (Sao Paulo). Quem escreve e so ia_reservar(). `teto` = o que valia na ultima chamada. | 6 colunas | migration |
| `index_drop_audit` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `index_usage` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | types.ts |
| `ip_whitelist` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `kb_article_history` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `kb_article_views` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `kb_articles` | _(sem COMMENT ON TABLE — significado não documentado)_ | 17 colunas | migration |
| `kb_categories` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `learning_completions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `learning_modules` | _(sem COMMENT ON TABLE — significado não documentado)_ | 14 colunas | migration |
| `live_assist_signals` | _(sem COMMENT ON TABLE — significado não documentado)_ | 14 colunas | migration |
| `live_sentiment_snapshots` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `login_attempts` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `manager_alerts` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `meeting_summaries` | _(sem COMMENT ON TABLE — significado não documentado)_ | 24 colunas | migration |
| `migration_rollbacks` | _(sem COMMENT ON TABLE — significado não documentado)_ | 5 colunas | migration |
| `migration_status` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | types.ts |
| `notification_preferences` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `notifications` | _(sem COMMENT ON TABLE — significado não documentado)_ | 18 colunas | migration |
| `number_porting_requests` | _(sem COMMENT ON TABLE — significado não documentado)_ | 14 colunas | migration |
| `objection_library` | _(sem COMMENT ON TABLE — significado não documentado)_ | 16 colunas | migration |
| `optimistic_lock_conflicts` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `outbox` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `outbox_entregas` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `parked_calls` | _(sem COMMENT ON TABLE — significado não documentado)_ | 17 colunas | migration |
| `password_reset_requests` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `performance_metrics` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `permissions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `playlist_items` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `queue_audio_prompts` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `queue_items` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `queue_metrics_settings` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `queue_skill_requirements` | Requisitos de habilidade que uma fila exige para distribuir por strategy = skillbased. A fila e identificada pelo name (call_queues.name). A chave do upsert do hook e (queue_name, skill_id). | 6 colunas | migration |
| `rate_limit_alerts` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `rate_limit_logs` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `rate_limit_settings` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `redaction_log` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `regras_tarefa` | _(sem COMMENT ON TABLE — significado não documentado)_ | 27 colunas | migration |
| `renewals` | _(sem COMMENT ON TABLE — significado não documentado)_ | 15 colunas | migration |
| `retencao_execucoes` | Registro de cada rodada de retencao (etapa 255): classe, linhas apagadas e horario. | 4 colunas | migration |
| `rh_colaboradores_espelho` | Espelho somente-leitura de public.colaboradores (Departamento Pessoal V3). Dono do dado: DP V3. | 16 colunas | migration |
| `rh_colaboradores_espelho_estado` | Marca d'agua do espelho de colaboradores (uma linha). Dono: edge sync-colaboradores-dp. | 6 colunas | migration |
| `ring_group_members` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `ring_groups` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `rls_audit_logs` | Logs security-related events and RLS access patterns. | 7 colunas | migration |
| `role_permissions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 4 colunas | migration |
| `routing_rules` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `saved_filters` | Filtros salvos por usuários para diferentes entidades | 8 colunas | migration |
| `scheduled_callbacks` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `schema_migrations` | Ledger de migrations aplicadas. Escrito pelo workflow de deploy, nao por migration.  | 7 colunas | migration |
| `scorecard_criteria` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `scorecard_responses` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `scorecard_templates` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `security_alerts` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `shift_swap_suggestions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `shift_templates` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `skills` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `sla_policies` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `success_plan_milestones` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `success_plans` | _(sem COMMENT ON TABLE — significado não documentado)_ | 16 colunas | migration |
| `supabase_migrations.schema_migrations` | _(sem COMMENT ON TABLE — significado não documentado)_ | 2 colunas | migration |
| `survey_responses` | _(sem COMMENT ON TABLE — significado não documentado)_ | 14 colunas | migration |
| `surveys` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `system_settings` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `t_ids` | _(sem COMMENT ON TABLE — significado não documentado)_ | 2 colunas | migration |
| `tarefa_anexos` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `tarefa_carteira` | _(sem COMMENT ON TABLE — significado não documentado)_ | 5 colunas | migration |
| `tarefa_checklist` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `tarefa_colunas` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `tarefa_comentarios` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `tarefa_config` | _(sem COMMENT ON TABLE — significado não documentado)_ | 4 colunas | migration |
| `tarefa_eventos` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `tarefa_feriados` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `tarefa_ferias` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `tarefa_inbox` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `tarefa_modelos_aviso` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `tarefa_motivos_cancelamento` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `tarefa_papeis_vagos` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `tarefa_quadros` | _(sem COMMENT ON TABLE — significado não documentado)_ | 14 colunas | migration |
| `tarefa_robo_execucoes` | _(sem COMMENT ON TABLE — significado não documentado)_ | 15 colunas | migration |
| `tarefa_robo_passos` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `tarefa_robo_versoes` | _(sem COMMENT ON TABLE — significado não documentado)_ | 4 colunas | migration |
| `tarefa_robos` | _(sem COMMENT ON TABLE — significado não documentado)_ | 16 colunas | migration |
| `tarefa_rodizio_posicao` | _(sem COMMENT ON TABLE — significado não documentado)_ | 3 colunas | migration |
| `tarefa_times_dp` | _(sem COMMENT ON TABLE — significado não documentado)_ | 3 colunas | migration |
| `tarefas` | _(sem COMMENT ON TABLE — significado não documentado)_ | 50 colunas | migration |
| `time_off_requests` | _(sem COMMENT ON TABLE — significado não documentado)_ | 13 colunas | migration |
| `toll_free_numbers` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `topic_detections` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `topic_trends` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `tracker_matches` | _(sem COMMENT ON TABLE — significado não documentado)_ | 8 colunas | migration |
| `trackers` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `transcricao_gastos` | Um registro por envio ao servico de transcricao. Reservado e incerto contam no teto do mes: na duvida, foi cobrado. | 7 colunas | migration |
| `transcricao_meses` | Avisos de transcricao ja enviados. Um por mes: perto do teto e no teto. Um por dia: servico recusando, teto mal configurado e ligacao que falhou tres vezes. | 6 colunas | migration |
| `transcricoes_antigas` | Texto das ligacoes do sistema anterior. Leitura so por transcricao_antiga(); escrita so pela carga. | 7 colunas | migration |
| `unused_indexes` | _(sem COMMENT ON TABLE — significado não documentado)_ | 5 colunas | types.ts |
| `user_allowed_ips` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `user_ip_restrictions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 5 colunas | migration |
| `user_mfa_settings` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `user_passkeys` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `user_preferences` | Preferências de notificação e áudio por usuário (E076/E077) | 13 colunas | migration |
| `user_profiles` | _(sem COMMENT ON TABLE — significado não documentado)_ | 23 colunas | migration |
| `user_roles` | _(sem COMMENT ON TABLE — significado não documentado)_ | 9 colunas | migration |
| `video_conferences` | _(sem COMMENT ON TABLE — significado não documentado)_ | 14 colunas | migration |
| `virtual_fax` | _(sem COMMENT ON TABLE — significado não documentado)_ | 17 colunas | migration |
| `voice_prints` | _(sem COMMENT ON TABLE — significado não documentado)_ | 12 colunas | migration |
| `voicemail_messages` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `voip_monitoring_settings` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `voip_quality_alerts` | _(sem COMMENT ON TABLE — significado não documentado)_ | 11 colunas | migration |
| `voip_recommendation_actions` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `voip_trunk_health_checks` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `voip_trunk_usage_metrics` | _(sem COMMENT ON TABLE — significado não documentado)_ | 15 colunas | migration |
| `voip_trunks` | _(sem COMMENT ON TABLE — significado não documentado)_ | 23 colunas | migration |
| `webauthn_challenges` | _(sem COMMENT ON TABLE — significado não documentado)_ | 6 colunas | migration |
| `webhook_flush_metrics` | _(sem COMMENT ON TABLE — significado não documentado)_ | 10 colunas | migration |
| `webhook_inbox` | Entrada dos webhooks externos (etapa 226). Chave de idempotencia (provider, event_id): o mesmo evento reenviado nao cria linha nova. Payload de cliente — apenas service_role acessa. | 12 colunas | migration |
| `webhook_secrets` | _(sem COMMENT ON TABLE — significado não documentado)_ | 5 colunas | migration |
| `whisper_messages` | _(sem COMMENT ON TABLE — significado não documentado)_ | 7 colunas | migration |
| `HealthFilter` (TS) | all \| healthy \| warning \| critical |  | `src/components/admin/extensions/ExtensionsFilters.tsx` |
| `SUPPORTED_TIMEZONES` (TS) | 'America/Sao_Paulo', 'America/Fortaleza', 'America/Manaus', 'America/Cuiaba', 'America/Bogota', 'America/Buenos_Aires', 'America/Mexico_City', 'America/New_York', 'America/Los_Angeles', 'Europe/Lisbon', 'Europe/Madrid', 'UTC', |  | `src/components/compliance/calling-hours/types.ts` |
| `DNC_REASONS` (TS) | { value: 'manual', label: 'Adição Manual' }, { value: 'customer_request', label: 'Solicitação do Cliente' }, { value: 'complaint', label: 'Reclamação' }, { value: 'legal', label: 'Determinação Legal' }, { value: 'opt_out', label: 'Opt-out' }, { value: 'wrong_number', label: 'Número Incorreto' }, { v … |  | `src/components/compliance/dnc/constants.ts` |
| `ContactSort` (TS) | recent \| name-asc \| name-desc \| company |  | `src/components/contacts/contactFiltersState.ts` |
| `ContactSourceFilter` (TS) | all \| manual \| singu \| auto |  | `src/components/contacts/contactFiltersState.ts` |
| `PAGE_SIZE_OPTIONS` (TS) | 12, 24, 48, 96 |  | `src/components/contacts/pagination.ts` |
| `DIAL_KEYS` (TS) | '1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#' |  | `src/components/dialer/phone/phone-utils.ts` |
| `Severity` (TS) | critical \| warning \| info |  | `src/components/security-alerts/severity.ts` |
| `VoiceAction` (TS) | dial \| hangup \| mute \| unmute \| redial \| history \| none |  | `src/components/voice/voice-intent.ts` |
| `VoicePhase` (TS) | idle \| listening \| processing \| speaking \| error |  | `src/components/voice/overlay/usePhaseColors.ts` |
| `UserRole` (TS) | admin \| supervisor \| agent \| viewer |  | `src/contexts/AuthContext.tsx` |
| `ReauthAction` (TS) | change_password \| change_email \| configure_mfa \| admin_action \| delete_account \| export_data \| revoke_sessions |  | `src/contexts/ReauthContext.tsx` |
| `ThemeMode` (TS) | light \| dark |  | `src/contexts/ThemeContext.tsx` |
| `ThemeSkin` (TS) | default \| midnight \| ocean \| sunset \| forest |  | `src/contexts/ThemeContext.tsx` |
| `AGENT_QUALITY_RANKING_KEY` (TS) | 'agent-quality-ranking' |  | `src/hooks/useAgentQualityRanking.ts` |
| `AcaoAtalhoChamada` (TS) | atender \| desligar \| mudo \| espera |  | `src/hooks/useAtalhosChamada.ts` |
| `DateRange` (TS) | week \| month \| 3months \| all |  | `src/hooks/useCallAnalytics.ts` |
| `DateRangePreset` (TS) | all \| today \| week \| month \| custom |  | `src/hooks/useCallHistory.ts` |
| `SentimentFilter` (TS) | all \| positive \| neutral \| negative |  | `src/hooks/useCallHistory.ts` |
| `DurationFilter` (TS) | all \| short \| medium \| long |  | `src/hooks/useCallHistory.ts` |
| `CALL_QUEUES_OVERVIEW_KEY` (TS) | 'call-queues-overview' |  | `src/hooks/useCallQueuesOverview.ts` |
| `TriagemIA` (TS) | resolved \| follow_up |  | `src/hooks/useCallTriage.ts` |
| `CLIENT_ERRORS_QUERY_KEY` (TS) | 'client-errors' |  | `src/hooks/useClientErrors.ts` |
| `ConsentChannel` (TS) | voice \| sms \| whatsapp \| email |  | `src/hooks/useConsent.ts` |
| `ConsentType` (TS) | marketing \| transactional \| recording \| data_processing |  | `src/hooks/useConsent.ts` |
| `CONTACT_INTERACTION_METRICS_KEY` (TS) | 'contact-interaction-metrics' |  | `src/hooks/useContactInteractionMetrics.ts` |
| `ConversationChannel` (TS) | voice \| whatsapp \| email \| chat \| sms |  | `src/hooks/useConversations.ts` |
| `ConversationStatus` (TS) | open \| pending \| resolved \| closed \| snoozed |  | `src/hooks/useConversations.ts` |
| `ConversationPriority` (TS) | low \| normal \| high \| urgent |  | `src/hooks/useConversations.ts` |
| `ReportPeriod` (TS) | today \| week \| month \| quarter |  | `src/hooks/useDashboardData.ts` |
| `WidgetId` (TS) | stats \| active-calls \| call-volume \| queue-status \| callbacks \| supervisor \| recent-calls \| agents-list |  | `src/hooks/useDashboardLayout.ts` |
| `DEAL_PIPELINE_TREND_QUERY_KEY` (TS) | 'deal-pipeline-trend' |  | `src/hooks/useDealPipelineTrend.ts` |
| `DEAL_STAGES` (TS) | { id: "prospecting", label: "Prospecção" }, { id: "qualification", label: "Qualificação" }, { id: "proposal", label: "Proposta" }, { id: "negotiation", label: "Negociação" }, { id: "closed_won", label: "Ganha" }, { id: "closed_lost", label: "Perdida" }, |  | `src/hooks/useDeals.ts` |
| `PeriodType` (TS) | today \| week \| month \| all |  | `src/hooks/useExecutiveDashboard.ts` |
| `ExtensionBulkAction` (TS) | bulk_assign_trunk \| bulk_force_offline \| bulk_export_csv |  | `src/hooks/useExtensionAudit.ts` |
| `AgentStatus` (TS) | available \| busy \| away \| offline \| inactive |  | `src/hooks/useExtensionsOverview.ts` |
| `HOLD_EVENTS_ORFAOS_KEY` (TS) | 'hold-events-orfaos' |  | `src/hooks/useHoldEventsOrfaos.ts` |
| `KbHistoryTone` (TS) | create \| update \| status \| neutral |  | `src/hooks/useKbArticleHistory.ts` |
| `KB_ARTICLE_HISTORY_QUERY_KEY` (TS) | 'kb-article-history' |  | `src/hooks/useKbArticleHistory.ts` |
| `MFAMethod` (TS) | totp \| phone \| both |  | `src/hooks/useMFA.ts` |
| `CallChannel` (TS) | webrtc \| wavoip \| sip |  | `src/hooks/useMultiChannelCall.ts` |
| `CallStatus` (TS) | idle \| connecting \| ringing \| active \| on-hold \| ended \| conference \| transferring |  | `src/hooks/useMultiChannelCall.ts` |
| `CallDirection` (TS) | inbound \| outbound |  | `src/hooks/useMultiChannelCall.ts` |
| `TransferType` (TS) | blind \| attended |  | `src/hooks/useMultiChannelCall.ts` |
| `NetworkStatus` (TS) | online \| unstable \| offline \| checking |  | `src/hooks/useNetworkMonitor.ts` |
| `ConflictPeriod` (TS) | 24h \| 7d \| 30d |  | `src/hooks/useOptimisticLockConflicts.ts` |
| `RedactionStatusTone` (TS) | success \| neutral \| danger |  | `src/hooks/useRedactionLog.ts` |
| `REDACTION_LOG_QUERY_KEY` (TS) | 'redaction-log' |  | `src/hooks/useRedactionLog.ts` |
| `SlaBreachKind` (TS) | first_response \| resolution \| unknown |  | `src/hooks/useSLA.ts` |
| `SipStatus` (TS) | disconnected \| connecting \| registered \| calling \| ringing \| active \| error |  | `src/hooks/useSipCall.ts` |
| `TIME_OFF_TYPES` (TS) | { value: 'vacation', label: 'Férias' }, { value: 'day_off', label: 'Folga' }, { value: 'sick_leave', label: 'Atestado médico' }, { value: 'personal', label: 'Pessoal' }, |  | `src/hooks/useTimeOff.ts` |
| `SituacaoVinculo` (TS) | completo \| falta_ramal \| falta_pessoa \| sem_vinculo \| desligado \| fora_do_dp |  | `src/hooks/useVinculosPessoas.ts` |
| `AnomalyKind` (TS) | spike \| drift \| outage |  | `src/hooks/useVoipAnomalies.ts` |
| `AnomalyMetric` (TS) | mos \| jitter \| volume |  | `src/hooks/useVoipAnomalies.ts` |
| `QAPeriod` (TS) | day \| week \| month |  | `src/hooks/useVoipDiagnosticVoiceQA.ts` |
| `NarrativePeriod` (TS) | week \| month |  | `src/hooks/useVoipExecutiveNarrative.ts` |
| `NarrativeFormat` (TS) | markdown \| plain |  | `src/hooks/useVoipExecutiveNarrative.ts` |
| `ExecutivePeriod` (TS) | day \| week \| month |  | `src/hooks/useVoipExecutiveSummary.ts` |
| `AlertsSummaryPeriod` (TS) | day \| week \| month |  | `src/hooks/useVoipQualityAlertsSummary.ts` |
| `QualityLabel` (TS) | excellent \| good \| fair \| poor \| unknown |  | `src/hooks/useVoipQualityMonitor.ts` |
| `RecommendationOutcome` (TS) | applied \| snoozed \| dismissed \| auto_applied \| suggested |  | `src/hooks/useVoipRecommendationActions.ts` |
| `HistoryPeriod` (TS) | day \| week \| month |  | `src/hooks/useVoipRecommendationHistory.ts` |
| `HistoryOutcome` (TS) | applied \| snoozed \| dismissed \| auto_applied \| suggested |  | `src/hooks/useVoipRecommendationHistory.ts` |
| `InsightsPeriod` (TS) | week \| month |  | `src/hooks/useVoipRecommendationInsights.ts` |
| `RecPeriod` (TS) | day \| week |  | `src/hooks/useVoipRecommendations.ts` |
| `RecSeverity` (TS) | info \| warning \| critical |  | `src/hooks/useVoipRecommendations.ts` |
| `RecCategory` (TS) | capacity \| quality \| infra \| process |  | `src/hooks/useVoipRecommendations.ts` |
| `RecActionType` (TS) | link \| function \| acknowledge |  | `src/hooks/useVoipRecommendations.ts` |
| `VoipProvider` (TS) | nvoip \| directcall \| totalvoice \| generic \| wavoip |  | `src/hooks/useVoipTrunks.ts` |
| `WavoipStatus` (TS) | disconnected \| connecting \| connected \| calling \| active \| error |  | `src/hooks/useWavoipCall.ts` |
| `WEBHOOK_SECRETS_QUERY_KEY` (TS) | 'webhook-secrets' |  | `src/hooks/useWebhookSecrets.ts` |
| … +64 linhas — lista completa em `context.json` | | | |

## Dados de referência (seed — planos, categorias, perfis fixos)

| Tabela | Colunas | Valores | Origem |
|---|---|---|---|
| `compliance_settings` | `setting_key, setting_value, description` | `('dnc_enabled', 'true'::jsonb, 'Bloqueia discagem para numeros na lista DNC'), ('calling_hours_enabled', 'true'::jsonb, 'Bloqueia discagem fora da janela de horario permitida'), ('lgpd_consent_required', 'true'::jsonb, 'Exige consentimento LGPD antes de contatar'), ('max_attempts_per_day', '3'::jsonb, 'Tentativas maximas por dia por contato'), ('min_interval_between_calls', '3600'::jsonb, 'Interva …` | `supabase/migrations/20261122310000_seed_compliance_baseline.sql` |
| `calling_hours_config` | `region_code, region_name, timezone, weekday_start, weekday_end, saturday_start, saturday_end, sunday_allowed, holidays_allowed, is_active` | `('BR', 'Brasil', 'America/Sao_Paulo', '09:00', '18:00', '09:00', '13:00', false, false, true), ('US', 'Estados Unidos', 'America/New_York', '08:00', '21:00', '09:00', '20:00', true, false, true) ON CONFLICT (region_code) DO UPDATE SET weekday_start = EXCLUDED.weekday_start, weekday_end = EXCLUDED.weekday_end, saturday_start = EXCLUDED.saturday_start, saturday_end = EXCLUDED.saturday_end, sunday_al …` | `supabase/migrations/20261122310000_seed_compliance_baseline.sql` |
| `holidays` | `name, date, region_code, is_national, recurring` | `('Confraternizacao Universal', '2026-01-01', 'BR', true, true), ('Carnaval', '2026-02-17', 'BR', true, false), ('Sexta-feira Santa', '2026-04-03', 'BR', true, false), ('Tiradentes', '2026-04-21', 'BR', true, true), ('Dia do Trabalho', '2026-05-01', 'BR', true, true), ('Corpus Christi', '2026-06-04', 'BR', true, false), ('Independencia', '2026-09-07', 'BR', true, true), ('Nossa Senhora Aparecida', …` | `supabase/migrations/20261122310000_seed_compliance_baseline.sql` |
| `kb_categories` | `name, slug, description, icon, sort_order, is_published` | `('Primeiros passos', 'primeiros-passos', 'Acesso, papéis e visão geral do sistema de telefonia.', 'Rocket', 1, true), ('Softphone e chamadas', 'softphone-e-chamadas', 'Fazer, receber, transferir e recuperar chamadas.', 'Phone', 2, true), ('Filas e roteamento', 'filas-e-roteamento', 'Como a chamada chega ao agente certo e como acompanhar a fila.', 'GitBranch', 3, true), ('Qualidade e coaching', 'qu …` | `supabase/migrations/20261212160000_seed_base_conhecimento.sql` |

## Auditoria de consistência (código × schema) — trate como NÃO VERIFICADO

> `status`: inclui estados só de UI/realtime (ex.: `uploading`, `SUBSCRIBED`) que nunca vão ao banco — confira o arquivo antes de concluir que falta valor no enum.

| Tipo | Problema | Onde |
|---|---|---|
| status | valor `ativo` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/admin/extensions/SeletorColaborador.tsx`<br>`compara:src/pages/Colaboradores.tsx`<br>`escreve:src/hooks/useColaboradores.ts` |
| status | valor `partial` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/admin/ldap/LDAPLogsTab.tsx`<br>`compara:src/pages/SecurityReport.tsx` |
| status | valor `verified` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/auth/ReauthDialog.tsx`<br>`compara:src/hooks/useMFA.ts`<br>`compara:src/pages/TwoFactorAuth.tsx`<br>`compara:src/pages/two-factor/DevicesCard.tsx` |
| status | valor `overdue` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/callbacks/ScheduledCallbacksList.tsx`<br>`escreve:src/components/callbacks/ScheduledCallbacksList.tsx` |
| status | valor `soon` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/callbacks/ScheduledCallbacksList.tsx`<br>`escreve:src/components/callbacks/ScheduledCallbacksList.tsx` |
| status | valor `tomorrow` para `status` usado no código não existe em nenhum enum do banco/TS | `escreve:src/components/callbacks/ScheduledCallbacksList.tsx` |
| status | valor `future` para `status` usado no código não existe em nenhum enum do banco/TS | `escreve:src/components/callbacks/ScheduledCallbacksList.tsx` |
| status | valor `operational` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/dashboard/SystemIntegrityDashboard.tsx`<br>`compara:src/pages/admin/SloDashboard.tsx`<br>`escreve:src/components/dashboard/SystemIntegrityDashboard.tsx`<br>`escreve:src/pages/admin/SloDashboard.tsx` |
| status | valor `degraded` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/dashboard/SystemIntegrityDashboard.tsx`<br>`compara:src/components/executive/VoipInfrastructureTab.tsx`<br>`compara:src/components/observability/HealthTab.tsx`<br>`compara:src/pages/admin/SloDashboard.tsx` |
| status | valor `down` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/observability/HealthTab.tsx`<br>`compara:src/hooks/useHealthCheck.ts`<br>`escreve:src/hooks/useHealthCheck.ts` |
| status | valor `accepted` para `status` usado no código não existe em nenhum enum do banco/TS | `escreve:src/hooks/useCrmFieldSuggestions.ts` |
| status | valor `SUBSCRIBED` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/hooks/useHealthCheck.ts` |
| status | valor `CHANNEL_ERROR` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/hooks/useHealthCheck.ts` |
| status | valor `TIMED_OUT` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/hooks/useHealthCheck.ts` |
| status | valor `on_hold` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/hooks/useQueueMetrics.ts` |
| status | valor `no_matches` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/hooks/useRedactionLog.ts` |
| status | valor `in_negotiation` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/hooks/useRenewals.ts` |
| status | valor `won` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/hooks/useRenewals.ts` |
| status | valor `string` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/lib/conversations/transitions.ts`<br>`compara:src/lib/scorecardTransitions.ts` |
| status | valor `number` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/lib/security-alerts-webhook-history.ts`<br>`compara:supabase/functions/_shared/resilience.ts` |
| status | valor `implemented` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/pages/SecurityReport.tsx`<br>`escreve:src/lib/security-report-data.ts` |
| status | valor `ferias` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/pages/Colaboradores.tsx` |
| status | valor `afastado` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/pages/Colaboradores.tsx` |
| status | valor `todos` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/pages/Colaboradores.tsx` |
| status | valor `disponivel` para `status` usado no código não existe em nenhum enum do banco/TS | `escreve:src/pages/Marketplace.tsx` |
| status | valor `roadmap` para `status` usado no código não existe em nenhum enum do banco/TS | `escreve:src/pages/Marketplace.tsx` |
| status | valor `beta` para `status` usado no código não existe em nenhum enum do banco/TS | `escreve:src/pages/Marketplace.tsx` |
| status | valor `loading` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/pages/VerifyEmail.tsx` |
| status | valor `sent` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:src/pages/VirtualFax.tsx` |
| status | valor `created` para `status` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/auto-scorecard/index.ts` |
| status | valor `fulfilled` para `status` usado no código não existe em nenhum enum do banco/TS | `compara:supabase/functions/health-check/index.ts` |
| status | valor `ready` para `status` usado no código não existe em nenhum enum do banco/TS | `escreve:supabase/functions/wavoip-call/index.ts` |
| status | valor `carregando` para `situacao` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/calls/TransferCallDialog.tsx` |
| status | valor `pronto` para `situacao` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/calls/TransferCallDialog.tsx` |
| status | valor `em_preparo` para `situacao` usado no código não existe em nenhum enum do banco/TS | `compara:src/hooks/useRecordings.ts`<br>`compara:src/pages/Recordings.tsx` |
| status | valor `recusada` para `situacao` usado no código não existe em nenhum enum do banco/TS | `compara:supabase/functions/transcribe-recording/index.ts`<br>`escreve:supabase/functions/transcribe-recording/transcrever.ts` |
| status | valor `configuracao_invalida` para `situacao` usado no código não existe em nenhum enum do banco/TS | `compara:supabase/functions/transcribe-recording/transcrever.ts` |
| status | valor `reservada` para `situacao` usado no código não existe em nenhum enum do banco/TS | `compara:supabase/functions/transcribe-recording/transcrever.ts` |
| status | valor `collapsed` para `state` usado no código não existe em nenhum enum do banco/TS | `compara:src/components/layout/AppSidebar.tsx`<br>`compara:src/components/ui/sidebar.tsx` |
| status | valor `expanded` para `state` usado no código não existe em nenhum enum do banco/TS | `escreve:src/components/ui/sidebar.tsx` |
| status | valor `succeeded` para `state` usado no código não existe em nenhum enum do banco/TS | `compara:src/hooks/useCallMediaInfo.ts` |
| status | valor `suspended` para `state` usado no código não existe em nenhum enum do banco/TS | `compara:src/hooks/useCriticalAlertNotifications.ts`<br>`compara:src/hooks/useHoldSoundAlert.ts`<br>`compara:src/lib/call-audio.ts`<br>`compara:src/lib/incoming-call-alert.ts` |
| status | valor `vip` para `relationship_status` usado no código não existe em nenhum enum do banco/TS | `compara:src/hooks/useContactInsights.ts` |
| coluna | coluna `adherence_percent` usada no código não existe no schema de `agent_weekly_stats` |  |
| coluna | coluna `avg_call_score` usada no código não existe no schema de `agent_weekly_stats` |  |
| coluna | coluna `agent_id` usada no código não existe no schema de `agent_shifts` |  |
| coluna | coluna `ends_at` usada no código não existe no schema de `agent_shifts` |  |
| coluna | coluna `starts_at` usada no código não existe no schema de `agent_shifts` |  |
| tabela | tabela `a` usada no código não existe nas migrations/types do repo | `scripts/ai-context/cenarios.mjs` |
| tabela | tabela `dashboard_table` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `emails` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `fantasma` usada no código não existe nas migrations/types do repo | `scripts/ai-context/cenarios.mjs` |
| tabela | tabela `fixture_table` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `ghost_table` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `payments` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `pg_class` usada no código não existe nas migrations/types do repo | `supabase/functions/rls-audit/index.ts` |
| tabela | tabela `runtime_table` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `so_teste` usada no código não existe nas migrations/types do repo | `scripts/ai-context/cenarios.mjs` |
| tabela | tabela `t` usada no código não existe nas migrations/types do repo | `scripts/ai-context/cenarios.mjs` |
| tabela | tabela `t1` usada no código não existe nas migrations/types do repo | `scripts/ai-context/cenarios.mjs` |
| tabela | tabela `tabela` usada no código não existe nas migrations/types do repo | `scripts/inventario/gerar-banco.mjs`<br>`scripts/inventario/gerar-repo.mjs` |
| tabela | tabela `tools_runtime` usada no código não existe nas migrations/types do repo | `scripts/ai-context/gerar.unit.mjs` |
| tabela | tabela `tx` usada no código não existe nas migrations/types do repo | `scripts/ai-context/cenarios.mjs` |
| rls | `battle_card_triggers`: acessada do front (2 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useBattleCardDetection.ts`<br>`src/pages/BattleCards.tsx` |
| rls | `battle_cards`: acessada do front (2 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useBattleCardDetection.ts`<br>`src/pages/BattleCards.tsx` |
| rls | `call_key_moments`: acessada do front (2 arquivo(s)) sem RLS (não encontrado) | `src/components/executive/ConversationIntelligenceCard.tsx`<br>`src/hooks/useKeyMoments.ts` |
| rls | `call_transcripts_searchable`: acessada do front (1 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useCallSession.ts` |
| rls | `coaching_timestamps`: acessada do front (3 arquivo(s)) sem RLS (não encontrado) | `src/components/call-history/CallDetailDialog.tsx`<br>`src/components/conversation-intelligence/BattleCardAlert.tsx`<br>`src/components/conversation-intelligence/CoachingTimeline.tsx` |
| rls | `financial_impact_daily`: acessada do front (1 arquivo(s)) sem RLS (não encontrado) | `src/hooks/useFinancialImpact.ts` |
| rls | `geo_access_logs`: front faz SELECT mas nenhuma política RLS permite SELECT → vai falhar/retornar vazio para usuários | `src/hooks/useGeoBlocking.ts` |
| rls | `geo_restrictions`: front faz INSERT mas nenhuma política RLS permite INSERT → vai falhar/retornar vazio para usuários | `src/hooks/useGeoBlocking.ts` |
| rls | `geo_restrictions`: front faz DELETE mas nenhuma política RLS permite DELETE → vai falhar/retornar vazio para usuários | `src/hooks/useGeoBlocking.ts` |
| rls | `geo_settings`: front faz INSERT mas nenhuma política RLS permite INSERT → vai falhar/retornar vazio para usuários | `src/hooks/useGeoBlocking.ts` |
| rls | `geo_settings`: front faz UPDATE mas nenhuma política RLS permite UPDATE → vai falhar/retornar vazio para usuários | `src/hooks/useGeoBlocking.ts` |
| rls | `gravacoes_lista`: acessada do front (2 arquivo(s)) sem RLS (não encontrado) | `src/components/call-history/CallDetailDialog.tsx`<br>`src/hooks/useRecordings.ts` |
| rls | `live_sentiment_snapshots`: acessada do front (2 arquivo(s)) sem RLS (não encontrado) | `src/components/ai/live-call/useLiveInsights.ts`<br>`src/hooks/useLiveSentiment.ts` |
| edge | edge function `a` invocada mas não existe em supabase/functions/ | `src/integrations/supabase/__tests__/client.correlation.test.ts` |
| edge | edge function `b` invocada mas não existe em supabase/functions/ | `src/integrations/supabase/__tests__/client.correlation.test.ts` |
| edge | edge function `c` invocada mas não existe em supabase/functions/ | `src/integrations/supabase/__tests__/client.correlation.test.ts` |
| edge | edge function `charge` invocada mas não existe em supabase/functions/ | `src/lib/tracing.ts` |
| edge | edge function `dashboard-edge` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| edge | edge function `fixture-edge` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| edge | edge function `ghost-edge` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| edge | edge function `inexistente` invocada mas não existe em supabase/functions/ | `scripts/ai-context/cenarios.mjs` |
| edge | edge function `minha-edge` invocada mas não existe em supabase/functions/ | `src/integrations/supabase/__tests__/client.correlation.test.ts` |
| edge | edge function `orphan-fn` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| edge | edge function `other` invocada mas não existe em supabase/functions/ | `scripts/ai-context/cenarios.mjs` |
| edge | edge function `runtime-fn` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| edge | edge function `runtime-missing` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| edge | edge function `send-email` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| edge | edge function `tools-edge` invocada mas não existe em supabase/functions/ | `scripts/ai-context/gerar.unit.mjs` |
| rpc | RPC `carga_bitrix_conferir_textos` chamada mas não definida nas migrations/types | `scripts/carga-ligacoes-bitrix/carga.py` |
| rpc | RPC `carga_bitrix_gravacoes` chamada mas não definida nas migrations/types | `scripts/carga-ligacoes-bitrix/carga.py` |
| rpc | RPC `carga_bitrix_ligacoes` chamada mas não definida nas migrations/types | `scripts/carga-ligacoes-bitrix/carga.py` |
| rpc | RPC `carga_bitrix_textos` chamada mas não definida nas migrations/types | `scripts/carga-ligacoes-bitrix/carga.py` |
| rpc | RPC `carga_bitrix_usuarios` chamada mas não definida nas migrations/types | `scripts/carga-ligacoes-bitrix/carga.py` |
| rpc | RPC `check_calling_hours` chamada mas não definida nas migrations/types | `src/components/compliance/calling-hours/useCallingHoursManager.ts`<br>`src/hooks/useDNCCompliance.ts`<br>`supabase/functions/check-calling-hours/index.ts`<br>`supabase/functions/score-call-attempt/index.ts` |
| rpc | RPC `dashboard_rpc` chamada mas não definida nas migrations/types | `scripts/ai-context/gerar.unit.mjs` |
| rpc | RPC `demo` chamada mas não definida nas migrations/types | `scripts/supabase_snapshot/test_snapshot.py` |
| rpc | RPC `fixture_rpc` chamada mas não definida nas migrations/types | `scripts/ai-context/gerar.unit.mjs` |
| rpc | RPC `fn` chamada mas não definida nas migrations/types | `scripts/supabase_snapshot/snapshot.py` |
| rpc | RPC `ghost_rpc` chamada mas não definida nas migrations/types | `scripts/ai-context/gerar.unit.mjs` |
| rpc | RPC `gravacao_arquivo` chamada mas não definida nas migrations/types | `supabase/functions/_shared/gravacao.ts` |
| rpc | RPC `gravacao_registrar_escuta` chamada mas não definida nas migrations/types | `supabase/functions/ouvir-gravacao/index.ts`<br>`supabase/functions/transcribe-recording/index.ts` |
| rpc | RPC `ia_reservar` chamada mas não definida nas migrations/types | `supabase/functions/_shared/ai-chat.ts` |
| rpc | RPC `ligacoes_com_texto` chamada mas não definida nas migrations/types | `src/components/recordings/TextoAntigo.tsx` |
| rpc | RPC `nome` chamada mas não definida nas migrations/types | `scripts/supabase_snapshot/snapshot.py` |
| rpc | RPC `r1` chamada mas não definida nas migrations/types | `scripts/ai-context/cenarios.mjs` |
| rpc | RPC `runtime_rpc` chamada mas não definida nas migrations/types | `scripts/ai-context/gerar.unit.mjs` |
| rpc | RPC `tools_rpc` chamada mas não definida nas migrations/types | `scripts/ai-context/gerar.unit.mjs` |
| rpc | RPC `transcricao_antiga` chamada mas não definida nas migrations/types | `src/components/recordings/TextoAntigo.tsx` |
| rpc | RPC `vincular_login_ramal_pessoa` chamada mas não definida nas migrations/types | `src/hooks/useVinculosPessoas.ts` |
| rpc | RPC `x` chamada mas não definida nas migrations/types | `scripts/inventario/gerar-rotas.mjs` |
| dinâmico | 1 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `scripts/inventario/gerar-banco.mjs` |
| dinâmico | 2 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `scripts/regras_negocio/generate.py` |
| dinâmico | 2 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `src/hooks/useAvatar.ts` |
| dinâmico | 2 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `src/hooks/useQueueAudioPrompts.ts` |
| dinâmico | 1 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `src/hooks/__tests__/useExtensionsOverview.coverage.test.tsx` |
| dinâmico | 1 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `supabase/functions/data-lake-flush/index.ts` |
| dinâmico | 1 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `supabase/functions/database-backup/handler.ts` |
| dinâmico | 1 chamada(s) `.from(variável)` — tabela só conhecida em runtime | `supabase/functions/global-load-test/index.ts` |
| segurança | função `check_rls_enabled` é SECURITY DEFINER sem `set search_path` (risco de escalação) | `supabase/migrations/20260515172240_fa26b542-4abd-4df6-8bf6-37088ffbe1cb.sql` |
| segurança | função `log_rls_event` é SECURITY DEFINER sem `set search_path` (risco de escalação) | `supabase/migrations/20260522202120_9602a6a5-b48f-402b-a194-f1c009763fbc.sql` |

## Lacunas — o que este contexto NÃO consegue responder (perguntas para o dono do negócio)

- Nenhuma regra manual em `manual/`: prazos, limites, exceções comerciais, quem aprova o quê — só o negócio sabe.
- `call_records.status` tem valores ['busy', 'completed', 'missed', 'no_answer', 'voicemail'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `queue_items.status` tem valores ['abandoned', 'completed', 'in_progress', 'waiting'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `agents.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `call_sessions.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `barge_in_sessions.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `scheduled_callbacks.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `dialer_campaigns.status` tem valores ['active', 'completed', 'paused', 'pending'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `dialer_queue.status` tem valores ['completed', 'dialing', 'failed', 'pending', 'skipped'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `coaching_recommendations.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `password_reset_requests.status` tem valores ['approved', 'completed', 'expired', 'pending', 'rejected'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `login_attempts.situacao` tem valores ['certa', 'conferindo', 'errada', 'indisponivel'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `dnc_import_logs.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `video_conferences.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `virtual_fax.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `number_porting_requests.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `toll_free_numbers.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `deals.stage` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `deals.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `call_scorecards.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `cadence_steps.step_order` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `cadence_steps.step_type` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `cadence_enrollments.current_step` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `cadence_enrollments.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `accounts.current_stage` tem valores ['adoption', 'at_risk', 'expansion', 'growth'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `accounts.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `renewals.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `customer_journey_stages.stage_key` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `customer_journey_stages.stage_name` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `account_journey_history.from_stage` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `account_journey_history.to_stage` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `success_plans.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `success_plan_milestones.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `agent_shifts.status` tem valores ['active', 'cancelled', 'completed', 'no_show', 'scheduled'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `time_off_requests.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `coaching_assignments.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `kb_articles.status` tem valores ['archived', 'draft', 'published'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `meeting_summaries.status` tem valores ['completed', 'failed', 'generating', 'pending'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `crm_field_suggestions.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `fraud_signals.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `redaction_log.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `voip_trunks.last_health_status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `crm_sync_queue.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `shift_swap_suggestions.status` tem valores ['approved', 'expired', 'pending', 'rejected'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `data_lake_exports.status` tem valores ['completed', 'failed', 'pending', 'processing'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `parked_calls.status` tem valores ['abandoned', 'expired', 'parked', 'retrieved'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `cadence_step_runs.step_order` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `cadence_step_runs.step_type` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `cadence_step_runs.status` tem valores ['done', 'failed', 'skipped'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `webhook_inbox.status` tem valores ['failed', 'ignored', 'processed', 'queued', 'received'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `rh_colaboradores_espelho.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `agent_status_history.status` tem valores ['available', 'away', 'busy', 'offline'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `outbox_entregas.status` tem valores ['entregue', 'enviando', 'erro', 'morto', 'pendente'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `gravacao_transcricoes.situacao` tem valores ['enviando', 'falhou', 'pronta', 'sem_fala', 'sem_texto'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `transcricao_gastos.situacao` tem valores ['cobrado', 'incerto', 'nao_cobrado', 'reservado', 'servico_recusou'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `agendador_historico.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `acesso_usuario.situacao` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `tarefa_colunas.status` tem valores ['backlog', 'cancelled', 'doing', 'done', 'todo', 'waiting'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `tarefas.status` tem valores ['backlog', 'cancelled', 'doing', 'done', 'todo', 'waiting'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `tarefas.status_mudou_em` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `tarefa_ferias.situacao` tem valores ['cancelada', 'encerrada', 'marcada'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `tarefa_robo_execucoes.status` tem valores ['erro', 'ignorada', 'morta', 'ok', 'pendente'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `tarefa_robo_passos.status` tem valores ['desfeito', 'erro', 'ok', 'pulado', 'sem_destino'] mas nenhum mapa de transições foi encontrado no código — a ordem permitida (ex.: pago → cancelado?) não está declarada.
- `conversations.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `_s.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `gravacoes_lista.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- `migration_status.status` é uma coluna de status sem enum/CHECK — os valores válidos e as transições permitidas não estão no banco.
- 207/229 tabelas sem `COMMENT ON TABLE` — o significado de negócio não está no schema: `entity_versions`, `migration_rollbacks`, `contacts`, `call_records`, `queue_items`, `agents`, `call_sessions`, `call_transcriptions`, `call_analyses`, `call_summaries`, `call_alerts`, `agent_goals` …
- Há tabelas usadas no código sem migration no repo — o schema real pode ter sido alterado pelo painel.

## Regras manuais presentes

_nenhuma — copie `manual/TEMPLATE-regras-de-negocio.md`_
