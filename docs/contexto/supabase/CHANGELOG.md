# CHANGELOG do snapshot Supabase

Diff semântico gerado a cada coleta em que algo mudou.

## 2027-01-01 12:16 UTC

- **edge functions** alterado (2): `approve-password-reset`, `webauthn-authenticate`

## 2027-01-01 05:12 UTC

- **functions** adicionado (5): `public.ligacao_meus_vinculos()`, `public.ligacao_minha_ref()`, `public.ligacao_nomes_visiveis()`, `public.ligacao_ve_equipe()`, `public.ligacao_ve_tudo()`
- **functions** alterado (4): `public.get_call_history_with_summaries(p_limit integer, p_offset integer, p_search text, p_status text, p_sentiment text)`, `public.gravacao_colaboradores_visiveis()`, `public.gravacao_papel()`, `public.gravacao_ve_todas()`
- **lints** adicionado (1): `policy_auth_fn_not_wrapped:public.call_sessions.historico_por_equipe`
- **policies (RLS)** adicionado (1): `public.call_sessions.ligacoes_leitura_por_papel`
- **policies (RLS)** alterado (1): `public.call_sessions.historico_por_equipe`

## 2027-01-01 04:14 UTC

- **functions** alterado (5): `public.gravacao_atendentes_visiveis()`, `public.gravacao_colaboradores_visiveis()`, `public.gravacao_papel()`, `public.gravacao_ve_todas()`, `public.logins_visiveis()`

## 2027-01-01 01:13 UTC

- **edge functions** alterado (2): `login-attempt`, `webauthn-authenticate`

## 2026-12-31 22:13 UTC

- **functions** alterado (3): `public.add_to_dnc(p_phone text, p_reason text, p_source text, p_notes text, p_expires_at timestamp with time zone)`, `public.check_dnc(p_phone text)`, `public.telefone_normalizado(p_phone text)`

## 2026-12-31 18:56 UTC

- **edge functions** alterado (100): `analyze-call`, `analyze-contact-profile`, `analyze-live-utterance`, `analyze-sentiment`, `analyze-talk-ratio`, `approve-password-reset`, `auto-scorecard`, `chat-widget-session`, `chatbot-respond`, `check-alerts`, `check-calling-hours`, `check-contact-alerts`, `check-dnc`, `check-goals`, `check-hold-alerts`, `check-queue-metrics`, `cleanup-lock-conflicts`, `cleanup-recordings`, `compute-account-health`, `compute-adherence`, `compute-best-time`, `compute-deal-health`, `data-lake-flush`, `database-backup`, `database-cleanup`, `detect-churn-risk`, `detect-key-moments`, `dialer-pacing-tick`, `elevenlabs-conversation-token`, `embed-kb-article`, `enforce-sla`, `enroll-voice`, `eventos-despachante`, `export-data-lake`, `extract-crm-fields`, `forecast-call-volume`, `forecast-deals`, `fuzz-test-runner`, `generate-coaching`, `generate-coaching-plan` … (+60)

## 2026-12-31 17:38 UTC

- **edge functions** alterado (16): `analyze-call`, `analyze-contact-profile`, `analyze-live-utterance`, `analyze-sentiment`, `auto-scorecard`, `chatbot-respond`, `detect-key-moments`, `extract-crm-fields`, `generate-coaching`, `generate-meeting-summary`, `generate-summary`, `realtime-analysis`, `score-call`, `voip-diagnostic-voice-qa`, `voip-executive-narrative`, `whatsapp-rewrite`

## 2026-12-31 15:23 UTC

- **colunas** adicionado (31): `public.agendador_historico.arquivado_em`, `public.agendador_historico.command`, `public.agendador_historico.database`, `public.agendador_historico.dia`, `public.agendador_historico.fins`, `public.agendador_historico.id`, `public.agendador_historico.inicios`, `public.agendador_historico.jobid`, `public.agendador_historico.pids`, `public.agendador_historico.quantidade`, `public.agendador_historico.return_message`, `public.agendador_historico.runids`, `public.agendador_historico.status`, `public.agendador_historico.username`, `public.agendador_historico_linhas.command`, `public.agendador_historico_linhas.database`, `public.agendador_historico_linhas.end_time`, `public.agendador_historico_linhas.job_pid`, `public.agendador_historico_linhas.jobid`, `public.agendador_historico_linhas.return_message`, `public.agendador_historico_linhas.runid`, `public.agendador_historico_linhas.start_time`, `public.agendador_historico_linhas.status`, `public.agendador_historico_linhas.username`, `public.indicadores_360_chaves.ativo`, `public.indicadores_360_chaves.chave_hash`, `public.indicadores_360_chaves.criado_em`, `public.indicadores_360_chaves.empresa_id`, `public.indicadores_360_chaves.expira_em`, `public.indicadores_360_chaves.id`, `public.indicadores_360_chaves.nome`
- **config: auth_config** alterado (1): `auth_config`
- **constraints** adicionado (4): `public.agendador_historico.agendador_historico_listas_iguais`, `public.agendador_historico.agendador_historico_pkey`, `public.indicadores_360_chaves.indicadores_360_chaves_chave_hash_key`, `public.indicadores_360_chaves.indicadores_360_chaves_pkey`
- **functions** adicionado (9): `public.agendador_arquivar()`, `public.check_calling_hours(p_region_code text, p_data date, p_hora time without time zone)`, `public.claim_next_dialer_contact(p_campaign_id uuid, p_agora timestamp with time zone)`, `public.indicadores_360_hello(desde timestamp with time zone)`, `public.indicadores_360_hello(p_chave text)`, `public.pode_discar(p_phone text, p_agora timestamp with time zone)`, `public.publica_lead_captado()`, `public.telefone_normalizado(p_phone text)`, `public.vincular_login_ramal_pessoa(p_login uuid, p_ramal uuid, p_pessoa uuid, p_confirmar boolean)`
- **functions** removido (1): `public.claim_next_dialer_contact(p_campaign_id uuid)`
- **functions** alterado (9): `public.check_calling_hours(p_region_code text)`, `public.check_cron_health()`, `public.check_dnc(p_phone text)`, `public.eventos_publicar(p_tipo text, p_origem text, p_dados jsonb, p_ids jsonb, p_chave_unica text, p_versao integer)`, `public.is_admin()`, `public.log_audit_event(p_action text, p_resource_type text, p_resource_id text, p_details jsonb)`, `public.publica_contato_registrado()`, `public.publica_ligacao_registrada()`, `public.registro_recusa_apagar()`
- **grants** adicionado (3): `public.agendador_historico:service_role`, `public.agendador_historico_linhas:service_role`, `public.indicadores_360_chaves:service_role`
- **indexes** adicionado (4): `public.agendador_historico_pkey`, `public.idx_agendador_historico_dia`, `public.indicadores_360_chaves_chave_hash_key`, `public.indicadores_360_chaves_pkey`
- **lints** adicionado (3): `rls_no_policies:public.agendador_historico`, `rls_no_policies:public.indicadores_360_chaves`, `rpc_anon_executable:public.indicadores_360_hello(desde timestamp with time zone)`
- **tabelas** adicionado (2): `public.agendador_historico`, `public.indicadores_360_chaves`
- **triggers** adicionado (3): `public.agendador_historico.registro_nao_apaga`, `public.agendador_historico.registro_nao_trunca`, `public.call_sessions.z_lead_captado_publica`
- **views** adicionado (1): `public.agendador_historico_linhas`

