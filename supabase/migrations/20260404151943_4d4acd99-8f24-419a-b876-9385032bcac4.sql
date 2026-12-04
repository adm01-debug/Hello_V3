-- Reaplicavel: ALTER POLICY nao e idempotente ("policy ... does not exist"
-- quando a criacao original falhou). Cada ALTER vira um DO que so age
-- se a policy existir; sem isso o arquivo inteiro aborta na primeira.

-- Migrate all RLS policies from 'public' role to 'authenticated' role
-- This ensures only authenticated users can access data, not anonymous requests
-- "Deny" policies remain on public intentionally as they block all access

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can view all sessions') THEN
    ALTER POLICY "Admins can view all sessions" ON public.active_sessions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Users can manage their own sessions') THEN
    ALTER POLICY "Users can manage their own sessions" ON public.active_sessions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Users can view their own sessions') THEN
    ALTER POLICY "Users can view their own sessions" ON public.active_sessions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage agent_badges') THEN
    ALTER POLICY "Admins can manage agent_badges" ON public.agent_badges TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated users can view agent_badges') THEN
    ALTER POLICY "Authenticated users can view agent_badges" ON public.agent_badges TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage agent_devices') THEN
    ALTER POLICY "Admins can manage agent_devices" ON public.agent_devices TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Agents can delete own devices') THEN
    ALTER POLICY "Agents can delete own devices" ON public.agent_devices TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Agents can manage own devices') THEN
    ALTER POLICY "Agents can manage own devices" ON public.agent_devices TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Agents can update own devices') THEN
    ALTER POLICY "Agents can update own devices" ON public.agent_devices TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Agents can view own devices') THEN
    ALTER POLICY "Agents can view own devices" ON public.agent_devices TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage agent_goals') THEN
    ALTER POLICY "Admins can manage agent_goals" ON public.agent_goals TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated users can view agent_goals') THEN
    ALTER POLICY "Authenticated users can view agent_goals" ON public.agent_goals TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage ring_settings') THEN
    ALTER POLICY "Admins can manage ring_settings" ON public.agent_ring_settings TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Agents can insert own ring_settings') THEN
    ALTER POLICY "Agents can insert own ring_settings" ON public.agent_ring_settings TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Agents can update own ring_settings') THEN
    ALTER POLICY "Agents can update own ring_settings" ON public.agent_ring_settings TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Agents can view own ring_settings') THEN
    ALTER POLICY "Agents can view own ring_settings" ON public.agent_ring_settings TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage agent_weekly_stats') THEN
    ALTER POLICY "Admins can manage agent_weekly_stats" ON public.agent_weekly_stats TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Role-based view agent_weekly_stats') THEN
    ALTER POLICY "Role-based view agent_weekly_stats" ON public.agent_weekly_stats TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage agents') THEN
    ALTER POLICY "Admins can manage agents" ON public.agents TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Agents can view own record, admins/supervisors view all') THEN
    ALTER POLICY "Agents can view own record, admins/supervisors view all" ON public.agents TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can view audit_logs') THEN
    ALTER POLICY "Admins can view audit_logs" ON public.audit_logs TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage badges') THEN
    ALTER POLICY "Admins can manage badges" ON public.badges TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated users can view badges') THEN
    ALTER POLICY "Authenticated users can view badges" ON public.badges TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated users can view barge_in_sessions') THEN
    ALTER POLICY "Authenticated users can view barge_in_sessions" ON public.barge_in_sessions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Supervisors can manage barge_in_sessions') THEN
    ALTER POLICY "Supervisors can manage barge_in_sessions" ON public.barge_in_sessions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can view blocked_access_logs') THEN
    ALTER POLICY "Admins can view blocked_access_logs" ON public.blocked_access_logs TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated can insert blocked_access_logs') THEN
    ALTER POLICY "Authenticated can insert blocked_access_logs" ON public.blocked_access_logs TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can delete call_alerts') THEN
    ALTER POLICY "Admins can delete call_alerts" ON public.call_alerts TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated users can insert call_alerts') THEN
    ALTER POLICY "Authenticated users can insert call_alerts" ON public.call_alerts TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated users can update call_alerts') THEN
    ALTER POLICY "Authenticated users can update call_alerts" ON public.call_alerts TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated users can view call_alerts') THEN
    ALTER POLICY "Authenticated users can view call_alerts" ON public.call_alerts TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage call_analyses') THEN
    ALTER POLICY "Admins can manage call_analyses" ON public.call_analyses TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Role-based view call_analyses') THEN
    ALTER POLICY "Role-based view call_analyses" ON public.call_analyses TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Validated insert call_analyses') THEN
    ALTER POLICY "Validated insert call_analyses" ON public.call_analyses TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage call_flows') THEN
    ALTER POLICY "Admins can manage call_flows" ON public.call_flows TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated can view call_flows') THEN
    ALTER POLICY "Authenticated can view call_flows" ON public.call_flows TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage call_recordings') THEN
    ALTER POLICY "Admins can manage call_recordings" ON public.call_recordings TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Role-based view call_recordings') THEN
    ALTER POLICY "Role-based view call_recordings" ON public.call_recordings TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Validated insert call_recordings') THEN
    ALTER POLICY "Validated insert call_recordings" ON public.call_recordings TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can delete call_sessions') THEN
    ALTER POLICY "Admins can delete call_sessions" ON public.call_sessions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Role-based insert call_sessions') THEN
    ALTER POLICY "Role-based insert call_sessions" ON public.call_sessions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Role-based update call_sessions') THEN
    ALTER POLICY "Role-based update call_sessions" ON public.call_sessions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Role-based view call_sessions') THEN
    ALTER POLICY "Role-based view call_sessions" ON public.call_sessions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage call_summaries') THEN
    ALTER POLICY "Admins can manage call_summaries" ON public.call_summaries TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Role-based view call_summaries') THEN
    ALTER POLICY "Role-based view call_summaries" ON public.call_summaries TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Validated insert call_summaries') THEN
    ALTER POLICY "Validated insert call_summaries" ON public.call_summaries TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage call_transcriptions') THEN
    ALTER POLICY "Admins can manage call_transcriptions" ON public.call_transcriptions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Role-based view call_transcriptions') THEN
    ALTER POLICY "Role-based view call_transcriptions" ON public.call_transcriptions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Validated insert call_transcriptions') THEN
    ALTER POLICY "Validated insert call_transcriptions" ON public.call_transcriptions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage calling_hours_config') THEN
    ALTER POLICY "Admins can manage calling_hours_config" ON public.calling_hours_config TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated can view calling_hours_config') THEN
    ALTER POLICY "Authenticated can view calling_hours_config" ON public.calling_hours_config TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Role-based update coaching_recommendations') THEN
    ALTER POLICY "Role-based update coaching_recommendations" ON public.coaching_recommendations TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Role-based view coaching_recommendations') THEN
    ALTER POLICY "Role-based view coaching_recommendations" ON public.coaching_recommendations TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Supervisors can delete coaching_recommendations') THEN
    ALTER POLICY "Supervisors can delete coaching_recommendations" ON public.coaching_recommendations TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Supervisors can insert coaching_recommendations') THEN
    ALTER POLICY "Supervisors can insert coaching_recommendations" ON public.coaching_recommendations TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage compliance_settings') THEN
    ALTER POLICY "Admins can manage compliance_settings" ON public.compliance_settings TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated can view compliance_settings') THEN
    ALTER POLICY "Authenticated can view compliance_settings" ON public.compliance_settings TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can insert consent_history') THEN
    ALTER POLICY "Admins can insert consent_history" ON public.consent_history TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Supervisors can view consent_history') THEN
    ALTER POLICY "Supervisors can view consent_history" ON public.consent_history TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can delete contact_alerts') THEN
    ALTER POLICY "Admins can delete contact_alerts" ON public.contact_alerts TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Role-based insert contact_alerts') THEN
    ALTER POLICY "Role-based insert contact_alerts" ON public.contact_alerts TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Role-based update contact_alerts') THEN
    ALTER POLICY "Role-based update contact_alerts" ON public.contact_alerts TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Role-based view contact_alerts') THEN
    ALTER POLICY "Role-based view contact_alerts" ON public.contact_alerts TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage contact_interactions') THEN
    ALTER POLICY "Admins can manage contact_interactions" ON public.contact_interactions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Role-based view contact_interactions') THEN
    ALTER POLICY "Role-based view contact_interactions" ON public.contact_interactions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Validated insert contact_interactions') THEN
    ALTER POLICY "Validated insert contact_interactions" ON public.contact_interactions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can delete contacts') THEN
    ALTER POLICY "Admins can delete contacts" ON public.contacts TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Role-based update contacts') THEN
    ALTER POLICY "Role-based update contacts" ON public.contacts TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Role-based view contacts') THEN
    ALTER POLICY "Role-based view contacts" ON public.contacts TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Supervisors can insert contacts') THEN
    ALTER POLICY "Supervisors can insert contacts" ON public.contacts TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated users can view dashboard_goals') THEN
    ALTER POLICY "Authenticated users can view dashboard_goals" ON public.dashboard_goals TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Supervisors can manage dashboard_goals') THEN
    ALTER POLICY "Supervisors can manage dashboard_goals" ON public.dashboard_goals TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated users can view dialer_campaigns') THEN
    ALTER POLICY "Authenticated users can view dialer_campaigns" ON public.dialer_campaigns TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Supervisors can manage dialer_campaigns') THEN
    ALTER POLICY "Supervisors can manage dialer_campaigns" ON public.dialer_campaigns TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Role-based update dialer_queue') THEN
    ALTER POLICY "Role-based update dialer_queue" ON public.dialer_queue TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Role-based view dialer_queue') THEN
    ALTER POLICY "Role-based view dialer_queue" ON public.dialer_queue TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Supervisors can manage dialer_queue') THEN
    ALTER POLICY "Supervisors can manage dialer_queue" ON public.dialer_queue TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Supervisors can insert dnc_import_logs') THEN
    ALTER POLICY "Supervisors can insert dnc_import_logs" ON public.dnc_import_logs TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Supervisors can view dnc_import_logs') THEN
    ALTER POLICY "Supervisors can view dnc_import_logs" ON public.dnc_import_logs TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated can view dnc_list') THEN
    ALTER POLICY "Authenticated can view dnc_list" ON public.dnc_list TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Supervisors can manage dnc_list') THEN
    ALTER POLICY "Supervisors can manage dnc_list" ON public.dnc_list TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Users can delete own verification tokens') THEN
    ALTER POLICY "Users can delete own verification tokens" ON public.email_verification_tokens TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can view geo access logs') THEN
    ALTER POLICY "Admins can view geo access logs" ON public.geo_access_logs TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated can insert geo access logs') THEN
    ALTER POLICY "Authenticated can insert geo access logs" ON public.geo_access_logs TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage geo restrictions') THEN
    ALTER POLICY "Admins can manage geo restrictions" ON public.geo_restrictions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage geo settings') THEN
    ALTER POLICY "Admins can manage geo settings" ON public.geo_settings TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated users can insert goal_violations') THEN
    ALTER POLICY "Authenticated users can insert goal_violations" ON public.goal_violations TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated users can view goal_violations') THEN
    ALTER POLICY "Authenticated users can view goal_violations" ON public.goal_violations TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Supervisors can manage goal_violations') THEN
    ALTER POLICY "Supervisors can manage goal_violations" ON public.goal_violations TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage hold_alert_settings') THEN
    ALTER POLICY "Admins can manage hold_alert_settings" ON public.hold_alert_settings TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated users can view hold_alert_settings') THEN
    ALTER POLICY "Authenticated users can view hold_alert_settings" ON public.hold_alert_settings TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can delete hold_events') THEN
    ALTER POLICY "Admins can delete hold_events" ON public.hold_events TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated users can insert hold_events') THEN
    ALTER POLICY "Authenticated users can insert hold_events" ON public.hold_events TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated users can update hold_events') THEN
    ALTER POLICY "Authenticated users can update hold_events" ON public.hold_events TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated users can view hold_events') THEN
    ALTER POLICY "Authenticated users can view hold_events" ON public.hold_events TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage holidays') THEN
    ALTER POLICY "Admins can manage holidays" ON public.holidays TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated can view holidays') THEN
    ALTER POLICY "Authenticated can view holidays" ON public.holidays TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage stations') THEN
    ALTER POLICY "Admins can manage stations" ON public.hot_desking_stations TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated can view stations') THEN
    ALTER POLICY "Authenticated can view stations" ON public.hot_desking_stations TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Users can update own station or admins all') THEN
    ALTER POLICY "Users can update own station or admins all" ON public.hot_desking_stations TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage ip_whitelist') THEN
    ALTER POLICY "Admins can manage ip_whitelist" ON public.ip_whitelist TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can view ip_whitelist') THEN
    ALTER POLICY "Admins can view ip_whitelist" ON public.ip_whitelist TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can insert manager_alerts') THEN
    ALTER POLICY "Admins can insert manager_alerts" ON public.manager_alerts TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage manager_alerts') THEN
    ALTER POLICY "Admins can manage manager_alerts" ON public.manager_alerts TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage porting') THEN
    ALTER POLICY "Admins can manage porting" ON public.number_porting_requests TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can view porting requests') THEN
    ALTER POLICY "Admins can view porting requests" ON public.number_porting_requests TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage password_reset_requests') THEN
    ALTER POLICY "Admins can manage password_reset_requests" ON public.password_reset_requests TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated can request password reset') THEN
    ALTER POLICY "Authenticated can request password reset" ON public.password_reset_requests TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Users can view own reset requests') THEN
    ALTER POLICY "Users can view own reset requests" ON public.password_reset_requests TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Users can delete own reset tokens') THEN
    ALTER POLICY "Users can delete own reset tokens" ON public.password_reset_tokens TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage permissions') THEN
    ALTER POLICY "Admins can manage permissions" ON public.permissions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated users can view permissions') THEN
    ALTER POLICY "Authenticated users can view permissions" ON public.permissions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage queue_metrics_settings') THEN
    ALTER POLICY "Admins can manage queue_metrics_settings" ON public.queue_metrics_settings TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated users can view queue_metrics_settings') THEN
    ALTER POLICY "Authenticated users can view queue_metrics_settings" ON public.queue_metrics_settings TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can view rate_limit_alerts') THEN
    ALTER POLICY "Admins can view rate_limit_alerts" ON public.rate_limit_alerts TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can update rate_limit_alerts') THEN
    ALTER POLICY "Admins can update rate_limit_alerts" ON public.rate_limit_alerts TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated can insert rate_limit_alerts') THEN
    ALTER POLICY "Authenticated can insert rate_limit_alerts" ON public.rate_limit_alerts TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can view rate_limit_logs') THEN
    ALTER POLICY "Admins can view rate_limit_logs" ON public.rate_limit_logs TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated can insert rate_limit_logs') THEN
    ALTER POLICY "Authenticated can insert rate_limit_logs" ON public.rate_limit_logs TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage rate_limit_settings') THEN
    ALTER POLICY "Admins can manage rate_limit_settings" ON public.rate_limit_settings TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can view rate_limit_settings') THEN
    ALTER POLICY "Admins can view rate_limit_settings" ON public.rate_limit_settings TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage role_permissions') THEN
    ALTER POLICY "Admins can manage role_permissions" ON public.role_permissions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated users can view role_permissions') THEN
    ALTER POLICY "Authenticated users can view role_permissions" ON public.role_permissions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can delete scheduled_callbacks') THEN
    ALTER POLICY "Admins can delete scheduled_callbacks" ON public.scheduled_callbacks TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Role-based update scheduled_callbacks') THEN
    ALTER POLICY "Role-based update scheduled_callbacks" ON public.scheduled_callbacks TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Role-based view scheduled_callbacks') THEN
    ALTER POLICY "Role-based view scheduled_callbacks" ON public.scheduled_callbacks TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Supervisors can insert scheduled_callbacks') THEN
    ALTER POLICY "Supervisors can insert scheduled_callbacks" ON public.scheduled_callbacks TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can delete security_alerts') THEN
    ALTER POLICY "Admins can delete security_alerts" ON public.security_alerts TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can update security_alerts') THEN
    ALTER POLICY "Admins can update security_alerts" ON public.security_alerts TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can view security_alerts') THEN
    ALTER POLICY "Admins can view security_alerts" ON public.security_alerts TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Only admins can insert security_alerts') THEN
    ALTER POLICY "Only admins can insert security_alerts" ON public.security_alerts TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage toll_free') THEN
    ALTER POLICY "Admins can manage toll_free" ON public.toll_free_numbers TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated can view toll_free') THEN
    ALTER POLICY "Authenticated can view toll_free" ON public.toll_free_numbers TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage topics') THEN
    ALTER POLICY "Admins can manage topics" ON public.topic_detections TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated can view topics') THEN
    ALTER POLICY "Authenticated can view topics" ON public.topic_detections TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='System can insert topics') THEN
    ALTER POLICY "System can insert topics" ON public.topic_detections TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage trends') THEN
    ALTER POLICY "Admins can manage trends" ON public.topic_trends TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated can view trends') THEN
    ALTER POLICY "Authenticated can view trends" ON public.topic_trends TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage user_allowed_ips') THEN
    ALTER POLICY "Admins can manage user_allowed_ips" ON public.user_allowed_ips TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Users can view own allowed_ips') THEN
    ALTER POLICY "Users can view own allowed_ips" ON public.user_allowed_ips TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage user_ip_restrictions') THEN
    ALTER POLICY "Admins can manage user_ip_restrictions" ON public.user_ip_restrictions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Users can view own ip_restriction') THEN
    ALTER POLICY "Users can view own ip_restriction" ON public.user_ip_restrictions TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can view all MFA settings') THEN
    ALTER POLICY "Admins can view all MFA settings" ON public.user_mfa_settings TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Users can insert their own MFA settings') THEN
    ALTER POLICY "Users can insert their own MFA settings" ON public.user_mfa_settings TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Users can update their own MFA settings') THEN
    ALTER POLICY "Users can update their own MFA settings" ON public.user_mfa_settings TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Users can view their own MFA settings') THEN
    ALTER POLICY "Users can view their own MFA settings" ON public.user_mfa_settings TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Users can delete their own passkeys') THEN
    ALTER POLICY "Users can delete their own passkeys" ON public.user_passkeys TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Users can insert their own passkeys') THEN
    ALTER POLICY "Users can insert their own passkeys" ON public.user_passkeys TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Users can update their own passkeys') THEN
    ALTER POLICY "Users can update their own passkeys" ON public.user_passkeys TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Users can view their own passkeys') THEN
    ALTER POLICY "Users can view their own passkeys" ON public.user_passkeys TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage all roles') THEN
    ALTER POLICY "Admins can manage all roles" ON public.user_roles TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Users can view their own roles') THEN
    ALTER POLICY "Users can view their own roles" ON public.user_roles TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage video_conferences') THEN
    ALTER POLICY "Admins can manage video_conferences" ON public.video_conferences TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated can insert video_conferences') THEN
    ALTER POLICY "Authenticated can insert video_conferences" ON public.video_conferences TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated can view video_conferences') THEN
    ALTER POLICY "Authenticated can view video_conferences" ON public.video_conferences TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage fax') THEN
    ALTER POLICY "Admins can manage fax" ON public.virtual_fax TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated can insert fax') THEN
    ALTER POLICY "Authenticated can insert fax" ON public.virtual_fax TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Authenticated can view fax') THEN
    ALTER POLICY "Authenticated can view fax" ON public.virtual_fax TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can manage voicemail') THEN
    ALTER POLICY "Admins can manage voicemail" ON public.voicemail_messages TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Agents can view own voicemail') THEN
    ALTER POLICY "Agents can view own voicemail" ON public.voicemail_messages TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='System can insert voicemail') THEN
    ALTER POLICY "System can insert voicemail" ON public.voicemail_messages TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Admins can delete whisper_messages') THEN
    ALTER POLICY "Admins can delete whisper_messages" ON public.whisper_messages TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Agents can update own whisper_messages') THEN
    ALTER POLICY "Agents can update own whisper_messages" ON public.whisper_messages TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Role-based view whisper_messages') THEN
    ALTER POLICY "Role-based view whisper_messages" ON public.whisper_messages TO authenticated;
  END IF;
END $$;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND policyname='Supervisors can insert whisper_messages') THEN
    ALTER POLICY "Supervisors can insert whisper_messages" ON public.whisper_messages TO authenticated;
  END IF;
END $$;