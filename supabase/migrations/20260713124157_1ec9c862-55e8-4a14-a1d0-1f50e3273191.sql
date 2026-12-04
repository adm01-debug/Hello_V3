CREATE INDEX IF NOT EXISTS idx_account_journey_history_account_id ON public.account_journey_history(account_id);
CREATE INDEX IF NOT EXISTS idx_active_sessions_user_id ON public.active_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_agent_badges_agent_id ON public.agent_badges(agent_id);
CREATE INDEX IF NOT EXISTS idx_agent_shifts_template_id ON public.agent_shifts(template_id);
CREATE INDEX IF NOT EXISTS idx_agent_trunk_assignments_agent_id ON public.agent_trunk_assignments(agent_id);
CREATE INDEX IF NOT EXISTS idx_agent_weekly_stats_agent_id ON public.agent_weekly_stats(agent_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON public.audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_barge_in_sessions_call_session_id ON public.barge_in_sessions(call_session_id);
DO $$ BEGIN
  IF to_regclass('public.battle_card_triggers') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_battle_card_triggers_battle_card_id ON public.battle_card_triggers(battle_card_id);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_blocked_access_logs_user_id ON public.blocked_access_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_bot_conversations_conversation_id ON public.bot_conversations(conversation_id);
CREATE INDEX IF NOT EXISTS idx_cadence_enrollments_cadence_id ON public.cadence_enrollments(cadence_id);
CREATE INDEX IF NOT EXISTS idx_cadence_enrollments_contact_id ON public.cadence_enrollments(contact_id);
CREATE INDEX IF NOT EXISTS idx_cadence_enrollments_deal_id ON public.cadence_enrollments(deal_id);
CREATE INDEX IF NOT EXISTS idx_cadence_steps_cadence_id ON public.cadence_steps(cadence_id);
CREATE INDEX IF NOT EXISTS idx_call_alerts_call_session_id ON public.call_alerts(call_session_id);
CREATE INDEX IF NOT EXISTS idx_call_analyses_call_session_id ON public.call_analyses(call_session_id);
DO $$ BEGIN
  IF to_regclass('public.call_key_moments') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_call_key_moments_call_session_id ON public.call_key_moments(call_session_id);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_call_quality_metrics_call_session_id ON public.call_quality_metrics(call_session_id);
DO $$ BEGIN
  IF to_regclass('public.call_recordings') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_call_recordings_call_session_id ON public.call_recordings(call_session_id);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_call_scorecards_call_session_id ON public.call_scorecards(call_session_id);
CREATE INDEX IF NOT EXISTS idx_call_scorecards_template_id ON public.call_scorecards(template_id);
CREATE INDEX IF NOT EXISTS idx_call_sessions_contact_id ON public.call_sessions(contact_id);
CREATE INDEX IF NOT EXISTS idx_call_sessions_deal_id ON public.call_sessions(deal_id);
CREATE INDEX IF NOT EXISTS idx_call_summaries_call_session_id ON public.call_summaries(call_session_id);
CREATE INDEX IF NOT EXISTS idx_call_transcriptions_call_session_id ON public.call_transcriptions(call_session_id);
DO $$ BEGIN
  IF to_regclass('public.call_transcripts_searchable') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_call_transcripts_searchable_call_session_id ON public.call_transcripts_searchable(call_session_id);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_call_translations_call_session_id ON public.call_translations(call_session_id);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_conversation_id ON public.chat_sessions(conversation_id);
CREATE INDEX IF NOT EXISTS idx_churn_risk_signals_account_id ON public.churn_risk_signals(account_id);
CREATE INDEX IF NOT EXISTS idx_coaching_assignments_call_session_id ON public.coaching_assignments(call_session_id);
CREATE INDEX IF NOT EXISTS idx_coaching_recommendations_agent_id ON public.coaching_recommendations(agent_id);
DO $$ BEGIN
  IF to_regclass('public.coaching_timestamps') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_coaching_timestamps_call_session_id ON public.coaching_timestamps(call_session_id);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_consent_history_contact_id ON public.consent_history(contact_id);
CREATE INDEX IF NOT EXISTS idx_consent_records_contact_id ON public.consent_records(contact_id);
CREATE INDEX IF NOT EXISTS idx_contact_alerts_contact_id ON public.contact_alerts(contact_id);
CREATE INDEX IF NOT EXISTS idx_contact_engagement_patterns_contact_id ON public.contact_engagement_patterns(contact_id);
DO $$ BEGIN
  IF to_regclass('public.contact_interactions') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_contact_interactions_call_session_id ON public.contact_interactions(call_session_id);
  END IF;
END $$;
DO $$ BEGIN
  IF to_regclass('public.contact_interactions') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_contact_interactions_contact_id ON public.contact_interactions(contact_id);
  END IF;
END $$;
DO $$ BEGIN
  IF to_regclass('public.contacts') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_contacts_account_id ON public.contacts(account_id);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_conversation_messages_conversation_id ON public.conversation_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_conversations_account_id ON public.conversations(account_id);
CREATE INDEX IF NOT EXISTS idx_conversations_contact_id ON public.conversations(contact_id);
CREATE INDEX IF NOT EXISTS idx_crm_field_suggestions_call_session_id ON public.crm_field_suggestions(call_session_id);
CREATE INDEX IF NOT EXISTS idx_crm_field_suggestions_contact_id ON public.crm_field_suggestions(contact_id);
CREATE INDEX IF NOT EXISTS idx_deal_revenue_snapshots_deal_id ON public.deal_revenue_snapshots(deal_id);
CREATE INDEX IF NOT EXISTS idx_deals_contact_id ON public.deals(contact_id);
CREATE INDEX IF NOT EXISTS idx_dialer_queue_campaign_id ON public.dialer_queue(campaign_id);
CREATE INDEX IF NOT EXISTS idx_dialer_queue_contact_id ON public.dialer_queue(contact_id);
CREATE INDEX IF NOT EXISTS idx_email_tickets_conversation_id ON public.email_tickets(conversation_id);
CREATE INDEX IF NOT EXISTS idx_email_verification_tokens_user_id ON public.email_verification_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_fraud_signals_call_session_id ON public.fraud_signals(call_session_id);
CREATE INDEX IF NOT EXISTS idx_goal_violations_goal_id ON public.goal_violations(goal_id);
CREATE INDEX IF NOT EXISTS idx_hold_events_call_session_id ON public.hold_events(call_session_id);
CREATE INDEX IF NOT EXISTS idx_kb_article_history_article_id ON public.kb_article_history(article_id);
CREATE INDEX IF NOT EXISTS idx_kb_article_history_changed_by ON public.kb_article_history(changed_by);
CREATE INDEX IF NOT EXISTS idx_kb_article_views_article_id ON public.kb_article_views(article_id);
CREATE INDEX IF NOT EXISTS idx_kb_article_views_conversation_id ON public.kb_article_views(conversation_id);
CREATE INDEX IF NOT EXISTS idx_kb_articles_category_id ON public.kb_articles(category_id);
CREATE INDEX IF NOT EXISTS idx_kb_categories_parent_id ON public.kb_categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_live_assist_signals_call_session_id ON public.live_assist_signals(call_session_id);
DO $$ BEGIN
  IF to_regclass('public.live_sentiment_snapshots') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_live_sentiment_snapshots_call_session_id ON public.live_sentiment_snapshots(call_session_id);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_manager_alerts_call_session_id ON public.manager_alerts(call_session_id);
CREATE INDEX IF NOT EXISTS idx_meeting_summaries_call_session_id ON public.meeting_summaries(call_session_id);
CREATE INDEX IF NOT EXISTS idx_meeting_summaries_edited_by ON public.meeting_summaries(edited_by);
CREATE INDEX IF NOT EXISTS idx_meeting_summaries_generated_by ON public.meeting_summaries(generated_by);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_id ON public.password_reset_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_performance_metrics_user_id ON public.performance_metrics(user_id);
CREATE INDEX IF NOT EXISTS idx_playlist_items_playlist_id ON public.playlist_items(playlist_id);
CREATE INDEX IF NOT EXISTS idx_rate_limit_alerts_resolved_by ON public.rate_limit_alerts(resolved_by);
CREATE INDEX IF NOT EXISTS idx_rate_limit_alerts_user_id ON public.rate_limit_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_rate_limit_logs_user_id ON public.rate_limit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_redaction_log_call_session_id ON public.redaction_log(call_session_id);
CREATE INDEX IF NOT EXISTS idx_renewals_account_id ON public.renewals(account_id);
CREATE INDEX IF NOT EXISTS idx_scheduled_callbacks_contact_id ON public.scheduled_callbacks(contact_id);
CREATE INDEX IF NOT EXISTS idx_scorecard_criteria_template_id ON public.scorecard_criteria(template_id);
CREATE INDEX IF NOT EXISTS idx_scorecard_responses_criterion_id ON public.scorecard_responses(criterion_id);
CREATE INDEX IF NOT EXISTS idx_scorecard_responses_scorecard_id ON public.scorecard_responses(scorecard_id);
CREATE INDEX IF NOT EXISTS idx_shift_swap_suggestions_from_agent_id ON public.shift_swap_suggestions(from_agent_id);
CREATE INDEX IF NOT EXISTS idx_shift_swap_suggestions_from_shift_id ON public.shift_swap_suggestions(from_shift_id);
CREATE INDEX IF NOT EXISTS idx_shift_swap_suggestions_to_agent_id ON public.shift_swap_suggestions(to_agent_id);
CREATE INDEX IF NOT EXISTS idx_shift_swap_suggestions_to_shift_id ON public.shift_swap_suggestions(to_shift_id);
CREATE INDEX IF NOT EXISTS idx_success_plan_milestones_success_plan_id ON public.success_plan_milestones(success_plan_id);
CREATE INDEX IF NOT EXISTS idx_success_plans_account_id ON public.success_plans(account_id);
CREATE INDEX IF NOT EXISTS idx_survey_responses_account_id ON public.survey_responses(account_id);
CREATE INDEX IF NOT EXISTS idx_survey_responses_call_session_id ON public.survey_responses(call_session_id);
CREATE INDEX IF NOT EXISTS idx_survey_responses_contact_id ON public.survey_responses(contact_id);
CREATE INDEX IF NOT EXISTS idx_survey_responses_survey_id ON public.survey_responses(survey_id);
CREATE INDEX IF NOT EXISTS idx_toll_free_numbers_call_flow_id ON public.toll_free_numbers(call_flow_id);
CREATE INDEX IF NOT EXISTS idx_topic_detections_call_session_id ON public.topic_detections(call_session_id);
CREATE INDEX IF NOT EXISTS idx_tracker_matches_call_session_id ON public.tracker_matches(call_session_id);
CREATE INDEX IF NOT EXISTS idx_tracker_matches_tracker_id ON public.tracker_matches(tracker_id);
CREATE INDEX IF NOT EXISTS idx_user_allowed_ips_user_id ON public.user_allowed_ips(user_id);
CREATE INDEX IF NOT EXISTS idx_user_ip_restrictions_user_id ON public.user_ip_restrictions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_mfa_settings_user_id ON public.user_mfa_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_user_passkeys_user_id ON public.user_passkeys(user_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_agent_id ON public.user_profiles(agent_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_granted_by ON public.user_roles(granted_by);
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_voice_prints_user_id ON public.voice_prints(user_id);
CREATE INDEX IF NOT EXISTS idx_voip_quality_alerts_call_session_id ON public.voip_quality_alerts(call_session_id);
CREATE INDEX IF NOT EXISTS idx_voip_trunk_health_checks_trunk_id ON public.voip_trunk_health_checks(trunk_id);
CREATE INDEX IF NOT EXISTS idx_voip_trunk_usage_metrics_agent_id ON public.voip_trunk_usage_metrics(agent_id);
CREATE INDEX IF NOT EXISTS idx_voip_trunk_usage_metrics_call_session_id ON public.voip_trunk_usage_metrics(call_session_id);
CREATE INDEX IF NOT EXISTS idx_voip_trunk_usage_metrics_original_trunk_id ON public.voip_trunk_usage_metrics(original_trunk_id);
CREATE INDEX IF NOT EXISTS idx_voip_trunk_usage_metrics_trunk_id ON public.voip_trunk_usage_metrics(trunk_id);
CREATE INDEX IF NOT EXISTS idx_webauthn_challenges_user_id ON public.webauthn_challenges(user_id);
CREATE INDEX IF NOT EXISTS idx_webhook_flush_metrics_user_id ON public.webhook_flush_metrics(user_id);
CREATE INDEX IF NOT EXISTS idx_whisper_messages_call_session_id ON public.whisper_messages(call_session_id);
ANALYZE;