## 2026-12-31 11:12 UTC

- **functions** adicionado (1): `public.encerrar_sessoes_do_token()`
- **policies (RLS)** adicionado (2): `public.rh_colaboradores_espelho.Gestao ve o espelho de colaboradores`, `public.rh_colaboradores_espelho_estado.Gestao ve o estado do espelho de colaboradores`
- **policies (RLS)** removido (2): `public.rh_colaboradores_espelho.Equipe ve o espelho de colaboradores`, `public.rh_colaboradores_espelho_estado.Equipe ve o estado do espelho de colaboradores`
- **triggers** adicionado (2): `public.active_sessions.z_sessao_apagada_no_gotrue`, `public.active_sessions.z_sessao_encerrada_no_gotrue`

## 2026-12-31 02:17 UTC

- **functions** alterado (5): `public.eventos_publicar(p_tipo text, p_origem text, p_dados jsonb, p_ids jsonb, p_chave_unica text, p_versao integer)`, `public.is_admin()`, `public.ligacoes_com_texto(p_ligacoes uuid[])`, `public.log_audit_event(p_action text, p_resource_type text, p_resource_id text, p_details jsonb)`, `public.transcricao_antiga(p_ligacao uuid)`

## 2026-12-30 23:11 UTC

- **functions** alterado (3): `public.check_cron_health()`, `public.cron_health_rows()`, `public.registro_recusa_apagar()`

## 2026-12-30 22:18 UTC

- **functions** alterado (2): `public.eventos_publicar(p_tipo text, p_origem text, p_dados jsonb, p_ids jsonb, p_chave_unica text, p_versao integer)`, `public.eventos_republicar_sem_destino(p_tipo text, p_limite integer)`

## 2026-12-30 21:11 UTC

- **edge functions** alterado (11): `auto-scorecard`, `detect-key-moments`, `generate-coaching`, `generate-coaching-plan`, `ocr-virtual-fax`, `score-call`, `translate-summary`, `translate-utterance`, `voice-command`, `voip-diagnostic-voice-qa`, `voip-executive-narrative`
- **functions** alterado (2): `public.dp_ler_colaboradores()`, `public.rh_espelho_registrar_sync(p_origem_max timestamp with time zone, p_total integer, p_erro text)`

## 2026-12-30 20:13 UTC

- **functions** alterado (2): `public.check_calling_hours(p_region_code text)`, `public.check_dnc(p_phone text)`

## 2026-12-30 19:10 UTC

- **functions** alterado (2): `public.eventos_publicar(p_tipo text, p_origem text, p_dados jsonb, p_ids jsonb, p_chave_unica text, p_versao integer)`, `public.get_user_role()`

## 2026-12-30 18:15 UTC

- **functions** alterado (1): `public.eventos_cron_valido(p_token text)`

## 2026-12-30 15:11 UTC

- **edge functions** alterado (1): `export-data-lake`

## 2026-12-30 14:17 UTC

- **edge functions** alterado (32): `analyze-talk-ratio`, `approve-password-reset`, `auto-scorecard`, `chatbot-respond`, `check-alerts`, `check-goals`, `check-hold-alerts`, `compute-deal-health`, `database-backup`, `database-cleanup`, `embed-kb-article`, `enforce-sla`, `enroll-voice`, `export-data-lake`, `ldap-sync`, `notify-blocked-ip`, `notify-new-device`, `ouvir-gravacao`, `process-digest`, `record-consent`, `rls-audit`, `send-notification`, `send-survey`, `sip-config`, `translate-summary`, `turn-credentials`, `validate-ip`, `verify-voice`, `voice-command`, `voip-failover-notifier`, `voip-trunks-healthcheck`, `voip-trunks-manage`
- **functions** alterado (6): `public.cleanup_expired_challenges()`, `public.cleanup_old_logs()`, `public.get_user_role()`, `public.is_admin_user(_user_id uuid)`, `public.log_audit_event(p_action text, p_resource_type text, p_resource_id text, p_details jsonb)`, `public.token_cron_valido(p_nome text, p_token text)`

## 2026-12-29 21:11 UTC

- **cron jobs** alterado (1): `89:data-lake-flush-daily`
- **edge functions** alterado (1): `sip-config`

## 2026-12-29 20:13 UTC

- **colunas** adicionado (61): `public.accounts.atendente_ref`, `public.accounts.criada_por`, `public.agent_badges.pontos_creditados`, `public.agent_badges.semana_creditada`, `public.agent_goals.atendente_ref`, `public.barge_in_sessions.criada_por`, `public.cadence_enrollments.atendente_ref`, `public.cadence_enrollments.criada_por`, `public.call_quality_metrics.atendente_ref`, `public.call_records.atendente_ref`, `public.call_records.criada_por`, `public.call_sessions.criada_por`, `public.coaching_assignments.atendente_ref`, `public.coaching_assignments.criada_por`, `public.consent_history.criada_por`, `public.consent_records.criada_por`, `public.contact_interactions.atendente_ref`, `public.contact_interactions.criada_por`, `public.contacts.criada_por`, `public.conversations.atendente_ref`, `public.conversations.criada_por`, `public.deals.atendente_ref`, `public.deals.criada_por`, `public.dialer_queue.atendente_ref`, `public.dialer_queue.criada_por`, `public.hold_events.atendente_ref`, `public.login_attempts.rede`, `public.login_attempts.situacao`, `public.manager_alerts.atendente_ref`, `public.queue_items.atendente_ref`, `public.queue_items.criada_por`, `public.renewals.atendente_ref`, `public.renewals.criada_por`, `public.scheduled_callbacks.atendente_ref`, `public.scheduled_callbacks.criada_por`, `public.success_plans.atendente_ref`, `public.success_plans.criada_por`, `public.transcricao_gastos.criado_em`, `public.transcricao_gastos.custo_usd`, `public.transcricao_gastos.gravacao_id` … (+21)
- **colunas** alterado (2): `public.gravacao_transcricoes.situacao`, `public.virtual_fax.created_by`
- **constraints** adicionado (15): `public.call_sessions.ligacao_arquivada_com_motivo`, `public.login_attempts.login_attempts_situacao_check`, `public.transcricao_gastos.transcricao_gastos_custo_usd_check`, `public.transcricao_gastos.transcricao_gastos_gravacao_id_fkey`, `public.transcricao_gastos.transcricao_gastos_mes_check`, `public.transcricao_gastos.transcricao_gastos_pkey`, `public.transcricao_gastos.transcricao_gastos_segundos_check`, `public.transcricao_gastos.transcricao_gastos_situacao_check`, `public.transcricao_meses.transcricao_meses_mes_check`, `public.transcricao_meses.transcricao_meses_pkey`, `public.transcricoes_antigas.transcricoes_antigas_audio_sha256_check`, `public.transcricoes_antigas.transcricoes_antigas_ligacao_id_fkey`, `public.transcricoes_antigas.transcricoes_antigas_pkey`, `public.transcricoes_antigas.transcricoes_antigas_segundos_check`, `public.transcricoes_antigas.transcricoes_antigas_trechos_check`
- **constraints** alterado (1): `public.gravacao_transcricoes.gravacao_transcricoes_situacao_check`
- **cron jobs** adicionado (1): `151:transcrever-novas`
- **edge functions** alterado (21): `analyze-sentiment`, `approve-password-reset`, `check-alerts`, `check-calling-hours`, `check-dnc`, `compute-account-health`, `compute-adherence`, `compute-deal-health`, `data-lake-flush`, `detect-churn-risk`, `forecast-deals`, `fuzz-test-runner`, `generate-meeting-summary`, `login-attempt`, `ouvir-gravacao`, `rls-audit`, `score-call`, `send-survey`, `transcribe-recording`, `webauthn-authenticate`, `webhook-handler`
- **functions** adicionado (32): `public.atendente_do_ramal(p_ref text)`, `public.atendente_nome(p_ref text, p_nome text)`, `public.auditoria_recuperar(p_linhas text)`, `public.auditoria_recuperar_linhas(p_linhas jsonb, p_copia date)`, `public.carga_bitrix_conferir_textos()`, `public.carga_bitrix_textos(p_lote jsonb)`, `public.gestor_desligado_perde_papel()`, `public.gravacao_equipe_direta()`, `public.guard_identidade_atendente()`, `public.ligacao_arquivo_auditado()`, `public.ligacoes_com_texto(p_ligacoes uuid[])`, `public.login_concluir(p_reserva uuid, p_situacao text)`, `public.login_rede(p_endereco text)`, `public.login_rede_conhecida(p_email text, p_rede text)`, `public.login_reservar(p_email text, p_endereco text, p_navegador text)`, `public.login_situacao(p_email text, p_endereco text)`, `public.logins_visiveis()`, `public.medalha_pontos()`, `public.minha_equipe()`, `public.pessoa_visivel(p_usuario text)`, `public.preenche_atendente_ref()`, `public.preenche_criada_por()`, `public.registro_define_atendente()`, `public.transcricao_antiga(p_ligacao uuid)`, `public.transcricao_avisar(p_tipo text, p_titulo text, p_mensagem text)`, `public.transcricao_concluir(p_gravacao uuid, p_reserva uuid, p_trechos jsonb, p_segundos numeric)`, `public.transcricao_conferir_config()`, `public.transcricao_config()`, `public.transcricao_falhar(p_gravacao uuid, p_reserva uuid, p_desfecho text, p_segundos numeric)`, `public.transcricao_fechar_gasto(p_reserva uuid, p_situacao text, p_segundos numeric)`, `public.transcricao_pendentes(p_limite integer)`, `public.transcricao_trechos_validos(p_trechos jsonb)`
- **functions** removido (2): `public.transcricao_concluir(p_gravacao uuid, p_reserva uuid, p_trechos jsonb)`, `public.transcricao_falhar(p_gravacao uuid, p_reserva uuid)`
- **functions** alterado (20): `public.audit_table_change()`, `public.edge_function_url(p_slug text)`, `public.get_agents_with_active_calls()`, `public.get_user_agent_id()`, `public.get_user_agent_name()`, `public.gravacao_atendentes_visiveis()`, `public.gravacao_caminho_valido(p_caminho text)`, `public.gravacao_colaboradores_visiveis()`, `public.gravacao_nao_muda()`, `public.gravacao_papel()`, `public.gravacao_recusa_apagar()`, `public.gravacao_ve_todas()`, `public.increment_weekly_stats(p_agent_id uuid, p_week_start date, p_calls integer, p_duration_seconds integer, p_badges integer, p_points integer, p_avg_satisfaction numeric, p_avg_performance numeric)`, `public.is_admin()`, `public.is_admin_or_supervisor()`, `public.ligacao_define_atendente()`, `public.ligacao_ouvivel(p_ligacao uuid)`, `public.ligacoes_arquivadas()`, `public.log_audit_event(p_action text, p_resource_type text, p_resource_id text, p_details jsonb)`, `public.transcricao_reservar(p_gravacao uuid, p_usuario uuid)`
- **grants** adicionado (4): `public.transcricao_gastos:authenticated`, `public.transcricao_gastos:service_role`, `public.transcricao_meses:authenticated`, `public.transcricao_meses:service_role`
- **grants** alterado (8): `public.agent_badges:anon`, `public.agent_badges:authenticated`, `public.agent_weekly_stats:anon`, `public.agent_weekly_stats:authenticated`, `public.gravacao_transcricoes:service_role`, `public.gravacoes_lista:service_role`, `public.parked_calls:anon`, `public.parked_calls:authenticated`
- **indexes** adicionado (6): `public.idx_login_attempts_rede_created`, `public.idx_transcricao_gastos_gravacao`, `public.idx_transcricao_gastos_mes`, `public.transcricao_gastos_pkey`, `public.transcricao_meses_pkey`, `public.transcricoes_antigas_pkey`
- **lints** adicionado (1): `rls_no_policies:public.transcricoes_antigas`
- **lints** removido (1): `rls_no_policies:public.gravacao_transcricoes`
- **policies (RLS)** adicionado (71): `public.account_journey_history.historico_por_equipe`, `public.accounts.historico_por_equipe`, `public.agent_badges.so_gestor_direto_delete`, `public.agent_badges.so_gestor_direto_insert`, `public.agent_badges.so_gestor_direto_update`, `public.agent_goals.so_gestor_direto_delete`, `public.agent_goals.so_gestor_direto_insert`, `public.agent_goals.so_gestor_direto_update`, `public.agent_weekly_stats.numeros_por_equipe_delete`, `public.agent_weekly_stats.numeros_por_equipe_insert`, `public.agent_weekly_stats.numeros_por_equipe_update`, `public.agents.cadastro_so_do_administrador_delete`, `public.ai_call_triage.historico_por_equipe`, `public.barge_in_sessions.historico_por_equipe`, `public.bot_conversations.historico_por_equipe`, `public.cadence_enrollments.historico_por_equipe`, `public.cadence_step_runs.historico_por_equipe`, `public.call_alerts.historico_por_equipe`, `public.call_analyses.texto_segue_o_audio`, `public.call_control_audit_logs.historico_por_equipe`, `public.call_control_audit_logs.trilha_de_registro_so_admin`, `public.call_key_moments.texto_segue_o_audio`, `public.call_quality_metrics.historico_por_equipe`, `public.call_records.historico_por_equipe`, `public.call_scorecards.historico_por_equipe`, `public.call_sessions.historico_por_equipe`, `public.call_summaries.texto_segue_o_audio`, `public.call_transcriptions.texto_segue_o_audio`, `public.call_transcripts_searchable.texto_segue_o_audio`, `public.call_translations.texto_segue_o_audio`, `public.chat_sessions.historico_por_equipe`, `public.churn_risk_signals.historico_por_equipe`, `public.coaching_assignments.historico_por_equipe`, `public.coaching_timestamps.historico_por_equipe`, `public.consent_history.historico_por_equipe`, `public.consent_records.historico_por_equipe`, `public.contact_alerts.historico_por_equipe`, `public.contact_engagement_patterns.historico_por_equipe`, `public.contact_interactions.historico_por_equipe`, `public.contacts.historico_por_equipe` … (+31)
- **policies (RLS)** removido (1): `public.parked_calls.parked_calls_delete_admin`
- **policies (RLS)** alterado (5): `public.call_control_audit_logs.Admins can view call control audit`, `public.webhook_secrets.Admins can manage webhook secrets`, `storage.objects.storage_delete_authenticated`, `storage.objects.storage_insert_authenticated`, `storage.objects.storage_select_authenticated`
- **tabelas** adicionado (3): `public.transcricao_gastos`, `public.transcricao_meses`, `public.transcricoes_antigas`
- **triggers** adicionado (61): `public.account_lockouts.registro_guarda_anterior`, `public.accounts.preenche_criada_por`, `public.accounts.zz_preenche_atendente_ref`, `public.agent_badges.medalha_calcula_pontos`, `public.agent_badges.medalha_soma_pontos`, `public.agent_goals.zz_preenche_atendente_ref`, `public.agents.gestor_desligado_perde_papel`, `public.agents.zz_guard_identidade_atendente`, `public.audit_logs.registro_guarda_anterior`, `public.barge_in_sessions.preenche_criada_por`, `public.cadence_enrollments.preenche_criada_por`, `public.cadence_enrollments.zz_preenche_atendente_ref`, `public.call_control_audit_logs.registro_guarda_anterior`, `public.call_quality_metrics.zz_preenche_atendente_ref`, `public.call_records.preenche_criada_por`, `public.call_records.zz_preenche_atendente_ref`, `public.call_sessions.ligacao_arquivo_auditado`, `public.call_sessions.preenche_criada_por`, `public.coaching_assignments.preenche_criada_por`, `public.coaching_assignments.zz_preenche_atendente_ref`, `public.consent_history.preenche_criada_por`, `public.consent_records.preenche_criada_por`, `public.contact_interactions.preenche_criada_por`, `public.contact_interactions.zz_preenche_atendente_ref`, `public.contacts.preenche_criada_por`, `public.conversations.preenche_criada_por`, `public.conversations.zz_preenche_atendente_ref`, `public.deals.preenche_criada_por`, `public.deals.zz_preenche_atendente_ref`, `public.dialer_queue.preenche_criada_por`, `public.dialer_queue.zz_preenche_atendente_ref`, `public.gravacao_transcricoes.gravacao_transcricao_nao_apaga`, `public.gravacao_transcricoes.gravacao_transcricao_nao_trunca`, `public.hold_events.zz_preenche_atendente_ref`, `public.login_attempts.registro_guarda_anterior`, `public.manager_alerts.zz_preenche_atendente_ref`, `public.password_reset_requests.registro_guarda_anterior`, `public.queue_items.preenche_criada_por`, `public.queue_items.zz_preenche_atendente_ref`, `public.rate_limit_logs.registro_guarda_anterior` … (+21)
- **triggers** alterado (1): `public.call_sessions.ligacao_atendente_fixo`
- **vault secrets (nomes)** adicionado (1): `transcricao_cron_token`

## 2026-12-27 22:11 UTC

- **cron jobs** alterado (2): `131:daily-cleanup-old-logs`, `92:retencao_logs_diaria`
- **edge functions** adicionado (1): `eventos-despachante`
- **edge functions** removido (1): `email-inbound`
- **edge functions** alterado (3): `database-cleanup`, `login-attempt`, `whatsapp-inbound`
- **functions** adicionado (1): `public.registro_recusa_apagar()`
- **functions** alterado (2): `public.call_scorecards_valida_transicao()`, `public.cleanup_old_logs()`
- **grants** alterado (21): `public.account_lockouts:anon`, `public.account_lockouts:authenticated`, `public.account_lockouts:service_role`, `public.audit_logs:anon`, `public.audit_logs:authenticated`, `public.audit_logs:service_role`, `public.call_control_audit_logs:anon`, `public.call_control_audit_logs:authenticated`, `public.call_control_audit_logs:service_role`, `public.login_attempts:anon`, `public.login_attempts:authenticated`, `public.login_attempts:service_role`, `public.password_reset_requests:anon`, `public.password_reset_requests:authenticated`, `public.password_reset_requests:service_role`, `public.rate_limit_logs:anon`, `public.rate_limit_logs:authenticated`, `public.rate_limit_logs:service_role`, `public.security_alerts:anon`, `public.security_alerts:authenticated`, `public.security_alerts:service_role`
- **policies (RLS)** removido (2): `public.rate_limit_logs.Admins can delete rate_limit_logs`, `public.security_alerts.Admins can delete security_alerts`
- **triggers** adicionado (14): `public.account_lockouts.registro_nao_apaga`, `public.account_lockouts.registro_nao_trunca`, `public.audit_logs.registro_nao_apaga`, `public.audit_logs.registro_nao_trunca`, `public.call_control_audit_logs.registro_nao_apaga`, `public.call_control_audit_logs.registro_nao_trunca`, `public.login_attempts.registro_nao_apaga`, `public.login_attempts.registro_nao_trunca`, `public.password_reset_requests.registro_nao_apaga`, `public.password_reset_requests.registro_nao_trunca`, `public.rate_limit_logs.registro_nao_apaga`, `public.rate_limit_logs.registro_nao_trunca`, `public.security_alerts.registro_nao_apaga`, `public.security_alerts.registro_nao_trunca`

## 2026-12-27 20:08 UTC

- **colunas** adicionado (6): `public.ia_uso_diario.avisado_em`, `public.ia_uso_diario.chamadas`, `public.ia_uso_diario.dia`, `public.ia_uso_diario.funcao`, `public.ia_uso_diario.recusadas`, `public.ia_uso_diario.teto`
- **constraints** adicionado (5): `public.ia_uso_diario.ia_uso_diario_chamadas_check`, `public.ia_uso_diario.ia_uso_diario_funcao_check`, `public.ia_uso_diario.ia_uso_diario_pkey`, `public.ia_uso_diario.ia_uso_diario_recusadas_check`, `public.ia_uso_diario.ia_uso_diario_teto_check`
- **cron jobs** alterado (4): `83:purge-webhook-inbox`, `86:retencao-logs-diaria`, `92:retencao_logs_diaria`, `93:cleanup-lock-conflicts-weekly`
- **edge functions** alterado (6): `cleanup-lock-conflicts`, `database-cleanup`, `generate-coaching-plan`, `translate-summary`, `translate-utterance`, `voice-command`
- **functions** adicionado (1): `public.ia_reservar(p_funcao text)`
- **functions** alterado (9): `public.cleanup_old_data()`, `public.cleanup_old_logs()`, `public.is_admin()`, `public.is_admin_or_supervisor()`, `public.purgar_cron_job_run_details(p_dias integer)`, `public.purgar_logs_por_classe(p_lote integer)`, `public.purge_webhook_inbox(p_dias integer)`, `public.record_successful_login(p_email text, p_ip_address text, p_user_agent text)`, `public.retencao_apagar_lote(p_tabela text, p_prazo_dias integer, p_lote integer)`
- **grants** adicionado (2): `public.ia_uso_diario:authenticated`, `public.ia_uso_diario:service_role`
- **indexes** adicionado (1): `public.ia_uso_diario_pkey`
- **policies (RLS)** adicionado (1): `public.ia_uso_diario.ia_uso_so_admin_le`
- **tabelas** adicionado (1): `public.ia_uso_diario`

## 2026-12-27 15:19 UTC

- **edge functions** alterado (12): `analyze-call`, `elevenlabs-conversation-token`, `export-data-lake`, `generate-coaching`, `generate-summary`, `ldap-sync`, `ocr-virtual-fax`, `sip-config`, `verify-voice`, `voip-failover-notifier`, `voip-trunks-manage`, `whatsapp-inbound`
- **functions** alterado (3): `public.is_admin_user(_user_id uuid)`, `public.ldap_bind_password_read()`, `public.ldap_bind_password_upsert(p_valor text)`

## 2026-12-27 14:27 UTC

- **edge functions** alterado (32): `analyze-contact-profile`, `analyze-live-utterance`, `analyze-sentiment`, `analyze-talk-ratio`, `auto-scorecard`, `chat-widget-session`, `chatbot-respond`, `check-alerts`, `compute-best-time`, `detect-key-moments`, `embed-kb-article`, `enroll-voice`, `extract-crm-fields`, `login-attempt`, `notify-blocked-ip`, `notify-new-device`, `realtime-analysis`, `record-consent`, `redact-sensitive-audio`, `request-password-reset`, `score-call-attempt`, `search-calls`, `send-notification`, `teams-fetch-recordings`, `transcribe-recording`, `voip-anomaly-remediation`, `voip-diagnostic-voice-qa`, `voip-executive-narrative`, `voip-recommendation-simulate`, `webauthn-challenge`, `webhook-handler`, `whatsapp-rewrite`
- **functions** alterado (34): `public.bitrix_usuarios_vincular()`, `public.check_rate_limit(_ip_address text, _endpoint text, _user_id uuid)`, `public.dp_ler_colaboradores()`, `public.dp_ler_superiores()`, `public.get_user_agent_id()`, `public.get_user_role()`, `public.gravacao_arquivo(p_gravacao uuid)`, `public.gravacao_atendentes_visiveis()`, `public.gravacao_caminho_valido(p_caminho text)`, `public.gravacao_colaboradores_visiveis()`, `public.gravacao_define_atendente()`, `public.gravacao_nao_muda()`, `public.gravacao_papel()`, `public.gravacao_recusa_apagar()`, `public.gravacao_ve_todas()`, `public.gravacoes_lista_linhas()`, `public.guard_ramal_com_gravacao()`, `public.guard_vinculo_colaborador()`, `public.is_admin()`, `public.is_admin_or_supervisor()`, `public.ligacao_arquivo_fixo()`, `public.ligacao_define_atendente()`, `public.ligacao_mudar_arquivo(p_ligacao uuid, p_motivo text, p_arquivar boolean)`, `public.ligacao_ouvivel(p_ligacao uuid)`, `public.ligacoes_arquivadas()`, `public.log_audit_event(p_action text, p_resource_type text, p_resource_id text, p_details jsonb)`, `public.primeiro_nome_normalizado(p_nome text)`, `public.publica_ligacao_registrada()`, `public.rh_espelho_registrar_sync(p_origem_max timestamp with time zone, p_total integer, p_erro text)`, `public.rh_espelho_sincronizar()`, `public.transcricao_concluir(p_gravacao uuid, p_reserva uuid, p_trechos jsonb)`, `public.transcricao_falhar(p_gravacao uuid, p_reserva uuid)`, `public.transcricao_reservar(p_gravacao uuid, p_usuario uuid)`, `public.webhook_inbox_receive(p_provider text, p_event_id text, p_event_type text, p_payload jsonb, p_crm_action text)`

## 2026-12-27 13:20 UTC

- **colunas** adicionado (42): `public.bitrix_users.colaborador_origem_id`, `public.call_recordings.atendente_ref`, `public.call_recordings.sha256`, `public.call_sessions.arquivada_em`, `public.call_sessions.arquivada_por`, `public.call_sessions.arquivo_motivo`, `public.call_sessions.atendente_ref`, `public.call_sessions.cliente_singu_contato_id`, `public.call_sessions.cliente_singu_empresa_id`, `public.call_sessions.origem_detalhe`, `public.call_transcriptions.gravacao_id`, `public.gravacao_escutas.acesso`, `public.gravacao_escutas.finalidade`, `public.gravacao_escutas.gravacao_id`, `public.gravacao_escutas.id`, `public.gravacao_escutas.ligacao_id`, `public.gravacao_escutas.ouvida_em`, `public.gravacao_escutas.papel`, `public.gravacao_escutas.resultado`, `public.gravacao_escutas.usuario_email`, `public.gravacao_escutas.usuario_id`, `public.gravacao_escutas.usuario_nome`, `public.gravacao_transcricoes.concluida_em`, `public.gravacao_transcricoes.gravacao_id`, `public.gravacao_transcricoes.pedida_em`, `public.gravacao_transcricoes.pedida_por`, `public.gravacao_transcricoes.reserva`, `public.gravacao_transcricoes.situacao`, `public.gravacoes_lista.atendente_nome`, `public.gravacoes_lista.audio_arquivado`, `public.gravacoes_lista.cliente_nome`, `public.gravacoes_lista.direcao`, `public.gravacoes_lista.duracao_segundos`, `public.gravacoes_lista.gravacao_id`, `public.gravacoes_lista.id`, `public.gravacoes_lista.iniciada_em`, `public.gravacoes_lista.ligacao_id`, `public.gravacoes_lista.origem`, `public.gravacoes_lista.status`, `public.gravacoes_lista.telefone` … (+2)
- **colunas** alterado (1): `public.call_transcriptions.call_session_id`
- **config: auth_config** adicionado (1): `auth_config`
- **config: network_restrictions** adicionado (1): `network_restrictions`
- **config: pooler_config** adicionado (1): `pooler_config`
- **config: postgres_config** adicionado (1): `postgres_config`
- **config: postgrest_config** adicionado (1): `postgrest_config`
- **config: storage_config** adicionado (1): `storage_config`
- **constraints** adicionado (11): `public.call_recordings.call_recordings_caminho_valido`, `public.call_transcriptions.call_transcriptions_gravacao_id_fkey`, `public.call_transcriptions.transcricao_tem_origem`, `public.gravacao_escutas.gravacao_escutas_acesso_check`, `public.gravacao_escutas.gravacao_escutas_finalidade_check`, `public.gravacao_escutas.gravacao_escutas_gravacao_id_fkey`, `public.gravacao_escutas.gravacao_escutas_pkey`, `public.gravacao_escutas.gravacao_escutas_resultado_check`, `public.gravacao_transcricoes.gravacao_transcricoes_gravacao_id_fkey`, `public.gravacao_transcricoes.gravacao_transcricoes_pkey`, `public.gravacao_transcricoes.gravacao_transcricoes_situacao_check`
- **constraints** alterado (1): `public.call_recordings.call_recordings_call_session_id_fkey`
- **edge functions** adicionado (100): `analyze-call`, `analyze-contact-profile`, `analyze-live-utterance`, `analyze-sentiment`, `analyze-talk-ratio`, `approve-password-reset`, `auto-scorecard`, `chat-widget-session`, `chatbot-respond`, `check-alerts`, `check-calling-hours`, `check-contact-alerts`, `check-dnc`, `check-goals`, `check-hold-alerts`, `check-queue-metrics`, `cleanup-lock-conflicts`, `cleanup-recordings`, `compute-account-health`, `compute-adherence`, `compute-best-time`, `compute-deal-health`, `data-lake-flush`, `database-backup`, `database-cleanup`, `detect-churn-risk`, `detect-key-moments`, `dialer-pacing-tick`, `elevenlabs-conversation-token`, `email-inbound`, `embed-kb-article`, `enforce-sla`, `enroll-voice`, `export-data-lake`, `extract-crm-fields`, `forecast-call-volume`, `forecast-deals`, `fuzz-test-runner`, `generate-coaching`, `generate-coaching-plan` … (+60)
- **functions** adicionado (30): `public.bitrix_usuarios_vincular()`, `public.carga_bitrix_conferir()`, `public.carga_bitrix_gravacoes(p_lote jsonb)`, `public.carga_bitrix_ligacoes(p_lote jsonb)`, `public.carga_bitrix_usuarios(p_lote jsonb)`, `public.dp_ler_superiores()`, `public.gravacao_arquivo(p_gravacao uuid)`, `public.gravacao_atendentes_visiveis()`, `public.gravacao_caminho_valido(p_caminho text)`, `public.gravacao_colaboradores_visiveis()`, `public.gravacao_define_atendente()`, `public.gravacao_nao_muda()`, `public.gravacao_papel()`, `public.gravacao_recusa_apagar()`, `public.gravacao_registrar_escuta(p_gravacao uuid, p_finalidade text)`, `public.gravacao_ve_todas()`, `public.gravacoes_lista_linhas()`, `public.guard_ramal_com_gravacao()`, `public.guard_vinculo_colaborador()`, `public.ligacao_arquivar(p_ligacao uuid, p_motivo text)`, `public.ligacao_arquivo_fixo()`, `public.ligacao_define_atendente()`, `public.ligacao_mudar_arquivo(p_ligacao uuid, p_motivo text, p_arquivar boolean)`, `public.ligacao_ouvivel(p_ligacao uuid)`, `public.ligacao_reabrir(p_ligacao uuid, p_motivo text)`, `public.ligacoes_arquivadas()`, `public.primeiro_nome_normalizado(p_nome text)`, `public.transcricao_concluir(p_gravacao uuid, p_reserva uuid, p_trechos jsonb)`, `public.transcricao_falhar(p_gravacao uuid, p_reserva uuid)`, `public.transcricao_reservar(p_gravacao uuid, p_usuario uuid)`
- **functions** alterado (8): `public.get_agent_financial_leaderboard(p_days integer)`, `public.get_agent_performance()`, `public.get_call_history_with_summaries(p_limit integer, p_offset integer, p_search text, p_status text, p_sentiment text)`, `public.get_user_agent_id()`, `public.get_user_agent_name()`, `public.is_admin()`, `public.log_audit_event(p_action text, p_resource_type text, p_resource_id text, p_details jsonb)`, `public.rh_espelho_sincronizar()`
- **grants** adicionado (5): `public.gravacao_escutas:authenticated`, `public.gravacao_escutas:service_role`, `public.gravacao_transcricoes:service_role`, `public.gravacoes_lista:authenticated`, `public.gravacoes_lista:service_role`
- **grants** removido (1): `public.call_recordings:anon`
- **grants** alterado (3): `public.call_recordings:authenticated`, `public.call_sessions:anon`, `public.call_sessions:authenticated`
- **indexes** adicionado (10): `public.call_recordings_file_path_uk`, `public.call_sessions_bitrix_ref_uk`, `public.gravacao_escutas_pkey`, `public.gravacao_transcricoes_pkey`, `public.idx_call_recordings_atendente`, `public.idx_call_sessions_atendente`, `public.idx_call_transcriptions_gravacao`, `public.idx_gravacao_escutas_gravacao`, `public.idx_gravacao_escutas_usuario`, `public.idx_rh_colaboradores_espelho_supervisor`
- **lints** adicionado (1): `rls_no_policies:public.gravacao_transcricoes`
- **policies (RLS)** adicionado (15): `public.call_recordings.gravacoes_entrada`, `public.call_recordings.gravacoes_leitura_por_papel`, `public.call_sessions.ligacoes_antigas_sem_insert`, `public.call_sessions.ligacoes_antigas_sem_update`, `public.call_sessions.ligacoes_antigas_so_na_lista`, `public.call_sessions.ligacoes_arquivadas_fora_das_telas`, `public.call_transcriptions.transcricao_de_gravacao_so_pela_edge`, `public.call_transcriptions.transcricao_de_quem_ouve`, `public.call_transcriptions.transcricao_segue_a_ligacao`, `public.call_transcriptions.transcricao_so_a_propria`, `public.gravacao_escutas.escutas_leitura`, `public.meeting_summaries.resumo_de_quem_ouve`, `public.meeting_summaries.resumo_segue_o_audio`, `public.tracker_matches.alerta_de_quem_ouve`, `public.tracker_matches.alerta_segue_o_audio`
- **policies (RLS)** removido (4): `public.call_recordings.Admins can manage call_recordings`, `public.call_recordings.Strict isolation: Agents view own recordings`, `public.call_recordings.Validated insert call_recordings`, `public.call_sessions.Admins can delete call_sessions`
- **policies (RLS)** alterado (4): `public.bitrix_users.Admins can manage bitrix users`, `storage.objects.storage_delete_authenticated`, `storage.objects.storage_insert_authenticated`, `storage.objects.storage_select_authenticated`
- **tabelas** adicionado (2): `public.gravacao_escutas`, `public.gravacao_transcricoes`
- **triggers** adicionado (19): `public.agents.guard_ramal_com_gravacao`, `public.agents.guard_vinculo_colaborador`, `public.bitrix_users.bitrix_usuarios_vincular`, `public.call_recordings.gravacao_atendente_entrada`, `public.call_recordings.gravacao_fixa`, `public.call_recordings.gravacao_nao_apaga`, `public.call_recordings.gravacao_nao_trunca`, `public.call_sessions.ligacao_arquivo_fixo`, `public.call_sessions.ligacao_atendente_entrada`, `public.call_sessions.ligacao_atendente_fixo`, `public.call_sessions.ligacao_nao_apaga`, `public.call_sessions.ligacao_nao_trunca`, `public.call_transcriptions.transcricao_de_gravacao_fixa`, `public.call_transcriptions.transcricao_nao_apaga`, `public.call_transcriptions.transcricao_nao_trunca`, `public.gravacao_escutas.escuta_nao_muda`, `public.gravacao_escutas.escuta_nao_trunca`, `public.rh_colaboradores_espelho.bitrix_usuarios_vincular`, `public.user_profiles.guard_vinculo_colaborador`
- **triggers** alterado (1): `public.call_sessions.z_ligacao_registrada_publica`
- **views** adicionado (1): `public.gravacoes_lista`

## 2026-12-26 23:27 UTC

- **functions** alterado (9): `public.dp_ler_colaboradores()`, `public.get_user_agent_id()`, `public.get_user_agent_name()`, `public.get_user_role()`, `public.is_admin()`, `public.is_admin_or_supervisor()`, `public.publica_ligacao_registrada()`, `public.rh_espelho_registrar_sync(p_origem_max timestamp with time zone, p_total integer, p_erro text)`, `public.rh_espelho_sincronizar()`

## 2026-12-25 13:18 UTC

- **functions** adicionado (1): `public.publica_contato_registrado()`
- **functions** alterado (1): `public.eventos_publicar(p_tipo text, p_origem text, p_dados jsonb, p_ids jsonb, p_chave_unica text, p_versao integer)`
- **triggers** adicionado (1): `public.contacts.z_contato_registrado_publica`

## 2026-12-23 16:25 UTC

- **functions** alterado (2): `public.eventos_publicar(p_tipo text, p_origem text, p_dados jsonb, p_ids jsonb, p_chave_unica text, p_versao integer)`, `public.eventos_republicar_sem_destino(p_tipo text, p_limite integer)`

## 2026-12-22 18:18 UTC

- **functions** adicionado (3): `public.eventos_cron_valido(p_token text)`, `public.eventos_segredo_destino(p_nome text)`, `public.get_index_usage(p_limit integer)`
- **functions** alterado (6): `public.check_idle_indexes()`, `public.get_agent_quality_ranking(p_hours integer)`, `public.get_call_queues_overview()`, `public.get_contact_interaction_metrics(p_days integer)`, `public.hold_events_orfaos()`, `public.is_admin_user(_user_id uuid)`
- **indexes** adicionado (13): `public.idx_agent_status_history_agent_id`, `public.idx_ai_call_triage_created_by`, `public.idx_ai_call_triage_follow_up_callback_id`, `public.idx_bitrix_departments_parent_id`, `public.idx_cadence_step_runs_cadence_id`, `public.idx_cadence_step_runs_step_id`, `public.idx_call_park_orbits_moh_prompt_id`, `public.idx_call_scorecards_reviewer_id`, `public.idx_client_errors_resolved_by`, `public.idx_client_errors_user_id`, `public.idx_coaching_assignments_scorecard_id`, `public.idx_entity_versions_changed_by`, `public.idx_parked_calls_retrieved_by`
- **lints** removido (13): `fk_without_index:public.agent_status_history.agent_status_history_agent_id_fkey`, `fk_without_index:public.ai_call_triage.ai_call_triage_created_by_fkey`, `fk_without_index:public.ai_call_triage.ai_call_triage_follow_up_callback_id_fkey`, `fk_without_index:public.bitrix_departments.bitrix_departments_parent_id_fkey`, `fk_without_index:public.cadence_step_runs.cadence_step_runs_cadence_id_fkey`, `fk_without_index:public.cadence_step_runs.cadence_step_runs_step_id_fkey`, `fk_without_index:public.call_park_orbits.call_park_orbits_moh_prompt_id_fkey`, `fk_without_index:public.call_scorecards.call_scorecards_reviewer_id_fkey`, `fk_without_index:public.client_errors.client_errors_resolved_by_fkey`, `fk_without_index:public.client_errors.client_errors_user_id_fkey`, `fk_without_index:public.coaching_assignments.coaching_assignments_scorecard_id_fkey`, `fk_without_index:public.entity_versions.entity_versions_changed_by_fkey`, `fk_without_index:public.parked_calls.parked_calls_retrieved_by_fkey`
- **tabelas** alterado (1): `public.schema_migrations`
- **views** alterado (1): `public.migration_status`

## 2026-12-22 17:15 UTC

- Snapshot inicial.

