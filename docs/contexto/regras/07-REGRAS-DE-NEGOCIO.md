# 07 · REGRAS DE NEGÓCIO

> Gerado automaticamente por AI Context Sync v1.3.2 · commit `d90f607c99` · branch `main` · 2027-01-02 10:15 UTC
> Não edite à mão — regras humanas vão em `manual/`.

## A. Regras escritas por humanos (`manual/` — prioridade máxima, nunca sobrescrito)

_Nenhum arquivo em `manual/`. Copie `manual/TEMPLATE-regras-de-negocio.md` para `manual/regras.md` e preencha._

## B. Quem pode ver/alterar o quê (RLS — conforme migrations do repo; schema real em `06`)

| Tabela | Política | Comando | Roles | Modo | USING | WITH CHECK |
|---|---|---|---|---|---|---|
| `saved_filters` | Users can view own filters | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `saved_filters` | Users can insert own filters | INSERT | public | permissive |  | `auth.uid() = user_id` |
| `saved_filters` | Users can update own filters | UPDATE | public | permissive | `auth.uid() = user_id` | `auth.uid() = user_id` |
| `saved_filters` | Users can delete own filters | DELETE | public | permissive | `auth.uid() = user_id` |  |
| `call_alerts` | Allow public read on call_alerts | SELECT | public | permissive | `true` |  |
| `call_alerts` | Allow public insert on call_alerts | INSERT | public | permissive |  | `true` |
| `call_alerts` | Allow public update on call_alerts | UPDATE | public | permissive | `true` |  |
| `agent_goals` | Allow public read on agent_goals | SELECT | public | permissive | `true` |  |
| `agent_goals` | Allow public insert on agent_goals | INSERT | public | permissive |  | `true` |
| `agent_goals` | Allow public update on agent_goals | UPDATE | public | permissive | `true` |  |
| `contacts` | Allow public read on contacts | SELECT | public | permissive | `true` |  |
| `contacts` | Allow public insert on contacts | INSERT | public | permissive |  | `true` |
| `contacts` | Allow public update on contacts | UPDATE | public | permissive | `true` |  |
| `contacts` | Allow public delete on contacts | DELETE | public | permissive | `true` |  |
| `contact_interactions` | Allow public read on contact_interactions | SELECT | public | permissive | `true` |  |
| `contact_interactions` | Allow public insert on contact_interactions | INSERT | public | permissive |  | `true` |
| `contact_interactions` | Allow public update on contact_interactions | UPDATE | public | permissive | `true` |  |
| `contact_alerts` | Allow public read on contact_alerts | SELECT | public | permissive | `true` |  |
| `contact_alerts` | Allow public insert on contact_alerts | INSERT | public | permissive |  | `true` |
| `contact_alerts` | Allow public update on contact_alerts | UPDATE | public | permissive | `true` |  |
| `contact_alerts` | Allow public delete on contact_alerts | DELETE | public | permissive | `true` |  |
| `agents` | Allow public read on agents | SELECT | public | permissive | `true` |  |
| `agents` | Allow public insert on agents | INSERT | public | permissive |  | `true` |
| `agents` | Allow public update on agents | UPDATE | public | permissive | `true` |  |
| `call_recordings` | Allow public read on call_recordings | SELECT | public | permissive | `true` |  |
| `call_recordings` | Allow public insert on call_recordings | INSERT | public | permissive |  | `true` |
| `call_recordings` | Allow public delete on call_recordings | DELETE | public | permissive | `true` |  |
| `hold_events` | Allow public read on hold_events | SELECT | public | permissive | `true` |  |
| `hold_events` | Allow public insert on hold_events | INSERT | public | permissive |  | `true` |
| `hold_events` | Allow public update on hold_events | UPDATE | public | permissive | `true` |  |
| `hold_alert_settings` | Allow public read on hold_alert_settings | SELECT | public | permissive | `true` |  |
| `hold_alert_settings` | Allow public update on hold_alert_settings | UPDATE | public | permissive | `true` |  |
| `hold_alert_settings` | Allow public insert on hold_alert_settings | INSERT | public | permissive |  | `true` |
| `whisper_messages` | Allow public insert on whisper_messages | INSERT | public | permissive |  | `true` |
| `whisper_messages` | Allow public read on whisper_messages | SELECT | public | permissive | `true` |  |
| `whisper_messages` | Allow public update on whisper_messages | UPDATE | public | permissive | `true` |  |
| `whisper_messages` | Allow public delete on whisper_messages | DELETE | public | permissive | `true` |  |
| `barge_in_sessions` | Allow public insert on barge_in_sessions | INSERT | public | permissive |  | `true` |
| `barge_in_sessions` | Allow public read on barge_in_sessions | SELECT | public | permissive | `true` |  |
| `barge_in_sessions` | Allow public update on barge_in_sessions | UPDATE | public | permissive | `true` |  |
| `barge_in_sessions` | Allow public delete on barge_in_sessions | DELETE | public | permissive | `true` |  |
| `scheduled_callbacks` | Allow public read on scheduled_callbacks | SELECT | public | permissive | `true` |  |
| `scheduled_callbacks` | Allow public insert on scheduled_callbacks | INSERT | public | permissive |  | `true` |
| `scheduled_callbacks` | Allow public update on scheduled_callbacks | UPDATE | public | permissive | `true` |  |
| `scheduled_callbacks` | Allow public delete on scheduled_callbacks | DELETE | public | permissive | `true` |  |
| `dialer_campaigns` | Allow public read on dialer_campaigns | SELECT | public | permissive | `true` |  |
| `dialer_campaigns` | Allow public insert on dialer_campaigns | INSERT | public | permissive |  | `true` |
| `dialer_campaigns` | Allow public update on dialer_campaigns | UPDATE | public | permissive | `true` |  |
| `dialer_campaigns` | Allow public delete on dialer_campaigns | DELETE | public | permissive | `true` |  |
| `dialer_queue` | Allow public read on dialer_queue | SELECT | public | permissive | `true` |  |
| `dialer_queue` | Allow public insert on dialer_queue | INSERT | public | permissive |  | `true` |
| `dialer_queue` | Allow public update on dialer_queue | UPDATE | public | permissive | `true` |  |
| `dialer_queue` | Allow public delete on dialer_queue | DELETE | public | permissive | `true` |  |
| `badges` | Allow public read on badges | SELECT | public | permissive | `true` |  |
| `badges` | Allow public insert on badges | INSERT | public | permissive |  | `true` |
| `agent_badges` | Allow public read on agent_badges | SELECT | public | permissive | `true` |  |
| `agent_badges` | Allow public insert on agent_badges | INSERT | public | permissive |  | `true` |
| `agent_badges` | Allow public delete on agent_badges | DELETE | public | permissive | `true` |  |
| `agent_weekly_stats` | Allow public read on agent_weekly_stats | SELECT | public | permissive | `true` |  |
| `agent_weekly_stats` | Allow public insert on agent_weekly_stats | INSERT | public | permissive |  | `true` |
| `agent_weekly_stats` | Allow public update on agent_weekly_stats | UPDATE | public | permissive | `true` |  |
| `coaching_recommendations` | Allow public read on coaching_recommendations | SELECT | public | permissive | `true` |  |
| `coaching_recommendations` | Allow public insert on coaching_recommendations | INSERT | public | permissive |  | `true` |
| `coaching_recommendations` | Allow public update on coaching_recommendations | UPDATE | public | permissive | `true` |  |
| `coaching_recommendations` | Allow public delete on coaching_recommendations | DELETE | public | permissive | `true` |  |
| `agents` | Admins can manage agents | ALL | public | permissive | `public.is_admin_or_supervisor()` |  |
| `badges` | Authenticated users can view badges | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `badges` | Admins can manage badges | ALL | public | permissive | `public.get_user_role() = 'admin'` |  |
| `agent_badges` | Authenticated users can view agent_badges | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `agent_badges` | Admins can manage agent_badges | ALL | public | permissive | `public.is_admin_or_supervisor()` |  |
| `agent_goals` | Authenticated users can view agent_goals | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `agent_goals` | Admins can manage agent_goals | ALL | public | permissive | `public.is_admin_or_supervisor()` |  |
| `agent_weekly_stats` | Admins can manage agent_weekly_stats | ALL | public | permissive | `public.is_admin_or_supervisor()` |  |
| `call_transcriptions` | Admins can manage call_transcriptions | ALL | public | permissive | `public.is_admin_or_supervisor()` |  |
| `call_analyses` | Admins can manage call_analyses | ALL | public | permissive | `public.is_admin_or_supervisor()` |  |
| `call_summaries` | Admins can manage call_summaries | ALL | public | permissive | `public.is_admin_or_supervisor()` |  |
| `call_alerts` | Admins can delete call_alerts | DELETE | public | permissive | `public.is_admin_or_supervisor()` |  |
| `contacts` | Admins can delete contacts | DELETE | public | permissive | `public.is_admin_or_supervisor()` |  |
| `contact_alerts` | Admins can delete contact_alerts | DELETE | public | permissive | `public.is_admin_or_supervisor()` |  |
| `whisper_messages` | Supervisors can insert whisper_messages | INSERT | public | permissive |  | `public.is_admin_or_supervisor()` |
| `whisper_messages` | Admins can delete whisper_messages | DELETE | public | permissive | `public.is_admin_or_supervisor()` |  |
| `barge_in_sessions` | Supervisors can manage barge_in_sessions | ALL | public | permissive | `public.is_admin_or_supervisor()` |  |
| `hold_events` | Admins can delete hold_events | DELETE | public | permissive | `public.is_admin_or_supervisor()` |  |
| `hold_alert_settings` | Authenticated users can view hold_alert_settings | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `hold_alert_settings` | Admins can manage hold_alert_settings | ALL | public | permissive | `public.is_admin_or_supervisor()` |  |
| `scheduled_callbacks` | Admins can delete scheduled_callbacks | DELETE | public | permissive | `public.is_admin_or_supervisor()` |  |
| `dialer_campaigns` | Authenticated users can view dialer_campaigns | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `dialer_campaigns` | Supervisors can manage dialer_campaigns | ALL | public | permissive | `public.is_admin_or_supervisor()` |  |
| `dialer_queue` | Supervisors can manage dialer_queue | ALL | public | permissive | `public.is_admin_or_supervisor()` |  |
| `coaching_recommendations` | Supervisors can insert coaching_recommendations | INSERT | public | permissive |  | `public.is_admin_or_supervisor()` |
| `coaching_recommendations` | Supervisors can delete coaching_recommendations | DELETE | public | permissive | `public.is_admin_or_supervisor()` |  |
| `queue_metrics_settings` | Admins can manage queue_metrics_settings | ALL | public | permissive | `is_admin_or_supervisor()` |  |
| `queue_metrics_settings` | Authenticated users can view queue_metrics_settings | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `dashboard_goals` | Authenticated users can view dashboard_goals | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `dashboard_goals` | Supervisors can manage dashboard_goals | ALL | public | permissive | `is_admin_or_supervisor()` |  |
| `goal_violations` | Authenticated users can view goal_violations | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `goal_violations` | Supervisors can manage goal_violations | ALL | public | permissive | `is_admin_or_supervisor()` |  |
| `agents` | Agents can view own record, admins/supervisors view all | SELECT | public | permissive | `is_admin_or_supervisor() OR id = get_user_agent_id()` |  |
| `call_sessions` | Role-based update call_sessions | UPDATE | public | permissive | `is_admin_or_supervisor() OR agent_name = get_user_agent_name()` |  |
| `call_analyses` | Role-based view call_analyses | SELECT | public | permissive | `is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = call_session_id AND cs.agent_name = get_user_agent_name() )` |  |
| `call_summaries` | Role-based view call_summaries | SELECT | public | permissive | `is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = call_session_id AND cs.agent_name = get_user_agent_name() )` |  |
| `scheduled_callbacks` | Role-based update scheduled_callbacks | UPDATE | public | permissive | `is_admin_or_supervisor() OR assigned_agent = get_user_agent_name() OR created_by = get_user_agent_name()` |  |
| `dialer_queue` | Role-based view dialer_queue | SELECT | public | permissive | `is_admin_or_supervisor() OR assigned_agent = get_user_agent_name()` |  |
| `dialer_queue` | Role-based update dialer_queue | UPDATE | public | permissive | `is_admin_or_supervisor() OR assigned_agent = get_user_agent_name()` |  |
| `coaching_recommendations` | Role-based view coaching_recommendations | SELECT | public | permissive | `is_admin_or_supervisor() OR agent_id = get_user_agent_id()` |  |
| `coaching_recommendations` | Role-based update coaching_recommendations | UPDATE | public | permissive | `is_admin_or_supervisor() OR agent_id = get_user_agent_id()` |  |
| `agent_weekly_stats` | Role-based view agent_weekly_stats | SELECT | public | permissive | `is_admin_or_supervisor() OR agent_id = get_user_agent_id()` |  |
| `whisper_messages` | Role-based view whisper_messages | SELECT | public | permissive | `is_admin_or_supervisor() OR agent_name = get_user_agent_name()` |  |
| `contact_alerts` | Role-based view contact_alerts | SELECT | public | permissive | `is_admin_or_supervisor()` |  |
| `contact_alerts` | Role-based update contact_alerts | UPDATE | public | permissive | `is_admin_or_supervisor()` |  |
| `audit_logs` | Admins can view audit_logs | SELECT | public | permissive | `get_user_role() = 'admin'` |  |
| `contacts` | Role-based view contacts | SELECT | public | permissive | `is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.contact_interactions ci WHERE ci.contact_id = contacts.id AND ci.agent_name = get_user_agent_name() ) OR EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.contact_id = contacts.id AND cs.agent_name = get_user_agent_name() )` |  |
| `contacts` | Role-based update contacts | UPDATE | public | permissive | `is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.contact_interactions ci WHERE ci.contact_id = contacts.id AND ci.agent_name = get_user_agent_name() )` |  |
| `scheduled_callbacks` | Role-based view scheduled_callbacks | SELECT | public | permissive | `is_admin_or_supervisor() OR assigned_agent = get_user_agent_name()` |  |
| `call_analyses` | Validated insert call_analyses | INSERT | public | permissive |  | `is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = call_session_id AND cs.agent_name = get_user_agent_name() )` |
| `call_summaries` | Validated insert call_summaries | INSERT | public | permissive |  | `is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = call_session_id AND cs.agent_name = get_user_agent_name() )` |
| `contacts` | Supervisors can insert contacts | INSERT | public | permissive |  | `is_admin_or_supervisor()` |
| `scheduled_callbacks` | Supervisors can insert scheduled_callbacks | INSERT | public | permissive |  | `is_admin_or_supervisor()` |
| `security_alerts` | Admins can view security_alerts | SELECT | public | permissive | `get_user_role() = 'admin'` |  |
| `security_alerts` | Admins can update security_alerts | UPDATE | public | permissive | `get_user_role() = 'admin'` |  |
| `ip_whitelist` | Admins can manage ip_whitelist | ALL | public | permissive | `get_user_role() = 'admin'` |  |
| `user_ip_restrictions` | Admins can manage user_ip_restrictions | ALL | public | permissive | `get_user_role() = 'admin'` |  |
| `user_ip_restrictions` | Users can view own ip_restriction | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `user_allowed_ips` | Admins can manage user_allowed_ips | ALL | public | permissive | `get_user_role() = 'admin'` |  |
| `user_allowed_ips` | Users can view own allowed_ips | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `blocked_access_logs` | Admins can view blocked_access_logs | SELECT | public | permissive | `get_user_role() = 'admin'` |  |
| `user_roles` | Users can view their own roles | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `user_roles` | Admins can manage all roles | ALL | public | permissive | `public.has_role(auth.uid(), 'admin')` |  |
| `permissions` | Authenticated users can view permissions | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `permissions` | Admins can manage permissions | ALL | public | permissive | `public.has_role(auth.uid(), 'admin')` |  |
| `role_permissions` | Authenticated users can view role_permissions | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `role_permissions` | Admins can manage role_permissions | ALL | public | permissive | `public.has_role(auth.uid(), 'admin')` |  |
| `rate_limit_logs` | Admins can view rate_limit_logs | SELECT | public | permissive | `is_admin_or_supervisor()` |  |
| `rate_limit_settings` | Admins can manage rate_limit_settings | ALL | public | permissive | `public.has_role(auth.uid(), 'admin')` |  |
| `user_mfa_settings` | Users can view their own MFA settings | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `user_mfa_settings` | Users can update their own MFA settings | UPDATE | public | permissive | `auth.uid() = user_id` |  |
| `user_mfa_settings` | Users can insert their own MFA settings | INSERT | public | permissive |  | `auth.uid() = user_id` |
| `user_mfa_settings` | Admins can view all MFA settings | SELECT | public | permissive | `public.has_role(auth.uid(), 'admin')` |  |
| `active_sessions` | Users can manage their own sessions | ALL | public | permissive | `auth.uid() = user_id` |  |
| `active_sessions` | Admins can view all sessions | SELECT | public | permissive | `public.has_role(auth.uid(), 'admin')` |  |
| `rate_limit_alerts` | Admins can view rate_limit_alerts | SELECT | public | permissive | `is_admin_or_supervisor()` |  |
| `rate_limit_alerts` | Admins can update rate_limit_alerts | UPDATE | public | permissive | `public.has_role(auth.uid(), 'admin')` |  |
| `user_passkeys` | Users can view their own passkeys | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `user_passkeys` | Users can insert their own passkeys | INSERT | public | permissive |  | `auth.uid() = user_id` |
| `user_passkeys` | Users can update their own passkeys | UPDATE | public | permissive | `auth.uid() = user_id` |  |
| `user_passkeys` | Users can delete their own passkeys | DELETE | public | permissive | `auth.uid() = user_id` |  |
| `password_reset_requests` | Admins can manage password_reset_requests | ALL | public | permissive | `is_admin_or_supervisor()` |  |
| `password_reset_requests` | Users can view own reset requests | SELECT | public | permissive | `auth.uid() = user_id` |  |
| `dnc_list` | Authenticated can view dnc_list | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `dnc_list` | Supervisors can manage dnc_list | ALL | public | permissive | `is_admin_or_supervisor()` |  |
| `dnc_import_logs` | Supervisors can view dnc_import_logs | SELECT | public | permissive | `is_admin_or_supervisor()` |  |
| `dnc_import_logs` | Supervisors can insert dnc_import_logs | INSERT | public | permissive |  | `is_admin_or_supervisor()` |
| `calling_hours_config` | Authenticated can view calling_hours_config | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `calling_hours_config` | Admins can manage calling_hours_config | ALL | public | permissive | `is_admin_or_supervisor()` |  |
| `holidays` | Authenticated can view holidays | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `holidays` | Admins can manage holidays | ALL | public | permissive | `is_admin_or_supervisor()` |  |
| `consent_history` | Supervisors can view consent_history | SELECT | public | permissive | `is_admin_or_supervisor()` |  |
| `compliance_settings` | Authenticated can view compliance_settings | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `compliance_settings` | Admins can manage compliance_settings | ALL | public | permissive | `is_admin_or_supervisor()` |  |
| `login_attempts` | Admins can view login_attempts | SELECT | authenticated | permissive | `is_admin_or_supervisor()` |  |
| `account_lockouts` | Admins can view account_lockouts | SELECT | authenticated | permissive | `is_admin_or_supervisor()` |  |
| `password_reset_tokens` | Users can view own reset tokens | SELECT | authenticated | permissive | `auth.uid() = user_id` |  |
| `email_verification_tokens` | Users can view own verification tokens | SELECT | authenticated | permissive | `auth.uid() = user_id` |  |
| `webauthn_challenges` | Users can read own challenges | SELECT | authenticated | permissive | `user_id = auth.uid()` |  |
| `notifications` | Users can view own notifications | SELECT | authenticated | permissive | `auth.uid() = user_id` |  |
| `notifications` | Users can update own notifications | UPDATE | authenticated | permissive | `auth.uid() = user_id` |  |
| `notifications` | Users can delete own notifications | DELETE | authenticated | permissive | `auth.uid() = user_id` |  |
| `notification_preferences` | Users can view own preferences | SELECT | authenticated | permissive | `auth.uid() = user_id` |  |
| `notification_preferences` | Users can insert own preferences | INSERT | authenticated | permissive |  | `auth.uid() = user_id` |
| `notification_preferences` | Users can update own preferences | UPDATE | authenticated | permissive | `auth.uid() = user_id` |  |
| `call_flows` | Admins can manage call_flows | ALL | public | permissive | `is_admin_or_supervisor()` |  |
| `voicemail_messages` | Admins can manage voicemail | ALL | public | permissive | `is_admin_or_supervisor()` |  |
| `voicemail_messages` | Agents can view own voicemail | SELECT | public | permissive | `is_admin_or_supervisor() OR agent_name = get_user_agent_name()` |  |
| `topic_detections` | Admins can manage topics | ALL | public | permissive | `is_admin_or_supervisor()` |  |
| `manager_alerts` | Admins can manage manager_alerts | ALL | public | permissive | `is_admin_or_supervisor()` |  |
| `video_conferences` | Admins can manage video_conferences | ALL | public | permissive | `is_admin_or_supervisor()` |  |
| `hot_desking_stations` | Admins can manage stations | ALL | public | permissive | `is_admin_or_supervisor()` |  |
| `hot_desking_stations` | Authenticated can view stations | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `virtual_fax` | Admins can manage fax | ALL | public | permissive | `is_admin_or_supervisor()` |  |
| `number_porting_requests` | Admins can manage porting | ALL | public | permissive | `is_admin_or_supervisor()` |  |
| `toll_free_numbers` | Admins can manage toll_free | ALL | public | permissive | `is_admin_or_supervisor()` |  |
| `topic_trends` | Admins can manage trends | ALL | public | permissive | `is_admin_or_supervisor()` |  |
| `topic_trends` | Authenticated can view trends | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `agent_devices` | Admins can manage agent_devices | ALL | public | permissive | `is_admin_or_supervisor()` |  |
| `agent_devices` | Agents can view own devices | SELECT | public | permissive | `agent_name = get_user_agent_name()` |  |
| `agent_devices` | Agents can manage own devices | INSERT | public | permissive |  | `agent_name = get_user_agent_name()` |
| `agent_devices` | Agents can update own devices | UPDATE | public | permissive | `agent_name = get_user_agent_name()` |  |
| `agent_devices` | Agents can delete own devices | DELETE | public | permissive | `agent_name = get_user_agent_name()` |  |
| `agent_ring_settings` | Admins can manage ring_settings | ALL | public | permissive | `is_admin_or_supervisor()` |  |
| `agent_ring_settings` | Agents can view own ring_settings | SELECT | public | permissive | `agent_name = get_user_agent_name()` |  |
| `agent_ring_settings` | Agents can insert own ring_settings | INSERT | public | permissive |  | `agent_name = get_user_agent_name()` |
| `agent_ring_settings` | Agents can update own ring_settings | UPDATE | public | permissive | `agent_name = get_user_agent_name()` |  |
| `user_profiles` | Users view own profile | SELECT | authenticated | permissive | `auth.uid() = id` |  |
| `user_profiles` | Admins supervisors view all profiles | SELECT | authenticated | permissive | `public.is_admin_or_supervisor()` |  |
| `user_profiles` | Admins manage all profiles | ALL | authenticated | permissive | `public.is_admin_user(auth.uid())` |  |
| `call_transcriptions` | Role-based view call_transcriptions | SELECT | public | permissive | `is_admin_or_supervisor() OR (EXISTS ( SELECT 1 FROM call_sessions cs WHERE cs.id = call_transcriptions.call_session_id AND cs.agent_name = get_user_agent_name() ) AND is_active_agent(get_user_agent_name()))` |  |
| `call_transcriptions` | Validated insert call_transcriptions | INSERT | public | permissive |  | `is_admin_or_supervisor() OR (EXISTS ( SELECT 1 FROM call_sessions cs WHERE cs.id = call_transcriptions.call_session_id AND cs.agent_name = get_user_agent_name() ) AND is_active_agent(get_user_agent_name()))` |
| `whisper_messages` | Agents can update own whisper_messages | UPDATE | public | permissive | `is_admin_or_supervisor() OR agent_name = get_user_agent_name()` |  |
| `number_porting_requests` | Admins can view porting requests | SELECT | public | permissive | `is_admin_or_supervisor()` |  |
| `ip_whitelist` | Admins can view ip_whitelist | SELECT | public | permissive | `get_user_role() = 'admin'` |  |
| `rate_limit_settings` | Admins can view rate_limit_settings | SELECT | public | permissive | `has_role(auth.uid(), 'admin')` |  |
| `email_verification_tokens` | Users can delete own verification tokens | DELETE | public | permissive | `auth.uid() = user_id OR is_admin_user(auth.uid())` |  |
| `password_reset_tokens` | Users can delete own reset tokens | DELETE | public | permissive | `auth.uid() = user_id OR is_admin_user(auth.uid())` |  |
| `account_lockouts` | Deny direct insert account_lockouts | INSERT | public | permissive |  | `false` |
| `account_lockouts` | Deny direct update account_lockouts | UPDATE | public | permissive | `false` |  |
| `account_lockouts` | Deny direct delete account_lockouts | DELETE | public | permissive | `false` |  |
| `consent_history` | Admins can insert consent_history | INSERT | public | permissive |  | `is_admin_or_supervisor()` |
| `hot_desking_stations` | Users can update own station or admins all | UPDATE | public | permissive | `is_admin_or_supervisor() OR current_user_name = (SELECT full_name FROM public.user_profiles WHERE id = auth.uid())` |  |
| `manager_alerts` | Admins can insert manager_alerts | INSERT | public | permissive |  | `is_admin_or_supervisor()` |
| `password_reset_tokens` | Authenticated users can insert own reset tokens | INSERT | authenticated | permissive |  | `auth.uid() = user_id` |
| `email_verification_tokens` | Authenticated users can insert own verification tokens | INSERT | authenticated | permissive |  | `auth.uid() = user_id` |
| `notifications` | Users can insert own notifications | INSERT | authenticated | permissive |  | `auth.uid() = user_id` |
| `hold_events` | Admins or linked agents can insert hold events | INSERT | authenticated | permissive |  | `is_admin_or_supervisor()` |
| `hold_events` | Admins or linked agents can update hold events | UPDATE | authenticated | permissive | `is_admin_or_supervisor()` |  |
| `rate_limit_alerts` | Only admins can insert rate limit alerts | INSERT | authenticated | permissive |  | `is_admin_or_supervisor()` |
| `rate_limit_logs` | Only admins can insert rate limit logs | INSERT | authenticated | permissive |  | `is_admin_or_supervisor()` |
| `blocked_access_logs` | Only admins can insert blocked access logs | INSERT | authenticated | permissive |  | `is_admin_or_supervisor()` |
| `geo_access_logs` | Only admins can insert geo access logs | INSERT | authenticated | permissive |  | `is_admin_or_supervisor()` |
| `voicemail_messages` | Agents or admins can insert voicemails | INSERT | authenticated | permissive |  | `is_admin_or_supervisor() OR is_active_agent(agent_name)` |
| `topic_detections` | Only admins can insert topic detections | INSERT | authenticated | permissive |  | `is_admin_or_supervisor()` |
| `password_reset_requests` | Users can request own password reset | INSERT | authenticated | permissive |  | `auth.uid() = user_id` |
| `geo_access_logs` | Admins can delete geo access logs | DELETE | authenticated | permissive | `is_admin_or_supervisor()` |  |
| `login_attempts` | Block direct update login_attempts | UPDATE | authenticated | permissive | `false` |  |
| `login_attempts` | Block direct delete login_attempts | DELETE | authenticated | permissive | `false` |  |
| `webauthn_challenges` | Users can delete own expired challenges | DELETE | authenticated | permissive | `expires_at < now() AND (user_id = auth.uid() OR is_admin_or_supervisor())` |  |
| `audit_logs` | Block direct insert audit_logs | INSERT | authenticated | permissive |  | `false` |
| `audit_logs` | Block direct delete audit_logs | DELETE | authenticated | permissive | `false` |  |
| `virtual_fax` | Admins can view fax | SELECT | authenticated | permissive | `is_admin_or_supervisor()` |  |
| `call_flows` | Admins can view call flows | SELECT | authenticated | permissive | `is_admin_or_supervisor()` |  |
| `toll_free_numbers` | Admins can view toll free numbers | SELECT | authenticated | permissive | `is_admin_or_supervisor()` |  |
| `topic_detections` | Scoped view topic detections | SELECT | authenticated | permissive | `is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = call_session_id AND cs.agent_name = get_user_agent_name() )` |  |
| `call_sessions` | Agents can insert own call sessions | INSERT | authenticated | permissive |  | `is_admin_or_supervisor() OR is_active_agent(agent_name)` |
| `video_conferences` | Admins can view video conferences | SELECT | authenticated | permissive | `is_admin_or_supervisor()` |  |
| `video_conferences` | Admins can insert video conferences | INSERT | authenticated | permissive |  | `is_admin_or_supervisor()` |
| `call_alerts` | Admins and supervisors can update call_alerts | UPDATE | authenticated | permissive | `is_admin_or_supervisor()` | `is_admin_or_supervisor()` |
| `call_alerts` | Agents can mark own alerts as read | UPDATE | authenticated | permissive | `call_session_id IN ( SELECT id FROM public.call_sessions WHERE agent_name = get_user_agent_name() )` | `call_session_id IN ( SELECT id FROM public.call_sessions WHERE agent_name = get_user_agent_name() )` |
| `goal_violations` | Only admins and supervisors can insert goal_violations | INSERT | authenticated | permissive |  | `is_admin_or_supervisor()` |
| `hold_events` | Admins supervisors and own agent can view hold_events | SELECT | authenticated | permissive | `is_admin_or_supervisor() OR agent_name = get_user_agent_name()` |  |
| `contact_alerts` | Only admins and supervisors can insert contact_alerts | INSERT | authenticated | permissive |  | `is_admin_or_supervisor()` |
| `virtual_fax` | Authenticated users can create own fax records | INSERT | authenticated | permissive |  | `created_by = auth.uid()::text` |
| `call_alerts` | Scoped call_alerts SELECT | SELECT | authenticated | permissive | `is_admin_or_supervisor() OR call_session_id IN ( SELECT id FROM public.call_sessions WHERE agent_name = get_user_agent_name() )` |  |
| `security_alerts` | Only admins can insert security_alerts | INSERT | authenticated | permissive |  | `get_user_role() = 'admin'` |
| `webauthn_challenges` | Users can insert own challenges | INSERT | authenticated | permissive |  | `user_id IS NOT NULL AND auth.uid() = user_id` |
| `user_profiles` | Admins can insert profiles with any role | INSERT | authenticated | permissive |  | `is_admin_user(auth.uid())` |
| `webauthn_challenges` | Users can delete own challenges | DELETE | authenticated | permissive | `user_id = auth.uid()` |  |
| `video_conferences` | Agents can view own conferences | SELECT | authenticated | permissive | `host_name = get_user_agent_name() OR is_admin_or_supervisor()` |  |
| `virtual_fax` | Users can view own fax records | SELECT | authenticated | permissive | `is_admin_or_supervisor() OR created_by = auth.uid()::text` |  |
| `login_attempts` | Deny direct insert login_attempts public | INSERT | public | permissive |  | `false` |
| `user_mfa_settings` | Users can delete own MFA settings | DELETE | authenticated | permissive | `auth.uid() = user_id` |  |
| `password_reset_tokens` | Deny update password_reset_tokens | UPDATE | authenticated | permissive |  | `false` |
| `email_verification_tokens` | Deny update email_verification_tokens | UPDATE | authenticated | permissive |  | `false` |
| `webauthn_challenges` | Deny update webauthn_challenges | UPDATE | authenticated | permissive |  | `false` |
| `call_key_moments` | View own or as supervisor key moments | SELECT | public | permissive | `is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = call_key_moments.call_session_id AND can_access_agent_data(cs.agent_name) )` |  |
| `battle_cards` | All authenticated view battle cards | SELECT | public | permissive | `auth.uid() IS NOT NULL AND is_active = true OR is_admin_or_supervisor()` |  |
| `battle_card_triggers` | All authenticated view triggers | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `call_transcripts_searchable` | View transcripts own or supervisor | SELECT | public | permissive | `is_admin_or_supervisor() OR can_access_agent_data(agent_name)` |  |
| `coaching_timestamps` | View coaching ts own or supervisor | SELECT | public | permissive | `is_admin_or_supervisor() OR can_access_agent_data(agent_name)` |  |
| `coaching_timestamps` | Admin/supervisor delete coaching ts | DELETE | public | permissive | `is_admin_or_supervisor()` |  |
| `live_sentiment_snapshots` | View sentiment snapshots | SELECT | public | permissive | `is_admin_or_supervisor() OR EXISTS ( SELECT 1 FROM public.call_sessions cs WHERE cs.id = live_sentiment_snapshots.call_session_id AND can_access_agent_data(cs.agent_name) )` |  |
| `deals` | Admins/supervisors manage all deals | ALL | public | permissive | `is_admin_or_supervisor()` | `is_admin_or_supervisor()` |
| `deals` | Agents view own deals | SELECT | public | permissive | `owner_agent_name = get_user_agent_name() OR is_admin_or_supervisor()` |  |
| `deals` | Agents update own deals | UPDATE | public | permissive | `owner_agent_name = get_user_agent_name()` | `owner_agent_name = get_user_agent_name()` |
| `scorecard_templates` | All authenticated read templates | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `scorecard_templates` | Admins manage templates | ALL | public | permissive | `is_admin_or_supervisor()` | `is_admin_or_supervisor()` |
| `scorecard_criteria` | All authenticated read criteria | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `scorecard_criteria` | Admins manage criteria | ALL | public | permissive | `is_admin_or_supervisor()` | `is_admin_or_supervisor()` |
| `call_scorecards` | Agents view own scorecards | SELECT | public | permissive | `agent_name = get_user_agent_name() OR is_admin_or_supervisor()` |  |
| `call_scorecards` | Supervisors manage scorecards | ALL | public | permissive | `is_admin_or_supervisor()` | `is_admin_or_supervisor()` |
| `scorecard_responses` | View responses for accessible scorecards | SELECT | public | permissive | `EXISTS (SELECT 1 FROM public.call_scorecards cs WHERE cs.id = scorecard_id AND (cs.agent_name = get_user_agent_name() OR is_admin_or_supervisor()))` |  |
| `scorecard_responses` | Supervisors manage responses | ALL | public | permissive | `is_admin_or_supervisor()` | `is_admin_or_supervisor()` |
| `cadences` | All authenticated read cadences | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `cadences` | Supervisors manage cadences | ALL | public | permissive | `is_admin_or_supervisor()` | `is_admin_or_supervisor()` |
| `cadence_steps` | All authenticated read cadence steps | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `cadence_steps` | Supervisors manage cadence steps | ALL | public | permissive | `is_admin_or_supervisor()` | `is_admin_or_supervisor()` |
| `cadence_enrollments` | Agents view own enrollments | SELECT | public | permissive | `agent_name = get_user_agent_name() OR is_admin_or_supervisor()` |  |
| `cadence_enrollments` | Agents update own enrollments | UPDATE | public | permissive | `agent_name = get_user_agent_name() OR is_admin_or_supervisor()` | `agent_name = get_user_agent_name() OR is_admin_or_supervisor()` |
| `cadence_enrollments` | Supervisors manage enrollments | ALL | public | permissive | `is_admin_or_supervisor()` | `is_admin_or_supervisor()` |
| `trackers` | All authenticated read trackers | SELECT | public | permissive | `auth.uid() IS NOT NULL` |  |
| `trackers` | Supervisors manage trackers | ALL | public | permissive | `is_admin_or_supervisor()` | `is_admin_or_supervisor()` |
| `tracker_matches` | Agents view own matches | SELECT | public | permissive | `agent_name = get_user_agent_name() OR is_admin_or_supervisor()` |  |
| `tracker_matches` | Supervisors manage matches | ALL | public | permissive | `is_admin_or_supervisor()` | `is_admin_or_supervisor()` |
| `call_playlists` | Owners update playlists | UPDATE | public | permissive | `owner_agent_name = get_user_agent_name() OR is_admin_or_supervisor()` | `owner_agent_name = get_user_agent_name() OR is_admin_or_supervisor()` |
| `call_playlists` | Owners delete playlists | DELETE | public | permissive | `owner_agent_name = get_user_agent_name() OR is_admin_or_supervisor()` |  |
| `playlist_items` | View items of accessible playlists | SELECT | public | permissive | `EXISTS (SELECT 1 FROM public.call_playlists p WHERE p.id = playlist_id AND (is_admin_or_supervisor() OR p.owner_agent_name = get_user_agent_name() OR p.is_shared = true))` |  |
| `playlist_items` | Manage items of own playlists | ALL | public | permissive | `EXISTS (SELECT 1 FROM public.call_playlists p WHERE p.id = playlist_id AND (p.owner_agent_name = get_user_agent_name() OR is_admin_or_supervisor()))` | `EXISTS (SELECT 1 FROM public.call_playlists p WHERE p.id = playlist_id AND (p.owner_agent_name = get_user_agent_name() OR is_admin_or_supervisor()))` |
| `deals` | Authenticated create deals | INSERT | public | permissive |  | `auth.uid() IS NOT NULL AND ( is_admin_or_supervisor() OR owner_agent_name IS NULL OR owner_agent_name = get_user_agent_name() )` |
| `cadence_enrollments` | Authenticated insert enrollments | INSERT | public | permissive |  | `auth.uid() IS NOT NULL AND (is_admin_or_supervisor() OR agent_name = get_user_agent_name())` |
| `tracker_matches` | Supervisors insert matches | INSERT | public | permissive |  | `is_admin_or_supervisor()` |
| `accounts` | Admin/supervisor full access on accounts | ALL | authenticated | permissive | `is_admin_or_supervisor()` | `is_admin_or_supervisor()` |
| `accounts` | CSM can view their accounts | SELECT | authenticated | permissive | `csm_agent_name = get_user_agent_name()` |  |
| `accounts` | CSM can update their accounts | UPDATE | authenticated | permissive | `csm_agent_name = get_user_agent_name()` | `csm_agent_name = get_user_agent_name()` |
| `churn_risk_signals` | Admin/supervisor full access on churn signals | ALL | authenticated | permissive | `is_admin_or_supervisor()` | `is_admin_or_supervisor()` |
| `churn_risk_signals` | CSM can view signals for their accounts | SELECT | authenticated | permissive | `EXISTS ( SELECT 1 FROM public.accounts a WHERE a.id = churn_risk_signals.account_id AND a.csm_agent_name = get_user_agent_name() )` |  |
| `churn_risk_signals` | CSM can resolve signals for their accounts | UPDATE | authenticated | permissive | `EXISTS ( SELECT 1 FROM public.accounts a WHERE a.id = churn_risk_signals.account_id AND a.csm_agent_name = get_user_agent_name() )` |  |
| `renewals` | Admin/supervisor full access on renewals | ALL | authenticated | permissive | `is_admin_or_supervisor()` | `is_admin_or_supervisor()` |
| `renewals` | CSM can view their renewals | SELECT | authenticated | permissive | `owner_agent_name = get_user_agent_name() OR EXISTS ( SELECT 1 FROM public.accounts a WHERE a.id = renewals.account_id AND a.csm_agent_name = get_user_agent_name() )` |  |
| `renewals` | CSM can update their renewals | UPDATE | authenticated | permissive | `owner_agent_name = get_user_agent_name()` | `owner_agent_name = get_user_agent_name()` |
| `customer_journey_stages` | Admin/supervisor manage journey stages | ALL | authenticated | permissive | `is_admin_or_supervisor()` | `is_admin_or_supervisor()` |
| `account_journey_history` | Admin/supervisor view all journey history | SELECT | authenticated | permissive | `is_admin_or_supervisor()` |  |
| `account_journey_history` | CSM views history for their accounts | SELECT | authenticated | permissive | `EXISTS ( SELECT 1 FROM public.accounts a WHERE a.id = account_journey_history.account_id AND a.csm_agent_name = get_user_agent_name() )` |  |
| … +288 linhas — lista completa em `context.json` | | | | | | |

## C. Restrições de dados (obrigatório / único / default / CHECK / FK / calculada)

| Tabela | Coluna | Regra |
|---|---|---|
| `saved_filters` | `id` | PK; default gen_random_uuid() |
| `saved_filters` | `user_id` | obrigatório; FK → users.id ON DELETE CASCADE |
| `saved_filters` | `entity_type` | obrigatório |
| `saved_filters` | `name` | obrigatório |
| `saved_filters` | `filters` | default '{}'::jsonb |
| `saved_filters` | `is_default` | default false |
| `saved_filters` | `created_at` | default NOW() |
| `saved_filters` | `updated_at` | default NOW() |
| `saved_filters` | `(tabela)` | CONSTRAINT unique_filter_name_per_user_entity UNIQUE (user_id, entity_type, name) |
| `entity_versions` | `id` | PK; default gen_random_uuid() |
| `entity_versions` | `entity_type` | obrigatório |
| `entity_versions` | `entity_id` | obrigatório |
| `entity_versions` | `version_number` | obrigatório |
| `entity_versions` | `data` | default '{}'::jsonb |
| `entity_versions` | `changed_by` | FK → users.id |
| `entity_versions` | `changed_at` | default NOW() |
| `entity_versions` | `(tabela)` | CONSTRAINT unique_entity_version UNIQUE (entity_type, entity_id, version_number) |
| `schema_migrations` | `name` | obrigatório |
| `migration_rollbacks` | `id` | PK |
| `migration_rollbacks` | `version` | obrigatório |
| `migration_rollbacks` | `rolled_back_at` | default CURRENT_TIMESTAMP |
| `migration_rollbacks` | `rolled_back_by` | default CURRENT_USER |
| `contacts` | `id` | PK; default gen_random_uuid() |
| `contacts` | `name` | obrigatório |
| `contacts` | `preferences` | default '{}' |
| `contacts` | `personality_insights` | default '{}' |
| `contacts` | `source` | default 'manual' |
| `contacts` | `created_at` | default now() |
| `contacts` | `updated_at` | default now() |
| `contacts` | `account_id` | FK → accounts.id ON DELETE SET NULL |
| `contacts` | `version` | default 1 |
| `call_records` | `id` | PK; default gen_random_uuid() |
| `call_records` | `contact_id` | FK → contacts.id ON DELETE SET NULL |
| `call_records` | `contact_name` | obrigatório |
| `call_records` | `contact_phone` | obrigatório |
| `call_records` | `type` | obrigatório; CHECK type IN ('incoming', 'outgoing', 'missed') |
| `call_records` | `status` | obrigatório; CHECK status IN ('completed', 'missed', 'voicemail', 'busy', 'no_answer') |
| `call_records` | `duration` | default 0 |
| `call_records` | `timestamp` | default NOW() |
| `queue_items` | `id` | PK; default gen_random_uuid() |
| `queue_items` | `contact_name` | obrigatório |
| `queue_items` | `contact_phone` | obrigatório |
| `queue_items` | `wait_time` | default 0 |
| `queue_items` | `priority` | default 0 |
| `queue_items` | `status` | default 'waiting'; CHECK status IN ('waiting', 'in_progress', 'completed', 'abandoned') |
| `queue_items` | `queue_type` | default 'general' |
| `queue_items` | `created_at` | default NOW() |
| `agents` | `id` | PK; default gen_random_uuid() |
| `agents` | `user_id` | único |
| `agents` | `name` | obrigatório |
| `agents` | `status` | default 'offline' |
| `agents` | `created_at` | default now() |
| `agents` | `updated_at` | default now() |
| `agents` | `max_concurrent_calls` | default 1 |
| `agents` | `extension` | obrigatório |
| `agents` | `version` | obrigatório |
| `call_sessions` | `created_at` | obrigatório |
| `call_sessions` | `id` | obrigatório |
| `call_transcriptions` | `id` | PK; default gen_random_uuid() |
| `call_transcriptions` | `call_session_id` | obrigatório; FK → call_sessions.id ON DELETE CASCADE |
| `call_transcriptions` | `speaker` | obrigatório |
| `call_transcriptions` | `text` | obrigatório |
| `call_transcriptions` | `created_at` | default now() |
| `call_transcriptions` | `gravacao_id` | FK → call_recordings.id on delete restrict |
| `call_transcriptions` | `(tabela)` | constraint transcricao_tem_origem check (call_session_id is not null or gravacao_id is not null) |
| `call_analyses` | `id` | PK; default gen_random_uuid() |
| `call_analyses` | `call_session_id` | obrigatório; FK → call_sessions.id ON DELETE CASCADE |
| `call_analyses` | `created_at` | default now() |
| `call_summaries` | `id` | PK; default gen_random_uuid() |
| `call_summaries` | `call_session_id` | obrigatório; FK → call_sessions.id ON DELETE CASCADE |
| `call_summaries` | `created_at` | default now() |
| `call_summaries` | `translated_summary` | default '{}'::jsonb |
| `call_alerts` | `id` | PK; default gen_random_uuid() |
| `call_alerts` | `call_session_id` | obrigatório; FK → call_sessions.id ON DELETE CASCADE |
| `call_alerts` | `alert_type` | obrigatório |
| `call_alerts` | `severity` | default 'warning' |
| `call_alerts` | `title` | obrigatório |
| `call_alerts` | `message` | obrigatório |
| `call_alerts` | `is_read` | default false |
| `call_alerts` | `created_at` | default now() |
| `agent_goals` | `id` | PK; default gen_random_uuid() |
| `agent_goals` | `agent_name` | obrigatório; único |
| `agent_goals` | `calls_target` | default 50 |
| `agent_goals` | `satisfaction_target` | default 8.0 |
| `agent_goals` | `performance_target` | default 8.0 |
| `agent_goals` | `created_at` | default now() |
| `agent_goals` | `updated_at` | default now() |
| `contact_interactions` | `id` | PK; default gen_random_uuid() |
| `contact_interactions` | `contact_id` | obrigatório; FK → contacts.id on delete cascade |
| `contact_interactions` | `call_session_id` | FK → call_sessions.id on delete set null |
| `contact_interactions` | `interaction_type` | default 'call' |
| `contact_interactions` | `metadata` | default '{}'::jsonb |
| `contact_interactions` | `created_at` | default now() |
| `contact_interactions` | `(tabela)` | constraint contact_interactions_interaction_type_check CHECK (interaction_type IN ('call','chat','email','note')) |
| `contact_alerts` | `id` | PK; default gen_random_uuid() |
| `contact_alerts` | `contact_id` | obrigatório; FK → contacts.id ON DELETE CASCADE |
| `contact_alerts` | `alert_type` | obrigatório |
| `contact_alerts` | `severity` | default 'info' |
| `contact_alerts` | `title` | obrigatório |
| `contact_alerts` | `message` | obrigatório |
| `contact_alerts` | `trigger_data` | default '{}' |
| `contact_alerts` | `is_read` | default false |
| `contact_alerts` | `is_actioned` | default false |
| `contact_alerts` | `created_at` | default now() |
| `call_recordings` | `id` | PK; default gen_random_uuid() |
| `call_recordings` | `call_session_id` | FK → call_sessions.id ON DELETE SET NULL |
| `call_recordings` | `file_path` | obrigatório |
| `call_recordings` | `recorded_at` | default now() |
| `call_recordings` | `participant_count` | default 1 |
| `call_recordings` | `created_at` | default now() |
| `call_recordings` | `source` | obrigatório |
| `call_recordings` | `(tabela)` | constraint call_recordings_caminho_valido check (public.gravacao_caminho_valido(file_path)) |
| `call_recordings` | `(tabela)` | constraint call_recordings_call_session_id_fkey foreign key (call_session_id) references public.call_sessions(id) on delete restrict |
| `hold_events` | `id` | PK; default gen_random_uuid() |
| `hold_events` | `call_session_id` | FK → call_sessions.id ON DELETE CASCADE |
| `hold_events` | `started_at` | obrigatório |
| `hold_events` | `created_at` | default now() |
| `hold_alert_settings` | `id` | PK; default gen_random_uuid() |
| `hold_alert_settings` | `warning_threshold_seconds` | default 60 |
| `hold_alert_settings` | `critical_threshold_seconds` | default 180 |
| `hold_alert_settings` | `enabled` | default true |
| `hold_alert_settings` | `notify_on_warning` | default true |
| `hold_alert_settings` | `notify_on_critical` | default true |
| `hold_alert_settings` | `created_at` | default now() |
| `hold_alert_settings` | `updated_at` | default now() |
| `whisper_messages` | `id` | PK; default gen_random_uuid() |
| `whisper_messages` | `call_session_id` | obrigatório; FK → call_sessions.id ON DELETE CASCADE |
| `whisper_messages` | `supervisor_name` | obrigatório |
| `whisper_messages` | `agent_name` | obrigatório |
| `whisper_messages` | `message` | obrigatório |
| `whisper_messages` | `is_read` | default false |
| `whisper_messages` | `created_at` | default now() |
| `barge_in_sessions` | `id` | PK; default gen_random_uuid() |
| `barge_in_sessions` | `call_session_id` | obrigatório; FK → call_sessions.id ON DELETE CASCADE |
| `barge_in_sessions` | `supervisor_name` | obrigatório |
| `barge_in_sessions` | `agent_name` | obrigatório |
| `barge_in_sessions` | `status` | default 'active' |
| `barge_in_sessions` | `started_at` | default now() |
| `barge_in_sessions` | `created_at` | default now() |
| `scheduled_callbacks` | `id` | PK; default gen_random_uuid() |
| `scheduled_callbacks` | `contact_id` | FK → contacts.id ON DELETE SET NULL |
| `scheduled_callbacks` | `caller_name` | obrigatório |
| `scheduled_callbacks` | `caller_phone` | obrigatório |
| `scheduled_callbacks` | `scheduled_at` | obrigatório |
| `scheduled_callbacks` | `status` | default 'pending' |
| `scheduled_callbacks` | `priority` | default 'normal' |
| `scheduled_callbacks` | `created_at` | default now() |
| `scheduled_callbacks` | `updated_at` | default now() |
| `dialer_campaigns` | `id` | PK; default gen_random_uuid() |
| `dialer_campaigns` | `name` | obrigatório |
| `dialer_campaigns` | `status` | default 'paused' |
| `dialer_campaigns` | `mode` | default 'predictive' |
| `dialer_campaigns` | `max_concurrent_calls` | default 3 |
| `dialer_campaigns` | `call_timeout_seconds` | default 30 |
| `dialer_campaigns` | `retry_attempts` | default 2 |
| `dialer_campaigns` | `retry_delay_minutes` | default 30 |
| `dialer_campaigns` | `working_hours_start` | default '08:00:00' |
| `dialer_campaigns` | `working_hours_end` | default '18:00:00' |
| `dialer_campaigns` | `total_contacts` | default 0 |
| `dialer_campaigns` | `completed_contacts` | default 0 |
| `dialer_campaigns` | `successful_contacts` | default 0 |
| `dialer_campaigns` | `created_at` | default now() |
| `dialer_campaigns` | `updated_at` | default now() |
| `dialer_campaigns` | `max_pace` | obrigatório |
| `dialer_campaigns` | `min_pace` | obrigatório |
| `dialer_campaigns` | `(tabela)` | constraint dialer_campaigns_status_check CHECK (status IN ('pending','active','paused','completed')) |
| `dialer_queue` | `id` | PK; default gen_random_uuid() |
| `dialer_queue` | `campaign_id` | obrigatório; FK → dialer_campaigns.id ON DELETE CASCADE |
| `dialer_queue` | `contact_id` | FK → contacts.id ON DELETE SET NULL |
| `dialer_queue` | `phone` | obrigatório |
| `dialer_queue` | `priority` | default 0 |
| `dialer_queue` | `status` | default 'pending' |
| `dialer_queue` | `attempts` | default 0 |
| `dialer_queue` | `created_at` | default now() |
| `dialer_queue` | `updated_at` | default now() |
| `dialer_queue` | `(tabela)` | constraint dialer_queue_status_check CHECK (status IN ('pending','dialing','completed','skipped','failed')) |
| `badges` | `id` | PK; default gen_random_uuid() |
| `badges` | `name` | obrigatório |
| `badges` | `description` | obrigatório |
| `badges` | `icon` | default 'trophy' |
| `badges` | `category` | default 'performance' |
| `badges` | `tier` | default 'bronze' |
| `badges` | `points` | default 10 |
| `badges` | `requirement_type` | obrigatório |
| `badges` | `requirement_value` | obrigatório |
| `badges` | `created_at` | default now() |
| `badges` | `(tabela)` | constraint badges_requirement_type_check CHECK (requirement_type IN ('total_calls','avg_satisfaction','daily_calls','weekly_duration','weekly_rank')) |
| `agent_badges` | `id` | PK; default gen_random_uuid() |
| `agent_badges` | `agent_id` | obrigatório; FK → agents.id ON DELETE CASCADE |
| `agent_badges` | `badge_id` | obrigatório; FK → badges.id ON DELETE CASCADE |
| `agent_badges` | `earned_at` | default now() |
| `agent_badges` | `(tabela)` | UNIQUE(agent_id, badge_id) |
| `agent_weekly_stats` | `id` | PK; default gen_random_uuid() |
| `agent_weekly_stats` | `agent_id` | obrigatório; FK → agents.id ON DELETE CASCADE |
| `agent_weekly_stats` | `week_start` | obrigatório |
| `agent_weekly_stats` | `total_calls` | default 0 |
| `agent_weekly_stats` | `total_duration_seconds` | default 0 |
| `agent_weekly_stats` | `avg_satisfaction` | default 0 |
| `agent_weekly_stats` | `avg_performance` | default 0 |
| `agent_weekly_stats` | `badges_earned` | default 0 |
| `agent_weekly_stats` | `points_earned` | default 0 |
| `agent_weekly_stats` | `created_at` | default now() |
| `agent_weekly_stats` | `updated_at` | default now() |
| `agent_weekly_stats` | `(tabela)` | UNIQUE(agent_id, week_start) |
| `coaching_recommendations` | `id` | PK; default gen_random_uuid() |
| `coaching_recommendations` | `agent_id` | obrigatório; FK → agents.id ON DELETE CASCADE |
| `coaching_recommendations` | `category` | obrigatório |
| `coaching_recommendations` | `priority` | default 'medium' |
| `coaching_recommendations` | `title` | obrigatório |
| `coaching_recommendations` | `description` | obrigatório |
| `coaching_recommendations` | `action_items` | default '{}' |
| `coaching_recommendations` | `metrics_snapshot` | default '{}' |
| `coaching_recommendations` | `status` | default 'pending' |
| `coaching_recommendations` | `created_at` | default now() |
| `user_profiles` | `id` | PK; FK → users.id ON DELETE CASCADE |
| `user_profiles` | `agent_id` | FK → agents.id |
| `user_profiles` | `created_at` | default now() |
| `user_profiles` | `voice_tts_enabled` | default true |
| `user_profiles` | `email` | obrigatório |
| `user_profiles` | `role` | obrigatório |
| `user_profiles` | `updated_at` | obrigatório |
| `user_profiles` | `(tabela)` | constraint user_profiles_ringtone_preset_check CHECK (ringtone_preset IS NULL OR (char_length(btrim(ringtone_preset)) BETWEEN 1 AND 32 AND ringtone_preset = btrim(ringtone_preset))) |
| `user_profiles` | `(tabela)` | constraint user_profiles_ringtone_volume_check CHECK (ringtone_volume IS NULL OR (ringtone_volume >= 0 AND ringtone_volume <= 1)) |
| `user_profiles` | `(tabela)` | constraint user_profiles_preferred_device_label_check CHECK ( preferred_device_label IS NULL OR ( char_length(preferred_device_label) BETWEEN 1 AND 60 AND preferred_device_label = btrim(preferred_device_label) ) ) |
| `user_profiles` | `(tabela)` | constraint user_profiles_role_check CHECK (role = ANY (ARRAY['agent'::text, 'supervisor'::text, 'admin'::text, 'viewer'::text])) |
| `queue_metrics_settings` | `id` | PK; default gen_random_uuid() |
| `queue_metrics_settings` | `enabled` | default true |
| `queue_metrics_settings` | `avg_wait_time_warning` | default 45 |
| `queue_metrics_settings` | `avg_wait_time_critical` | default 90 |
| `queue_metrics_settings` | `abandonment_rate_warning` | default 10 |
| `queue_metrics_settings` | `abandonment_rate_critical` | default 20 |
| `queue_metrics_settings` | `service_level_warning` | default 80 |
| `queue_metrics_settings` | `service_level_critical` | default 60 |
| `queue_metrics_settings` | `created_at` | default now() |
| `queue_metrics_settings` | `updated_at` | default now() |
| `queue_metrics_settings` | `check_interval_minutes` | obrigatório |
| `queue_metrics_settings` | `service_level_threshold_seconds` | obrigatório |
| `queue_metrics_settings` | `(tabela)` | check_interval_minutes INTEGER NOT NULL DEFAULT 5 |
| `dashboard_goals` | `id` | PK; default gen_random_uuid() |
| `dashboard_goals` | `name` | obrigatório |
| `dashboard_goals` | `metric_type` | obrigatório |
| `dashboard_goals` | `target_value` | obrigatório |
| `dashboard_goals` | `warning_threshold` | obrigatório |
| `dashboard_goals` | `critical_threshold` | obrigatório |
| `dashboard_goals` | `comparison_operator` | default 'gte' |
| `dashboard_goals` | `is_active` | default true |
| `dashboard_goals` | `notify_on_warning` | default true |
| `dashboard_goals` | `notify_on_critical` | default true |
| `dashboard_goals` | `created_at` | default now() |
| `dashboard_goals` | `updated_at` | default now() |
| `dashboard_goals` | `(tabela)` | constraint dashboard_goals_metric_type_check CHECK (metric_type IN ('service_level','abandonment_rate','avg_wait_time','avg_handle_time')) |
| `goal_violations` | `id` | PK; default gen_random_uuid() |
| `goal_violations` | `goal_id` | obrigatório; FK → dashboard_goals.id ON DELETE CASCADE |
| `goal_violations` | `goal_name` | obrigatório |
| `goal_violations` | `metric_type` | obrigatório |
| `goal_violations` | `target_value` | obrigatório |
| `goal_violations` | `actual_value` | obrigatório |
| `goal_violations` | `threshold_type` | default 'warning' |
| `goal_violations` | `created_at` | default now() |
| `goal_violations` | `(tabela)` | constraint goal_violations_threshold_type_check CHECK (threshold_type IN ('warning','critical')) |
| `goal_violations` | `(tabela)` | constraint goal_violations_metric_type_check CHECK (metric_type IN ('service_level','abandonment_rate','avg_wait_time','avg_handle_time')) |
| `security_alerts` | `id` | PK; default gen_random_uuid() |
| `security_alerts` | `alert_type` | obrigatório |
| `security_alerts` | `severity` | default 'warning' |
| `security_alerts` | `title` | obrigatório |
| `security_alerts` | `description` | obrigatório |
| `security_alerts` | `trigger_data` | default '{}'::jsonb |
| `security_alerts` | `is_resolved` | default false |
| `security_alerts` | `created_at` | default now() |
| `ip_whitelist` | `id` | PK; default gen_random_uuid() |
| `ip_whitelist` | `ip_address` | obrigatório |
| `ip_whitelist` | `is_cidr` | default false |
| `ip_whitelist` | `created_at` | default now() |
| `ip_whitelist` | `(tabela)` | UNIQUE(ip_address) |
| `user_ip_restrictions` | `id` | PK; default gen_random_uuid() |
| `user_ip_restrictions` | `user_id` | obrigatório; FK → users.id ON DELETE CASCADE |
| `user_ip_restrictions` | `enabled` | default false |
| `user_ip_restrictions` | `created_at` | default now() |
| `user_ip_restrictions` | `updated_at` | default now() |
| `user_ip_restrictions` | `(tabela)` | UNIQUE(user_id) |
| `user_allowed_ips` | `id` | PK; default gen_random_uuid() |
| `user_allowed_ips` | `user_id` | obrigatório; FK → users.id ON DELETE CASCADE |
| `user_allowed_ips` | `ip_address` | obrigatório |
| `user_allowed_ips` | `is_cidr` | default false |
| `user_allowed_ips` | `created_at` | default now() |
| `user_allowed_ips` | `(tabela)` | UNIQUE(user_id, ip_address) |
| `blocked_access_logs` | `id` | PK; default gen_random_uuid() |
| `blocked_access_logs` | `user_id` | FK → users.id ON DELETE SET NULL |
| `blocked_access_logs` | `ip_address` | obrigatório |
| `blocked_access_logs` | `reason` | obrigatório |
| `blocked_access_logs` | `created_at` | default now() |
| `user_roles` | `id` | PK; default gen_random_uuid() |
| `user_roles` | `user_id` | único; FK → users.id ON DELETE CASCADE |
| `user_roles` | `role` | default 'agent' |
| `user_roles` | `is_active` | default true |
| `user_roles` | `created_at` | default now() |
| `permissions` | `id` | PK; default gen_random_uuid() |
| `permissions` | `name` | obrigatório; único |
| `permissions` | `module` | obrigatório |
| `permissions` | `action` | obrigatório |
| … +1407 linhas — lista completa em `context.json` | | |

## D. Automações no banco (triggers e funções — regras que rodam sozinhas)

| Trigger | Quando | Tabela | Executa | Condição |
|---|---|---|---|---|
| trigger_saved_filters_updated_at | BEFORE UPDATE | `saved_filters` | `update_saved_filters_updated_at` |  |
| trigger_single_default_filter | BEFORE INSERT OR UPDATE OF IS_DEFAULT | `saved_filters` | `ensure_single_default_filter` | `NEW.is_default = true` |
| contacts_update_timestamp | BEFORE UPDATE | `contacts` | `update_timestamp` |  |
| contacts_email_validation | BEFORE INSERT OR UPDATE | `contacts` | `validate_email` | `NEW.email IS NOT NULL` |
| contacts_phone_validation | BEFORE INSERT OR UPDATE | `contacts` | `validate_phone` | `NEW.phone IS NOT NULL` |
| update_agent_goals_updated_at | BEFORE UPDATE | `agent_goals` | `update_updated_at_column` |  |
| update_contacts_updated_at | BEFORE UPDATE | `contacts` | `update_updated_at_column` |  |
| update_agents_updated_at | BEFORE UPDATE | `agents` | `update_updated_at_column` |  |
| update_hold_alert_settings_updated_at | BEFORE UPDATE | `hold_alert_settings` | `update_updated_at_column` |  |
| update_scheduled_callbacks_updated_at | BEFORE UPDATE | `scheduled_callbacks` | `update_updated_at_column` |  |
| update_dialer_campaigns_updated_at | BEFORE UPDATE | `dialer_campaigns` | `update_updated_at_column` |  |
| update_dialer_queue_updated_at | BEFORE UPDATE | `dialer_queue` | `update_updated_at_column` |  |
| update_agent_weekly_stats_updated_at | BEFORE UPDATE | `agent_weekly_stats` | `update_updated_at_column` |  |
| update_user_profiles_updated_at | BEFORE UPDATE | `user_profiles` | `update_updated_at_column` |  |
| update_queue_metrics_settings_updated_at | BEFORE UPDATE | `queue_metrics_settings` | `update_updated_at_column` |  |
| update_dashboard_goals_updated_at | BEFORE UPDATE | `dashboard_goals` | `update_updated_at_column` |  |
| check_suspicious_activity_trigger | AFTER INSERT | `audit_logs` | `check_suspicious_activity` |  |
| update_user_ip_restrictions_updated_at | BEFORE UPDATE | `user_ip_restrictions` | `update_updated_at_column` |  |
| update_user_roles_updated_at | BEFORE UPDATE | `user_roles` | `update_security_updated_at` |  |
| update_user_mfa_settings_updated_at | BEFORE UPDATE | `user_mfa_settings` | `update_security_updated_at` |  |
| update_rate_limit_settings_updated_at | BEFORE UPDATE | `rate_limit_settings` | `update_security_updated_at` |  |
| update_account_lockouts_updated_at | BEFORE UPDATE | `account_lockouts` | `update_updated_at_column` |  |
| update_dnc_list_updated_at | BEFORE UPDATE | `dnc_list` | `update_updated_at_column` |  |
| update_calling_hours_updated_at | BEFORE UPDATE | `calling_hours_config` | `update_updated_at_column` |  |
| update_compliance_settings_updated_at | BEFORE UPDATE | `compliance_settings` | `update_updated_at_column` |  |
| update_notifications_updated_at | BEFORE UPDATE | `notifications` | `update_updated_at_column` |  |
| update_notification_preferences_updated_at | BEFORE UPDATE | `notification_preferences` | `update_updated_at_column` |  |
| prevent_role_escalation_trigger | BEFORE UPDATE | `user_profiles` | `prevent_role_escalation` |  |
| update_battle_cards_updated_at | BEFORE UPDATE | `battle_cards` | `update_updated_at_column` |  |
| trg_transcript_search_vector | BEFORE INSERT OR UPDATE OF FULL_TEXT | `call_transcripts_searchable` | `update_transcript_search_vector` |  |
| trg_deals_updated | BEFORE UPDATE | `deals` | `update_updated_at_column` |  |
| trg_scorecard_templates_updated | BEFORE UPDATE | `scorecard_templates` | `update_updated_at_column` |  |
| trg_call_scorecards_updated | BEFORE UPDATE | `call_scorecards` | `update_updated_at_column` |  |
| trg_cadences_updated | BEFORE UPDATE | `cadences` | `update_updated_at_column` |  |
| trg_enrollments_updated | BEFORE UPDATE | `cadence_enrollments` | `update_updated_at_column` |  |
| trg_trackers_updated | BEFORE UPDATE | `trackers` | `update_updated_at_column` |  |
| trg_playlists_updated | BEFORE UPDATE | `call_playlists` | `update_updated_at_column` |  |
| update_accounts_updated_at | BEFORE UPDATE | `accounts` | `update_updated_at_column` |  |
| update_renewals_updated_at | BEFORE UPDATE | `renewals` | `update_updated_at_column` |  |
| update_journey_stages_updated_at | BEFORE UPDATE | `customer_journey_stages` | `update_updated_at_column` |  |
| update_surveys_updated_at | BEFORE UPDATE | `surveys` | `update_updated_at_column` |  |
| update_success_plans_updated_at | BEFORE UPDATE | `success_plans` | `update_updated_at_column` |  |
| update_milestones_updated_at | BEFORE UPDATE | `success_plan_milestones` | `update_updated_at_column` |  |
| trg_shift_templates_updated | BEFORE UPDATE | `shift_templates` | `update_updated_at_column` |  |
| trg_agent_shifts_updated | BEFORE UPDATE | `agent_shifts` | `update_updated_at_column` |  |
| trg_time_off_updated | BEFORE UPDATE | `time_off_requests` | `update_updated_at_column` |  |
| trg_skills_updated | BEFORE UPDATE | `skills` | `update_updated_at_column` |  |
| trg_agent_skills_updated | BEFORE UPDATE | `agent_skills` | `update_updated_at_column` |  |
| trg_coaching_assignments_updated | BEFORE UPDATE | `coaching_assignments` | `update_updated_at_column` |  |
| trg_learning_modules_updated | BEFORE UPDATE | `learning_modules` | `update_updated_at_column` |  |
| update_conversations_updated_at | BEFORE UPDATE | `conversations` | `update_updated_at_column` |  |
| update_kb_categories_updated_at | BEFORE UPDATE | `kb_categories` | `update_updated_at_column` |  |
| kb_articles_search_vector_trigger | BEFORE INSERT OR UPDATE | `kb_articles` | `update_kb_article_search_vector` |  |
| update_routing_rules_updated_at | BEFORE UPDATE | `routing_rules` | `update_updated_at_column` |  |
| update_sla_policies_updated_at | BEFORE UPDATE | `sla_policies` | `update_updated_at_column` |  |
| trg_meeting_summaries_updated_at | BEFORE UPDATE | `meeting_summaries` | `update_updated_at_column` |  |
| trg_objection_library_updated_at | BEFORE UPDATE | `objection_library` | `update_updated_at_column` |  |
| trg_compliance_rules_updated_at | BEFORE UPDATE | `compliance_rules` | `update_updated_at_column` |  |
| trg_crm_field_suggestions_updated_at | BEFORE UPDATE | `crm_field_suggestions` | `update_updated_at_column` |  |
| update_voice_prints_updated_at | BEFORE UPDATE | `voice_prints` | `update_updated_at_column` |  |
| update_fraud_signals_updated_at | BEFORE UPDATE | `fraud_signals` | `update_updated_at_column` |  |
| update_consent_records_updated_at | BEFORE UPDATE | `consent_records` | `update_updated_at_column` |  |
| update_engagement_patterns_updated_at | BEFORE UPDATE | `contact_engagement_patterns` | `update_updated_at_column` |  |
| update_cultural_hints_updated_at | BEFORE UPDATE | `cultural_hints` | `update_updated_at_column` |  |
| update_call_quality_metrics_updated_at | BEFORE UPDATE | `call_quality_metrics` | `update_updated_at_column` |  |
| trg_bridge_voip_alert_to_notification | AFTER INSERT | `voip_quality_alerts` | `bridge_voip_alert_to_notification` |  |
| deals_optimistic_lock | BEFORE UPDATE | `deals` | `enforce_optimistic_lock` |  |
| contacts_optimistic_lock | BEFORE UPDATE | `contacts` | `enforce_optimistic_lock` |  |
| agents_optimistic_lock | BEFORE UPDATE | `agents` | `enforce_optimistic_lock` |  |
| cadences_optimistic_lock | BEFORE UPDATE | `cadences` | `enforce_optimistic_lock` |  |
| enforce_optimistic_lock_accounts | BEFORE UPDATE | `accounts` | `enforce_optimistic_lock` |  |
| enforce_optimistic_lock_success_plans | BEFORE UPDATE | `success_plans` | `enforce_optimistic_lock` |  |
| trg_notify_lock_conflict_hotspot | AFTER INSERT | `optimistic_lock_conflicts` | `notify_lock_conflict_hotspot` |  |
| trg_voip_trunks_updated_at | BEFORE UPDATE | `voip_trunks` | `update_updated_at_column` |  |
| trg_voip_trunks_optimistic_lock | BEFORE UPDATE | `voip_trunks` | `enforce_optimistic_lock` |  |
| trg_assignments_updated_at | BEFORE UPDATE | `agent_trunk_assignments` | `update_updated_at_column` |  |
| trg_assignments_optimistic_lock | BEFORE UPDATE | `agent_trunk_assignments` | `enforce_optimistic_lock` |  |
| trg_notify_trunk_offline | AFTER INSERT | `voip_trunk_health_checks` | `notify_trunk_offline` |  |
| update_crm_sync_queue_updated_at | BEFORE UPDATE | `crm_sync_queue` | `update_updated_at_column` |  |
| kb_article_history_trigger | AFTER INSERT OR UPDATE | `kb_articles` | `handle_kb_article_history` |  |
| audit_user_profiles_changes | AFTER INSERT OR UPDATE OR DELETE | `user_profiles` | `audit_table_change` |  |
| audit_user_roles_changes | AFTER INSERT OR UPDATE OR DELETE | `user_roles` | `audit_table_change` |  |
| audit_permissions_changes | AFTER INSERT OR UPDATE OR DELETE | `permissions` | `audit_table_change` |  |
| audit_contacts_trigger | AFTER INSERT OR UPDATE OR DELETE | `contacts` | `process_audit_log` |  |
| audit_agents_trigger | AFTER INSERT OR UPDATE OR DELETE | `agents` | `process_audit_log` |  |
| audit_call_recordings_delete | BEFORE DELETE | `call_recordings` | `log_critical_rls_event` |  |
| audit_voip_trunks_change | BEFORE INSERT OR UPDATE OR DELETE | `voip_trunks` | `log_critical_rls_event` |  |
| audit_user_profiles_change | BEFORE UPDATE | `user_profiles` | `log_critical_rls_event` |  |
| shift_swap_updated_at | BEFORE UPDATE | `shift_swap_suggestions` | `update_updated_at_column` |  |
| trg_notify_suspicious_index_drop_activity | AFTER INSERT | `index_drop_audit` | `notify_suspicious_index_drop_activity` |  |
| trg_webhook_failure_spike | AFTER INSERT | `webhook_flush_metrics` | `notify_webhook_failure_spike` |  |
| trg_auto_scorecard | AFTER INSERT | `call_summaries` | `trigger_auto_scorecard` |  |
| trg_audit_user_roles | AFTER INSERT OR UPDATE OR DELETE | `user_roles` | `audit_role_change` |  |
| trg_audit_role_permissions | AFTER INSERT OR UPDATE OR DELETE | `role_permissions` | `audit_role_change` |  |
| update_dialer_favorites_updated_at | BEFORE UPDATE | `dialer_favorites` | `update_updated_at_column` |  |
| trg_call_queues_updated_at | BEFORE UPDATE | `call_queues` | `update_updated_at_column` |  |
| trg_call_queue_members_updated_at | BEFORE UPDATE | `call_queue_members` | `update_updated_at_column` |  |
| trg_validate_call_queue | BEFORE INSERT OR UPDATE | `call_queues` | `validate_call_queue` |  |
| trg_validate_ring_group | BEFORE INSERT OR UPDATE | `ring_groups` | `validate_ring_group` |  |
| trg_ring_groups_updated_at | BEFORE UPDATE | `ring_groups` | `update_updated_at_column` |  |
| trg_ring_group_members_updated_at | BEFORE UPDATE | `ring_group_members` | `update_updated_at_column` |  |
| trg_queue_audio_prompts_updated_at | BEFORE UPDATE | `queue_audio_prompts` | `update_updated_at_column` |  |
| trg_validate_queue_audio_slots | BEFORE INSERT OR UPDATE | `call_queues` | `validate_queue_audio_slots` |  |
| trg_validate_park_orbit | BEFORE INSERT OR UPDATE | `call_park_orbits` | `validate_park_orbit` |  |
| trg_validate_parked_call | BEFORE INSERT OR UPDATE | `parked_calls` | `validate_parked_call` |  |
| trg_sync_profile_role | AFTER INSERT OR UPDATE OR DELETE | `user_roles` | `sync_profile_role_from_user_roles` |  |
| set_user_preferences_updated_at | BEFORE UPDATE | `user_preferences` | `update_updated_at_column` |  |
| trg_dnc_track_removal | BEFORE UPDATE | `dnc_list` | `dnc_track_removal` |  |
| trg_hold_events_recalc_hold_time_ins | AFTER INSERT | `hold_events` | `recalc_hold_time_from_events` | `NEW.ended_at IS NOT NULL` |
| trg_hold_events_recalc_hold_time_del | AFTER DELETE | `hold_events` | `recalc_hold_time_from_events` |  |
| webhook_inbox_touch | BEFORE UPDATE | `webhook_inbox` | `webhook_inbox_touch` |  |
| geo_settings_exige_lista | BEFORE INSERT OR UPDATE | `geo_settings` | `geo_settings_exige_lista` |  |
| geo_restrictions_protege_ultimo | BEFORE DELETE | `geo_restrictions` | `geo_restrictions_protege_ultimo` |  |
| dialer_queue_espelha_campanha_ins | AFTER INSERT | `dialer_queue` | `dialer_queue_espelha_campanha` |  |
| dialer_queue_espelha_campanha_upd | AFTER UPDATE OF STATUS | `dialer_queue` | `dialer_queue_espelha_campanha` | `NEW.status IS DISTINCT FROM OLD.status` |
| trg_interactions_recalc_deals | AFTER INSERT | `contact_interactions` | `trg_recalc_deals_on_interaction` |  |
| call_scorecards_valida_transicao | BEFORE UPDATE OR INSERT | `call_scorecards` | `call_scorecards_valida_transicao` |  |
| trg_agents_status_history | AFTER INSERT OR UPDATE OF STATUS | `agents` | `registrar_mudanca_status_agente` |  |
| on_auth_user_created | AFTER INSERT | `auth.users` | `handle_new_user` |  |
| z_contato_registrado_publica | AFTER INSERT | `contacts` | `publica_contato_registrado` |  |
| ligacao_atendente_entrada | BEFORE INSERT | `call_sessions` | `ligacao_define_atendente` |  |
| gravacao_atendente_entrada | BEFORE INSERT | `call_recordings` | `gravacao_define_atendente` |  |
| gravacao_fixa | BEFORE UPDATE | `call_recordings` | `gravacao_nao_muda` |  |
| gravacao_nao_apaga | BEFORE DELETE | `call_recordings` | `gravacao_recusa_apagar` |  |
| gravacao_nao_trunca | BEFORE TRUNCATE | `call_recordings` | `gravacao_recusa_apagar` |  |
| ligacao_nao_apaga | BEFORE DELETE | `call_sessions` | `gravacao_recusa_apagar` |  |
| ligacao_nao_trunca | BEFORE TRUNCATE | `call_sessions` | `gravacao_recusa_apagar` |  |
| guard_vinculo_colaborador | BEFORE INSERT OR UPDATE OF COLABORADOR_ORIGEM_ID | `agents` | `guard_vinculo_colaborador` |  |
| guard_vinculo_colaborador | BEFORE INSERT OR UPDATE OF COLABORADOR_ORIGEM_ID | `user_profiles` | `guard_vinculo_colaborador` |  |
| guard_ramal_com_gravacao | BEFORE DELETE OR UPDATE OF ID | `agents` | `guard_ramal_com_gravacao` |  |
| transcricao_nao_apaga | BEFORE DELETE | `call_transcriptions` | `gravacao_recusa_apagar` |  |
| transcricao_de_gravacao_fixa | BEFORE UPDATE | `call_transcriptions` | `gravacao_nao_muda` | `old.gravacao_id is not null` |
| transcricao_nao_trunca | BEFORE TRUNCATE | `call_transcriptions` | `gravacao_recusa_apagar` |  |
| escuta_nao_muda | BEFORE UPDATE OR DELETE | `gravacao_escutas` | `gravacao_recusa_apagar` |  |
| escuta_nao_trunca | BEFORE TRUNCATE | `gravacao_escutas` | `gravacao_recusa_apagar` |  |
| gravacao_transcricao_nao_apaga | BEFORE DELETE | `gravacao_transcricoes` | `gravacao_recusa_apagar` |  |
| gravacao_transcricao_nao_trunca | BEFORE TRUNCATE | `gravacao_transcricoes` | `gravacao_recusa_apagar` |  |
| nao_apaga | BEFORE DELETE | `transcricoes_antigas` | `gravacao_recusa_apagar` |  |
| nao_trunca | BEFORE TRUNCATE | `transcricoes_antigas` | `gravacao_recusa_apagar` |  |
| texto_fixo | BEFORE UPDATE | `transcricoes_antigas` | `gravacao_nao_muda` |  |
| registro_nao_apaga | BEFORE DELETE OR UPDATE | `agendador_historico` | `registro_recusa_apagar` |  |
| registro_nao_trunca | BEFORE TRUNCATE | `agendador_historico` | `registro_recusa_apagar` |  |
| trg_evento_inbox_processar | AFTER INSERT | `evento_inbox` | `evento_inbox_ao_receber` |  |
| tarefas_antes_de_gravar | BEFORE INSERT OR UPDATE | `tarefas` | `tarefas_antes_de_gravar` |  |
| tarefas_registrar_evento | AFTER INSERT OR UPDATE | `tarefas` | `tarefas_registrar_evento` |  |
| tarefas_conferir_checklist | BEFORE UPDATE | `tarefas` | `tarefas_conferir_checklist` |  |
| tarefas_conferir_fechamento | BEFORE INSERT OR UPDATE | `tarefas` | `tarefas_conferir_fechamento` |  |
| tarefas_conferir_coluna | BEFORE INSERT OR UPDATE | `tarefas` | `tarefas_conferir_coluna` |  |
| tarefas_robo_antes_de_gravar | BEFORE INSERT OR UPDATE | `tarefa_robos` | `tarefas_robo_antes_de_gravar` |  |
| tarefas_robo_guardar_versao | AFTER INSERT OR UPDATE | `tarefa_robos` | `tarefas_robo_guardar_versao` |  |
| tarefas_robos_disparar | AFTER INSERT OR UPDATE | `tarefas` | `tarefas_robos_disparar` |  |
| tarefas_robos_disparar_comentario | AFTER INSERT | `tarefa_comentarios` | `tarefas_robos_disparar_comentario` |  |
| z_ligacao_registrada_publica | AFTER INSERT OR UPDATE OF STATUS | `call_sessions` | `publica_ligacao_registrada` | `new.status in ('completed', 'missed', 'abandoned') and new.origem_sistema is distinct from 'bitrix'` |
| registro_guarda_anterior | AFTER UPDATE | `login_attempts` | `audit_table_change` | `old.* is distinct from new.*` |
| ligacao_atendente_fixo | BEFORE UPDATE OF ATENDENTE_REF | `call_sessions` | `ligacao_define_atendente` |  |
| z_lead_captado_publica | AFTER INSERT OR UPDATE OF CONTACT_ID | `call_sessions` | `publica_lead_captado` | `new.direction = 'inbound' and new.contact_id is null` |

Erros lançados por funções SQL (`RAISE EXCEPTION` = regra de negócio no banco):

| Função | Mensagem | Origem |
|---|---|---|
| `rollback_migration` | Migration % not found | `supabase/migrations/20250101000000_versioning.sql` |
| `validate_email` | Invalid email format: % | `supabase/migrations/20250103000000_triggers.sql` |
| `validate_phone` | Invalid phone format: % | `supabase/migrations/20250103000000_triggers.sql` |
| `prevent_active_call_deletion` | Cannot delete active or ringing call | `supabase/migrations/20250103000000_triggers.sql` |
| `record_trunk_usage` | Authentication required | `supabase/migrations/20260418144103_3396eae6-b7f0-4fd0-8596-ee6276d550c1.sql` |
| `get_database_health_snapshot` | admin_only | `supabase/migrations/20260712110926_e4196a49-0eea-4932-a184-5aa2a5ac53e4.sql` |
| `get_top_slow_queries` | admin_only | `supabase/migrations/20260712110926_e4196a49-0eea-4932-a184-5aa2a5ac53e4.sql` |
| `log_index_drop_copy` | admin_only | `supabase/migrations/20260712115343_8332dd3d-29a2-4017-954c-edc625f7029b.sql` |
| `validate_call_queue` | overflow_queue_id é obrigatório quando overflow_action = transfer_queue | `supabase/migrations/20260726195450_0ffeebc4-7139-4dfa-8465-d41d8193ea38.sql` |
| `validate_call_queue` | A fila de transbordo não pode ser a própria fila | `supabase/migrations/20260726195450_0ffeebc4-7139-4dfa-8465-d41d8193ea38.sql` |
| `validate_ring_group` | forward_target_required | `supabase/migrations/20260726200037_ddb39a7d-1e45-4c97-be01-1923e0caea6d.sql` |
| `validate_ring_group` | forward_queue_not_found | `supabase/migrations/20260726200037_ddb39a7d-1e45-4c97-be01-1923e0caea6d.sql` |
| `validate_ring_group` | forward_target_self_reference | `supabase/migrations/20260726200037_ddb39a7d-1e45-4c97-be01-1923e0caea6d.sql` |
| `validate_queue_audio_slots` | O audio selecionado para musica de espera nao e do tipo musica de espera | `supabase/migrations/20260726201157_da4cb47a-5f61-4783-9786-eb99a7ee6bfc.sql` |
| `validate_queue_audio_slots` | O audio de musica de espera selecionado esta desativado | `supabase/migrations/20260726201157_da4cb47a-5f61-4783-9786-eb99a7ee6bfc.sql` |
| `validate_queue_audio_slots` | O audio selecionado para saudacao nao e do tipo saudacao | `supabase/migrations/20260726201157_da4cb47a-5f61-4783-9786-eb99a7ee6bfc.sql` |
| `validate_queue_audio_slots` | O audio de saudacao selecionado esta desativado | `supabase/migrations/20260726201157_da4cb47a-5f61-4783-9786-eb99a7ee6bfc.sql` |
| `validate_queue_audio_slots` | O audio periodico deve ser de posicao, tempo de espera ou fora de horario | `supabase/migrations/20260726201157_da4cb47a-5f61-4783-9786-eb99a7ee6bfc.sql` |
| `validate_queue_audio_slots` | O audio periodico selecionado esta desativado | `supabase/migrations/20260726201157_da4cb47a-5f61-4783-9786-eb99a7ee6bfc.sql` |
| `validate_queue_audio_slots` | O audio selecionado para transbordo nao e do tipo transbordo | `supabase/migrations/20260726201157_da4cb47a-5f61-4783-9786-eb99a7ee6bfc.sql` |
| `validate_queue_audio_slots` | O audio de transbordo selecionado esta desativado | `supabase/migrations/20260726201157_da4cb47a-5f61-4783-9786-eb99a7ee6bfc.sql` |
| `validate_queue_audio_slots` | Ative a saudacao apenas apos selecionar um audio de saudacao | `supabase/migrations/20260726201157_da4cb47a-5f61-4783-9786-eb99a7ee6bfc.sql` |
| `validate_park_orbit` | Destino obrigatório para a ação de tempo esgotado "%" | `supabase/migrations/20260726202218_619850bb-a4f2-4112-96d7-872649f70b37.sql` |
| `validate_park_orbit` | A faixa de vagas %-% se sobrepõe a outra órbita ativa | `supabase/migrations/20260726202218_619850bb-a4f2-4112-96d7-872649f70b37.sql` |
| `validate_parked_call` | Órbita de estacionamento inexistente | `supabase/migrations/20260726202218_619850bb-a4f2-4112-96d7-872649f70b37.sql` |
| `validate_parked_call` | Não é possível estacionar em uma órbita desativada | `supabase/migrations/20260726202218_619850bb-a4f2-4112-96d7-872649f70b37.sql` |
| `validate_parked_call` | Vaga % fora da faixa da órbita (%-%) | `supabase/migrations/20260726202218_619850bb-a4f2-4112-96d7-872649f70b37.sql` |
| `edge_function_url` | segredo edge_functions_base_url ausente no Vault | `supabase/migrations/20261126100000_edge_function_urls_from_vault.sql` |
| `get_cron_health` | apenas administradores podem consultar a saude do cron | `supabase/migrations/20261126170000_cron_watchdog.sql` |
| `assert_voip_trunk_admin` | voip_trunk_secret: chamada sem usuario autenticado | `supabase/migrations/20261129120000_voip_trunk_vault.sql` |
| `assert_voip_trunk_admin` | voip_trunk_secret: somente admin | `supabase/migrations/20261129120000_voip_trunk_vault.sql` |
| `voip_trunk_secret_upsert` | voip_trunk_secret_upsert: nome invalido (%) | `supabase/migrations/20261129120000_voip_trunk_vault.sql` |
| `voip_trunk_secret_upsert` | voip_trunk_secret_upsert: senha vazia | `supabase/migrations/20261129120000_voip_trunk_vault.sql` |
| `enforce_optimistic_lock` | OPTIMISTIC_LOCK_CONFLICT | `supabase/migrations/20261129230000_optimistic_lock_requires_version.sql` |
| `enforce_optimistic_lock` | OPTIMISTIC_LOCK_CONFLICT | `supabase/migrations/20261129230000_optimistic_lock_requires_version.sql` |
| `webhook_inbox_receive` | webhook_inbox_receive: provider obrigatorio | `supabase/migrations/20261129240000_webhook_inbox.sql` |
| `webhook_inbox_receive` | webhook_inbox_receive: event_id obrigatorio (chave de idempotencia) | `supabase/migrations/20261129240000_webhook_inbox.sql` |
| `reorder_dialer_favorites` | not authenticated | `supabase/migrations/20261203230000_reorder_dialer_favorites.sql` |
| `reorder_dialer_favorites` | p_changes precisa ser um array JSON | `supabase/migrations/20261203230000_reorder_dialer_favorites.sql` |
| `reorder_dialer_favorites` | reordenação limitada a 50 itens | `supabase/migrations/20261203230000_reorder_dialer_favorites.sql` |
| `reorder_dialer_favorites` | position inválida | `supabase/migrations/20261203230000_reorder_dialer_favorites.sql` |
| `reorder_dialer_favorites` | favorito % não pertence ao usuário | `supabase/migrations/20261203230000_reorder_dialer_favorites.sql` |
| `get_agent_quality_ranking` | apenas administradores e supervisores veem o ranking de qualidade | `supabase/migrations/20261204120000_admin_listagens_agregadas.sql` |
| `get_contact_interaction_metrics` | autenticacao obrigatoria | `supabase/migrations/20261204120000_admin_listagens_agregadas.sql` |
| `get_optimistic_lock_stats` | autenticacao obrigatoria | `supabase/migrations/20261204120000_admin_listagens_agregadas.sql` |
| `get_webhook_flush_daily` | apenas administradores e supervisores veem as metricas de flush | `supabase/migrations/20261204120000_admin_listagens_agregadas.sql` |
| `agent_quality_ranking` | nao autorizado | `supabase/migrations/20261204120000_admin_listagens_agregadas.sql` |
| `security_alert_sources` | nao autorizado | `supabase/migrations/20261204120000_admin_listagens_agregadas.sql` |
| `geo_settings_exige_lista` | Ative o bloqueio geografico so depois de cadastrar ao menos um pais na lista do modo | `supabase/migrations/20261204180000_geo_bloqueio_exige_lista.sql` |
| `geo_restrictions_protege_ultimo` | Desligue o bloqueio geografico antes de remover o ultimo pais da lista | `supabase/migrations/20261204180000_geo_bloqueio_exige_lista.sql` |
| `ldap_bind_password_upsert` | ldap_bind_password_upsert: senha vazia | `supabase/migrations/20261204300000_ldap_bind_secret_vault.sql` |
| `voip_trunks_sem_senha_legada` | etapa 022: gravacao em sip_password_encrypted desativada; use voip_trunk_secret_upsert (Vault) | `supabase/migrations/20261204340000_voip_trunk_senha_pendente_etapa021.sql` |
| `descartar_indice` | indice % nunca foi medido como sem uso; rode registrar_indices_sem_uso() antes | `supabase/migrations/20261205005500_indices_sem_uso_drop_and_recreate.sql` |
| `descartar_indice` | indice % nao existe | `supabase/migrations/20261205005500_indices_sem_uso_drop_and_recreate.sql` |
| `get_sla_compliance` | apenas administradores e supervisores veem a conformidade de SLA | `supabase/migrations/20261206220000_get_sla_compliance_filtro_status.sql` |
| `hold_events_marcar_orfaos` | hold_events_marcar_orfaos: exige admin ou supervisor | `supabase/migrations/20261208130000_resgatar_funcoes_hold_events_e_exec_sql.sql` |
| `user_roles_guard_ultimo_admin` | Nao e possivel remover o ultimo administrador ativo | `supabase/migrations/20261212120000_guard_ultimo_admin.sql` |
| `dp_ler_colaboradores` | dp_ler_colaboradores: DSN do DP ausente ou nao configurado (vault.dp_hellov3_dsn) | `supabase/migrations/20261213120000_dp_ler_colaboradores_nivel_hierarquico.sql` |
| `gravacao_define_atendente` | Arquivo da gravacao nao encontrado | `supabase/migrations/20261227010000_gravacoes_acesso_por_papel.sql` |
| `gravacao_recusa_apagar` | %.%: % recusado, ligacao, gravacao, transcricao e registro de escuta nao se apagam (regra do dono, 26/12/2026) | `supabase/migrations/20261227010000_gravacoes_acesso_por_papel.sql` |
| `gravacao_nao_muda` | %.%: % nao muda depois de gravado | `supabase/migrations/20261227010000_gravacoes_acesso_por_papel.sql` |
| `guard_vinculo_colaborador` | Somente administrador vincula colaborador | `supabase/migrations/20261227010000_gravacoes_acesso_por_papel.sql` |
| `guard_ramal_com_gravacao` | Ramal com gravacao nao se apaga nem troca de id; deixe-o offline | `supabase/migrations/20261227010000_gravacoes_acesso_por_papel.sql` |
| `ligacao_mudar_arquivo` | Seu acesso nao permite arquivar esta ligacao | `supabase/migrations/20261227010000_gravacoes_acesso_por_papel.sql` |
| `ligacao_mudar_arquivo` | Escreva o motivo (de 5 a 500 letras) | `supabase/migrations/20261227010000_gravacoes_acesso_por_papel.sql` |
| `ligacao_mudar_arquivo` | Ligacao nao encontrada | `supabase/migrations/20261227010000_gravacoes_acesso_por_papel.sql` |
| `ligacao_mudar_arquivo` | A ligacao ja esta % | `supabase/migrations/20261227010000_gravacoes_acesso_por_papel.sql` |
| `ligacao_mudar_arquivo` | Ligacao em andamento nao se arquiva | `supabase/migrations/20261227010000_gravacoes_acesso_por_papel.sql` |
| `gravacao_registrar_escuta` | sessao ausente | `supabase/migrations/20261227010000_gravacoes_acesso_por_papel.sql` |
| `vincular_login_ramal_pessoa` | Somente administrador vincula login, ramal e pessoa | `supabase/migrations/20261227012000_vinculo_login_ramal_pessoa.sql` |
| `vincular_login_ramal_pessoa` | Login nao encontrado | `supabase/migrations/20261227012000_vinculo_login_ramal_pessoa.sql` |
| `vincular_login_ramal_pessoa` | Pessoa nao encontrada no espelho do Departamento Pessoal | `supabase/migrations/20261227012000_vinculo_login_ramal_pessoa.sql` |
| `vincular_login_ramal_pessoa` | Pessoa desligada no Departamento Pessoal nao recebe vinculo | `supabase/migrations/20261227012000_vinculo_login_ramal_pessoa.sql` |
| `vincular_login_ramal_pessoa` | Esta pessoa ja esta ligada a outro login | `supabase/migrations/20261227012000_vinculo_login_ramal_pessoa.sql` |
| `vincular_login_ramal_pessoa` | Ramal nao encontrado | `supabase/migrations/20261227012000_vinculo_login_ramal_pessoa.sql` |
| `vincular_login_ramal_pessoa` | Este ramal ja esta ligado a outro login | `supabase/migrations/20261227012000_vinculo_login_ramal_pessoa.sql` |
| `vincular_login_ramal_pessoa` | Este ramal ja tem % gravacao(oes) | `supabase/migrations/20261227012000_vinculo_login_ramal_pessoa.sql` |
| `transcricao_antiga` | Seu acesso nao inclui esta ligacao | `supabase/migrations/20261227080000_texto_das_ligacoes_antigas.sql` |
| `registro_recusa_apagar` | %.%: % recusado, registro nao se apaga (regra do dono, 27/12/2026) | `supabase/migrations/20261227090000_registro_travado.sql` |
| `auditoria_recuperar` | auditoria_recuperar: o conteudo nao e o da copia de 01/12/2026 | `supabase/migrations/20261227100000_auditoria_recuperada.sql` |
| `auditoria_recuperar` | auditoria_recuperar: a trava que impede apagar auditoria precisa estar ligada antes | `supabase/migrations/20261227100000_auditoria_recuperada.sql` |
| `login_concluir` | situacao invalida: % | `supabase/migrations/20261227120000_login_por_conta_e_endereco.sql` |
| `login_concluir` | reserva inexistente ou ja concluida | `supabase/migrations/20261227120000_login_por_conta_e_endereco.sql` |
| `guard_identidade_atendente` | Ja existe atendente com este nome | `supabase/migrations/20261229111000_atendente_por_codigo.sql` |
| `guard_identidade_atendente` | Somente administrador muda nome ou ramal de atendente | `supabase/migrations/20261229111000_atendente_por_codigo.sql` |
| `acesso_pode` | acesso_pode_sem_entidade_ou_acao | `supabase/promo-tarefas/promo_acessos_modelo.sql` |
| `acesso_pode` | acesso_pode_escopo_invalido: % | `supabase/promo-tarefas/promo_acessos_modelo.sql` |
| `acesso_auditar` | auditoria_sem_entidade_ou_acao | `supabase/promo-tarefas/promo_acessos_modelo.sql` |
| `eventos_publicar` | chave_negocio_obrigatoria: % | `supabase/promo-tarefas/promo_eventos_modelo.sql` |
| `eventos_publicar` | versao_invalida: % v% | `supabase/promo-tarefas/promo_eventos_modelo.sql` |
| `eventos_reenviar_janela` | janela_invalida | `supabase/promo-tarefas/promo_eventos_modelo.sql` |
| `eventos_republicar_sem_destino` | limite_invalido | `supabase/promo-tarefas/promo_eventos_modelo.sql` |
| `eventos_destino_salvar` | nome_obrigatorio | `supabase/promo-tarefas/promo_eventos_modelo.sql` |
| `eventos_destino_salvar` | url_invalida: % (https ou localhost/127.0.0.1) | `supabase/promo-tarefas/promo_eventos_modelo.sql` |
| `eventos_destino_salvar` | tipos_obrigatorios | `supabase/promo-tarefas/promo_eventos_modelo.sql` |
| `eventos_destino_salvar` | tipo_invalido: % | `supabase/promo-tarefas/promo_eventos_modelo.sql` |
| `eventos_destino_salvar` | segredo_env_invalido: % | `supabase/promo-tarefas/promo_eventos_modelo.sql` |
| `eventos_destino_salvar` | max_tentativas_invalido: % | `supabase/promo-tarefas/promo_eventos_modelo.sql` |
| `eventos_destino_ativar` | parametro_invalido | `supabase/promo-tarefas/promo_eventos_modelo.sql` |
| `eventos_destino_ativar` | destino_inexistente: % | `supabase/promo-tarefas/promo_eventos_modelo.sql` |
| `eventos_rota_testar` | origem_obrigatoria | `supabase/promo-tarefas/promo_eventos_modelo.sql` |
| `eventos_rota_testar` | destino_inexistente: % | `supabase/promo-tarefas/promo_eventos_modelo.sql` |
| `tarefas_prazo_horas_uteis` | prazo_horas_uteis_longe_demais: % horas | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_horas_uteis_entre` | horas_uteis_entre_longe_demais: % a % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_proximo_dia_util` | sem_dia_util_em_10_anos: % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_ultimo_dia_util_ate` | sem_dia_util_em_10_anos: % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_andar_dias_uteis` | dias_uteis_fora_da_faixa: % (sentido %) | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_andar_dias_uteis` | sem_dia_util_em_30_anos: % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_dias_uteis_entre` | dias_uteis_entre_longe_demais: % a % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_somar_horas_uteis` | horas_uteis_fora_da_faixa: % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_somar_horas_uteis` | janela_invalida: % a % (%) | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_somar_horas_uteis` | horas_uteis_longe_demais: % horas | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_ajustar_para_janela` | janela_invalida: % a % (%) | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_antes_de_gravar` | tarefa % só conclui pelo evento % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_antes_de_gravar` | prazo da tarefa % so muda por quem criou ou pelo chefe do responsavel | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_conferir_checklist` | tarefa % tem item obrigatório pendente no checklist | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_conferir_fechamento` | tarefa % só cancela com motivo | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_conferir_fechamento` | motivo "%" não está na lista do quadro | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_conferir_fechamento` | tarefa % só conclui com o resultado escrito | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_conferir_coluna` | coluna % nao pertence ao quadro % ou tem status diferente de % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_conferir_coluna` | coluna % (%) cheia: % de % cartoes | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_conferir_coluna` | responsavel % ja tem % de % cartoes em andamento no quadro % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_varrer_atrasos` | varrer_atrasos_sem_data | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_aplicar_colaborador` | colaborador_sem_id | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_aplicar_ferias` | ferias_sem_id_ou_colaborador | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_aplicar_ferias` | ferias_sem_periodo | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_aplicar_acesso` | acesso_sem_colaborador_sistema_ou_perfil | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_aplicar_carteira` | carteira_sem_empresa | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_avaliar_folha` | operador de condição desconhecido: % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_processar_evento` | evento sem evento_id ou tipo | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_processar_evento` | calendario_feriado_sem_data | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_processar_evento` | calendario_feriado_alterado_sem_id | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_processar_evento` | tarefa_solicitada_incompleta | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_cronometro` | sem permissão na tarefa % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_cronometro` | tarefa % está fechada | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_cronometro` | minutos fora de 1..1440 | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_cronometro` | ação % desconhecida | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_robo_antes_de_gravar` | coluna % não é do quadro % do robô | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_robo_acao` | coluna % não existe ou está desligada | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_robo_acao` | modelo de aviso % não aprovado | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_robo_acao` | kit de eventos ausente: aviso não sai | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_robo_acao` | kit de eventos ausente: pedido a % não sai | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_robo_acao` | ação de robô desconhecida: % | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `tarefas_regras_semear` | sistema_sem_regra_na_semente: % | `supabase/promo-tarefas/promo_tarefas_regras_semente.sql` |
| `tarefas_regras_ligar` | chaves_obrigatorias | `supabase/promo-tarefas/promo_tarefas_regras_semente.sql` |
| `t_recusa` | barramento fora (teste) | `supabase/tests/barramento_nao_derruba_gravacao_test.sql` |
| `cobrar` | FALHA %: esperado %, obtido % | `supabase/tests/vinculo_login_ramal_pessoa_rls_test.sql` |
| `call_scorecards_valida_transicao` | Somente supervisor ou admin altera uma avaliacao ja enviada | `supabase/voltas/20261227_avaliacao_nasce_rascunho.sql` |
| `get_agent_financial_leaderboard` | authentication_required | `supabase/voltas/20261227_gravacoes.sql` |
| `get_agent_financial_leaderboard` | admin_or_supervisor_only | `supabase/voltas/20261227_gravacoes.sql` |
| `retencao_apagar_lote` | retencao_apagar_lote: tabela nao permitida % | `supabase/voltas/20261227_registros.sql` |
| `retencao_apagar_lote` | retencao_apagar_lote: prazo invalido % | `supabase/voltas/20261227_registros.sql` |
| `purge_webhook_inbox` | purge_webhook_inbox: retencao minima de 1 dia (recebido %) | `supabase/voltas/20261227_registros.sql` |
| `transcricao_concluir` | transcricao sem texto | `supabase/voltas/20261227_transcricao_automatica.sql` |
| `increment_weekly_stats` | increment_weekly_stats: p_agent_id obrigatorio | `supabase/voltas/20261229_numeros_e_segredos.sql` |
| `increment_weekly_stats` | increment_weekly_stats: p_week_start obrigatorio | `supabase/voltas/20261229_numeros_e_segredos.sql` |
| `increment_weekly_stats` | increment_weekly_stats: incremento negativo nao e aceito | `supabase/voltas/20261229_numeros_e_segredos.sql` |

## E. Estados, máquinas de estado e transições

### E.1 Colunas de status no banco

| Tabela | Coluna | Valores permitidos (enum/CHECK) | Default |
|---|---|---|---|
| `call_records` | `status` | `busy`, `completed`, `missed`, `no_answer`, `voicemail` |  |
| `queue_items` | `status` | `abandoned`, `completed`, `in_progress`, `waiting` | `waiting` |
| `agents` | `status` | **livre (sem enum/CHECK)** | `offline` |
| `call_sessions` | `status` | **livre (sem enum/CHECK)** |  |
| `barge_in_sessions` | `status` | **livre (sem enum/CHECK)** | `active` |
| `scheduled_callbacks` | `status` | **livre (sem enum/CHECK)** | `pending` |
| `dialer_campaigns` | `status` | `active`, `completed`, `paused`, `pending` | `paused` |
| `dialer_queue` | `status` | `completed`, `dialing`, `failed`, `pending`, `skipped` | `pending` |
| `coaching_recommendations` | `status` | **livre (sem enum/CHECK)** | `pending` |
| `password_reset_requests` | `status` | `approved`, `completed`, `expired`, `pending`, `rejected` | `pending` |
| `login_attempts` | `situacao` | `certa`, `conferindo`, `errada`, `indisponivel` |  |
| `dnc_import_logs` | `status` | **livre (sem enum/CHECK)** | `pending` |
| `video_conferences` | `status` | **livre (sem enum/CHECK)** | `scheduled` |
| `virtual_fax` | `status` | **livre (sem enum/CHECK)** | `pending` |
| `number_porting_requests` | `status` | **livre (sem enum/CHECK)** | `pending` |
| `toll_free_numbers` | `status` | **livre (sem enum/CHECK)** | `active` |
| `deals` | `stage` | **livre (sem enum/CHECK)** | `prospecting` |
| `deals` | `status` | **livre (sem enum/CHECK)** | `open` |
| `call_scorecards` | `status` | **livre (sem enum/CHECK)** | `draft` |
| `cadence_steps` | `step_order` | **livre (sem enum/CHECK)** |  |
| `cadence_steps` | `step_type` | **livre (sem enum/CHECK)** |  |
| `cadence_enrollments` | `current_step` | **livre (sem enum/CHECK)** | `0` |
| `cadence_enrollments` | `status` | **livre (sem enum/CHECK)** | `active` |
| `accounts` | `current_stage` | `adoption`, `at_risk`, `expansion`, `growth` | `onboarding` |
| `accounts` | `status` | **livre (sem enum/CHECK)** | `active` |
| `renewals` | `status` | **livre (sem enum/CHECK)** | `open` |
| `customer_journey_stages` | `stage_key` | **livre (sem enum/CHECK)** |  |
| `customer_journey_stages` | `stage_name` | **livre (sem enum/CHECK)** |  |
| `account_journey_history` | `from_stage` | **livre (sem enum/CHECK)** |  |
| `account_journey_history` | `to_stage` | **livre (sem enum/CHECK)** |  |
| `success_plans` | `status` | **livre (sem enum/CHECK)** | `active` |
| `success_plan_milestones` | `status` | **livre (sem enum/CHECK)** | `pending` |
| `agent_shifts` | `status` | `active`, `cancelled`, `completed`, `no_show`, `scheduled` | `scheduled` |
| `time_off_requests` | `status` | **livre (sem enum/CHECK)** | `pending` |
| `coaching_assignments` | `status` | **livre (sem enum/CHECK)** | `open` |
| `kb_articles` | `status` | `archived`, `draft`, `published` | `draft` |
| `meeting_summaries` | `status` | `completed`, `failed`, `generating`, `pending` | `completed` |
| `crm_field_suggestions` | `status` | **livre (sem enum/CHECK)** | `pending` |
| `fraud_signals` | `status` | **livre (sem enum/CHECK)** | `open` |
| `redaction_log` | `status` | **livre (sem enum/CHECK)** | `completed` |
| `voip_trunks` | `last_health_status` | **livre (sem enum/CHECK)** | `unknown` |
| `crm_sync_queue` | `status` | **livre (sem enum/CHECK)** | `pending` |
| `shift_swap_suggestions` | `status` | `approved`, `expired`, `pending`, `rejected` | `pending` |
| `data_lake_exports` | `status` | `completed`, `failed`, `pending`, `processing` | `pending` |
| `parked_calls` | `status` | `abandoned`, `expired`, `parked`, `retrieved` | `parked` |
| `cadence_step_runs` | `step_order` | **livre (sem enum/CHECK)** |  |
| `cadence_step_runs` | `step_type` | **livre (sem enum/CHECK)** |  |
| `cadence_step_runs` | `status` | `done`, `failed`, `skipped` |  |
| `webhook_inbox` | `status` | `failed`, `ignored`, `processed`, `queued`, `received` | `received` |
| `rh_colaboradores_espelho` | `status` | **livre (sem enum/CHECK)** |  |
| `agent_status_history` | `status` | `available`, `away`, `busy`, `offline` |  |
| `outbox_entregas` | `status` | `entregue`, `enviando`, `erro`, `morto`, `pendente` | `pendente` |
| `gravacao_transcricoes` | `situacao` | `enviando`, `falhou`, `pronta`, `sem_fala`, `sem_texto` |  |
| `transcricao_gastos` | `situacao` | `cobrado`, `incerto`, `nao_cobrado`, `reservado`, `servico_recusou` | `reservado` |
| `agendador_historico` | `status` | **livre (sem enum/CHECK)** |  |
| `acesso_usuario` | `situacao` | **livre (sem enum/CHECK)** |  |
| `tarefa_colunas` | `status` | `backlog`, `cancelled`, `doing`, `done`, `todo`, `waiting` |  |
| `tarefas` | `status` | `backlog`, `cancelled`, `doing`, `done`, `todo`, `waiting` | `todo` |
| `tarefas` | `status_mudou_em` | **livre (sem enum/CHECK)** | `now` |
| `tarefa_ferias` | `situacao` | `cancelada`, `encerrada`, `marcada` |  |
| `tarefa_robo_execucoes` | `status` | `erro`, `ignorada`, `morta`, `ok`, `pendente` | `pendente` |
| `tarefa_robo_passos` | `status` | `desfeito`, `erro`, `ok`, `pulado`, `sem_destino` |  |
| `conversations` | `status` | **livre (sem enum/CHECK)** |  |
| `_s` | `status` | **livre (sem enum/CHECK)** |  |
| `gravacoes_lista` | `status` | **livre (sem enum/CHECK)** |  |
| `migration_status` | `status` | **livre (sem enum/CHECK)** |  |

### E.2 Mapas de transição declarados no código

_nenhum mapa explícito encontrado — transições só existem implicitamente nos `if`s (veja E.3)_

### E.3 Valores de status usados no código (escreve / compara / filtra)

| Campo | Valor | Uso | Onde |
|---|---|---|---|
| `last_health_status` | `healthy` | compara, escreve, filtra | `src/components/admin/extensions/BulkAssignTrunkDialog.tsx`<br>`src/components/executive/VoipInfrastructureTab.tsx`<br>`supabase/functions/voip-trunks-healthcheck/index.ts` |
| `last_health_status` | `offline` | compara | `src/pages/admin/VoipTrunksAdmin.tsx`<br>`supabase/functions/sip-config/handler.ts` |
| `status` | `CHANNEL_ERROR` | compara | `src/hooks/useHealthCheck.ts` |
| `status` | `CLOSED` | compara | `src/hooks/useHealthCheck.ts` |
| `status` | `SUBSCRIBED` | compara | `src/hooks/useHealthCheck.ts` |
| `status` | `TIMED_OUT` | compara | `src/hooks/useHealthCheck.ts` |
| `status` | `abandoned` | compara, filtra | `src/components/dashboard/RecentCalls.tsx`<br>`src/hooks/useQueueMetrics.ts`<br>`src/hooks/useSupervisorPanel.ts`<br>`src/pages/CallHistory.tsx`<br>`supabase/functions/check-goals/handler.ts`<br>… +1 |
| `status` | `accepted` | escreve | `src/hooks/useCrmFieldSuggestions.ts` |
| `status` | `active` | compara, escreve, filtra | `src/components/agent/BargeInNotification.tsx`<br>`src/components/calls/ActiveCallBar.tsx`<br>`src/components/calls/SipConnectionStatus.tsx`<br>`src/components/calls/UnifiedSoftphone.tsx`<br>`src/components/calls/softphone/ActiveCallDisplay.tsx`<br>… +21 |
| `status` | `afastado` | compara | `src/pages/Colaboradores.tsx` |
| `status` | `agent_high` | compara | `src/components/conversation-intelligence/TalkRatioChart.tsx` |
| `status` | `agent_low` | escreve | `src/hooks/useTalkRatio.ts`<br>`src/lib/talkRatio.ts` |
| `status` | `all` | compara | `src/hooks/useKnowledgeBase.ts` |
| `status` | `approved` | compara, escreve | `src/hooks/useScorecards.ts`<br>`src/hooks/useShiftSwapSuggestions.ts`<br>`src/hooks/useTimeOff.ts`<br>`src/pages/PasswordResetApproval.tsx`<br>`src/pages/Scheduling.tsx`<br>… +2 |
| `status` | `ativo` | compara, escreve | `src/components/admin/extensions/SeletorColaborador.tsx`<br>`src/hooks/useColaboradores.ts`<br>`src/pages/Colaboradores.tsx` |
| `status` | `available` | compara, escreve, filtra | `src/components/admin/extensions/ExtensionStatusBadge.tsx`<br>`src/components/calls/UnifiedSoftphone.tsx`<br>`src/components/calls/softphone/HeaderDropdowns.tsx`<br>`src/components/dashboard/AgentsList.tsx`<br>`src/data/mockData.ts`<br>… +3 |
| `status` | `away` | compara, escreve | `src/components/admin/extensions/ExtensionStatusBadge.tsx`<br>`src/components/calls/UnifiedSoftphone.tsx`<br>`src/components/calls/softphone/HeaderDropdowns.tsx`<br>`src/data/mockData.ts`<br>`supabase/functions/_shared/adherence.ts` |
| `status` | `beta` | escreve | `src/pages/Marketplace.tsx` |
| `status` | `busy` | compara, escreve | `src/components/admin/extensions/ExtensionStatusBadge.tsx`<br>`src/components/calls/UnifiedSoftphone.tsx`<br>`src/components/calls/softphone/HeaderDropdowns.tsx`<br>`src/components/dashboard/AgentsList.tsx`<br>`src/data/mockData.ts`<br>… +1 |
| `status` | `calling` | compara, escreve | `src/components/calls/SipConnectionStatus.tsx`<br>`src/hooks/useSipCall.ts`<br>`src/hooks/useWavoipCall.ts` |
| `status` | `cancelled` | escreve | `src/hooks/useScheduledCallbacks.ts` |
| `status` | `checking` | compara, escreve | `src/components/network/NetworkStatusIndicator.tsx`<br>`src/components/observability/HealthTab.tsx`<br>`src/hooks/useHealthCheck.ts`<br>`src/hooks/useNetworkMonitor.ts` |
| `status` | `completed` | compara, escreve, filtra | `src/components/call-history/CallSessionsList.tsx`<br>`src/components/callbacks/CallbackNotificationBadge.tsx`<br>`src/components/callbacks/ScheduledCallbacksList.tsx`<br>`src/components/coaching/CoachingAssignmentsPanel.tsx`<br>`src/components/coaching/CoachingPanel.tsx`<br>… +33 |
| `status` | `conference` | compara, escreve | `src/hooks/useMultiChannelCall.ts` |
| `status` | `connected` | escreve | `src/data/mockData.ts`<br>`src/hooks/useWavoipCall.ts` |
| `status` | `connecting` | compara, escreve | `src/components/calls/SipConnectionStatus.tsx`<br>`src/components/calls/softphone/ActiveCallDisplay.tsx`<br>`src/hooks/useMultiChannelCall.ts`<br>`src/hooks/useSipCall.ts`<br>`src/hooks/useWavoipCall.ts`<br>… +1 |
| `status` | `created` | escreve | `supabase/functions/auto-scorecard/index.ts` |
| `status` | `critical` | compara | `src/hooks/useQueueMetrics.ts`<br>`src/pages/QueueMetricsDashboard.tsx`<br>`supabase/functions/check-goals/handler.ts` |
| `status` | `degraded` | compara, escreve | `src/components/dashboard/SystemIntegrityDashboard.tsx`<br>`src/components/executive/VoipInfrastructureTab.tsx`<br>`src/components/observability/HealthTab.tsx`<br>`src/pages/admin/SloDashboard.tsx`<br>`supabase/functions/health-check/index.ts`<br>… +2 |
| `status` | `desligado` | compara | `src/components/admin/extensions/SeletorColaborador.tsx`<br>`src/components/admin/extensions/VinculosPessoas.tsx`<br>`src/hooks/useVinculosPessoas.ts`<br>`src/pages/Colaboradores.tsx` |
| `status` | `dialing` | compara | `src/components/dialer/PredictiveDialerPanel.tsx` |
| `status` | `disconnected` | compara, escreve | `src/components/calls/UnifiedSoftphone.tsx`<br>`src/hooks/useSipCall.ts`<br>`src/hooks/useWavoipCall.ts`<br>`src/lib/elevenlabs-stub.ts` |
| `status` | `disponivel` | escreve | `src/pages/Marketplace.tsx` |
| `status` | `done` | escreve | `src/hooks/useCadences.ts` |
| `status` | `down` | compara, escreve | `src/components/observability/HealthTab.tsx`<br>`src/hooks/useHealthCheck.ts` |
| `status` | `draft` | compara, escreve | `src/hooks/useKnowledgeBase.ts`<br>`src/hooks/useScorecards.ts`<br>`src/pages/Knowledge.tsx`<br>`src/pages/Scorecards.tsx`<br>`supabase/functions/auto-scorecard/index.ts`<br>… +1 |
| `status` | `ended` | compara, escreve | `src/hooks/useCallTransfer.ts`<br>`src/hooks/useMultiChannelCall.ts`<br>`src/hooks/useSupervisorPanel.ts`<br>`src/pages/VideoConference.tsx` |
| `status` | `error` | compara, escreve | `src/components/admin/ldap/LDAPLogsTab.tsx`<br>`src/components/calls/SipConnectionStatus.tsx`<br>`src/components/calls/UnifiedSoftphone.tsx`<br>`src/hooks/useSipCall.ts`<br>`src/hooks/useWavoipCall.ts`<br>… +1 |
| `status` | `exhausted` | compara | `src/pages/admin/SloDashboard.tsx`<br>`supabase/functions/health-check/index.ts` |
| `status` | `expired` | compara, escreve | `src/pages/PasswordResetApproval.tsx`<br>`src/pages/VerifyEmail.tsx`<br>`supabase/functions/approve-password-reset/index.ts` |
| `status` | `failed` | compara, escreve | `src/components/calls/MeetingSummaryCard.tsx`<br>`src/components/settings/FilaCrmStatus.tsx`<br>`src/pages/VirtualFax.tsx`<br>`supabase/functions/_shared/call-patterns.ts`<br>`supabase/functions/data-lake-flush/index.ts`<br>… +2 |
| `status` | `ferias` | compara | `src/pages/Colaboradores.tsx` |
| `status` | `fulfilled` | compara | `supabase/functions/health-check/index.ts` |
| `status` | `future` | escreve | `src/components/callbacks/ScheduledCallbacksList.tsx` |
| `status` | `generating` | compara, escreve | `src/components/calls/MeetingSummaryCard.tsx`<br>`src/hooks/useMeetingSummary.ts`<br>`supabase/functions/generate-meeting-summary/index.ts` |
| `status` | `healthy` | compara, escreve | `src/components/executive/VoipInfrastructureTab.tsx`<br>`src/components/observability/HealthTab.tsx`<br>`src/hooks/useHealthCheck.ts`<br>`src/pages/admin/SloDashboard.tsx`<br>`supabase/functions/voip-trunks-healthcheck/sip-health.ts` |
| `status` | `implemented` | compara, escreve | `src/lib/security-report-data.ts`<br>`src/pages/SecurityReport.tsx` |
| `status` | `in_negotiation` | compara | `src/hooks/useRenewals.ts` |
| `status` | `in_progress` | compara | `src/components/coaching/CoachingPanel.tsx`<br>`src/components/settings/FilaCrmStatus.tsx`<br>`src/hooks/useCoaching.ts` |
| `status` | `inactive` | compara, filtra | `src/components/admin/extensions/ExtensionStatusBadge.tsx`<br>`src/hooks/useExtensionsOverview.ts`<br>`supabase/functions/voip-capacity-recommendations/index.ts`<br>`supabase/migrations/20260403173646_6cd26a7c-d9a5-46fd-a088-d45d6a7899b8.sql` |
| `status` | `insufficient_data` | compara | `src/components/conversation-intelligence/TalkRatioChart.tsx` |
| `status` | `listening` | escreve | `src/hooks/useSupervisorPanel.ts` |
| `status` | `loading` | compara | `src/pages/VerifyEmail.tsx` |
| `status` | `missed` | compara, escreve | `src/components/dashboard/RecentCalls.tsx`<br>`src/data/mockData.ts`<br>`src/hooks/useQueueMetrics.ts`<br>`src/pages/CallHistory.tsx` |
| `status` | `morto` | compara | `supabase/functions/_shared/promo-tarefas/eventos.ts` |
| `status` | `no_matches` | compara | `src/hooks/useRedactionLog.ts` |
| `status` | `number` | compara | `src/lib/security-alerts-webhook-history.ts`<br>`supabase/functions/_shared/resilience.ts` |
| `status` | `offline` | compara, escreve | `src/components/admin/extensions/ExtensionStatusBadge.tsx`<br>`src/components/executive/VoipInfrastructureTab.tsx`<br>`src/components/network/NetworkStatusIndicator.tsx`<br>`src/hooks/useAgentStatus.ts`<br>`src/hooks/useExtensionsAdmin.ts`<br>… +6 |
| `status` | `ok` | compara, escreve | `src/components/queue/QueueGoalsTab.tsx`<br>`src/hooks/useQueueMetrics.ts`<br>`src/pages/QueueMetricsDashboard.tsx`<br>`supabase/functions/check-goals/handler.ts`<br>`supabase/functions/data-lake-flush/index.ts` |
| `status` | `on-hold` | compara, escreve | `src/components/calls/softphone/ActiveCallDisplay.tsx`<br>`src/hooks/useCallTransfer.ts`<br>`src/hooks/useMultiChannelCall.ts` |
| `status` | `on_hold` | compara | `src/hooks/useQueueMetrics.ts` |
| `status` | `online` | compara | `src/components/network/NetworkStatusIndicator.tsx`<br>`src/pages/NetworkDiagnostics.tsx` |
| `status` | `open` | compara, escreve, filtra | `src/components/executive/CustomerSuccessCard.tsx`<br>`src/components/executive/OmnichannelCard.tsx`<br>`src/components/renewals/RenewalDialog.tsx`<br>`src/hooks/useRenewals.ts`<br>`src/pages/Deals.tsx`<br>… +7 |
| `status` | `operational` | compara, escreve | `src/components/dashboard/SystemIntegrityDashboard.tsx`<br>`src/pages/admin/SloDashboard.tsx` |
| `status` | `optimal` | compara | `src/components/conversation-intelligence/TalkRatioChart.tsx` |
| `status` | `outage` | compara | `src/pages/admin/SloDashboard.tsx`<br>`supabase/functions/health-check/index.ts` |
| `status` | `overdue` | compara, escreve | `src/components/callbacks/ScheduledCallbacksList.tsx` |
| `status` | `parked` | compara, escreve, filtra | `src/components/park/ParkOrbitCard.tsx`<br>`src/hooks/useBlfBoard.ts`<br>`src/hooks/useCallPark.ts`<br>`src/lib/call-park.ts` |
| `status` | `partial` | compara | `src/components/admin/ldap/LDAPLogsTab.tsx`<br>`src/pages/SecurityReport.tsx` |
| `status` | `paused` | compara, escreve | `src/components/dialer/PredictiveDialerPanel.tsx`<br>`src/hooks/predictive-dialer/api.ts`<br>`src/pages/Cadences.tsx` |
| `status` | `pending` | compara, escreve, filtra | `src/components/callbacks/CallbackNotificationBadge.tsx`<br>`src/components/callbacks/ScheduledCallbacksList.tsx`<br>`src/components/coaching/CoachingPanel.tsx`<br>`src/components/dialer/PredictiveDialerPanel.tsx`<br>`src/components/executive/OmnichannelCard.tsx`<br>… +21 |
| `status` | `processing` | compara, escreve | `src/components/settings/FilaCrmStatus.tsx`<br>`supabase/functions/data-lake-flush/index.ts`<br>`supabase/functions/sync-crm-queue/index.ts` |
| `status` | `published` | compara, filtra | `src/hooks/useKnowledgeBase.ts`<br>`src/pages/Knowledge.tsx`<br>`supabase/functions/chatbot-respond/index.ts` |
| `status` | `ready` | escreve | `supabase/functions/wavoip-call/index.ts` |
| `status` | `registered` | escreve | `src/hooks/useSipCall.ts` |
| `status` | `rejected` | compara, escreve | `src/hooks/useCrmFieldSuggestions.ts`<br>`src/pages/NumberPorting.tsx`<br>`src/pages/PasswordResetApproval.tsx`<br>`src/pages/Scheduling.tsx`<br>`src/pages/ShiftSwapSuggestions.tsx` |
| `status` | `resolved` | compara, escreve | `src/pages/Inbox.tsx` |
| `status` | `retrieved` | escreve | `src/hooks/useCallPark.ts` |
| `status` | `ringing` | compara, escreve | `src/components/calls/ActiveCallBar.tsx`<br>`src/components/calls/SipConnectionStatus.tsx`<br>`src/components/calls/softphone/ActiveCallDisplay.tsx`<br>`src/components/dashboard/RecentCalls.tsx`<br>`src/data/mockData.ts`<br>… +4 |
| `status` | `roadmap` | escreve | `src/pages/Marketplace.tsx` |
| `status` | `scheduled` | compara, escreve | `src/pages/Scheduling.tsx`<br>`src/pages/VideoConference.tsx` |
| `status` | `sent` | compara | `src/pages/VirtualFax.tsx` |
| `status` | `skipped` | escreve | `src/hooks/predictive-dialer/api.ts`<br>`supabase/functions/auto-scorecard/index.ts` |
| `status` | `soon` | compara, escreve | `src/components/callbacks/ScheduledCallbacksList.tsx` |
| `status` | `string` | compara | `src/lib/conversations/transitions.ts`<br>`src/lib/scorecardTransitions.ts` |
| `status` | `submitted` | compara | `src/pages/Scorecards.tsx` |
| `status` | `success` | compara, escreve | `src/components/admin/ldap/LDAPLogsTab.tsx`<br>`src/components/admin/ldap/types.ts`<br>`src/components/settings/FilaCrmStatus.tsx`<br>`src/pages/VerifyEmail.tsx`<br>`supabase/functions/_shared/acesso-login.ts`<br>… +2 |
| `status` | `system` | escreve | `supabase/functions/check-goals/handler.ts` |
| `status` | `today` | escreve | `src/components/callbacks/ScheduledCallbacksList.tsx` |
| `status` | `todos` | compara | `src/pages/Colaboradores.tsx` |
| `status` | `tomorrow` | escreve | `src/components/callbacks/ScheduledCallbacksList.tsx` |
| `status` | `transferring` | compara, escreve | `src/hooks/useCallTransfer.ts`<br>`src/hooks/useMultiChannelCall.ts` |
| `status` | `unknown` | compara, escreve | `src/components/dashboard/SystemIntegrityDashboard.tsx`<br>`supabase/functions/health-check/index.ts`<br>`supabase/functions/health-check/slo-budget.ts` |
| `status` | `unstable` | compara | `src/components/network/NetworkStatusIndicator.tsx`<br>`src/pages/NetworkDiagnostics.tsx` |
| `status` | `verified` | compara, escreve | `src/components/auth/ReauthDialog.tsx`<br>`src/hooks/useMFA.ts`<br>`src/pages/TwoFactorAuth.tsx`<br>`src/pages/two-factor/DevicesCard.tsx` |
| `status` | `voicemail` | escreve | `src/data/mockData.ts` |
| `status` | `warning` | compara | `src/components/queue/QueueGoalsTab.tsx`<br>`src/hooks/useQueueMetrics.ts`<br>`src/pages/QueueMetricsDashboard.tsx`<br>`src/pages/admin/SloDashboard.tsx`<br>`supabase/functions/check-goals/handler.ts` |
| `status` | `won` | compara | `src/hooks/useRenewals.ts` |
| `situacao` | `carregando` | compara | `src/components/calls/TransferCallDialog.tsx` |
| `situacao` | `certa` | escreve | `supabase/functions/login-attempt/index.ts` |
| `situacao` | `completo` | compara | `src/components/admin/extensions/VinculosPessoas.tsx` |
| `situacao` | `configuracao_invalida` | compara | `supabase/functions/transcribe-recording/transcrever.ts` |
| `situacao` | `em_preparo` | compara | `src/hooks/useRecordings.ts`<br>`src/pages/Recordings.tsx` |
| `situacao` | `erro` | compara | `src/components/calls/TransferCallDialog.tsx`<br>`src/pages/Recordings.tsx` |
| `situacao` | `ok` | compara | `src/pages/Recordings.tsx` |
| `situacao` | `pronta` | compara, escreve | `supabase/functions/transcribe-recording/index.ts`<br>`supabase/functions/transcribe-recording/transcrever.ts` |
| `situacao` | `pronto` | compara | `src/components/calls/TransferCallDialog.tsx` |
| `situacao` | `recusada` | compara, escreve | `supabase/functions/transcribe-recording/index.ts`<br>`supabase/functions/transcribe-recording/transcrever.ts` |
| `situacao` | `reservada` | compara | `supabase/functions/transcribe-recording/transcrever.ts` |
| `situacao` | `sem_fala` | compara | `supabase/functions/transcribe-recording/transcrever.ts` |
| `situacao` | `sem_texto` | compara | `supabase/functions/transcribe-recording/transcrever.ts` |
| `type` | `ADD_TOAST` | compara, escreve | `src/hooks/use-toast.ts` |
| `type` | `DISMISS_TOAST` | compara, escreve | `src/hooks/use-toast.ts` |
| `type` | `REMOVE_TOAST` | compara, escreve | `src/hooks/use-toast.ts` |
| `type` | `UPDATE_TOAST` | compara, escreve | `src/hooks/use-toast.ts` |
| `type` | `action` | escreve | `supabase/functions/voip-diagnostic-voice-qa/index.ts` |
| `type` | `agent` | escreve | `src/components/calls/TransferCallDialog.tsx`<br>`src/hooks/useMultiChannelCall.ts` |
| `type` | `alert` | escreve | `supabase/functions/voip-diagnostic-voice-qa/index.ts` |
| `type` | `announcement` | escreve | `src/pages/CallFlowDesigner.tsx` |
| `type` | `array` | escreve | `supabase/functions/extract-crm-fields/handler.ts`<br>`supabase/functions/generate-meeting-summary/index.ts` |
| `type` | `authentication` | escreve, filtra | `supabase/functions/webauthn-authenticate/index.ts`<br>`supabase/functions/webauthn-challenge/index.ts` |
| `type` | `avg_handle_time` | compara | `supabase/functions/check-goals/handler.ts` |
| `type` | `avg_wait_time` | compara | `supabase/functions/check-goals/handler.ts` |
| `type` | `away_too_long` | escreve | `src/hooks/useAdherence.ts`<br>`supabase/functions/_shared/adherence.ts`<br>`supabase/functions/_shared/adherence_test.ts` |
| `type` | `boolean` | escreve | `supabase/functions/chatbot-respond/index.ts`<br>`supabase/functions/generate-meeting-summary/index.ts` |
| `type` | `buying_signal` | compara | `src/components/contacts/ContactAlertsDropdown.tsx` |
| `type` | `candidate-pair` | compara | `src/hooks/useCallMediaInfo.ts`<br>`src/hooks/useVoipQualityMonitor.ts` |
| `type` | `coaching` | escreve | `src/components/call-history/CallDetailDialog.tsx` |
| `type` | `codec` | compara | `src/hooks/useCallMediaInfo.ts` |
| `type` | `critical` | compara | `src/hooks/useHoldSoundAlert.ts` |
| `type` | `digest` | escreve | `supabase/functions/process-digest/index.ts` |
| `type` | `disabled` | escreve | `supabase/functions/_shared/ai-chat_test.ts`<br>`supabase/functions/_shared/ai-gateway.ts`<br>`supabase/functions/_shared/ai-gateway_test.ts` |
| `type` | `email` | compara | `src/pages/VerifyEmail.tsx` |
| `type` | `error` | compara, escreve | `src/components/observability/ErrorsTab.tsx`<br>`src/lib/error-tracking.ts` |
| `type` | `event` | escreve | `src/lib/web-vitals.ts` |
| `type` | `external` | escreve | `src/components/calls/TransferCallDialog.tsx` |
| `type` | `first-input` | escreve | `src/lib/web-vitals.ts` |
| `type` | `function` | escreve | `supabase/functions/chatbot-respond/index.ts`<br>`supabase/functions/extract-crm-fields/handler.ts`<br>`supabase/functions/generate-meeting-summary/index.ts` |
| `type` | `hangup` | escreve | `src/pages/CallFlowDesigner.tsx` |
| `type` | `hour` | compara | `supabase/functions/_shared/call-patterns.ts` |
| `type` | `image` | escreve | `supabase/functions/whatsapp-inbound/schema_test.ts` |
| `type` | `image_url` | escreve | `supabase/functions/ocr-virtual-fax/handler.ts` |
| `type` | `in1h` | compara, escreve | `src/components/callbacks/ScheduleCallbackDialog.tsx` |
| `type` | `in3h` | compara | `src/components/callbacks/ScheduleCallbackDialog.tsx` |
| `type` | `inbound` | escreve | `supabase/functions/analyze-call/analyze-call_test.ts` |
| `type` | `inbound-rtp` | compara | `src/hooks/useCallMediaInfo.ts`<br>`src/hooks/useVoipQualityMonitor.ts` |
| `type` | `incoming` | compara, escreve | `src/components/ai/AICallAnalysis.tsx`<br>`src/components/calls/ActiveCallBar.tsx`<br>`src/data/mockData.ts` |
| `type` | `info` | escreve | `supabase/functions/generate-coaching-track/index.ts` |
| `type` | `json_object` | escreve | `supabase/functions/auto-scorecard/index.ts`<br>`supabase/functions/detect-key-moments/index.ts`<br>`supabase/functions/generate-coaching/handler.ts`<br>`supabase/functions/translate-summary/handler.ts` |
| `type` | `layout-shift` | escreve | `src/lib/web-vitals.ts` |
| `type` | `low_engagement` | compara | `src/components/contacts/ContactAlertsDropdown.tsx` |
| `type` | `magiclink` | escreve | `src/hooks/useWebAuthn.ts`<br>`supabase/functions/webauthn-authenticate/index.ts` |
| `type` | `menu` | escreve | `src/pages/CallFlowDesigner.tsx` |
| `type` | `metric` | escreve | `supabase/functions/voip-diagnostic-voice-qa/index.ts` |
| `type` | `moment` | compara, escreve | `src/components/call-history/CallDetailDialog.tsx`<br>`src/components/conversation-intelligence/CallPlayerWithTranscript.tsx` |
| `type` | `network-error` | escreve | `src/hooks/useContacts.ts` |
| `type` | `nextWeek` | compara | `src/components/callbacks/ScheduleCallbackDialog.tsx` |
| `type` | `number` | escreve | `supabase/functions/chatbot-respond/index.ts`<br>`supabase/functions/extract-crm-fields/handler.ts`<br>`supabase/functions/generate-meeting-summary/index.ts` |
| `type` | `object` | escreve | `supabase/functions/chatbot-respond/index.ts`<br>`supabase/functions/extract-crm-fields/handler.ts`<br>`supabase/functions/generate-meeting-summary/index.ts` |
| `type` | `offline_during_shift` | escreve | `supabase/functions/_shared/adherence.ts`<br>`supabase/functions/_shared/adherence_test.ts` |
| `type` | `outbound` | escreve | `supabase/functions/analyze-call/analyze-call_test.ts` |
| `type` | `outgoing` | escreve | `src/data/mockData.ts` |
| `type` | `phone` | compara, escreve | `src/hooks/useMFA.ts`<br>`src/pages/TwoFactorAuth.tsx` |
| `type` | `positive` | escreve | `supabase/functions/detect-key-moments/index.ts` |
| `type` | `public-key` | escreve | `src/lib/webauthn/webauthn-utils.ts` |
| `type` | `queue` | escreve | `src/pages/CallFlowDesigner.tsx` |
| `type` | `react-component` | escreve | `src/components/error-boundary/ErrorBoundary.tsx` |
| `type` | `recommendation` | escreve | `src/hooks/useVoipDiagnosticVoiceQA.ts`<br>`supabase/functions/voip-diagnostic-voice-qa/index.ts` |
| `type` | `recovery` | escreve | `supabase/voltas/20270101_e195_aut4_email_reset.sql` |
| `type` | `registration` | escreve | `src/hooks/useWebAuthn.ts` |
| `type` | `remote-inbound-rtp` | compara | `src/hooks/useCallMediaInfo.ts`<br>`src/hooks/useVoipQualityMonitor.ts` |
| `type` | `ring_group` | escreve | `src/pages/CallFlowDesigner.tsx` |
| `type` | `sentiment_negative` | compara | `src/components/contacts/ContactAlertsDropdown.tsx` |
| `type` | `signup` | escreve | `src/pages/VerifyEmail.tsx` |
| `type` | `sla_breach` | escreve | `supabase/functions/enforce-sla/handler.ts` |
| `type` | `spring` | escreve | `src/components/voice/VoiceAssistantDialog.tsx`<br>`src/components/voice/overlay/VoiceOrb.tsx` |
| `type` | `start` | escreve | `src/pages/CallFlowDesigner.tsx` |
| `type` | `string` | compara, escreve | `src/lib/queue-audio.ts`<br>`supabase/functions/chatbot-respond/index.ts`<br>`supabase/functions/detect-key-moments/index.ts`<br>`supabase/functions/extract-crm-fields/handler.ts`<br>`supabase/functions/generate-meeting-summary/index.ts` |
| `type` | `success` | escreve | `src/hooks/useAgentRanking.ts` |
| `type` | `text` | escreve | `supabase/functions/ocr-virtual-fax/handler.ts` |
| `type` | `time_check` | escreve | `src/pages/CallFlowDesigner.tsx` |
| `type` | `tomorrow` | compara | `src/components/callbacks/ScheduleCallbackDialog.tsx` |
| `type` | `totp` | compara, escreve | `src/components/auth/ReauthDialog.tsx`<br>`src/hooks/useMFA.ts`<br>`src/pages/TwoFactorAuth.tsx`<br>`src/pages/two-factor/DevicesCard.tsx` |
| `type` | `transfer` | escreve | `src/pages/CallFlowDesigner.tsx` |
| `type` | `unhandled-rejection` | escreve | `src/lib/error-tracking.ts` |
| `type` | `vip_inactive` | compara | `src/components/contacts/ContactAlertsDropdown.tsx` |
| `type` | `voicemail` | escreve | `src/pages/CallFlowDesigner.tsx` |
| `type` | `warning` | compara, escreve | `src/hooks/useHoldSoundAlert.ts`<br>`supabase/functions/voip-failover-notifier/handler.ts` |
| `type` | `websearch` | escreve | `src/hooks/useKnowledgeBase.ts`<br>`supabase/functions/chatbot-respond/index.ts` |
| `type` | `weekday` | compara | `supabase/functions/_shared/call-patterns.ts` |
| `state` | `CLOSED` | escreve | `supabase/functions/_shared/resilience.ts` |
| `state` | `HALF_OPEN` | compara | `supabase/functions/_shared/resilience.ts` |
| `state` | `OPEN` | compara | `supabase/functions/_shared/resilience.ts` |
| `state` | `all` | compara | `src/lib/blf.ts`<br>`src/pages/BlfBoard.tsx` |
| `state` | `closed` | compara | `src/lib/incoming-call-alert.ts` |
| `state` | `collapsed` | compara | `src/components/layout/AppSidebar.tsx`<br>`src/components/ui/sidebar.tsx` |
| `state` | `expanded` | escreve | `src/components/ui/sidebar.tsx` |
| `state` | `inactive` | compara | `src/hooks/useCallRecording.ts` |
| `state` | `ok` | escreve | `src/pages/admin/database-health/types.ts` |
| `state` | `parked` | escreve | `src/lib/blf.ts` |
| `state` | `recording` | compara | `src/components/calls/live-transcription/useLiveTranscription.ts`<br>`src/hooks/useVoiceCommand.ts` |
| `state` | `succeeded` | compara | `src/hooks/useCallMediaInfo.ts` |
| `state` | `suspended` | compara | `src/hooks/useCriticalAlertNotifications.ts`<br>`src/hooks/useHoldSoundAlert.ts`<br>`src/lib/call-audio.ts`<br>`src/lib/incoming-call-alert.ts` |
| `role` | `admin` | compara, filtra | `src/components/layout/AppLayout.tsx`<br>`src/components/layout/AppSidebar.tsx`<br>`src/hooks/useUnreadConflicts.ts`<br>`src/lib/recordings/escuta.ts`<br>`src/pages/Index.tsx`<br>… +9 |
| `role` | `agent` | compara, escreve | `src/lib/recordings/escuta.ts`<br>`src/lib/talkRatio.ts`<br>`src/pages/roles/RoleStatsCards.tsx`<br>`supabase/functions/analyze-talk-ratio/index.ts` |
| `role` | `button` | escreve | `src/lib/a11y-clickable.ts` |
| `role` | `customer` | compara | `src/lib/talkRatio.ts`<br>`supabase/functions/analyze-talk-ratio/index.ts` |
| `role` | `owner` | escreve | `supabase/functions/_shared/auth.ts` |
| `role` | `string` | compara | `src/pages/roles/RoleAuditTrail.tsx`<br>`supabase/functions/_shared/auth.ts` |
| `role` | `supervisor` | compara | `src/components/layout/AppLayout.tsx`<br>`src/hooks/useUnreadConflicts.ts`<br>`src/lib/recordings/escuta.ts`<br>`src/pages/Index.tsx`<br>`src/pages/Knowledge.tsx`<br>… +1 |
| `role` | `system` | escreve | `supabase/functions/analyze-call/handler.ts`<br>`supabase/functions/analyze-live-utterance/handler.ts`<br>`supabase/functions/auto-scorecard/index.ts`<br>`supabase/functions/chatbot-respond/index.ts`<br>`supabase/functions/detect-key-moments/index.ts`<br>… +12 |
| `role` | `user` | compara, escreve | `src/components/calls/softphone/ActiveCallDisplay.tsx`<br>`src/hooks/useMultiChannelCall.ts`<br>`supabase/functions/_shared/ai-chat_test.ts`<br>`supabase/functions/analyze-call/handler.ts`<br>`supabase/functions/analyze-contact-profile/handler.ts`<br>… +19 |
| `role` | `viewer` | compara | `src/pages/roles/RoleStatsCards.tsx` |
| `system_status` | `optimal` | compara, escreve | `src/components/observability/LoadTestTab.tsx`<br>`src/components/observability/constants.tsx` |
| `phase` | `error` | compara | `src/components/voice/VoiceAssistantDialog.tsx` |
| `phase` | `idle` | compara | `src/components/voice/VoiceAssistantDialog.tsx` |
| `phase` | `listening` | compara | `src/components/voice/VoiceAssistantDialog.tsx` |
| `phase` | `processing` | compara | `src/components/voice/VoiceAssistantDialog.tsx` |
| `phase` | `speaking` | compara | `src/components/voice/VoiceAssistantDialog.tsx` |
| `relationship_status` | `vip` | compara | `src/hooks/useContactInsights.ts` |
| `stage` | `proposal` | escreve | `supabase/functions/global-load-test/index.ts` |
| `stage` | `prospecting` | escreve | `src/pages/Deals.tsx` |
| `tipo` | `abort` | compara | `supabase/functions/_shared/testing/backend-falso.ts` |
| `tipo` | `corpo-invalido` | compara | `supabase/functions/_shared/testing/backend-falso.ts` |
| `tipo` | `timeout` | compara | `supabase/functions/_shared/testing/backend-falso.ts` |
| `tipo` | `tipo_invalido` | escreve | `supabase/functions/_shared/promo-tarefas/eventos.ts` |

### E.4 Enums e listas de valores

| Nome | Valores | Onde |
|---|---|---|
| HealthFilter | all \| healthy \| warning \| critical | `src/components/admin/extensions/ExtensionsFilters.tsx` |
| SUPPORTED_TIMEZONES | 'America/Sao_Paulo', 'America/Fortaleza', 'America/Manaus', 'America/Cuiaba', 'America/Bogota', 'America/Buenos_Aires', 'America/Mexico_City', 'America/New_York', 'America/Los_Angeles', 'Europe/Lisbon', 'Europe/Madrid', 'UTC', | `src/components/compliance/calling-hours/types.ts` |
| DNC_REASONS | { value: 'manual', label: 'Adição Manual' }, { value: 'customer_request', label: 'Solicitação do Cliente' }, { value: 'complaint', label: 'Reclamação' }, { value: 'legal', label: 'Determinação Legal' }, { value: 'opt_out', label: 'Opt-out' }, { value: 'wrong_number', label: 'Número Incorreto' }, { v … | `src/components/compliance/dnc/constants.ts` |
| ContactSort | recent \| name-asc \| name-desc \| company | `src/components/contacts/contactFiltersState.ts` |
| ContactSourceFilter | all \| manual \| singu \| auto | `src/components/contacts/contactFiltersState.ts` |
| PAGE_SIZE_OPTIONS | 12, 24, 48, 96 | `src/components/contacts/pagination.ts` |
| DIAL_KEYS | '1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#' | `src/components/dialer/phone/phone-utils.ts` |
| Severity | critical \| warning \| info | `src/components/security-alerts/severity.ts` |
| VoiceAction | dial \| hangup \| mute \| unmute \| redial \| history \| none | `src/components/voice/voice-intent.ts` |
| VoicePhase | idle \| listening \| processing \| speaking \| error | `src/components/voice/overlay/usePhaseColors.ts` |
| UserRole | admin \| supervisor \| agent \| viewer | `src/contexts/AuthContext.tsx` |
| ReauthAction | change_password \| change_email \| configure_mfa \| admin_action \| delete_account \| export_data \| revoke_sessions | `src/contexts/ReauthContext.tsx` |
| ThemeMode | light \| dark | `src/contexts/ThemeContext.tsx` |
| ThemeSkin | default \| midnight \| ocean \| sunset \| forest | `src/contexts/ThemeContext.tsx` |
| AGENT_QUALITY_RANKING_KEY | 'agent-quality-ranking' | `src/hooks/useAgentQualityRanking.ts` |
| AcaoAtalhoChamada | atender \| desligar \| mudo \| espera | `src/hooks/useAtalhosChamada.ts` |
| DateRange | week \| month \| 3months \| all | `src/hooks/useCallAnalytics.ts` |
| DateRangePreset | all \| today \| week \| month \| custom | `src/hooks/useCallHistory.ts` |
| SentimentFilter | all \| positive \| neutral \| negative | `src/hooks/useCallHistory.ts` |
| DurationFilter | all \| short \| medium \| long | `src/hooks/useCallHistory.ts` |
| CALL_QUEUES_OVERVIEW_KEY | 'call-queues-overview' | `src/hooks/useCallQueuesOverview.ts` |
| TriagemIA | resolved \| follow_up | `src/hooks/useCallTriage.ts` |
| CLIENT_ERRORS_QUERY_KEY | 'client-errors' | `src/hooks/useClientErrors.ts` |
| ConsentChannel | voice \| sms \| whatsapp \| email | `src/hooks/useConsent.ts` |
| ConsentType | marketing \| transactional \| recording \| data_processing | `src/hooks/useConsent.ts` |
| CONTACT_INTERACTION_METRICS_KEY | 'contact-interaction-metrics' | `src/hooks/useContactInteractionMetrics.ts` |
| ConversationChannel | voice \| whatsapp \| email \| chat \| sms | `src/hooks/useConversations.ts` |
| ConversationStatus | open \| pending \| resolved \| closed \| snoozed | `src/hooks/useConversations.ts` |
| ConversationPriority | low \| normal \| high \| urgent | `src/hooks/useConversations.ts` |
| ReportPeriod | today \| week \| month \| quarter | `src/hooks/useDashboardData.ts` |
| WidgetId | stats \| active-calls \| call-volume \| queue-status \| callbacks \| supervisor \| recent-calls \| agents-list | `src/hooks/useDashboardLayout.ts` |
| DEAL_PIPELINE_TREND_QUERY_KEY | 'deal-pipeline-trend' | `src/hooks/useDealPipelineTrend.ts` |
| DEAL_STAGES | { id: "prospecting", label: "Prospecção" }, { id: "qualification", label: "Qualificação" }, { id: "proposal", label: "Proposta" }, { id: "negotiation", label: "Negociação" }, { id: "closed_won", label: "Ganha" }, { id: "closed_lost", label: "Perdida" }, | `src/hooks/useDeals.ts` |
| PeriodType | today \| week \| month \| all | `src/hooks/useExecutiveDashboard.ts` |
| ExtensionBulkAction | bulk_assign_trunk \| bulk_force_offline \| bulk_export_csv | `src/hooks/useExtensionAudit.ts` |
| AgentStatus | available \| busy \| away \| offline \| inactive | `src/hooks/useExtensionsOverview.ts` |
| HOLD_EVENTS_ORFAOS_KEY | 'hold-events-orfaos' | `src/hooks/useHoldEventsOrfaos.ts` |
| KbHistoryTone | create \| update \| status \| neutral | `src/hooks/useKbArticleHistory.ts` |
| KB_ARTICLE_HISTORY_QUERY_KEY | 'kb-article-history' | `src/hooks/useKbArticleHistory.ts` |
| MFAMethod | totp \| phone \| both | `src/hooks/useMFA.ts` |
| CallChannel | webrtc \| wavoip \| sip | `src/hooks/useMultiChannelCall.ts` |
| CallStatus | idle \| connecting \| ringing \| active \| on-hold \| ended \| conference \| transferring | `src/hooks/useMultiChannelCall.ts` |
| CallDirection | inbound \| outbound | `src/hooks/useMultiChannelCall.ts` |
| TransferType | blind \| attended | `src/hooks/useMultiChannelCall.ts` |
| NetworkStatus | online \| unstable \| offline \| checking | `src/hooks/useNetworkMonitor.ts` |
| ConflictPeriod | 24h \| 7d \| 30d | `src/hooks/useOptimisticLockConflicts.ts` |
| RedactionStatusTone | success \| neutral \| danger | `src/hooks/useRedactionLog.ts` |
| REDACTION_LOG_QUERY_KEY | 'redaction-log' | `src/hooks/useRedactionLog.ts` |
| SlaBreachKind | first_response \| resolution \| unknown | `src/hooks/useSLA.ts` |
| SipStatus | disconnected \| connecting \| registered \| calling \| ringing \| active \| error | `src/hooks/useSipCall.ts` |
| TIME_OFF_TYPES | { value: 'vacation', label: 'Férias' }, { value: 'day_off', label: 'Folga' }, { value: 'sick_leave', label: 'Atestado médico' }, { value: 'personal', label: 'Pessoal' }, | `src/hooks/useTimeOff.ts` |
| SituacaoVinculo | completo \| falta_ramal \| falta_pessoa \| sem_vinculo \| desligado \| fora_do_dp | `src/hooks/useVinculosPessoas.ts` |
| AnomalyKind | spike \| drift \| outage | `src/hooks/useVoipAnomalies.ts` |
| AnomalyMetric | mos \| jitter \| volume | `src/hooks/useVoipAnomalies.ts` |
| QAPeriod | day \| week \| month | `src/hooks/useVoipDiagnosticVoiceQA.ts` |
| NarrativePeriod | week \| month | `src/hooks/useVoipExecutiveNarrative.ts` |
| NarrativeFormat | markdown \| plain | `src/hooks/useVoipExecutiveNarrative.ts` |
| ExecutivePeriod | day \| week \| month | `src/hooks/useVoipExecutiveSummary.ts` |
| AlertsSummaryPeriod | day \| week \| month | `src/hooks/useVoipQualityAlertsSummary.ts` |
| QualityLabel | excellent \| good \| fair \| poor \| unknown | `src/hooks/useVoipQualityMonitor.ts` |
| RecommendationOutcome | applied \| snoozed \| dismissed \| auto_applied \| suggested | `src/hooks/useVoipRecommendationActions.ts` |
| HistoryPeriod | day \| week \| month | `src/hooks/useVoipRecommendationHistory.ts` |
| HistoryOutcome | applied \| snoozed \| dismissed \| auto_applied \| suggested | `src/hooks/useVoipRecommendationHistory.ts` |
| InsightsPeriod | week \| month | `src/hooks/useVoipRecommendationInsights.ts` |
| RecPeriod | day \| week | `src/hooks/useVoipRecommendations.ts` |
| RecSeverity | info \| warning \| critical | `src/hooks/useVoipRecommendations.ts` |
| RecCategory | capacity \| quality \| infra \| process | `src/hooks/useVoipRecommendations.ts` |
| RecActionType | link \| function \| acknowledge | `src/hooks/useVoipRecommendations.ts` |
| VoipProvider | nvoip \| directcall \| totalvoice \| generic \| wavoip | `src/hooks/useVoipTrunks.ts` |
| WavoipStatus | disconnected \| connecting \| connected \| calling \| active \| error | `src/hooks/useWavoipCall.ts` |
| WEBHOOK_SECRETS_QUERY_KEY | 'webhook-secrets' | `src/hooks/useWebhookSecrets.ts` |
| RewriteTone | profissional \| amigavel \| conciso \| empatico | `src/hooks/useWhatsappRewrite.ts` |
| UserRole | admin \| supervisor \| agent \| viewer | `src/hooks/auth/useAuthState.ts` |
| CallResult | answered \| no_answer \| busy \| voicemail \| wrong_number \| callback | `src/hooks/predictive-dialer/types.ts` |
| IntentType | objection \| technical_question \| discount_request \| buying_signal \| churn_risk \| compliance_violation \| sentiment_alert | `src/lib/agent-assist-utils.ts` |
| AGENT_STATUSES | 'available', 'busy', 'away', 'offline' | `src/lib/agentStatus.ts` |
| LAMP_STATES | 'talking', 'ringing', 'hold', 'parked', 'available', 'away', 'offline', | `src/lib/blf.ts` |
| PARK_TIMEOUT_ACTIONS | 'return_parker', 'ring_group', 'queue', 'extension', 'voicemail', 'hangup', | `src/lib/call-park.ts` |
| PARKED_CALL_STATUSES | 'parked', 'retrieved', 'expired', 'abandoned' | `src/lib/call-park.ts` |
| QUEUE_STRATEGIES | 'ringall', 'roundrobin', 'leastrecent', 'fewestcalls', 'skillbased', | `src/lib/call-queue.ts` |
| OVERFLOW_ACTIONS | 'voicemail', 'transfer_queue', 'callback', 'hangup', | `src/lib/call-queue.ts` |
| SupportedLang | pt \| en \| es \| fr \| it \| de \| ja \| zh | `src/lib/language-detection.ts` |
| Recommendation | block \| defer \| low_priority \| normal \| high_priority | `src/lib/outbound-scoring.ts` |
| EndedCallStatus | completed \| missed \| abandoned | `src/lib/pendingCallWrites.ts` |
| AUDIO_PROMPT_KINDS | 'moh', 'greeting', 'position', 'hold_time', 'overflow', 'off_hours', | `src/lib/queue-audio.ts` |
| ALLOWED_AUDIO_MIME_TYPES | 'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/webm', 'audio/aac', 'audio/mp4', | `src/lib/queue-audio.ts` |
| RING_STRATEGIES | 'ringall', 'sequential', 'roundrobin', 'random' | `src/lib/ring-group.ts` |
| NO_ANSWER_ACTIONS | 'voicemail', 'forward_extension', 'forward_queue', 'hangup', | `src/lib/ring-group.ts` |
| SafeNumberRejectionReason | null_or_undefined \| empty_string \| not_a_number \| not_finite \| clamped_min \| clamped_max | `src/lib/safe-number.ts` |
| SCORECARD_STATUSES | 'draft', 'submitted', 'approved' | `src/lib/scorecardTransitions.ts` |
| WebhookField | url \| secret \| maxAttempts \| baseDelayMs \| maxDelayMs | `src/lib/security-alerts-webhook-validation.ts` |
| TTS_RATE_STEPS | 0.75, 1, 1.25, 1.5 | `src/lib/voice-preferences.ts` |
| SortMode | volume \| trend \| ratio | `src/lib/webhook-health-utils.ts` |
| AuditAction | create \| read \| update \| delete \| login \| logout \| export \| import \| view \| search \| transfer \| hold \| unhold | `src/lib/audit/index.ts` |
| ChatWidgetAction | create \| send_message \| fetch_messages | `src/lib/chat-widget/client.ts` |
| CONVERSATION_STATUSES | 'open', 'pending', 'snoozed', 'closed', 'resolved' | `src/lib/conversations/transitions.ts` |
| MosLabel | poor \| fair \| good \| excellent \| unknown | `src/lib/metrics/mos.ts` |
| NotificationCategory | system \| call \| security \| coaching \| gamification | `src/lib/notifications/index.ts` |
| NotificationSeverity | info \| warning \| critical | `src/lib/notifications/index.ts` |
| EscopoEscuta | proprias \| equipe \| todas \| nenhuma | `src/lib/recordings/escuta.ts` |
| ErroEscutaCodigo | UNAUTHORIZED \| SEM_PERMISSAO \| NAO_ENCONTRADA \| SEM_AUDIO \| OUTRO | `src/lib/recordings/ouvirGravacao.ts` |
| ROLES_ATRIBUIVEIS | 'admin', 'supervisor', 'agent' | `src/pages/roles/types.ts` |
| MotivoRecusaLogin | GEO_BLOCKED \| IP_BLOCKED \| ACCESS_CHECK_UNAVAILABLE | `supabase/functions/_shared/acesso-login.ts` |
| ContractVersionFonte | query \| header \| default | `supabase/functions/_shared/contract.ts` |
| CONTRACT_VERSIONS | "v1", "v2" | `supabase/functions/_shared/contract.ts` |
| MosLabel | poor \| fair \| good \| excellent \| unknown | `supabase/functions/_shared/mos.ts` |
| CircuitState | CLOSED \| OPEN \| HALF_OPEN | `supabase/functions/_shared/resilience.ts` |
| ConversationChannel | voice \| whatsapp \| email \| chat \| sms | `supabase/functions/_shared/routing-rules.ts` |
| ConversationPriority | low \| normal \| high \| urgent | `supabase/functions/_shared/routing-rules.ts` |
| ConversationStatus | open \| pending \| snoozed | `supabase/functions/_shared/routing-rules.ts` |
| HmacResult | valid \| invalid \| missing \| not_configured | `supabase/functions/_shared/webhook-signature.ts` |
| MotivoAssinatura | sem_segredo \| sem_assinatura \| carimbo_invalido \| fora_da_janela \| assinatura_invalida | `supabase/functions/_shared/promo-tarefas/assinatura.ts` |
| Dialeto | kit \| corpo | `supabase/functions/_shared/promo-tarefas/assinatura.ts` |
| ModoAssinatura | estrito \| transicao | `supabase/functions/_shared/promo-tarefas/assinatura.ts` |
| TIPOS_COM_CICLO | 'os.fechada', 'triagem.ok', 'gravacao.concluida' | `supabase/functions/_shared/promo-tarefas/chaveNegocio.ts` |
| KEYWORDS_SUPORTADAS | '$schema', '$id', 'title', 'description', 'type', 'required', 'properties', 'additionalProperties', 'items', 'minItems', 'enum', 'minLength', 'minimum', 'format', | `supabase/functions/_shared/promo-tarefas/contrato.ts` |
| FORMATOS_SUPORTADOS | 'uuid', 'date-time', 'date' | `supabase/functions/_shared/promo-tarefas/contrato.ts` |
| ModoEnvelope | v1 \| v2 \| transicao | `supabase/functions/_shared/promo-tarefas/envelope.ts` |
| ModoContrato | off \| avisar \| exigir | `supabase/functions/_shared/promo-tarefas/eventos.ts` |
| MOTIVOS_DE_CAMPO | 'obrigatorio', // ausente ou null 'tipo_invalido', // veio número onde se espera texto, lista onde se espera objeto... 'vazio', // texto vazio, lista vazia 'formato_invalido', // não é uuid, data, `dominio.fato`... 'valor_invalido', // fora da lista de valores aceitos 'nao_previsto', // campo que o … | `supabase/functions/_shared/promo-tarefas/validacao.ts` |
| TalkRatioStatus | agent_low \| agent_high \| optimal \| insufficient_data | `supabase/functions/analyze-talk-ratio/index.ts` |
| AcaoPedido | aprovar \| nao_encontrado \| ja_processado \| expirado | `supabase/functions/approve-password-reset/regra.ts` |
| SeveridadeEspera | critical \| warning | `supabase/functions/check-hold-alerts/severity.ts` |
| STATUS_AVALIADOS | "open", "pending", "snoozed", "closed", "resolved" | `supabase/functions/enforce-sla/handler.ts` |
| SeveridadeAlerta | warning \| critical | `supabase/functions/health-check/slo-alerta.ts` |
| BudgetStatus | healthy \| warning \| exhausted \| unknown | `supabase/functions/health-check/slo-budget.ts` |
| GeoMode | allowlist \| blocklist | `supabase/functions/validate-geo/decide.ts` |
| GeoVerdict | allowed \| blocked \| not_configured \| unknown_country \| invalid_mode | `supabase/functions/validate-geo/decide.ts` |
| AnomalyKind | spike \| drift \| outage | `supabase/functions/voip-anomaly-remediation/index.ts` |
| AnomalyMetric | mos \| jitter \| volume | `supabase/functions/voip-anomaly-remediation/index.ts` |
| NarrativeFormat | markdown \| plain | `supabase/functions/voip-executive-narrative/index.ts` |
| RecommendationCategory | capacity \| quality \| infra \| process | `supabase/functions/voip-recommendations/index.ts` |
| RecommendationSeverity | info \| warning \| critical | `supabase/functions/voip-recommendations/index.ts` |
| RecommendationActionType | link \| function \| acknowledge | `supabase/functions/voip-recommendations/index.ts` |
| Transporte | tcp \| tls \| udp \| wss \| ws \| http \| https | `supabase/functions/voip-trunks-healthcheck/sip-health.ts` |

## F. Validações de entrada

### F.1 Schemas Zod

- **timeSchema** (`src/components/compliance/calling-hours/types.ts`, z.string):
  ```ts
  
  ```
- **optionalTime** (`src/components/compliance/calling-hours/types.ts`, z.string, encadeia nullable, optional, refine, transform):
  ```ts
  
  ```
  - Regras cruzadas (refine): “Horário inválido (HH:mm)”
- **callingHoursSchema** (`src/components/compliance/calling-hours/types.ts`, z.object, encadeia superRefine):
  ```ts
  { region_code: z .string() .trim() .min(2, 'Código com mínimo 2 caracteres') .max(10, 'Código com máximo 10 caracteres') .regex(/^[A-Za-z0-9_-]+$/, 'Use apenas letras, números, _ ou -') .transform((v) => v.toUpperCase()), region_name: z.string().trim().min(2, 'Nome obrigatório').max(80), timezone: z.string().trim().min(3, 'Timezone obrigatório').max(64), weekday_start: timeSchema, weekday_end: timeSchema, saturday_start: optionalTime, saturday_end: optionalTime, sunday_allowed: z.boolean(), sunday_start: optionalTime, sunday_end: optionalTime, holidays_allowed: z.boolean(), is_active: z.boolean(), }
  ```
  - Regras cruzadas (refine): “Fim dos dias úteis deve ser após o início”
- **loginEmailSchema** (`src/lib/validation/auth.ts`, z.string):
  ```ts
  
  ```
- **passwordFieldSchema** (`src/lib/validation/auth.ts`, z.string):
  ```ts
  
  ```
- **resetPasswordSchema** (`src/lib/validation/auth.ts`, z.object, encadeia refine):
  ```ts
  { password: passwordFieldSchema, confirmPassword: z.string(), }
  ```
  - Regras cruzadas (refine): “As senhas não coincidem”
- **contactInputSchema** (`src/lib/validation/contact-schema.ts`, z.object):
  ```ts
  { name: z .string({ error: 'Nome é obrigatório' }) .trim() .min(1, 'Nome é obrigatório') .max(120, 'Nome deve ter no máximo 120 caracteres'), phone: z .string() .trim() .max(20, 'Telefone deve ter no máximo 20 caracteres') .optional() .or(z.literal('')) .transform((v) => (v && v.length > 0 ? v : undefined)) .refine( (v) => { if (!v) return true; // aceita E.164 ou BR normalizável if (isE164(v)) return true; return normalizeBrPhone(v) !== null || stripNonDigits(v).length >= 8; }, { message: 'Telefone inválido' } ), email: z .string() .trim() .max(254, 'Email muito longo') .email('Email inválido') .optional() .or(z.literal('')) .transform((v) => (v && v.length > 0 ? v.toLowerCase() : undefined)), company: optionalTrimmed(120), position: optionalTrimmed(120), notes: optionalTrimmed(2000), tag …
  ```
  - Regras cruzadas (refine): “Telefone inválido”
- **uuidSchema** (`src/lib/validation/schemas.ts`, z.string):
  ```ts
  
  ```
- **emailSchema** (`src/lib/validation/schemas.ts`, z.string):
  ```ts
  
  ```
- **phoneSchema** (`src/lib/validation/schemas.ts`, z.string):
  ```ts
  
  ```
- **isoDateSchema** (`src/lib/validation/schemas.ts`, z.string):
  ```ts
  
  ```
- **userRoleSchema** (`src/lib/validation/schemas.ts`, z.enum):
  ```ts
  ['admin', 'supervisor', 'agent', 'viewer']
  ```
- **userProfileSchema** (`src/lib/validation/schemas.ts`, z.object):
  ```ts
  { id: uuidSchema, email: z.string(), full_name: z.string().nullable(), role: userRoleSchema, agent_id: z.string().nullable(), }
  ```
- **agentStatusSchema** (`src/lib/validation/schemas.ts`, z.enum):
  ```ts
  ['available', 'busy', 'break', 'offline', 'inactive']
  ```
- **agentSchema** (`src/lib/validation/schemas.ts`, z.object):
  ```ts
  { id: uuidSchema, name: z.string().min(1), status: z.string(), extension: z.string(), email: z.string().nullable(), avatar_url: z.string().nullable(), department: z.string().nullable(), created_at: z.string(), updated_at: z.string(), }
  ```
- **contactSchema** (`src/lib/validation/schemas.ts`, z.object):
  ```ts
  { id: uuidSchema, name: z.string().min(1), phone: z.string().nullable(), email: z.string().nullable(), company: z.string().nullable(), position: z.string().nullable(), notes: z.string().nullable(), tags: z.array(z.string()).nullable(), external_id: z.string().nullable(), source: z.string().nullable(), preferences: z.record(z.string(), z.unknown()).nullable(), personality_insights: z.record(z.string(), z.unknown()).nullable(), created_at: z.string(), updated_at: z.string(), }
  ```
- **createContactSchema** (`src/lib/validation/schemas.ts`, z.object):
  ```ts
  { name: z.string().min(1, 'Nome é obrigatório').max(255), phone: z.string().min(8).max(20).optional(), email: z.string().email('Email inválido').optional().or(z.literal('')), company: z.string().max(255).optional(), position: z.string().max(255).optional(), notes: z.string().max(2000).optional(), tags: z.array(z.string()).optional(), external_id: z.string().optional(), source: z.string().optional(), }
  ```
- **callSessionSchema** (`src/lib/validation/schemas.ts`, z.object):
  ```ts
  { id: uuidSchema, caller_name: z.string().nullable(), caller_phone: z.string().nullable(), agent_name: z.string().nullable(), contact_id: z.string().nullable(), status: z.string().nullable(), duration_seconds: z.number().nullable(), hold_count: z.number().nullable(), hold_time_seconds: z.number().nullable(), started_at: z.string(), ended_at: z.string().nullable(), created_at: z.string(), }
  ```
- **callSummarySchema** (`src/lib/validation/schemas.ts`, z.object):
  ```ts
  { id: uuidSchema, call_session_id: uuidSchema, summary: z.string().nullable(), main_topics: z.array(z.string()).nullable(), next_steps: z.array(z.string()).nullable(), overall_sentiment: z.string().nullable(), customer_satisfaction: z.number().nullable(), agent_performance_score: z.number().nullable(), created_at: z.string(), }
  ```
- **scheduledCallbackSchema** (`src/lib/validation/schemas.ts`, z.object):
  ```ts
  { id: uuidSchema, contact_id: z.string().nullable(), caller_name: z.string(), caller_phone: z.string(), scheduled_at: z.string(), notes: z.string().nullable(), status: z.string(), priority: z.string(), assigned_agent: z.string().nullable(), created_by: z.string().nullable(), completed_at: z.string().nullable(), created_at: z.string(), updated_at: z.string(), }
  ```
- **createCallbackSchema** (`src/lib/validation/schemas.ts`, z.object):
  ```ts
  { caller_name: z.string().min(1, 'Nome é obrigatório'), caller_phone: z.string().min(8, 'Telefone inválido'), scheduled_at: z.string().min(1, 'Data é obrigatória'), contact_id: z.string().nullable().optional(), notes: z.string().max(2000).optional(), priority: z.enum(['low', 'normal', 'high', 'urgent']).optional(), assigned_agent: z.string().optional(), created_by: z.string().optional(), }
  ```
- **holdEventSchema** (`src/lib/validation/schemas.ts`, z.object):
  ```ts
  { id: uuidSchema, call_session_id: z.string().nullable(), agent_name: z.string().nullable(), started_at: z.string(), ended_at: z.string().nullable(), duration_seconds: z.number().nullable(), created_at: z.string(), }
  ```
- **dashboardStatsSchema** (`src/lib/validation/schemas.ts`, z.object):
  ```ts
  { totalCallsToday: z.number(), totalCallsChange: z.number(), avgCallDuration: z.number(), durationChange: z.number(), answeredRate: z.number(), rateChange: z.number(), activeAgents: z.number(), totalAgents: z.number(), }
  ```
- **callAlertSchema** (`src/lib/validation/schemas.ts`, z.object):
  ```ts
  { id: uuidSchema, call_session_id: uuidSchema, alert_type: z.string(), severity: z.string(), title: z.string(), message: z.string(), is_read: z.boolean(), created_at: z.string(), }
  ```
- **loginFormSchema** (`src/lib/validation/schemas.ts`, z.object):
  ```ts
  { email: z.string().email('Email inválido'), password: z.string().min(8, 'Senha deve ter no mínimo 8 caracteres'), }
  ```
- **registerFormSchema** (`src/lib/validation/schemas.ts`, z.object, encadeia refine):
  ```ts
  { fullName: z.string().min(2, 'Nome deve ter no mínimo 2 caracteres').max(100), email: z.string().email('Email inválido'), password: z.string().min(8, 'Senha deve ter no mínimo 8 caracteres'), confirmPassword: z.string(), }
  ```
  - Regras cruzadas (refine): “Senhas não conferem”
- **voipProviderSchema** (`src/lib/validation/voip-trunk.ts`, z.enum):
  ```ts
  ['nvoip', 'directcall', 'totalvoice', 'generic', 'wavoip']
  ```
- **voipTrunkSchema** (`src/lib/validation/voip-trunk.ts`, z.object):
  ```ts
  { name: z.string().trim().min(1, 'Nome obrigatório').max(100), provider: voipProviderSchema, sip_server: z.string().trim().min(1, 'Servidor obrigatório').max(255), sip_username: z.string().trim().min(1, 'Usuário obrigatório').max(100), sip_password: z.string().min(0).max(255).optional(), sip_realm: z.string().max(255).optional(), transport: z.enum(['wss', 'tcp', 'udp']), max_channels: z.coerce.number().min(1).max(1000), priority: z.coerce.number().min(0).max(9999), is_active: z.boolean(), notes: z.string().max(500).optional(), }
  ```
- **id** (`supabase/functions/_shared/ai-body-schemas.ts`, z.string):
  ```ts
  
  ```
- **requiredId** (`supabase/functions/_shared/ai-body-schemas.ts`, z.string):
  ```ts
  
  ```
- **lang** (`supabase/functions/_shared/ai-body-schemas.ts`, z.string):
  ```ts
  
  ```
- **ScoreCallBodySchema** (`supabase/functions/_shared/ai-body-schemas.ts`, z.object):
  ```ts
  { callSessionId: requiredId, templateId: requiredId, }
  ```
- **GenerateSummaryBodySchema** (`supabase/functions/_shared/ai-body-schemas.ts`, z.object):
  ```ts
  { callInfo: z .object({ transcripts: z .array( z.object({ speaker: z.string().max(50), text: z.string().max(PROMPT_TEXT_MAX), }), ) .max(200) .optional(), callerName: z.string().max(200).optional(), duration: z.number().min(0).max(86_400).optional(), }) .optional(), }
  ```
- **GenerateCoachingBodySchema** (`supabase/functions/_shared/ai-body-schemas.ts`, z.object):
  ```ts
  { agentId: requiredId, }
  ```
- **GenerateCoachingPlanBodySchema** (`supabase/functions/_shared/ai-body-schemas.ts`, z.object):
  ```ts
  { agent_name: id.optional(), }
  ```
- **GenerateMeetingSummaryBodySchema** (`supabase/functions/_shared/ai-body-schemas.ts`, z.object):
  ```ts
  { callSessionId: id.optional(), force: z.boolean().optional(), }
  ```
- **TranslateSummaryBodySchema** (`supabase/functions/_shared/ai-body-schemas.ts`, z.object):
  ```ts
  { callSessionId: id.optional(), targetLang: lang.optional(), }
  ```
- **TranslateUtteranceBodySchema** (`supabase/functions/_shared/ai-body-schemas.ts`, z.object):
  ```ts
  { callSessionId: id.optional(), text: z.string().max(UTTERANCE_TEXT_MAX).optional(), speaker: z.enum(["agent", "customer"]).optional(), sourceLang: lang.optional(), targetLang: lang.optional(), segmentId: id.optional(), }
  ```
- **VoiceCommandBodySchema** (`supabase/functions/_shared/ai-body-schemas.ts`, z.object):
  ```ts
  { audio: z.string().max(VOICE_COMMAND_TEXT_MAX).optional(), }
  ```
- **VerifyVoiceBodySchema** (`supabase/functions/_shared/ai-body-schemas.ts`, z.object):
  ```ts
  { embedding: z.array(z.unknown()).max(1024).optional(), callSessionId: id.optional(), label: z.string().max(50).optional(), }
  ```
- **TranscribeRecordingBodySchema** (`supabase/functions/_shared/ai-body-schemas.ts`, z.object):
  ```ts
  { recordingId: id.optional(), filePath: z.string().max(STORAGE_PATH_MAX).optional(), }
  ```
- **OcrVirtualFaxBodySchema** (`supabase/functions/_shared/ai-body-schemas.ts`, z.object):
  ```ts
  { fax_id: id.optional(), }
  ```
- **SendSurveyBodySchema** (`supabase/functions/_shared/ai-body-schemas.ts`, z.object):
  ```ts
  { survey_id: id.optional(), account_id: id.optional(), contact_id: id.optional(), call_session_id: id.optional(), channel: z.string().max(30).optional(), }
  ```
- **WebhookEventSchema** (`supabase/functions/_shared/external-payload-schemas.ts`, z.object):
  ```ts
  { id: z.string().min(1).max(128), type: z.string().min(1).max(128), source: z.string().min(1).max(128).optional(), // Aceita ISO string ou epoch (seg/ms) — normalização fica com o handler. timestamp: z .union([z.string().datetime(), unixTimestamp(), unixTimestamp().transform((s) => s * 1000)]) .optional(), attempt: nonNegativeInt().max(100).optional(), retry_count: nonNegativeInt().max(100).optional(), latency_ms: durationMs().optional(), version: z.union([positiveInt().max(1000), z.string().max(16)]).optional(), data: z.record(z.unknown()).optional(), metadata: z.record(z.unknown()).optional(), }
  ```
- **id** (`supabase/functions/_shared/numeric-body-schemas.ts`, z.string):
  ```ts
  
  ```
- **shortText** (`supabase/functions/_shared/numeric-body-schemas.ts`, z.string):
  ```ts
  
  ```
- **mediumText** (`supabase/functions/_shared/numeric-body-schemas.ts`, z.string):
  ```ts
  
  ```
- **ExportDataLakeBodySchema** (`supabase/functions/_shared/numeric-body-schemas.ts`, z.object):
  ```ts
  { dataset: z.string().max(100).optional(), format: z.string().max(20).optional(), since: z.string().max(40).optional(), }
  ```
- **ForecastDealsBodySchema** (`supabase/functions/_shared/numeric-body-schemas.ts`, z.object):
  ```ts
  { period: z.string().max(20).optional(), }
  ```
- **AccountIdBodySchema** (`supabase/functions/_shared/numeric-body-schemas.ts`, z.object):
  ```ts
  { account_id: id.optional(), }
  ```
- **ComputeAdherenceBodySchema** (`supabase/functions/_shared/numeric-body-schemas.ts`, z.object):
  ```ts
  { // A edge compute-adherence monta `${date}T00:00:00.000Z` (index.ts:63) e filtra // `shift_date` por este texto: data invalida estourava RangeError no // `toISOString()` (index.ts:69) e saia 500 em vez de 422. Vazio segue aceito — // index.ts:38 troca `""` pela data de hoje. date: z .string() .max(40) .refine( (v) => v === "" || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00.000Z`))), { message: "Data precisa estar no formato AAAA-MM-DD" }, ) .optional(), }
  ```
  - Regras cruzadas (refine): “Data precisa estar no formato AAAA-MM-DD”
- **ComputeDealHealthBodySchema** (`supabase/functions/_shared/numeric-body-schemas.ts`, z.object):
  ```ts
  { dealId: id.optional(), }
  ```
- **CheckAlertsBodySchema** (`supabase/functions/_shared/numeric-body-schemas.ts`, z.object):
  ```ts
  { callSessionId: id.optional(), sentiment: z.string().max(40).optional(), // A nota de satisfacao e tratada como 0-10 no handler; fora da faixa e 422 // em vez de virar alerta com nota calculada errada. satisfaction: finiteNumber().min(0).max(10).optional(), urgency: z.string().max(40).optional(), callerName: shortText.optional(), }
  ```
- **CheckCallingHoursBodySchema** (`supabase/functions/_shared/numeric-body-schemas.ts`, z.object):
  ```ts
  { region_code: z.string().max(10).optional(), }
  ```
- **CheckDncBodySchema** (`supabase/functions/_shared/numeric-body-schemas.ts`, z.object):
  ```ts
  { phone: z.string().max(30).optional(), }
  ```
- **DataLakeFlushBodySchema** (`supabase/functions/_shared/numeric-body-schemas.ts`, z.object):
  ```ts
  { datasets: z.array(z.string().max(100)).max(20).optional(), }
  ```
- **VoipFailoverNotifierBodySchema** (`supabase/functions/_shared/numeric-body-schemas.ts`, z.object):
  ```ts
  { failed_trunk_id: id.optional(), backup_trunk_id: id.optional(), reason: mediumText.optional(), }
  ```
- **WavoipCallBodySchema** (`supabase/functions/_shared/numeric-body-schemas.ts`, z.object):
  ```ts
  { action: z.string().max(30).optional(), whatsappId: id.optional(), callId: id.optional(), }
  ```
- **SipConfigBodySchema** (`supabase/functions/_shared/numeric-body-schemas.ts`, z.object):
  ```ts
  { action: z.string().max(30).optional(), }
  ```
- **VoipTrunksManageBodySchema** (`supabase/functions/_shared/numeric-body-schemas.ts`, z.object):
  ```ts
  { action: z.string().max(30).optional(), id: id.optional(), version: nonNegativeInt().optional(), agent_id: id.optional(), trunk_id: id.optional(), is_primary: z.boolean().optional(), name: shortText.optional(), provider: z.string().max(100).optional(), sip_server: z.string().max(255).optional(), sip_username: z.string().max(255).optional(), sip_password: z.string().max(512).optional(), sip_realm: z.string().max(255).optional(), transport: z.string().max(50).optional(), max_channels: nonNegativeInt().max(10_000).optional(), priority: nonNegativeInt().max(100_000).optional(), is_active: z.boolean().optional(), notes: z.string().max(2_000).optional(), }
  ```
- **LdapConfigSchema** (`supabase/functions/_shared/numeric-body-schemas.ts`, z.object):
  ```ts
  { serverUrl: z.string().max(255).optional(), port: z.string().max(10).optional(), baseDn: z.string().max(500).optional(), bindDn: z.string().max(500).optional(), passwordEncrypted: z.string().max(4_096).optional(), password: z.string().max(4_096).optional(), useTLS: z.boolean().optional(), searchFilter: z.string().max(500).optional(), syncInterval: z.string().max(50).optional(), fieldMapping: z.record(z.string().max(200)).optional(), }
  ```
- **LdapSyncBodySchema** (`supabase/functions/_shared/numeric-body-schemas.ts`, z.object):
  ```ts
  { action: z.string().max(30).optional(), config: LdapConfigSchema.optional(), password: z.string().max(512).optional(), }
  ```
- **ApprovePasswordResetBodySchema** (`supabase/functions/_shared/numeric-body-schemas.ts`, z.object):
  ```ts
  { requestId: id.optional(), action: z.string().max(20).optional(), }
  ```
- **WebauthnAuthBodySchema** (`supabase/functions/_shared/numeric-body-schemas.ts`, z.object):
  ```ts
  { credentialId: z.string().max(500).optional(), userId: id.optional(), clientDataJSON: z.string().max(20_000).optional(), authenticatorData: z.string().max(4_000).optional(), signature: z.string().max(4_000).optional(), email: z.string().max(254).optional(), }
  ```
- **ElevenLabsTokenBodySchema** (`supabase/functions/_shared/numeric-body-schemas.ts`, z.object):
  ```ts
  { agentId: id.optional(), useDefaultAgent: z.boolean().optional(), }
  ```
- **TestSchema** (`supabase/functions/_shared/validator_test.ts`, z.object):
  ```ts
  { name: z.string().min(3), age: z.number().int().positive(), email: z.string().email().optional(), }
  ```
- **Uuid** (`supabase/functions/_shared/promo-tarefas/api.ts`, z.string):
  ```ts
  
  ```
- **PedidoListarSchema** (`supabase/functions/_shared/promo-tarefas/api.ts`, z.object):
  ```ts
  { acao: z.literal('listar'), responsavel_id: Uuid, desde_seq: z.unknown().transform((v) => (typeof v === 'number' && v >= 0 ? v : 0)), }
  ```
- **PedidoAtualizarSchema** (`supabase/functions/_shared/promo-tarefas/api.ts`, z.object):
  ```ts
  { acao: z.literal('atualizar'), tarefa_id: Uuid, autor_id: Uuid, versao: z.number().int(), patch: z.record(z.unknown()), }
  ```
- **PedidoApiSchema** (`supabase/functions/_shared/promo-tarefas/api.ts`, z.discriminatedUnion):
  ```ts
  'acao', [PedidoListarSchema, PedidoAtualizarSchema]
  ```
- **EnvelopeSchema** (`supabase/functions/_shared/promo-tarefas/eventos.ts`, z.object):
  ```ts
  { evento_id: z.string().min(1).regex(UUID), tipo: z.string().min(1).regex(TIPO), dados: z.unknown() .transform((v) => v ?? {}) .pipe(z.record(z.unknown())), ids: z.unknown() .transform((v) => v ?? {}) .pipe( z.record(z.string()).superRefine((ids, ctx) => { for (const chave of Object.keys(ids)) { if (!NOME_ID.test(chave)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: chave, path: [chave] }); } }), ), ocorrido_em: z.unknown() .transform((v) => v ?? null) .pipe(z.string().refine((s) => !Number.isNaN(Date.parse(s))).nullable()), versao: z.unknown().transform((v) => (typeof v === 'number' ? v : 1)), origem: z.unknown().transform((v) => (typeof v === 'string' ? v : null)), correlacao_id: z.unknown().transform((v) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)), }
  ```
- **CampoInvalidoSchema** (`supabase/functions/_shared/promo-tarefas/validacao.ts`, z.object):
  ```ts
  { campo: z.string().min(1), motivo: z.enum(MOTIVOS_DE_CAMPO), mensagem: z.string().min(1), }
  ```
- **ErroDeValidacaoSchema** (`supabase/functions/_shared/promo-tarefas/validacao.ts`, z.object, encadeia refine):
  ```ts
  { erro: z.string().regex(/^[a-z][a-z0-9_]*$/), codigo: z.string().regex(/^[a-z][a-z0-9_]*$/), mensagem: z.string().min(1), campos: z.array(CampoInvalidoSchema), }
  ```
  - Regras cruzadas (refine): “erro_e_codigo_diferentes”
- **AnalyzeCallSchema** (`supabase/functions/analyze-call/schema.ts`, z.object):
  ```ts
  { transcript: z.string().min(1, "Transcrição é obrigatória").max(10000), callInfo: z.object({ contactName: z.string().optional(), phone: z.string().optional(), duration: z.string().optional(), type: z.string().optional() }).optional() }
  ```
- **AnalyzeContactProfileBodySchema** (`supabase/functions/analyze-contact-profile/schema.ts`, z.object):
  ```ts
  { contactId: z .string({ required_error: "Expected string", invalid_type_error: "Expected string" }) .regex(UUID_LEGADO, "Invalid format"), }
  ```
- **AnalyzeLiveUtteranceBodySchema** (`supabase/functions/analyze-live-utterance/schema.ts`, z.object):
  ```ts
  { callSessionId: z .string({ required_error: "Expected string", invalid_type_error: "Expected string" }) .min(1, "Min length 1") .max(64, "Max length 64"), latestUtterance: z .string({ required_error: "Expected string", invalid_type_error: "Expected string" }) .min(1, "Min length 1") .max(3000, "Max length 3000"), recentContext: z .string({ invalid_type_error: "Expected string" }) .max(8000, "Max length 8000") .nullish(), speaker: z.string({ invalid_type_error: "Expected string" }).max(20, "Max length 20").nullish(), agentName: z.string({ invalid_type_error: "Expected string" }).max(120, "Max length 120").nullish(), // `number()` legado aceitava numero finito (e string numerica, que chamador // nenhum manda: `src/hooks/useLiveAssist.ts` envia `timestampSeconds` numerico). timestampSeconds: …
  ```
- **AnalyzeSentimentBodySchema** (`supabase/functions/analyze-sentiment/schema.ts`, z.object):
  ```ts
  { transcription: z .string({ required_error: "Expected string", invalid_type_error: "Expected string" }) .min(1, "Min length 1") .max(50000, "Max length 50000"), callSessionId: z .string({ invalid_type_error: "Expected string" }) .max(100, "Max length 100") .nullish(), }
  ```
- **TalkRatioSegmentSchema** (`supabase/functions/analyze-talk-ratio/schema.ts`, z.object):
  ```ts
  { speaker: z.string({ required_error: "speaker required", invalid_type_error: "speaker required" }), start: z.number({ required_error: "start/end required", invalid_type_error: "start/end required" }) .finite("start/end required"), end: z.number({ required_error: "start/end required", invalid_type_error: "start/end required" }) .finite("start/end required"), }
  ```
- **AnalyzeTalkRatioBodySchema** (`supabase/functions/analyze-talk-ratio/schema.ts`, z.object):
  ```ts
  { callSessionId: z .string({ required_error: "Expected string", invalid_type_error: "Expected string" }) .min(1, "Min length 1"), segments: z .array(TalkRatioSegmentSchema, { required_error: "Expected array", invalid_type_error: "Expected array", }) .max(5000, "Max items 5000"), // `number()` legado aceitava numero finito (e string numerica, que chamador // nenhum manda: `src/hooks/useCallSession.ts:177-179` e // `src/hooks/useTalkRatio.ts:34-36` enviam numero ou nada). `.nullish()` porque // o `optional()` legado (`../_shared/validate-schema.ts:44-49`) tratava `null` // como ausente, e o handler ja resolve isso com `?? Math.max(...)`. totalDuration: z .number({ invalid_type_error: "Expected number" }) .finite("Expected number") .min(0, "Min value 0") .nullish(), }
  ```
- **AutoScorecardBodySchema** (`supabase/functions/auto-scorecard/schema.ts`, z.object, encadeia refine):
  ```ts
  { call_session_id: idDaSessao("call_session_id"), callSessionId: idDaSessao("callSessionId"), }
  ```
  - Regras cruzadas (refine): “Informe ”
- **ChatWidgetSessionSchema** (`supabase/functions/chat-widget-session/schema.ts`, z.object):
  ```ts
  { action: z.enum(['create', 'send_message', 'fetch_messages']).optional(), visitor_token: z.string().max(200).optional(), message: z.string().max(4000).optional(), visitor_name: z.string().max(200).optional(), visitor_email: z.string().max(254).optional(), origin_url: z.string().max(500).optional(), referrer: z.string().max(500).optional(), device_info: z.record(z.unknown()).optional(), }
  ```
- **ChatbotRespondSchema** (`supabase/functions/chatbot-respond/schema.ts`, z.object):
  ```ts
  { conversation_id: z.string().uuid('conversation_id invalido'), user_message: z.string().min(1, 'user_message obrigatorio').max(4000), visitor_token: z.string().max(200).optional(), }
  ```
- **ComputeBestTimeBodySchema** (`supabase/functions/compute-best-time/schema.ts`, z.object):
  ```ts
  { // Teto novo, e o unico: `contact_id` e comparado com a coluna `id` (uuid) em // `.eq('id', ...)`, entao 100 caracteres nunca recusam um id real (uuid tem 36) // e impedem que string sem limite nenhum siga para a consulta. contact_id: z .string({ invalid_type_error: "O campo 'contact_id' deve ser texto" }) .max(100, "O campo 'contact_id' deve ter no maximo 100 caracteres") .nullable() .optional(), }
  ```
- **DetectKeyMomentsBodySchema** (`supabase/functions/detect-key-moments/schema.ts`, z.object):
  ```ts
  { callSessionId: z .string({ required_error: "Expected string", invalid_type_error: "Expected string" }) .min(1, "Min length 1"), transcript: z .string({ required_error: "Expected string", invalid_type_error: "Expected string" }) .min(10, "Min length 10") .max(50000, "Max length 50000"), persist: z.string({ invalid_type_error: "Expected string" }).nullish(), }
  ```
- **EmbedKbArticleBodySchema** (`supabase/functions/embed-kb-article/schema.ts`, z.object):
  ```ts
  { text: z .string({ invalid_type_error: "O campo 'text' deve ser texto" }) .max(MAX_TEXT, `O campo 'text' deve ter no maximo ${MAX_TEXT} caracteres`) .nullable() .optional(), record: z .object({ id: z .string({ required_error: "O campo 'record.id' e obrigatorio", invalid_type_error: "O campo 'record.id' deve ser texto", }) .regex(UUID, "O campo 'record.id' deve ser um UUID"), title: textoDoRegistro("title"), excerpt: textoDoRegistro("excerpt"), content: textoDoRegistro("content"), }, { invalid_type_error: "O campo 'record' deve ser objeto" }) .nullable() .optional(), }
  ```
- **EnrollVoiceBodySchema** (`supabase/functions/enroll-voice/schema.ts`, z.object):
  ```ts
  { // `null` continua valendo por ausente (virava 'primary' no handler legado). label: z .string({ invalid_type_error: "O campo 'label' deve ser texto" }) .max(64, "O campo 'label' deve ter no maximo 64 caracteres") .nullable() .optional(), embedding: embeddingLegado, summary: z.unknown().optional(), }
  ```
- **ExtractCrmFieldsBodySchema** (`supabase/functions/extract-crm-fields/schema.ts`, z.object):
  ```ts
  { callSessionId: z.string({ required_error: "O campo 'callSessionId' e obrigatorio", invalid_type_error: "O campo 'callSessionId' deve ser texto", }) .min(1, "O campo 'callSessionId' e obrigatorio") .max(64, "O campo 'callSessionId' deve ter no maximo 64 caracteres"), transcript: z.string({ required_error: "O campo 'transcript' e obrigatorio", invalid_type_error: "O campo 'transcript' deve ser texto", }) .min(20, "O campo 'transcript' deve ter ao menos 20 caracteres") .max(50000, "O campo 'transcript' deve ter no maximo 50000 caracteres"), // `optional()` do validador legado aceitava `null` e o convertia em // `undefined` (`validate-schema.ts:48-53`). `.optional()` puro do Zod recusaria // `null` — apertaria o criterio —, por isso `.nullish()` + transform. contactId: z.string({ invalid_typ …
  ```
- **LoginAttemptBodySchema** (`supabase/functions/login-attempt/schema.ts`, z.object, encadeia refine):
  ```ts
  { email: z.string({ required_error: "O campo 'email' e obrigatorio" }) .trim() .min(1, "O campo 'email' e obrigatorio") .max(255, "O campo 'email' deve ter no maximo 255 caracteres") .toLowerCase() .refine((valor) => valor.includes("@"), "O campo 'email' deve conter '@'"), action: z.enum(["login", "check", "fail", "success"], { required_error: "O campo 'action' e obrigatorio", invalid_type_error: "O campo 'action' deve ser 'login' ou 'check'", }), // So a acao `login` usa. Vai direto ao Auth: nunca para log, banco ou resposta. password: z.string().min(1, "O campo 'password' e obrigatorio").max(256, "O campo 'password' deve ter no maximo 256 caracteres").optional(), }
  ```
  - Regras cruzadas (refine): “O campo ” · “O campo ”
- **NotifyBlockedIpBodySchema** (`supabase/functions/notify-blocked-ip/schema.ts`, z.object):
  ```ts
  { // `uuid()` do legado (`validate-schema.ts:18-20`) e um `string({ pattern })` com // hex puro em cada bloco. O `.uuid()` do Zod exige versao 1-5 e variante 8/9/a/b, // ou seja, recusaria id que hoje passa; por isso o regex e o mesmo do legado. user_id: z.string({ invalid_type_error: "O campo 'user_id' deve ser texto" }) .regex( /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, "O campo 'user_id' deve ser um uuid", ) // `optional()` do legado aceitava `null` e o convertia em `undefined` // (`validate-schema.ts:48-53`). `.optional()` puro do Zod recusaria `null` — // apertaria o criterio —, por isso `.nullish()` + transform. .nullish() .transform((valor) => valor ?? undefined), ip: z.string({ required_error: "O campo 'ip' e obrigatorio", invalid_type_error: "O campo 'ip' d …
  ```
- **NotifyNewDeviceBodySchema** (`supabase/functions/notify-new-device/schema.ts`, z.object):
  ```ts
  { // `uuid()` do legado (`validate-schema.ts:18-20`) e hex puro em cada bloco. O // `.uuid()` do Zod exige versao 1-5 e variante 8/9/a/b, ou seja, recusaria id // que hoje passa; por isso o regex e o mesmo do legado. user_id: z.string({ invalid_type_error: "O campo 'user_id' deve ser texto" }) .regex( /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, "O campo 'user_id' deve ser um uuid", ) // `optional()` do legado aceitava `null` e o convertia em `undefined` // (`validate-schema.ts:48-53`); `.optional()` puro recusaria `null`. .nullish() .transform((valor) => valor ?? undefined), ip: z.string({ required_error: "O campo 'ip' e obrigatorio", invalid_type_error: "O campo 'ip' deve ser texto", }).max(60, "O campo 'ip' deve ter no maximo 60 caracteres"), country: z.string({ in …
  ```
- **Corpo** (`supabase/functions/ouvir-gravacao/index.ts`, z.object):
  ```ts
  { gravacao_id: z.string().uuid() }
  ```
- **RealtimeAnalysisBodySchema** (`supabase/functions/realtime-analysis/schema.ts`, z.object):
  ```ts
  { latestMessage: z.string({ required_error: "O campo 'latestMessage' e obrigatorio", invalid_type_error: "O campo 'latestMessage' deve ser texto", }) .min(1, "O campo 'latestMessage' e obrigatorio") .max(5000, "O campo 'latestMessage' deve ter no maximo 5000 caracteres"), // `optional()` do validador legado aceitava `null` e o convertia em `undefined` // (`validate-schema.ts:48-53`); `.optional()` puro do Zod recusaria `null`. conversationContext: z.string({ invalid_type_error: "O campo 'conversationContext' deve ser texto" }) .max(10000, "O campo 'conversationContext' deve ter no maximo 10000 caracteres") .nullish() .transform((valor) => valor ?? undefined), speakerRole: z.string({ invalid_type_error: "O campo 'speakerRole' deve ser texto" }) .max(20, "O campo 'speakerRole' deve ter no ma …
  ```
- **RecordConsentBodySchema** (`supabase/functions/record-consent/schema.ts`, z.object):
  ```ts
  { contact_id: opcional(z.string({ invalid_type_error: "O campo 'contact_id' deve ser texto" })), phone: opcional( z.string({ invalid_type_error: "O campo 'phone' deve ser texto" }) .max(30, "O campo 'phone' deve ter no maximo 30 caracteres"), ), channel: z.enum(['voice', 'sms', 'whatsapp', 'email'], { required_error: "O campo 'channel' e obrigatorio", invalid_type_error: "O campo 'channel' deve ser 'voice', 'sms', 'whatsapp' ou 'email'", }), consent_type: z.enum(['marketing', 'transactional', 'recording', 'data_processing'], { required_error: "O campo 'consent_type' e obrigatorio", invalid_type_error: "O campo 'consent_type' deve ser 'marketing', 'transactional', 'recording' ou 'data_processing'", }), granted: opcional(z.boolean({ invalid_type_error: "O campo 'granted' deve ser booleano" } …
  ```
- **RedactSensitiveAudioBodySchema** (`supabase/functions/redact-sensitive-audio/schema.ts`, z.object):
  ```ts
  { callSessionId: z.string({ required_error: "O campo 'callSessionId' e obrigatorio", invalid_type_error: "O campo 'callSessionId' deve ser texto", }) .min(1, "O campo 'callSessionId' e obrigatorio") .max(64, "O campo 'callSessionId' deve ter no maximo 64 caracteres"), }
  ```
- **RequestPasswordResetBodySchema** (`supabase/functions/request-password-reset/schema.ts`, z.object):
  ```ts
  { email: z .string({ required_error: 'Email e obrigatorio', invalid_type_error: 'Email deve ser texto' }) // `.max()` ANTES do `.trim()`: `normalizarEmail` (email.ts:15) media o valor // CRU, entao medir o aparado aceitaria 256 caracteres com espaco na ponta num // endpoint anonimo que varre ate 20 paginas de `auth.admin.listUsers`. .max(TAMANHO_MAXIMO_EMAIL, `Email deve ter no maximo ${TAMANHO_MAXIMO_EMAIL} caracteres`) .trim() .min(1, 'Email e obrigatorio') .transform(normalizarEmail) // Inalcancavel depois do `.trim().min(1).max(...)` (nao sobra valor para o // qual `normalizarEmail` devolva `null`); fica porque e ele que estreita o // tipo de `string | null` para `string` — sem ele o handler quebra. .refine((valor): valor is string => valor !== null, { message: 'Email invalido' }), }
  ```
  - Regras cruzadas (refine): “Email invalido”
- **ScoreCallAttemptBodySchema** (`supabase/functions/score-call-attempt/schema.ts`, z.object):
  ```ts
  { contact_id: opcional(z.string({ invalid_type_error: "O campo 'contact_id' deve ser texto" })), phone: z.string({ required_error: "O campo 'phone' e obrigatorio", invalid_type_error: "O campo 'phone' deve ser texto", }) .min(6, "O campo 'phone' deve ter ao menos 6 caracteres") .max(30, "O campo 'phone' deve ter no maximo 30 caracteres"), region_code: opcional( z.string({ invalid_type_error: "O campo 'region_code' deve ser texto" }) .max(5, "O campo 'region_code' deve ter no maximo 5 caracteres"), ), }
  ```
- **SearchCallsBodySchema** (`supabase/functions/search-calls/schema.ts`, z.object):
  ```ts
  { query: z .string({ required_error: "O campo 'query' e obrigatorio", invalid_type_error: "O campo 'query' deve ser texto", }) .min(1, "O campo 'query' e obrigatorio") .max(200, "O campo 'query' deve ter no maximo 200 caracteres"), agentName: textoOpcional("agentName", 100), limit: numeroOpcional("limit", 1, 100), offset: numeroOpcional("offset", 0, 10000), dateFrom: textoOpcional("dateFrom", 40), dateTo: textoOpcional("dateTo", 40), minDurationSeconds: numeroOpcional("minDurationSeconds", 0, 36000), momentType: textoOpcional("momentType", 50), }
  ```
- **SendNotificationBodySchema** (`supabase/functions/send-notification/schema.ts`, z.object):
  ```ts
  { // `uuid()` do legado (`validate-schema.ts:18-20`) e hex puro em cada bloco. O // `.uuid()` do Zod exige versao 1-5 e variante 8/9/a/b, ou seja, recusaria id // que hoje passa; por isso o regex e o mesmo do legado. user_id: z.string({ required_error: "O campo 'user_id' e obrigatorio", invalid_type_error: "O campo 'user_id' deve ser texto", }).regex( /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, "O campo 'user_id' deve ser um uuid", ), title: z.string({ required_error: "O campo 'title' e obrigatorio", invalid_type_error: "O campo 'title' deve ser texto", }) .min(1, "O campo 'title' e obrigatorio") .max(500, "O campo 'title' deve ter no maximo 500 caracteres"), message: z.string({ required_error: "O campo 'message' e obrigatorio", invalid_type_error: "O campo 'message' …
  ```
- **TeamsFetchRecordingsBodySchema** (`supabase/functions/teams-fetch-recordings/schema.ts`, z.object):
  ```ts
  {}
  ```
- **VoipAnomalyRemediationBodySchema** (`supabase/functions/voip-anomaly-remediation/schema.ts`, z.object):
  ```ts
  { anomalyId: z.string({ required_error: "O campo 'anomalyId' e obrigatorio", invalid_type_error: "O campo 'anomalyId' deve ser texto", }) .min(4, "O campo 'anomalyId' deve ter ao menos 4 caracteres") .max(128, "O campo 'anomalyId' deve ter no maximo 128 caracteres"), metric: z.enum(["mos", "jitter", "volume"], { required_error: "O campo 'metric' e obrigatorio", invalid_type_error: "O campo 'metric' deve ser 'mos', 'jitter' ou 'volume'", }), kind: z.enum(["spike", "drift", "outage"], { required_error: "O campo 'kind' e obrigatorio", invalid_type_error: "O campo 'kind' deve ser 'spike', 'drift' ou 'outage'", }), dryRun: z.boolean({ invalid_type_error: "O campo 'dryRun' deve ser booleano" }) .nullish() .transform((valor) => valor ?? undefined), notes: z.string({ invalid_type_error: "O campo ' …
  ```
- **VoipDiagnosticVoiceQaBodySchema** (`supabase/functions/voip-diagnostic-voice-qa/schema.ts`, z.object):
  ```ts
  { question: z.string({ required_error: "O campo 'question' e obrigatorio", invalid_type_error: "O campo 'question' deve ser texto", }) .min(5, "O campo 'question' deve ter ao menos 5 caracteres") .max(500, "O campo 'question' deve ter no maximo 500 caracteres"), period: z.enum(["day", "week", "month"], { invalid_type_error: "O campo 'period' deve ser 'day', 'week' ou 'month'", }) .nullish() .transform((valor) => valor ?? undefined), }
  ```
- **VoipExecutiveNarrativeBodySchema** (`supabase/functions/voip-executive-narrative/schema.ts`, z.object):
  ```ts
  { period: z.enum(["week", "month"], { required_error: "O campo 'period' e obrigatorio", invalid_type_error: "O campo 'period' deve ser 'week' ou 'month'", }), format: z.enum(["markdown", "plain"], { invalid_type_error: "O campo 'format' deve ser 'markdown' ou 'plain'", }) .nullish() .transform((valor) => valor ?? undefined), }
  ```
- **VoipRecommendationSimulateBodySchema** (`supabase/functions/voip-recommendation-simulate/schema.ts`, z.object):
  ```ts
  { recommendationId: z.string({ required_error: "O campo 'recommendationId' e obrigatorio", invalid_type_error: "O campo 'recommendationId' deve ser texto", }) .min(1, "O campo 'recommendationId' e obrigatorio") .max(200, "O campo 'recommendationId' deve ter no maximo 200 caracteres"), mos: numeroOpcional("mos", -2, 2), jitter: numeroOpcional("jitter", -200, 200), packetLoss: numeroOpcional("packetLoss", -100, 100), }
  ```
- **WebauthnChallengeBodySchema** (`supabase/functions/webauthn-challenge/schema.ts`, z.object):
  ```ts
  { // `optional()` do legado aceitava `null` e o convertia em `undefined` // (`validate-schema.ts:48-53`); `.optional()` puro do Zod recusaria `null`. email: z.string({ invalid_type_error: "O campo 'email' deve ser texto" }) .max(254, "O campo 'email' deve ter no maximo 254 caracteres") .nullish() .transform((valor) => valor ?? undefined), }
  ```
- **phoneSchema** (`supabase/functions/whatsapp-inbound/schema.ts`, z.string, encadeia superRefine):
  ```ts
  
  ```
  - Regras cruzadas (refine): “O campo ”
- **WhatsAppInboundV1Schema** (`supabase/functions/whatsapp-inbound/schema.ts`, z.object):
  ```ts
  { from: phoneSchema, name: z.string().optional(), message: z.string().min(1, "O campo 'message' é obrigatório"), message_id: z.string().optional(), timestamp: z.string().optional(), attachments: z.array(z.object({ url: z.string().url(), type: z.string(), filename: z.string().optional() })).optional() }
  ```
- **WhatsappRewriteBodySchema** (`supabase/functions/whatsapp-rewrite/schema.ts`, z.object):
  ```ts
  { message: z .string({ required_error: "O campo 'message' e obrigatorio", invalid_type_error: "O campo 'message' deve ser texto", }) .min(1, "O campo 'message' e obrigatorio") .max(4000, "O campo 'message' deve ter no maximo 4000 caracteres"), tone: z .string({ invalid_type_error: "O campo 'tone' deve ser texto" }) .max(20, "O campo 'tone' deve ter no maximo 20 caracteres") .nullable() .optional(), context: z .string({ invalid_type_error: "O campo 'context' deve ser texto" }) .max(500, "O campo 'context' deve ter no maximo 500 caracteres") .nullable() .optional(), }
  ```

### F.2 react-hook-form (register/rules)

_nenhum item encontrado_

### F.3 Restrições em inputs HTML (required/min/max/pattern)

| Campo | Restrições | Arquivo |
|---|---|---|
| `ldapconfigtab-servidor-ldap` | disabled=loading | `src/components/admin/ldap/LDAPConfigTab.tsx` |
| `ldapconfigtab-porta` | disabled=loading | `src/components/admin/ldap/LDAPConfigTab.tsx` |
| `ldapconfigtab-base-dn` | disabled=loading | `src/components/admin/ldap/LDAPConfigTab.tsx` |
| `ldapconfigtab-bind-dn` | disabled=loading | `src/components/admin/ldap/LDAPConfigTab.tsx` |
| `ldapconfigtab-bind-password` | type=password, disabled=loading | `src/components/admin/ldap/LDAPConfigTab.tsx` |
| `ldapconfigtab-filtro-de-busca-ldap` | disabled=loading | `src/components/admin/ldap/LDAPConfigTab.tsx` |
| `voipmonitoringsettingsdialog-alerta-de-ocupacao` | type=number | `src/components/admin/voip/VoipMonitoringSettingsDialog.tsx` |
| `voipmonitoringsettingsdialog-alerta-de-latencia-ms` | type=number | `src/components/admin/voip/VoipMonitoringSettingsDialog.tsx` |
| `sip_password` | type=password | `src/components/admin/voip/VoipTrunkFormDrawer.tsx` |
| `max_channels` | max, type=number, max | `src/components/admin/voip/VoipTrunkFormDrawer.tsx` |
| `priority` | type=number | `src/components/admin/voip/VoipTrunkFormDrawer.tsx` |
| `webhook-secret-provider` | disabled=mode ===  | `src/components/admin/webhook-health/WebhookSecretsCard.tsx` |
| `followup-quando` | type=datetime-local | `src/components/ai/AICallAnalysis.tsx` |
| `passkey-email` | type=email | `src/components/auth/PasskeyLogin.tsx` |
| `reauth-password` | type=password | `src/components/auth/ReauthDialog.tsx` |
| `mfa-code` | max | `src/components/auth/ReauthDialog.tsx` |
| `reauth-password-only` | type=password | `src/components/auth/ReauthDialog.tsx` |
| `session-expired-email` | type=email | `src/components/auth/SessionExpiredDialog.tsx` |
| `session-expired-password` | type=password | `src/components/auth/SessionExpiredDialog.tsx` |
| `scheduled_date` | type=date | `src/components/callbacks/ScheduleCallbackDialog.tsx` |
| `compliancerulespanel-padrao` | pattern | `src/components/compliance/ComplianceRulesPanel.tsx` |
| `holidaysmanager-data` | type=date | `src/components/compliance/HolidaysManager.tsx` |
| `dashboardgoalssettings-meta-getmetricunit-formdata-` | type=number | `src/components/dashboard/DashboardGoalsSettings.tsx` |
| `dashboardgoalssettings-aviso` | type=number | `src/components/dashboard/DashboardGoalsSettings.tsx` |
| `dashboardgoalssettings-critico` | type=number | `src/components/dashboard/DashboardGoalsSettings.tsx` |
| `max_concurrent_calls` | max, type=number, min=1, max=10, max | `src/components/dialer/CreateCampaignDialog.tsx` |
| `call_timeout_seconds` | type=number, min=10, max=120 | `src/components/dialer/CreateCampaignDialog.tsx` |
| `retry_attempts` | type=number, min=0, max=5 | `src/components/dialer/CreateCampaignDialog.tsx` |
| `park-contact-name` | max | `src/components/park/ParkCallDialog.tsx` |
| `park-contact-phone` | max | `src/components/park/ParkCallDialog.tsx` |
| `park-notes` | max | `src/components/park/ParkCallDialog.tsx` |
| `orbit-name` | max, max | `src/components/park/ParkOrbitFormDialog.tsx` |
| `orbit-description` | max, max | `src/components/park/ParkOrbitFormDialog.tsx` |
| `orbit-slot-start` | type=number, min=PARK_LIMITS.minSlot, max=PARK_LIMITS.maxSlot | `src/components/park/ParkOrbitFormDialog.tsx` |
| `orbit-slot-end` | type=number, min=PARK_LIMITS.minSlot, max=PARK_LIMITS.maxSlot | `src/components/park/ParkOrbitFormDialog.tsx` |
| `orbit-timeout` | type=number, min=PARK_LIMITS.minTimeoutSeconds, max=PARK_LIMITS.maxTimeoutSeconds | `src/components/park/ParkOrbitFormDialog.tsx` |
| `orbit-target` | max, max | `src/components/park/ParkOrbitFormDialog.tsx` |
| `audio-file` | accept=audio/* | `src/components/queues/QueueAudioLibrary.tsx` |
| `audio-name` | max | `src/components/queues/QueueAudioLibrary.tsx` |
| `audio-description` | max | `src/components/queues/QueueAudioLibrary.tsx` |
| `queue-name` | max | `src/components/queues/QueueFormDialog.tsx` |
| `queue-description` | max | `src/components/queues/QueueFormDialog.tsx` |
| `queue-priority` | type=number, min=QUEUE_LIMITS.priority.min, max=QUEUE_LIMITS.priority.max | `src/components/queues/QueueFormDialog.tsx` |
| `queue-ring` | type=number, min=QUEUE_LIMITS.ringTimeout.min, max=QUEUE_LIMITS.ringTimeout.max | `src/components/queues/QueueFormDialog.tsx` |
| `queue-wrapup` | type=number, min=QUEUE_LIMITS.wrapUp.min, max=QUEUE_LIMITS.wrapUp.max | `src/components/queues/QueueFormDialog.tsx` |
| `queue-wait` | type=number, min=QUEUE_LIMITS.maxWait.min, max=QUEUE_LIMITS.maxWait.max, max | `src/components/queues/QueueFormDialog.tsx` |
| `queue-size` | type=number, min=QUEUE_LIMITS.maxSize.min, max=QUEUE_LIMITS.maxSize.max, max | `src/components/queues/QueueFormDialog.tsx` |
| `queue-announce-interval` | type=number, min=QUEUE_LIMITS.announceInterval.min, max=QUEUE_LIMITS.announceInterval.max | `src/components/queues/QueueFormDialog.tsx` |
| `skill-requirement-min` | min, type=number, min=MIN_PROFICIENCY_RANGE.min, max=MIN_PROFICIENCY_RANGE.max, min | `src/components/queues/QueueSkillRequirements.tsx` |
| `skill-requirement-weight` | type=number, step=0.1, min=WEIGHT_RANGE.min, max=WEIGHT_RANGE.max | `src/components/queues/QueueSkillRequirements.tsx` |
| `calls_target` | type=number, min=1, max=500 | `src/components/ranking/GoalsConfigDialog.tsx` |
| `satisfaction_target` | type=number, min=1, max=10, step=0.1 | `src/components/ranking/GoalsConfigDialog.tsx` |
| `performance_target` | type=number, min=1, max=10, step=0.1 | `src/components/ranking/GoalsConfigDialog.tsx` |
| `renewal-current` | type=number, min=0, step=0.01 | `src/components/renewals/RenewalDialog.tsx` |
| `renewal-proposed` | type=number, min=0, step=0.01 | `src/components/renewals/RenewalDialog.tsx` |
| `renewal-probability` | type=number, min=0, max=100 | `src/components/renewals/RenewalDialog.tsx` |
| `renewal-due` | type=date | `src/components/renewals/RenewalDialog.tsx` |
| `components-ringgroups-ringgroupcard-165` | type=number, min=0, max=300, disabled=!canManage | `src/components/ringgroups/RingGroupCard.tsx` |
| `ring-group-name` | max | `src/components/ringgroups/RingGroupFormDialog.tsx` |
| `ring-group-extension` | max | `src/components/ringgroups/RingGroupFormDialog.tsx` |
| `ring-group-description` | max | `src/components/ringgroups/RingGroupFormDialog.tsx` |
| `ring-group-timeout` | type=number, min=RING_GROUP_LIMITS.ringTimeout.min, max=RING_GROUP_LIMITS.ringTimeout.max | `src/components/ringgroups/RingGroupFormDialog.tsx` |
| `ring-group-step` | step, type=number, min=RING_GROUP_LIMITS.stepTimeout.min, max=RING_GROUP_LIMITS.stepTimeout.max, step, disabled=draft.strategy !==  | `src/components/ringgroups/RingGroupFormDialog.tsx` |
| `ring-group-target` | max | `src/components/ringgroups/RingGroupFormDialog.tsx` |
| `webhook-secret` | type=password | `src/components/security-alerts/WebhookConfigDialog.tsx` |
| `webhook-max-attempts` | max, type=number, min=WEBHOOK_MAX_ATTEMPTS_MIN, max=WEBHOOK_MAX_ATTEMPTS_MAX, step=1 | `src/components/security-alerts/WebhookConfigDialog.tsx` |
| `webhook-base-delay` | type=number, min=WEBHOOK_BASE_DELAY_MIN, max=WEBHOOK_BASE_DELAY_MAX, step=50 | `src/components/security-alerts/WebhookConfigDialog.tsx` |
| `webhook-max-delay` | max, type=number, min=WEBHOOK_MAX_DELAY_MIN, max=WEBHOOK_MAX_DELAY_MAX, step=100 | `src/components/security-alerts/WebhookConfigDialog.tsx` |
| `email` | type=email, disabled | `src/components/settings/ProfileSettings.tsx` |
| `role` | disabled | `src/components/settings/ProfileSettings.tsx` |
| `milestone-due` | type=date | `src/components/success/NewMilestoneDialog.tsx` |
| `plan-target` | type=date | `src/components/success/NewSuccessPlanDialog.tsx` |
| `cadences-dias` | type=number, step | `src/pages/Cadences.tsx` |
| `cadences-horas` | type=number, step | `src/pages/Cadences.tsx` |
| `cadences-assunto` | step | `src/pages/Cadences.tsx` |
| `cadences-conteudo` | step | `src/pages/Cadences.tsx` |
| `cadences-dias-2` | type=number, step | `src/pages/Cadences.tsx` |
| `cadences-horas-2` | type=number, step | `src/pages/Cadences.tsx` |
| `cadences-assunto-2` | step | `src/pages/Cadences.tsx` |
| `cadences-conteudo-2` | step | `src/pages/Cadences.tsx` |
| `pages-calllibrary-89` | type=date | `src/pages/CallLibrary.tsx` |
| `pages-calllibrary-96` | type=number, min=0, min | `src/pages/CallLibrary.tsx` |
| `deals-valor-r` | type=number | `src/pages/Deals.tsx` |
| `deals-probabilidade` | type=number, min=0, max=100 | `src/pages/Deals.tsx` |
| `email` | type=email | `src/pages/ForgotPassword.tsx` |
| `email` | type=email | `src/pages/Login.tsx` |
| `qrprovisioning-senha` | type=password | `src/pages/QRProvisioning.tsx` |
| `pages-slapolicies-203` | type=number | `src/pages/SLAPolicies.tsx` |
| `pages-slapolicies-211` | type=number | `src/pages/SLAPolicies.tsx` |
| `scheduling-data` | type=date | `src/pages/Scheduling.tsx` |
| `scheduling-intervalo-min` | min, type=number | `src/pages/Scheduling.tsx` |
| `scheduling-inicio-2` | type=date | `src/pages/Scheduling.tsx` |
| `scheduling-fim-2` | type=date | `src/pages/Scheduling.tsx` |
| `email` | type=email | `src/pages/roles/AddRoleDialog.tsx` |
| `confirm-login-code` | max | `src/pages/two-factor/ConfirmLoginCard.tsx` |
| `smscard-codigo` | max | `src/pages/two-factor/SmsCard.tsx` |
| `smscard-numero-de-telefone` | type=tel | `src/pages/two-factor/SmsCard.tsx` |

## G. Fórmulas e derivações (como valores são calculados)

### G.1 Colunas calculadas no banco

_nenhum item encontrado_

### G.2 Views (consultas derivadas)

| View | SELECT |
|---|---|
| `migration_status` | `select sm.version, sm.name, sm.applied_at, sm.applied_by, sm.execution_time_ms, sm.success, case when mr.id is not null then 'Rolled Back' else 'Applied' end as status from public.schema_migrations sm left join public.migration_rollbacks mr on sm.version = mr.version order by sm.version desc` |
| `slow_queries` | `SELECT query, calls, total_exec_time / 1000 AS total_seconds, mean_exec_time / 1000 AS avg_seconds, max_exec_time / 1000 AS max_seconds FROM pg_stat_statements WHERE mean_exec_time > 100 ORDER BY mean_exec_time DESC LIMIT 50` |
| `financial_impact_daily` | `WITH calls_daily AS ( SELECT date_trunc('day', started_at)::date AS day, COUNT(*) AS total_calls, COALESCE(SUM(duration_seconds), 0) AS total_seconds, COALESCE(SUM(duration_seconds * 15 / 60), 0) AS estimated_cost_cents FROM public.call_sessions WHERE started_at > now() - interval '90 days' GROUP BY …` |
| `index_usage` | `SELECT schemaname, relname AS tablename, indexrelname AS indexname, idx_scan AS index_scans, idx_tup_read AS tuples_read, idx_tup_fetch AS tuples_fetched, pg_size_pretty(pg_relation_size(indexrelid)) AS index_size FROM pg_stat_user_indexes ORDER BY idx_scan DESC` |
| `unused_indexes` | `SELECT schemaname, relname AS tablename, indexrelname AS indexname, idx_scan, pg_size_pretty(pg_relation_size(indexrelid)) AS index_size FROM pg_stat_user_indexes WHERE idx_scan = 0 AND indexrelname NOT LIKE 'pk_%' AND indexrelname NOT LIKE '%_pkey' ORDER BY pg_relation_size(indexrelid) DESC` |
| `voip_trunk_senha_pendente` | `select t.id, t.name, t.vault_secret_name, t.sip_password_encrypted is not null as tem_formato_antigo from public.voip_trunks t where t.sip_password_encrypted is not null and (t.vault_secret_name is null or not exists (select 1 from vault.secrets s where s.name = t.vault_secret_name))` |
| `evento_fila_saude` | `select d.nome as destino, d.ativo, count(*) filter (where e.status = 'pendente') as pendentes, count(*) filter (where e.status in ('erro', 'enviando') and e.ultimo_erro is not null) as com_erro, count(*) filter (where e.status = 'morto') as mortos, (select count(*) from public.evento_publicacao_falh …` |
| `gravacoes_lista` | `select * from public.gravacoes_lista_linhas()` |
| `agendador_historico_linhas` | `select h.jobid, e.runid, e.job_pid, h.database, h.username, h.command, h.status, h.return_message, e.start_time, e.end_time from public.agendador_historico h cross join lateral unnest(h.runids, h.pids, h.inicios, h.fins) as e(runid, job_pid, start_time, end_time)` |
| `vw_chaves_sem_dono` | `select tabela, entidade, coluna, dono, sem_chave, total, case when total = 0 then 0::numeric else round(100.0 * sem_chave / total, 2) end as pct_sem_chave from public.chaves_sem_dono()` |
| `evento_fila_motivos` | `select 'sem_destino'::text as motivo, null::text as destino, count(*)::bigint as quantidade, min(f.criado_em) as mais_antiga from public.evento_publicacao_falha f where f.motivo = 'sem_destino' and f.republicado_em is null group by 1 union all select 'entrega_morta', e.destino, count(*), min(e.proxi …` |
| `evento_inbox_sem_tratador` | `select i.tipo, i.origem, count(*)::bigint as quantidade, min(i.recebido_em) as mais_antigo, max(i.recebido_em) as mais_recente from public.evento_inbox i where i.processado_em is null and (i.motivo = 'sem_tratador' or exists (select 1 from public.evento_inbox_erros x where x.evento_id = i.evento_id …` |
| `evento_rota_saude` | `select d.nome as destino, d.ativo, case when not d.ativo then 'desligado' when t.status is null then 'sem_teste' when t.status = 'entregue' then 'ok' when t.status in ('pendente', 'enviando') and t.ultimo_erro is null then 'aguardando' else 'falhando' end as situacao, t.pedido_em as ultimo_teste_em, …` |
| `evento_rota_entrada` | `select i.origem, max(i.recebido_em) as ultimo_teste_recebido_em, count(*)::bigint as testes_recebidos from public.evento_inbox i where i.tipo = 'kit.rota.teste' group by i.origem` |
| `tarefa_inbox_sem_tratador` | `select i.tipo, i.origem, count(*)::bigint as quantidade, min(i.recebido_em) as mais_antigo, max(i.recebido_em) as mais_recente from public.tarefa_inbox i where i.processado_em is null and i.resultado->>'sem_tratador' = 'true' group by i.tipo, i.origem` |

### G.3 Funções de cálculo/decisão no código

- **apply(s: CrmFieldSuggestion)** — `src/components/calls/CrmSuggestionsCard.tsx`
  ```
  const value = editing[s.id] ?? s.suggested_value; accept({ id: s.id, contactId: contactId ?? null, field: s.field_name, value }); cancelEdit(s.id);
  ```
- **aplicarAudio(rotulo: string, acao: ()** — `src/components/dialer/DialerControlPanel.tsx`
  ```
  void, desfazer: () => void) => {
  ```
- **fetchRanking()** — `src/components/gamification/WeeklyRanking.tsx`
  ```
  try { const { data: stats, error: statsError } = await supabase .from("agent_weekly_stats") .select("*, agents(name)") .gte("week_start", format(inicioDaSemana(), "yyyy-MM-dd")) .order("points_earned", { ascending: false }); if (statsError) { // Ranking vazio por falha de consulta parece desempenho ("ninguém // produziu nada"), não cegueira (A-009, etapa 201). setError(statsError.message); return; } if (stats) { setRanking( stats.map((s) => ({ agent_id: s.agent_id, agent_name: s.agents?.name || …
  ```
- **scoreColor(score: number | null)** — `src/components/network/VoipHealthScoreCard.tsx`
  ```
  if (score === null) return 'text-muted-foreground'; if (score >= 80) return 'text-success-text'; if (score >= 60) return 'text-warning-text'; return 'text-destructive';
  ```
- **scoreBadgeClass(score: number | null)** — `src/components/network/VoipHealthScoreCard.tsx`
  ```
  if (score === null) return 'bg-muted/15 text-muted-foreground border-border/30'; if (score >= 80) return 'bg-success/15 text-success-text border-success/30'; if (score >= 60) return 'bg-warning/15 text-warning-text border-warning/30'; return 'bg-destructive/15 text-destructive border-destructive/30';
  ```
- **scoreLabel(score: number | null)** — `src/components/network/VoipHealthScoreCard.tsx`
  ```
  if (score === null) return 'SEM MEDIÇÃO'; if (score >= 80) return 'SAUDÁVEL'; if (score >= 60) return 'ATENÇÃO'; return 'CRÍTICO';
  ```
- **applyPreset(p: Preset)** — `src/components/network/WhatIfSimulatorDialog.tsx`
  ```
  const v = PRESETS[p]; setDMos(v.mos); setDJitter(v.jitter); setDPl(v.packetLoss);
  ```
- **invalidate()** — `src/components/notification-center/useNotificationCenter.ts`
  ```
  
  ```
- **motivoValido(motivo: string)** — `src/hooks/useArquivarLigacao.ts`
  ```
  const tamanho = motivo.trim().length; return tamanho >= 5 && tamanho <= 500;
  ```
- **invalidate()** — `src/hooks/useBlfBoard.ts`
  ```
  queryClient.invalidateQueries({ queryKey: ['blf-board'] });
  ```
- **generateRecommendations()** — `src/hooks/useCoaching.ts`
  ```
  if (!agentId) return; setIsGenerating(true); try { const { data, error } = await supabase.functions.invoke('generate-coaching', { body: { agentId } }); if (error) { throw error; } toast.success('🎯 Recomendações Geradas', { description: `${data.recommendations?.length || 0} novas recomendações de coaching foram criadas.` }); await fetchRecommendations(); } catch (error: unknown) { logger.error('Error generating recommendations:', error); toast.error('Não foi possível gerar as recomendações.', ... …
  ```
- **generateDeviceFingerprint(deviceInfo: DeviceInfo)** — `src/hooks/useDeviceDetection.ts`
  ```
  const components = [ deviceInfo.browser, deviceInfo.os, deviceInfo.device, navigator.language, screen.width + 'x' + screen.height, new Date().getTimezoneOffset().toString(), ]; return btoa(components.join('|'));
  ```
- **fetchRankings()** — `src/hooks/useGamification.ts`
  ```
  const weekStart = getWeekStart(); const { data: stats, error: statsError } = await supabase .from('agent_weekly_stats') .select('*') .eq('week_start', weekStart) .order('points_earned', { ascending: false }); if (statsError) { log.error('Error fetching rankings:', statsError); return false; } const { data: agents, error: agentsError } = await supabase .from('agents') .select('id, name, avatar_url'); if (agentsError) { log.error('Error fetching agents:', agentsError); return false; } const agents …
  ```
- **validateIP(ip: string, isCidr: boolean)** — `src/hooks/useIPWhitelist.ts`
  ```
  const regex = isCidr ? /^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/ : /^(\d{1,3}\.){3}\d{1,3}$/; return regex.test(ip);
  ```
- **generateBackupCodes()** — `src/hooks/useMFA.ts`
  ```
  const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const codes = new Set<string>(); while (codes.size < 10) { const bytes = crypto.getRandomValues(new Uint8Array(6)); const code = Array.from(bytes, b => ALPHABET[b % ALPHABET.length]).join(''); codes.add(code); } return [...codes];
  ```
- **podeOuvir(recording: Recording)** — `src/hooks/useRecordings.ts`
  ```
  recording.tem_audio && !!recording.gravacao_id;
  ```
- **applyRemote(next: RingtonePayload)** — `src/hooks/useRingtoneSettings.ts`
  ```
  if (!next) return; let changed = false; if (typeof next.ringtone_preset === 'string' && next.ringtone_preset.length > 0) { const resolved = getRingtonePreset(next.ringtone_preset).id; if (resolved !== localRef.current.presetId) changed = true; localRef.current.presetId = resolved; setPresetId(resolved); saveRingtoneSettings({ presetId: resolved }); } if (next.ringtone_volume !== null && next.ringtone_volume !== undefined) { const parsed = clampVolume(Number(next.ringtone_volume)); if (Math.abs(p …
  ```
- **calculateSecurityScore(ipEnabled: boolean, alerts: SecurityAlert[])** — `src/hooks/useSecurityDashboard.ts`
  ```
  const score = { total: 0, mfa: 0, sessions: 0, ipRestriction: 0, recentActivity: 0 }; if (mfaSettings?.mfa_enabled) score.mfa = 40; const activeSessions = sessions.length; score.sessions = activeSessions === 1 ? 20 : activeSessions <= 3 ? 15 : activeSessions <= 5 ? 10 : 5; if (ipEnabled) score.ipRestriction = 25; const unresolvedAlerts = alerts.filter(a => !a.is_resolved).length; score.recentActivity = unresolvedAlerts === 0 ? 15 : unresolvedAlerts <= 2 ? 10 : 5; score.total = score.mfa + score. …
  ```
- **validateTimeOffRequest(req: { agent_name: string; start_date: string; end_date: string })** — `src/hooks/useTimeOff.ts`
  ```
  if (!req.agent_name.trim()) return 'Informe o agente'; if (!req.start_date || !req.end_date) return 'Informe o período'; if (req.end_date < req.start_date) return 'A data final não pode ser anterior à inicial'; return null;
  ```
- **calculateMos(rttMs: number, jitterMs: number, lossPct: number)** — `src/hooks/useVoipQualityMonitor.ts`
  ```
  const effectiveLatency = rttMs / 2 + jitterMs * 2 + 10; let R = effectiveLatency < 160 ? 93.2 - effectiveLatency / 40 : 93.2 - (effectiveLatency - 120) / 10; R = R - lossPct * 2.5; if (R < 0) R = 0; if (R > 100) R = 100; const mos = 1 + 0.035 * R + R * (R - 60) * (100 - R) * 7e-6; return Math.max(1, Math.min(5, Number(mos.toFixed(2))));
  ```
- **validateProvider(value: string)** — `src/hooks/useWebhookSecrets.ts`
  ```
  const normalized = normalizeProvider(value); if (!normalized) return 'Informe o provedor'; if (!PROVIDER_PATTERN.test(normalized)) { return 'Use de 3 a 64 caracteres: letras minúsculas, números, ponto, hífen ou sublinhado'; } return null;
  ```
- **validateSecret(value: string)** — `src/hooks/useWebhookSecrets.ts`
  ```
  if (!value) return 'Informe ou gere um segredo'; if (value.trim().length < WEBHOOK_SECRET_MIN_LENGTH) { return `O segredo precisa de ao menos ${WEBHOOK_SECRET_MIN_LENGTH} caracteres`; } return null;
  ```
- **generateWebhookSecret(bytes = 32)** — `src/hooks/useWebhookSecrets.ts`
  ```
  const buffer = new Uint8Array(bytes); crypto.getRandomValues(buffer); return Array.from(buffer, (byte) => byte.toString(16).padStart(2, '0')).join('');
  ```
- **calculateAcceptanceRate(signals: Array<{ was_used: boolean }>)** — `src/lib/agent-assist-utils.ts`
  ```
  if (signals.length === 0) return 0; const used = signals.filter((s) => s.was_used).length; return Math.round((used / signals.length) * 10000) / 100;
  ```
- **validateOrbitDraft(draft: CallParkOrbitDraft, otherActiveOrbits: readonly Pick<CallParkOrbit, 'name' | 'slot_start' | 'slot_end'>[] = [],)** — `src/lib/call-park.ts`
  ```
  const errors: string[] = []; if (draft.name.length === 0) errors.push('Informe um nome para a órbita.'); if (draft.slot_end < draft.slot_start) { errors.push('A vaga final precisa ser maior ou igual à inicial.'); } if (slotCount(draft) > PARK_LIMITS.maxSlotsPerOrbit) { errors.push(`Uma órbita comporta no máximo ${PARK_LIMITS.maxSlotsPerOrbit} vagas.`); } if (ACTIONS_REQUIRING_TARGET.includes(draft.timeout_action) && !draft.timeout_target) { errors.push('Informe o destino para a ação de tempo esg …
  ```
- **validateQueueDraft(draft: CallQueueDraft, options: { selfId?: string | null } = {},)** — `src/lib/call-queue.ts`
  ```
  const errors: string[] = []; if (draft.name.length === 0) { errors.push('Informe um nome para a fila.'); } if (draft.overflow_action === 'transfer_queue') { if (!draft.overflow_queue_id) { errors.push('Escolha a fila de destino do transbordo.'); } else if (options.selfId && draft.overflow_queue_id === options.selfId) { errors.push('A fila de transbordo não pode ser ela mesma.'); } } if (draft.moh_url) { const isHttp = /^https?:\/\//i.test(draft.moh_url); if (!isHttp) { errors.push('O áudio de es …
  ```
- **computeHealth(args: HealthInputs)** — `src/lib/health-score.ts`
  ```
  let score = 0; const issues: string[] = []; if (args.hasTrunk) score += 30; else issues.push('Sem trunk VoIP atribuído'); if (args.hasTrunk && args.trunkOnline) score += 20; else if (args.hasTrunk) issues.push('Trunk degradado/offline'); if (args.hasDevices) score += 15; else issues.push('Sem dispositivos extras'); if (args.online) score += 10; else issues.push('Agente offline'); if (args.profileComplete) score += 15; else issues.push('Perfil incompleto'); if (args.hasRecentCalls) score += 10; e …
  ```
- **shouldLog(level: LogLevel)** — `src/lib/logger.ts`
  ```
  LOG_LEVELS[level] >= LOG_LEVELS[MIN_LEVEL];
  ```
- **generateRequestId()** — `src/lib/logger.ts`
  ```
  const array = new Uint8Array(6); crypto.getRandomValues(array); return Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('');
  ```
- **validateAudioFile(file: AudioFileLike | null | undefined)** — `src/lib/queue-audio.ts`
  ```
  const errors: string[] = []; if (!file || typeof file !== 'object') { return ['Selecione um arquivo de áudio.']; } const size = typeof file.size === 'number' && Number.isFinite(file.size) ? file.size : -1; if (size <= 0) { errors.push('O arquivo de áudio está vazio ou inválido.'); } else if (size > AUDIO_LIMITS.maxFileBytes) { errors.push('O arquivo excede o limite de 20 MB.'); } const mime = typeof file.type === 'string' ? file.type.toLowerCase() : ''; if (!(ALLOWED_AUDIO_MIME_TYPES as readonly …
  ```
- **validateAudioPromptDraft(draft: QueueAudioPromptDraft)** — `src/lib/queue-audio.ts`
  ```
  const errors: string[] = []; if (draft.name.length === 0) errors.push('Informe um nome para o áudio.'); if (draft.storage_path.length === 0) errors.push('Envie o arquivo de áudio.'); return errors;
  ```
- **validateRingGroupDraft(draft: RingGroupDraft, options: { existingExtensions?: readonly string[] } = {},)** — `src/lib/ring-group.ts`
  ```
  const errors: string[] = []; if (draft.name.length === 0) { errors.push('Informe um nome para o grupo.'); } if ( draft.no_answer_action === 'forward_extension' || draft.no_answer_action === 'forward_queue' ) { if (!draft.forward_target) { errors.push('Informe o destino do encaminhamento.'); } else if ( draft.no_answer_action === 'forward_extension' && draft.extension && draft.forward_target === draft.extension ) { errors.push('O grupo não pode encaminhar para o próprio ramal.'); } } if (draft.ex …
  ```
- **toValidDate(input: DateInput)** — `src/lib/safe-date.ts`
  ```
  if (input === null || input === undefined || input === "") return null; const d = input instanceof Date ? input : new Date(input); return Number.isNaN(d.getTime()) ? null : d;
  ```
- **canTransitionScorecard(from: unknown, to: unknown,)** — `src/lib/scorecardTransitions.ts`
  ```
  if (!ehStatusScorecardValido(to)) { return { ok: false, motivo: `Status invalido: ${String(to)}`, exigeSupervisor: false }; } if (!ehStatusScorecardValido(from)) { return { ok: false, motivo: `Status atual desconhecido: ${String(from)}`, exigeSupervisor: false }; } if (from === to) return { ok: true, exigeSupervisor: false }; if (!TRANSICOES[from].includes(to)) { return { ok: false, motivo: `Nao e possivel ir de "${from}" para "${to}"`, exigeSupervisor: false, }; } const exigeSupervisor = !(from …
  ```
- **validateUrl(raw: string, out: WebhookValidationResult)** — `src/lib/security-alerts-webhook-validation.ts`
  ```
  const trimmed = raw.trim(); out.normalizedUrl = trimmed; if (!trimmed) return; // vazio = remover; validado por quem chama Save/Test if (trimmed.length > WEBHOOK_URL_MAX_LENGTH) { out.errors.url = `URL muito longa (máx ${WEBHOOK_URL_MAX_LENGTH} caracteres).`; return; } if (/\s/.test(trimmed)) { out.errors.url = "URL não pode conter espaços."; return; } let parsed: URL; try { parsed = new URL(trimmed); } catch { out.errors.url = "URL inválida — use http(s)://host/caminho."; return; } if (parsed.p …
  ```
- **validateSecret(raw: string, out: WebhookValidationResult)** — `src/lib/security-alerts-webhook-validation.ts`
  ```
  const trimmed = raw.trim(); out.normalizedSecret = trimmed; if (!trimmed) return; // opcional if (trimmed.length > WEBHOOK_SECRET_MAX_LENGTH) { out.errors.secret = `Segredo muito longo (máx ${WEBHOOK_SECRET_MAX_LENGTH} caracteres).`; return; } if (/\s/.test(raw)) { out.errors.[REDACTED]; return; } if (trimmed.length < WEBHOOK_SECRET_MIN_LENGTH) { out.warnings.secret = `Segredo curto (${trimmed.length}) — recomendado ≥ ${WEBHOOK_SECRET_MIN_LENGTH} caracteres.`; }
  ```
- **validateInt(field: WebhookField, value: number, min: number, max: number, label: string, out: WebhookValidationResult,)** — `src/lib/security-alerts-webhook-validation.ts`
  ```
  if (!Number.isFinite(value) || Number.isNaN(value)) { out.errors[field] = `${label} deve ser um número.`; return; } if (!Number.isInteger(value)) { out.errors[field] = `${label} deve ser inteiro.`; return; } if (value < min || value > max) { out.errors[field] = `${label} deve estar entre ${min} e ${max}.`; }
  ```
- **validateWebhookConfig(draft: WebhookDraft)** — `src/lib/security-alerts-webhook-validation.ts`
  ```
  const out: WebhookValidationResult = { errors: {}, warnings: {}, normalizedUrl: "", normalizedSecret: "", }; validateUrl(draft.url, out); validateSecret(draft.secret, out); validateInt("maxAttempts", draft.maxAttempts, WEBHOOK_MAX_ATTEMPTS_MIN, WEBHOOK_MAX_ATTEMPTS_MAX, "Tentativas", out); validateInt("baseDelayMs", draft.baseDelayMs, WEBHOOK_BASE_DELAY_MIN, WEBHOOK_BASE_DELAY_MAX, "Backoff base", out); validateInt("maxDelayMs", draft.maxDelayMs, WEBHOOK_MAX_DELAY_MIN, WEBHOOK_MAX_DELAY_MAX, "Ba …
  ```
- **generateRequestId()** — `src/lib/security-alerts-webhook.ts`
  ```
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID(); return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  ```
- **computeTalkRatio(segments: TalkRatioSegment[], totalDurationOverride?: number,)** — `src/lib/talkRatio.ts`
  ```
  const totalDuration = totalDurationOverride ?? Math.max(0, ...segments.map((s) => s.end)); const speakers = new Map<string, 'agent' | 'customer'>(); let order = 0; for (const s of segments) { if (!speakers.has(s.speaker)) { speakers.set(s.speaker, order === 0 ? 'agent' : 'customer'); order++; } } let agentTime = 0; let customerTime = 0; let longestAgentMonologue = 0; let longestCustomerMonologue = 0; let interruptions = 0; let currentMono: { role: 'agent' | 'customer' | ''; dur: number } = { rol …
  ```
- **formatCurrency(value: number)** — `src/lib/utils.ts`
  ```
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', }).format(value);
  ```
- **shouldRunProactiveCheck()** — `src/lib/voipProactiveSnapshot.ts`
  ```
  if (!isProactiveEnabled()) return false; try { const raw = localStorage.getItem(SNAPSHOT_KEY); if (!raw) return true; const snap = JSON.parse(raw) as Partial<Snapshot> | null; if (typeof snap?.takenAt !== 'number' || !Number.isFinite(snap.takenAt)) return true; return Date.now() - snap.takenAt >= CHECK_INTERVAL_MS; } catch { return true; }
  ```
- **applyPreferredMic(constraints: MediaStreamConstraints, deviceId: string)** — `src/lib/audio/preferredDevices.ts`
  ```
  const audio = constraints.audio; const audioConstraints = typeof audio === 'object' && audio !== null ? { ...audio } : {}; return { ...constraints, audio: { ...audioConstraints, deviceId: { exact: deviceId } }, };
  ```
- **canTransition(from: string | null | undefined, to: string, motivo?: string | null,)** — `src/lib/conversations/transitions.ts`
  ```
  if (!ehStatusValido(to)) { return { ok: false, motivo: `Status invalido: ${to}` }; } if (from === to) return { ok: true }; if (!from) return { ok: true }; if (!ehStatusValido(from)) { return { ok: false, motivo: `Status atual desconhecido: ${from}` }; } if (!TRANSICOES[from].includes(to)) { return { ok: false, motivo: `Nao e possivel ir de "${from}" para "${to}"` }; } if (EXIGE_MOTIVO.includes(from) && !motivo?.trim()) { return { ok: false, motivo: 'Reabrir uma conversa encerrada exige um motivo …
  ```
- **calculatePredictivePace(input: PacingInputs)** — `src/lib/dialer/predictive-pace.ts`
  ```
  const { freeAgents, abandonRate, connectRate, minPace, maxPace, currentPace, targetAbandonRate, } = input; let suggested: number; let reason: PacingResult['reason']; if (freeAgents === 0) { suggested = minPace; reason = 'no_free_agents'; } else if (abandonRate * 100 > targetAbandonRate) { suggested = Math.max(minPace, currentPace - 1); reason = 'abandon_over_target'; } else if (abandonRate * 100 < targetAbandonRate / 2 && connectRate > 0.2) { suggested = Math.min( maxPace, Math.ceil(freeAgents / …
  ```
- **arredondar(valor: number | null)** — `src/lib/metrics/queue-por-hora.ts`
  ```
  (valor === null ? null : Math.round(valor));
  ```
- **generateBackupCodes(count = 10)** — `src/lib/mfa/index.ts`
  ```
  const codes: string[] = []; for (let i = 0; i < count; i++) { const array = new Uint8Array(4); crypto.getRandomValues(array); const code = Array.from(array, (b) => b.toString(16).padStart(2, "0")).join(""); codes.push(`${code.slice(0, 4)}-${code.slice(4)}`); } return codes;
  ```
- **validateNotification(params: Partial<SendNotificationParams>)** — `src/lib/notifications/index.ts`
  ```
  const errors: string[] = []; if (!params.userId) errors.push('userId é obrigatório'); if (!params.title || params.title.trim().length === 0) errors.push('title é obrigatório'); if (!params.message || params.message.trim().length === 0) errors.push('message é obrigatório'); if (params.title && params.title.length > 200) errors.push('title deve ter no máximo 200 caracteres'); if (params.message && params.message.length > 2000) errors.push('message deve ter no máximo 2000 caracteres'); const validC …
  ```
- **generateSecurePassword(length = 16)** — `src/lib/password/index.ts`
  ```
  const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*"; const array = new Uint8Array(length); crypto.getRandomValues(array); return Array.from(array, (b) => charset[b % charset.length]).join("");
  ```
- **podeEscutar(identidade: IdentidadeEscuta, gravacao: AtendenteGravacao,)** — `src/lib/recordings/escuta.ts`
  ```
  const escopo = escopoDeEscuta(identidade.role); if (escopo === 'todas') return true; if (escopo === 'nenhuma') return false; const nome = normalizar(identidade.fullName); const ehPropria = nome !== '' && normalizar(gravacao.agentName) === nome; if (escopo === 'proprias') return ehPropria; const departamento = normalizar(identidade.department); const mesmaEquipe = departamento !== '' && normalizar(gravacao.department) === departamento; return ehPropria || mesmaEquipe;
  ```
- **podeEscutarGravacao(identidade: IdentidadeEscuta, gravacao: Pick<Recording, 'atendente_nome'>,)** — `src/lib/recordings/escuta.ts`
  ```
  return podeEscutar(identidade, { agentName: gravacao.atendente_nome });
  ```
- **generateChallenge()** — `src/lib/webauthn/webauthn-utils.ts`
  ```
  const array = new Uint8Array(32); crypto.getRandomValues(array); return bufferToBase64Url(array);
  ```
- **formatCurrency(cents: number, currency = "BRL")** — `src/pages/Deals.tsx`
  ```
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }) .format(cents / 100);
  ```
- **generateProvisioningURL(config: SIPConfig)** — `src/pages/QRProvisioning.tsx`
  ```
  const params = new URLSearchParams({ dn: config.displayName, un: config.username, pw: config.password, d: config.domain, p: config.port, t: config.transport, ...(config.proxy && { px: config.proxy }), c: config.codec, ...(config.srtp && { srtp: '1' }), ...(config.stunServer && { stun: config.stunServer }), }); return `sip-provision://?${params.toString()}`;
  ```
- **Scorecards()** — `src/pages/Scorecards.tsx`
  ```
  usePageTitle("Avaliações de Chamada"); const { templates, criteria, error, updateStatus, createTemplate, generateAIScorecard } = useScorecards(); const [templateId, setTemplateId] = useState(""); const [callId, setCallId] = useState(""); const [generating, setGenerating] = useState(false); const [creating, setCreating] = useState(false); const [newName, setNewName] = useState(""); const [newDesc, setNewDesc] = useState(""); const [newCriteria, setNewCriteria] = useState([ { label: "Abertura e id …
  ```
- **generate()** — `src/pages/Scorecards.tsx`
  ```
  if (!callId || !templateId) return; setGenerating(true); try { await generateAIScorecard(templateId, callId); setCallId(""); await refetchScorecards(); } finally { setGenerating(false); }
  ```
- **computeUptime(samples: DailySample[])** — `src/pages/Status.tsx`
  ```
  let ok = 0; let total = 0; for (const s of samples) { ok += s.ok; total += s.total; } if (!total) return null; return Math.round((ok / total) * 10000) / 100;
  ```
- **paisDaBorda(headers: Headers)** — `supabase/functions/_shared/acesso-login.ts`
  ```
  const bruto = (headers.get("x-vercel-ip-country") || headers.get("cf-ipcountry") || "").toUpperCase(); return /^[A-Z]{2}$/.test(bruto) ? bruto : null;
  ```
- **paisPorProvedor(ip: string | null, chave: string | undefined)** — `supabase/functions/_shared/acesso-login.ts`
  ```
  pais: string; nome: string; regiao: string; cidade: string
  ```
- **computeShiftAdherence(shift: AdherenceShift, history: AdherenceStatusPoint[], now: Date,)** — `supabase/functions/_shared/adherence.ts`
  ```
  const { from, to, inProgress } = shiftWindow(shift, now); const totalShiftMinutes = minutesBetween(new Date(shift.start_time).getTime(), new Date(shift.end_time).getTime()); const windowMinutes = minutesBetween(from, to); const breakMinutes = Math.max(0, shift.break_minutes ?? 0); const breakShare = totalShiftMinutes > 0 ? breakMinutes * (windowMinutes / totalShiftMinutes) : 0; const scheduledMinutes = Math.max(0, Math.round(windowMinutes - breakShare)); const points = [...history] .filter((p) = …
  ```
- **validationErrorBody(error: z.ZodError, requestId?: string)** — `supabase/functions/_shared/contract.ts`
  ```
  return { code: VALIDATION_ERROR_CODE, message: VALIDATION_ERROR_MESSAGE, fields: fieldErrorsFromZod(error), ...(requestId ? { request_id: requestId } : {}), };
  ```
- **validationErrorResponse(error: z.ZodError, extraHeaders: Record<string, string> = {}, requestId?: string,)** — `supabase/functions/_shared/contract.ts`
  ```
  return jsonResponse(validationErrorBody(error, requestId), 422, extraHeaders);
  ```
- **invalidJsonResponse(extraHeaders: Record<string, string> = {}, requestId?: string,)** — `supabase/functions/_shared/contract.ts`
  ```
  return jsonResponse( { code: INVALID_JSON_CODE, message: INVALID_JSON_MESSAGE, ...(requestId ? { request_id: requestId } : {}), }, 400, extraHeaders, );
  ```
- **caminhoValido(caminho: unknown)** — `supabase/functions/_shared/gravacao.ts`
  ```
  
  ```
- **computeBackoff(attempt: number, baseDelayMs: number, maxDelayMs: number, jitter: boolean, rng: ()** — `supabase/functions/_shared/resilience.ts`
  ```
  number = Math.random,
  ```
- **defaultShouldRetry(err: unknown)** — `supabase/functions/_shared/resilience.ts`
  ```
  // Retry on network-ish errors and 5xx / 429; skip 4xx (except 429) const msg = String((err as Error)?.message ?? err ?? "").toLowerCase(); if (err instanceof CircuitOpenError) return false; // Best-effort HTTP status extraction const status = (err as { status?: number })?.status; if (typeof status === "number") { if (status === 429) return true; if (status >= 500 && status < 600) return true; if (status >= 400 && status < 500) return false; } return /timeout|network|fetch|econn|socket|aborted/. …
  ```
- **applyActions(actions: unknown, decision: RoutingDecision)** — `supabase/functions/_shared/routing-rules.ts`
  ```
  for (const raw of asArray(actions)) { if (!raw || typeof raw !== 'object') continue; const action = raw as { action?: unknown; value?: unknown }; const value = typeof action.value === 'string' ? action.value.trim() : action.value; switch (text(action.action)) { case 'assign': { const agent = typeof value === 'string' ? value : ''; if (agent) decision.agentName = agent; break; } case 'set_priority': { const priority = text(value) as ConversationPriority; if (PRIORITIES.includes(priority)) decisio …
  ```
- **computeScore(criteria: ScorecardCriterion[], responses: ScorecardResponse[],)** — `supabase/functions/_shared/scorecard.ts`
  ```
  const byId = new Map(criteria.map((c) => [c.id, c])); let total = 0; let max = 0; const validos: ScorecardResponse[] = []; for (const r of responses) { const crit = byId.get(r.criterion_id); if (!crit) continue; const peso = Number(crit.weight) || 0; const teto = Number(crit.max_score) || 0; // safe-numeric-ok: valor ja validado por schema Zod ou vindo de linha do DB tipada const clamped = Math.max(0, Math.min(teto, Number(r.score) || 0)); total += clamped * peso; max += teto * peso; validos.pus …
  ```
- **logValidationError(req: Request, endpoint: string, fields: ValidationError[], userId?: string)** — `supabase/functions/_shared/validator.ts`
  ```
  try { const supabaseUrl = Deno.env.get('SUPABASE_URL')!; const supabaseServiceKey = chaveServico(); const supabase = createClient(supabaseUrl, supabaseServiceKey); const forwarded = req.headers.get('x-forwarded-for'); const ip = forwarded ? forwarded.split(',')[0].trim() : '0.0.0.0'; await supabase.from('audit_logs').insert({ action: 'VALIDATION_ERROR', resource_type: 'api_endpoint', resource_id: endpoint, user_id: userId, ip_address: ip, details: { fields, url: req.url, method: req.method, user …
  ```
- **iguaisEmTempoConstante(a: string, b: string)** — `supabase/functions/_shared/promo-tarefas/assinatura.ts`
  ```
  if (a.length !== b.length) return false; let diferenca = 0; for (let i = 0; i < a.length; i++) diferenca |= a.charCodeAt(i) ^ b.charCodeAt(i); return diferenca === 0;
  ```
- **validarContrato(tipo: string, versao: number, payload: unknown)** — `supabase/functions/_shared/promo-tarefas/contrato.ts`
  ```
  const esquema = ESQUEMAS[chaveDoContrato(tipo, versao)] as Esquema | undefined; if (!esquema) throw new Error(`contrato_nao_registrado: ${tipo} v${versao}`); const c: Coletor = { erros: [], falhas: [] }; conferir(esquema, payload, 'payload', c); return { ok: c.erros.length === 0, erros: c.erros, falhas: c.falhas };
  ```
- **valorNoCaminho(entrada: unknown, caminho: ReadonlyArray<string | number>)** — `supabase/functions/_shared/promo-tarefas/validacao.ts`
  ```
  let atual = entrada; for (const passo of caminho) { if (atual === null || typeof atual !== 'object') return undefined; atual = (atual as Record<string | number, unknown>)[passo]; } return atual;
  ```
- **computeWeaknesses(stat: AgentStat)** — `supabase/functions/generate-coaching-track/track-engine.ts`
  ```
  const avgPerf = stat.perfSum / stat.count; const avgSat = stat.satSum / stat.count; const weaknesses: Weakness[] = []; if (avgPerf < SCORE_THRESHOLD) weaknesses.push({ key: "performance", label: "desempenho geral", avg: avgPerf }); if (avgSat < SCORE_THRESHOLD) weaknesses.push({ key: "satisfacao", label: "satisfação do cliente", avg: avgSat }); return weaknesses;
  ```
- **round(n: number)** — `supabase/functions/health-check/slo-budget.ts`
  ```
  return Math.round(n * 10000) / 10000;
  ```
- **computeWeightedTotal(responses: Array<{ criterion_id: string; score: number }>, criteria: Array<{ id: string; max_score: number; weight: numb)** — `supabase/functions/score-call/index.ts`
  ```
  total: number; max: number
  ```
- **zScore(observed: number, mu: number, sigma: number)** — `supabase/functions/voip-anomaly-detector/index.ts`
  ```
  if (sigma === 0) return 0; return (observed - mu) / sigma;
  ```
- **computeHealthScore(b: HealthBreakdown)** — `supabase/functions/voip-executive-summary/index.ts`
  ```
  const dims: Array<[number | null, number]> = [ [b.sla_score, 0.4], [b.mos_score, 0.3], [b.alerts_score, 0.2], [b.capacity_score, 0.1], ]; const measured = dims.filter(([v]) => v !== null) as Array<[number, number]>; if (measured.length < 2) return null; const weightSum = measured.reduce((s, [, w]) => s + w, 0); const score = measured.reduce((s, [v, w]) => s + v * w, 0) / weightSum; return Math.round(Math.max(0, Math.min(100, score)));
  ```
- **computePeakConcurrent(sessions: SessionRow[])** — `supabase/functions/voip-executive-summary/index.ts`
  ```
  if (!sessions.length) return 0; const events: Array<{ t: number; delta: number }> = []; for (const s of sessions) { const start = new Date(s.started_at).getTime(); const end = s.ended_at ? new Date(s.ended_at).getTime() : Date.now(); if (Number.isNaN(start) || Number.isNaN(end) || end <= start) continue; events.push({ t: start, delta: 1 }); events.push({ t: end, delta: -1 }); } events.sort((a, b) => a.t - b.t || a.delta - b.delta); let cur = 0, peak = 0; for (const e of events) { cur += e.delta; …
  ```
- **calcEffectiveness(actions: ActionRow[], quality: QualityRow[],)** — `supabase/functions/voip-recommendation-insights/index.ts`
  ```
  pct: number | null; sample: number
  ```
- **computeRecurring(items: ActionRow[])** — `supabase/functions/voip-recommendation-insights/index.ts`
  ```
  category: string; count: number
  ```
- **computeProblematic(items: ActionRow[])** — `supabase/functions/voip-recommendation-insights/index.ts`
  ```
  category: string; unresolved: number; severity: string
  ```
- **computeTotals(items: ActionRow[])** — `supabase/functions/voip-recommendation-insights/index.ts`
  ```
  return { applied: items.filter(i => i.outcome === 'applied').length, autoApplied: items.filter(i => i.outcome === 'auto_applied').length, suggested: items.filter(i => i.outcome === 'suggested').length, snoozed: items.filter(i => i.outcome === 'snoozed').length, dismissed: items.filter(i => i.outcome === 'dismissed').length, };
  ```
- **computePeak(sessions: SessionRow[])** — `supabase/functions/voip-recommendations/index.ts`
  ```
  const events: Array<{ t: number; d: number }> = []; for (const s of sessions) { const start = new Date(s.started_at).getTime(); const end = s.ended_at ? new Date(s.ended_at).getTime() : Date.now(); if (Number.isNaN(start) || Number.isNaN(end) || end <= start) continue; events.push({ t: start, d: 1 }); events.push({ t: end, d: -1 }); } events.sort((a, b) => a.t - b.t || a.d - b.d); let cur = 0, peak = 0; for (const e of events) { cur += e.d; if (cur > peak) peak = cur; } return peak;
  ```

### G.4 Percentuais e multiplicadores no código

| Trecho | Arquivo |
|---|---|
| `const gap = Math.min(1, barW * 0.2);` | `src/components/admin/EndpointSparkline.tsx` |
| `gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + i * 0.15 + 0.2);` | `src/components/agent/BargeInNotification.tsx` |
| `gainNode.gain.setValueAtTime(0.2, audioContext.currentTime + i * 0.15);` | `src/components/agent/BargeInNotification.tsx` |
| `oscillator.start(audioContext.currentTime + i * 0.15);` | `src/components/agent/BargeInNotification.tsx` |
| `oscillator.stop(audioContext.currentTime + i * 0.15 + 0.2);` | `src/components/agent/BargeInNotification.tsx` |
| `setOverallSentiment((prev) => Math.round(prev * 0.7 + sentimentValue * 0.3));` | `src/components/ai/live-call/useLiveInsights.ts` |
| `: <>Ideal: agente fala entre 40% e 60%. {data.benchmark.status !== 'optimal' && 'Ajuste para escutar mais o cliente ou conduzir melhor a conversa.'}</>}` | `src/components/conversation-intelligence/TalkRatioChart.tsx` |
| `// Sem transcrições o talk ratio fica 0%: registro o motivo para o` | `src/components/executive/ConversationIntelligenceCard.tsx` |
| `delay: Math.random() * 0.5,` | `src/components/gamification/AchievementCelebration.tsx` |
| `// `current_calls: 0` fixo, entao toda meta aparecia sempre em 0%.` | `src/components/gamification/AgentGoalsProgress.tsx` |
| `value: +(baseline + (Math.sin(i * 1.3 + a.bucket_hour) * a.std * 0.4)).toFixed(2),` | `src/components/network/AnomalyDetectionCard.tsx` |
| `: `hsl(var(--primary) / ${0.2 + intensity * 0.8})`,` | `src/components/network/RecommendationInsightsCard.tsx` |
| `<strong>Fórmula:</strong> 40% SLA + 30% MOS + 20% Alertas + 10% Capacidade.` | `src/components/network/VoipHealthScoreCard.tsx` |
| `transition={{ duration: 0.7 + (bar % 5) * 0.1, repeat: Infinity, ease: 'easeInOut' }}` | `src/components/voice/VoiceAssistantOrb.tsx` |
| `transition={{ duration: 3 + ring, repeat: Infinity, ease: 'easeInOut', delay: ring * 0.3 }}` | `src/components/voice/VoiceAssistantOrb.tsx` |
| `const lineAlpha = (1 - dist / CONNECTION_DIST) * Math.min(alphas[i], alphas[j]) * 0.6;` | `src/components/voice/overlay/FloatingParticles.tsx` |
| `const speed = (Math.random() * 0.5 + 0.5) * cfg.speed;` | `src/components/voice/overlay/FloatingParticles.tsx` |
| `ctx.arc(p.x, p.y, p.size * 0.6, 0, Math.PI * 2);` | `src/components/voice/overlay/FloatingParticles.tsx` |
| `p.vx += (Math.random() - 0.5) * 0.02;` | `src/components/voice/overlay/FloatingParticles.tsx` |
| `p.vy += (Math.random() - 0.5) * 0.02;` | `src/components/voice/overlay/FloatingParticles.tsx` |
| `? 0.55 + barOffsets[i] * 0.5` | `src/components/voice/overlay/VoiceVisualEffects.tsx` |
| `const waveOffset = Math.sin(angle * (3 + w) + w * 1.5) * amplitude * (1 + w * 0.25);` | `src/components/voice/overlay/VoiceVisualEffects.tsx` |
| `delay: isSpeaking ? i * 0.08 : i * 0.05,` | `src/components/voice/overlay/VoiceVisualEffects.tsx` |
| `dist: radius * 0.4 + rand() * radius * 0.65,` | `src/components/voice/overlay/VoiceVisualEffects.tsx` |
| `return Array.from({ length: barCount }).map(() => rand() * 0.25);` | `src/components/voice/overlay/VoiceVisualEffects.tsx` |
| `transition={{ duration: 1.2 + (i % 4) * 0.3, repeat: Infinity, delay: i * 0.12, ease: 'easeInOut' }}` | `src/components/voice/overlay/VoiceVisualEffects.tsx` |
| `transition={{ duration: 2.5 + w * 0.6, repeat: Infinity, ease: 'easeInOut' }}` | `src/components/voice/overlay/VoiceVisualEffects.tsx` |
| `const score = (avgSatisfaction * 4) + (avgPerformance * 4) + (completionRate * 0.2);` | `src/hooks/useAgentRanking.ts` |
| `case 'urgent': playBeep(currentTime, frequency); playBeep(currentTime + beepDuration + gapDuration, frequency * 0.75); playBeep(currentTime + 2 * (beepDuration …` | `src/hooks/useCriticalAlertNotifications.ts` |
| `// imprime 0s, 0 chamadas e 0% de hold como se fosse medicao (auditoria 933, achado 22).` | `src/hooks/useHoldMetrics.ts` |
| `// Sem nenhuma conversa vencida no periodo nao ha o que medir: 100% seria` | `src/hooks/useSLA.ts` |
| `score = 0.3 + pattern.answer_rate * 0.4;` | `src/lib/outbound-scoring.ts` |
| `targetAbandonRate: number; // percentual, ex: 3 = 3%` | `src/lib/dialer/predictive-pace.ts` |
| `{/* Falha de leitura corta os numeros: 0s e 0% de hold sao medicao, nao ausencia` | `src/pages/HoldMetrics.tsx` |
| `Webhooks, REST e edge functions abertas. Fale com a equipe — 80% das integrações` | `src/pages/Marketplace.tsx` |
| `Meta Anatel: abandono &lt; 3%.` | `src/pages/PredictiveDialer.tsx` |
| `SLA contratual: 99,9% mensal. Métricas alimentadas diretamente pelos health checks internos —` | `src/pages/Status.tsx` |
| `// 100% para todo agente, todo dia. A tabela passou a existir com gatilho em` | `supabase/functions/_shared/adherence.ts` |
| `// a mesma chamada dava 53,33%. Agora as duas usam so os pontuados.` | `supabase/functions/_shared/scorecard_test.ts` |
| `* 0.23.0: nada neste sistema usa o tipo (regra ativa, robô ou espelho). O evento fica` | `supabase/functions/_shared/promo-tarefas/banco.ts` |
| `/** 0.23.0: regra `para_cada` cuja lista não veio no evento (ex.: pedido.formalizado v1, sem itens). */` | `supabase/functions/_shared/promo-tarefas/banco.ts` |
| `// e a funcao devolvia 100% para todos).` | `supabase/functions/compute-adherence/index.ts` |
| `// nulo; inventar 100% (o comportamento antigo) escondia a falta de dado.` | `supabase/functions/compute-adherence/index.ts` |
| `recencyScore * 0.2 + sentimentScore * 0.25 + momentScore * 0.25 +` | `supabase/functions/compute-deal-health/handler.ts` |
| `satScore * 0.15 + probabilityScore * 0.15` | `supabase/functions/compute-deal-health/handler.ts` |
| `const TARGET_SL = 0.8; // 80% atendidas em 30s` | `supabase/functions/forecast-call-volume/index.ts` |
| `const composite = (prob * 0.7) + (health * 0.3);` | `supabase/functions/forecast-deals/index.ts` |
| `// Alvo de 100%: qualquer falha esgota o budget.` | `supabase/functions/health-check/slo-budget.ts` |
| `score = 0.3 + pattern.answer_rate * 0.4;` | `supabase/functions/score-call-attempt/index.ts` |
| `// 0% alertas = 100, 10%+ = 0` | `supabase/functions/voip-executive-summary/index.ts` |
| `// linear entre 60% e 100% do cap` | `supabase/functions/voip-executive-summary/index.ts` |
| `const ratio = (peakConcurrent - capacityCap * 0.6) / (capacityCap * 0.4);` | `supabase/functions/voip-executive-summary/index.ts` |
| `if (peakConcurrent <= capacityCap * 0.6) return 100;` | `supabase/functions/voip-executive-summary/index.ts` |
| `mos_avg: 4.2 + (Math.random() * 0.5),` | `supabase/functions/voip-load-test/index.ts` |
| `const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));` | `supabase/functions/voip-quality-heatmap/index.ts` |
| `} else if (ctx.peakConcurrent >= cap * 0.8) {` | `supabase/functions/voip-recommendations/index.ts` |

## H. Parâmetros de negócio (constantes, prazos, limites)

### H.1 Constantes

| Constante | Valor | Arquivo |
|---|---|---|
| `PORTA_FICTICIA` | `54399` | `playwright.config.ts` |
| `SEM_VINCULO` | `'sem-vinculo'` | `src/components/admin/extensions/SeletorColaborador.tsx` |
| `NENHUM` | `'nenhum'` | `src/components/admin/extensions/VinculosPessoas.tsx` |
| `AVISAR_ANTES_MIN` | `30` | `src/components/callbacks/CallbackNotificationBadge.tsx` |
| `NA_LISTA` | `10` | `src/components/callbacks/CallbackNotificationBadge.tsx` |
| `IDIOMA_VAZIO` | `'__nenhum__'` | `src/components/calls/MeetingSummaryCard.tsx` |
| `POLL_MS` | `6000` | `src/components/chat-widget/ChatConversation.tsx` |
| `LIMITE_DE_ALERTAS` | `100` | `src/components/contacts/CustomerJourneyTimeline.tsx` |
| `COR_NEUTRA` | `'bg-primary/10 text-primary-text'` | `src/components/contacts/CustomerJourneyTimeline.tsx` |
| `COR_RUIM` | `'bg-destructive/10 text-destructive'` | `src/components/contacts/CustomerJourneyTimeline.tsx` |
| `PREVIEW_TEXT` | `'Assistente de voz pronto para discar.'` | `src/components/dialer/phone/VoicePreferencesPanel.tsx` |
| `SEVEN_DAYS_MS` | `7` | `src/components/executive/AgentAssistDashboardCard.tsx` |
| `DATE_MASK` | `"dd/MM/yyyy '` | `src/components/knowledge/ArticleHistoryCard.tsx` |
| `TENTATIVAS_MAXIMAS` | `2` | `src/components/navigation/RouteSuspenseFallback.tsx` |
| `SNOOZE_HOURS` | `24` | `src/components/network/VoipRecommendationsPanel.tsx` |
| `AUTO_APPLY_DELAY_MS` | `3000` | `src/components/network/VoipRecommendationsPanel.tsx` |
| `MAX_HISTORY` | `5` | `src/components/network/VoipVoiceQAPanel.tsx` |
| `NONE` | `'__none__'` | `src/components/queues/QueueAudioSlotSelect.tsx` |
| `NO_OVERFLOW` | `'__none__'` | `src/components/queues/QueueFormDialog.tsx` |
| `NO_SKILL` | `'__none__'` | `src/components/queues/QueueSkillRequirements.tsx` |
| `POR_PEDIDO` | `200` | `src/components/recordings/TextoAntigo.tsx` |
| `UM_MINUTO` | `60` | `src/components/supervisor/QueueTrendChart.tsx` |
| `CHAVE_DOS_PERFIS` | `'supervisor-sound-profiles'` | `src/components/supervisor/SoundProfileManager.tsx` |
| `SIDEBAR_COOKIE_MAX_AGE` | `60` | `src/components/ui/sidebar.tsx` |
| `SIDEBAR_WIDTH` | `"16rem"` | `src/components/ui/sidebar.tsx` |
| `SIDEBAR_WIDTH_MOBILE` | `"18rem"` | `src/components/ui/sidebar.tsx` |
| `CONNECTION_DIST` | `120` | `src/components/voice/overlay/FloatingParticles.tsx` |
| `SIZE` | `220` | `src/components/voice/overlay/VoiceOrb.tsx` |
| `REAUTH_TIMEOUT_MS` | `5` | `src/contexts/ReauthContext.tsx` |
| `MOBILE_BREAKPOINT` | `768` | `src/hooks/use-mobile.tsx` |
| `TOAST_LIMIT` | `1` | `src/hooks/use-toast.ts` |
| `TOAST_REMOVE_DELAY` | `1000000` | `src/hooks/use-toast.ts` |
| `HISTORY_LIMIT` | `20` | `src/hooks/useAccountJourney.ts` |
| `ACCOUNTS_PAGE_SIZE` | `50` | `src/hooks/useAccounts.ts` |
| `ACCOUNTS_MAX_AUTO` | `2000` | `src/hooks/useAccounts.ts` |
| `ACTIVE_ROWS_LIMIT` | `200` | `src/hooks/useActiveCallsRealtime.ts` |
| `ALL_SOURCES` | `"__all__"` | `src/hooks/useAlertPresets.ts` |
| `WINDOW_HOURS` | `24` | `src/hooks/useAnomalyRemediationHistory.ts` |
| `BUCKET` | `'avatars'` | `src/hooks/useAvatar.ts` |
| `MAX_BYTES` | `2` | `src/hooks/useAvatar.ts` |
| `TETO_DE_LINHAS` | `500` | `src/hooks/useBlockedAccessLogs.ts` |
| `CADENCES_PAGE_SIZE` | `50` | `src/hooks/useCadences.ts` |
| `ENROLLMENTS_PAGE_SIZE` | `200` | `src/hooks/useCadences.ts` |
| `RUNS_PAGE_SIZE` | `300` | `src/hooks/useCadences.ts` |
| `PAGE_SIZE` | `50` | `src/hooks/useCallHistory.ts` |
| `RECORDINGS_LIMIT` | `200` | `src/hooks/useCallRecording.ts` |
| `CLIENT_ERRORS_PAGE_SIZE` | `25` | `src/hooks/useClientErrors.ts` |
| `CHANNEL_CONTACT_ALERTS_CHANGES` | `'contact-alerts-changes'` | `src/hooks/useContactAlerts.ts` |
| `INSIGHTS_WINDOW_DAYS` | `30` | `src/hooks/useContactInsights.ts` |
| `CONTACTS_PAGE_SIZE` | `50` | `src/hooks/useContacts.ts` |
| `CONTACTS_MAX_AUTO` | `2000` | `src/hooks/useContacts.ts` |
| `TAMANHO_PAGINA` | `1000` | `src/hooks/useContatosCrm.ts` |
| `TETO` | `20000` | `src/hooks/useContatosCrm.ts` |
| `MOTIVO_SEM_ENVIO` | `'inbox_sem_provedor_de_envio'` | `src/hooks/useConversations.ts` |
| `DEALS_PAGE_SIZE` | `50` | `src/hooks/useDeals.ts` |
| `NOME_MAX` | `120` | `src/hooks/useDeepLinkTelefone.ts` |
| `REF_MAX` | `120` | `src/hooks/useDeepLinkTelefone.ts` |
| `MAX_FAVORITES` | `12` | `src/hooks/useDialerFavorites.ts` |
| `KB_ARTICLE_HISTORY_LIMIT` | `20` | `src/hooks/useKbArticleHistory.ts` |
| `ANALYSIS_THROTTLE_MS` | `5000` | `src/hooks/useLiveAssist.ts` |
| `MIN_NEW_WORDS` | `30` | `src/hooks/useLiveAssist.ts` |
| `ALPHABET` | `'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'` | `src/hooks/useMFA.ts` |
| `MAX_SIMULTANEOUS_CALLS` | `3` | `src/hooks/useMultiChannelCall.ts` |
| `PING_INTERVAL_MS` | `10000` | `src/hooks/useNetworkMonitor.ts` |
| `PING_TIMEOUT_MS` | `5000` | `src/hooks/useNetworkMonitor.ts` |
| `LATENCY_OK` | `150` | `src/hooks/useNetworkMonitor.ts` |
| `LATENCY_UNSTABLE` | `400` | `src/hooks/useNetworkMonitor.ts` |
| `RECENT_CONFLICTS_LIMIT` | `50` | `src/hooks/useOptimisticLockConflicts.ts` |
| `CHANNEL_DIALER_CHANGES` | `'dialer-changes'` | `src/hooks/usePredictiveDialer.ts` |
| `COLUNAS_TRONCO` | `'id, trunk_id, duration_seconds, was_failover, created_at'` | `src/hooks/useQualityMetrics.ts` |
| `BUCKET` | `'queue-audio'` | `src/hooks/useQueueAudioPrompts.ts` |
| `SAFETY_POLL_MS` | `60` | `src/hooks/useQueueMetrics.ts` |
| `REALTIME_DEBOUNCE_MS` | `1` | `src/hooks/useQueueMetrics.ts` |
| `GOAL_NOTIFY_COOLDOWN_MS` | `15` | `src/hooks/useQueueMetrics.ts` |
| `PAGE_SIZE` | `50` | `src/hooks/useRecordings.ts` |
| `RECONFERIR_PREPARO_MS` | `60` | `src/hooks/useRecordings.ts` |
| `REDACTION_LOG_LIMIT` | `50` | `src/hooks/useRedactionLog.ts` |
| `SLA_COMPLIANCE_BREACHES_LIMIT` | `50` | `src/hooks/useSLA.ts` |
| `SLA_VIOLATION_STATS_SAMPLE` | `2000` | `src/hooks/useSLA.ts` |
| `SLA_LIVE_OVERDUE_LIMIT` | `20` | `src/hooks/useSLA.ts` |
| `SLA_VIOLATIONS_PAGE_SIZE` | `20` | `src/hooks/useSLA.ts` |
| `CHANNEL_SCHEDULED_CALLBACKS_CHANGES` | `'scheduled-callbacks-changes'` | `src/hooks/useScheduledCallbacks.ts` |
| `ALL_SOURCES` | `"__all__"` | `src/hooks/useSecurityAlertNotifications.ts` |
| `PAGE_SIZE` | `50` | `src/hooks/useSecurityAlertNotifications.ts` |
| `SESSION_DURATION_HOURS` | `24` | `src/hooks/useSessionManager.ts` |
| `REFRESH_THRESHOLD_MINUTES` | `30` | `src/hooks/useSessionManager.ts` |
| `POR_PEDIDO` | `100` | `src/hooks/useSituacaoDaTranscricao.ts` |
| `SURVEY_COLUMNS` | `'id, name, survey_type, description, questions, is_active'` | `src/hooks/useSurveys.ts` |
| `PEDE_CONFIRMACAO` | `'VG001'` | `src/hooks/useVinculosPessoas.ts` |
| `COLLECT_INTERVAL_MS` | `2000` | `src/hooks/useVoipQualityMonitor.ts` |
| `WEBHOOK_METRICS_PAGE_SIZE` | `1000` | `src/hooks/useWebhookHealthData.ts` |
| `WEBHOOK_METRICS_MAX_ROWS` | `20000` | `src/hooks/useWebhookHealthData.ts` |
| `AGENT_STATUS_PADRAO` | `'offline'` | `src/lib/agentStatus.ts` |
| `MAX_DEVICE_LABEL_LENGTH` | `60` | `src/lib/device-identity.ts` |
| `FALLBACK_DEVICE_LABEL` | `'Dispositivo desconhecido'` | `src/lib/device-identity.ts` |
| `MAX_TAG_LENGTH` | `24` | `src/lib/dialer-favorite-tags.ts` |
| `UNTAGGED_LABEL` | `'Sem etiqueta'` | `src/lib/dialer-favorite-tags.ts` |
| `ALL_TAGS_FILTER` | `'__all__'` | `src/lib/dialer-favorite-tags.ts` |
| `UNTAGGED_FILTER` | `'__untagged__'` | `src/lib/dialer-favorite-tags.ts` |
| `ANONYMOUS_SCOPE` | `'anon'` | `src/lib/dialer-filter-storage.ts` |
| `MAX_BUFFER` | `20` | `src/lib/error-tracking.ts` |
| `CLIENT_ERROR_MESSAGE_MAX` | `1000` | `src/lib/errorReporter.ts` |
| `CLIENT_ERROR_STACK_MAX` | `4000` | `src/lib/errorReporter.ts` |
| `CLIENT_ERROR_USER_AGENT_MAX` | `500` | `src/lib/errorReporter.ts` |
| `CLIENT_ERROR_CORRELATION_MAX` | `100` | `src/lib/errorReporter.ts` |
| `DEDUPE_WINDOW_MS` | `60` | `src/lib/errorReporter.ts` |
| `RATE_WINDOW_MS` | `60` | `src/lib/errorReporter.ts` |
| `RATE_MAX_PER_WINDOW` | `10` | `src/lib/errorReporter.ts` |
| `TAMANHO_PAGINA` | `1000` | `src/lib/exportacao-paginada.ts` |
| `MASK_VISIBLE_DIGITS` | `4` | `src/lib/favorite-sync-labels.ts` |
| `RING_ON_MS` | `1000` | `src/lib/incoming-call-alert.ts` |
| `RING_CYCLE_MS` | `5000` | `src/lib/incoming-call-alert.ts` |
| `MAX_ITEMS` | `20` | `src/lib/pendingCallWrites.ts` |
| `MIN_VOLUME` | `0` | `src/lib/ringtone-presets.ts` |
| `MAX_VOLUME` | `1` | `src/lib/ringtone-presets.ts` |
| `DEFAULT_VOLUME` | `0.12` | `src/lib/ringtone-presets.ts` |
| `MAX_PRESETS` | `20` | `src/lib/security-alerts-presets.ts` |
| `MAX_ENTRIES` | `20` | `src/lib/security-alerts-webhook-history.ts` |
| `RESPONSE_SNIPPET_MAX` | `500` | `src/lib/security-alerts-webhook-history.ts` |
| `MAX_QUEUE` | `50` | `src/lib/security-alerts-webhook-queue.ts` |
| `WEBHOOK_QUEUE_FLUSH_EVENT` | `"lovable:webhook-queue-flush"` | `src/lib/security-alerts-webhook-queue.ts` |
| `WEBHOOK_MAX_ATTEMPTS_MIN` | `1` | `src/lib/security-alerts-webhook.ts` |
| `WEBHOOK_MAX_ATTEMPTS_MAX` | `6` | `src/lib/security-alerts-webhook.ts` |
| `WEBHOOK_MAX_ATTEMPTS_DEFAULT` | `3` | `src/lib/security-alerts-webhook.ts` |
| `WEBHOOK_BASE_DELAY_MIN` | `50` | `src/lib/security-alerts-webhook.ts` |
| `WEBHOOK_BASE_DELAY_MAX` | `10` | `src/lib/security-alerts-webhook.ts` |
| `WEBHOOK_BASE_DELAY_DEFAULT` | `400` | `src/lib/security-alerts-webhook.ts` |
| `WEBHOOK_MAX_DELAY_MIN` | `100` | `src/lib/security-alerts-webhook.ts` |
| `WEBHOOK_MAX_DELAY_MAX` | `60` | `src/lib/security-alerts-webhook.ts` |
| `WEBHOOK_MAX_DELAY_DEFAULT` | `5` | `src/lib/security-alerts-webhook.ts` |
| `SESSION_EXPIRED_EVENT` | `'app:session-expired'` | `src/lib/session-expiry.ts` |
| `MAX_SYNC_HISTORY_ENTRIES` | `12` | `src/lib/sync-history.ts` |
| `TRACE_HEADER` | `'x-request-id'` | `src/lib/tracing.ts` |
| `TRACE_OP_HEADER` | `'x-trace-operation'` | `src/lib/tracing.ts` |
| `CORRELATION_HEADER` | `'x-correlation-id'` | `src/lib/tracing.ts` |
| `VECTOR_DIM` | `64` | `src/lib/voice-biometrics.ts` |
| `FFT_SIZE` | `1024` | `src/lib/voice-biometrics.ts` |
| `SAMPLE_DURATION_MS` | `4000` | `src/lib/voice-biometrics.ts` |
| `MAX_HISTORY_ENTRIES` | `6` | `src/lib/voice-command-history.ts` |
| `MAX_COMMAND_LENGTH` | `120` | `src/lib/voice-command-history.ts` |
| `MIN_TTS_RATE` | `0.5` | `src/lib/voice-preferences.ts` |
| `MAX_TTS_RATE` | `2` | `src/lib/voice-preferences.ts` |
| `MAX_VOICE_URI_LENGTH` | `160` | `src/lib/voice-preferences.ts` |
| `CHECK_INTERVAL_MS` | `24` | `src/lib/voipProactiveSnapshot.ts` |
| `WINDOW_MS` | `2` | `src/lib/voipRecommendationCoaching.ts` |
| `MOS_DELTA_THRESHOLD` | `0.2` | `src/lib/voipRecommendationCoaching.ts` |
| `MAX_BUFFER` | `100` | `src/lib/web-vitals.ts` |
| `SPARK_HOURS` | `24` | `src/lib/webhook-health-utils.ts` |
| `AUTO_REFRESH_MS` | `30` | `src/lib/webhook-health-utils.ts` |
| `MARGEM_SEGUNDOS` | `300` | `src/lib/webrtc-config.ts` |
| `CHAVE_RECARGA` | `'chunk-reload-em'` | `src/lib/chunk-reload/index.ts` |
| `MIN_DIGITOS` | `8` | `src/lib/dnc/reconcile.ts` |
| `LOTE_CONSULTA` | `200` | `src/lib/dnc/reconcile.ts` |
| `DEFAULT_SERVICE_LEVEL_THRESHOLD` | `20` | `src/lib/metrics/queue.ts` |
| `FUNCAO` | `'ouvir-gravacao'` | `src/lib/recordings/ouvirGravacao.ts` |
| `PAGE_SIZE` | `20` | `src/pages/CallLibrary.tsx` |
| `DEFAULT_PAGE_SIZE` | `24` | `src/pages/Contacts.tsx` |
| `DAYS` | `90` | `src/pages/Status.tsx` |
| `ALL_SOURCES` | `"__all__"` | `src/pages/admin/SecurityAlerts.tsx` |
| `PAGE_SIZE` | `25` | `src/pages/roles/RoleAuditTrail.tsx` |
| `ADHERENCE_AWAY_TOLERANCE_MINUTES` | `15` | `supabase/functions/_shared/adherence.ts` |
| `ADHERENCE_OFFLINE_TOLERANCE_MINUTES` | `5` | `supabase/functions/_shared/adherence.ts` |
| `PROMPT_TEXT_MAX` | `20` | `supabase/functions/_shared/ai-body-schemas.ts` |
| `UTTERANCE_TEXT_MAX` | `5` | `supabase/functions/_shared/ai-body-schemas.ts` |
| `VOICE_COMMAND_TEXT_MAX` | `4` | `supabase/functions/_shared/ai-body-schemas.ts` |
| `ID_MAX` | `100` | `supabase/functions/_shared/ai-body-schemas.ts` |
| `ORDEM_PADRAO` | `'deepseek,openrouter'` | `supabase/functions/_shared/ai-chat.ts` |
| `MODELO_DA_RESERVA` | `'google/gemini-2.5-flash-lite'` | `supabase/functions/_shared/ai-chat.ts` |
| `LITE` | `'google/gemini-2.5-flash-lite'` | `supabase/functions/_shared/ai-chat_test.ts` |
| `AI_CHAT_MODEL` | `'deepseek-flash'` | `supabase/functions/_shared/ai-gateway.ts` |
| `MINUTE_MS` | `60` | `supabase/functions/_shared/business-hours.ts` |
| `MAX_ITERATIONS` | `400` | `supabase/functions/_shared/business-hours.ts` |
| `MIN_ATTEMPTS_FOR_BEST` | `2` | `supabase/functions/_shared/call-patterns.ts` |
| `ANSWERED_MIN_SECONDS` | `5` | `supabase/functions/_shared/call-patterns.ts` |
| `VALIDATION_ERROR_CODE` | `"VALIDATION_ERROR"` | `supabase/functions/_shared/contract.ts` |
| `INVALID_JSON_CODE` | `"INVALID_JSON"` | `supabase/functions/_shared/contract.ts` |
| `VALIDATION_ERROR_MESSAGE` | `"Validation failed"` | `supabase/functions/_shared/contract.ts` |
| `INVALID_JSON_MESSAGE` | `"Invalid JSON payload"` | `supabase/functions/_shared/contract.ts` |
| `DEFAULT_CONTRACT_VERSION` | `"v1"` | `supabase/functions/_shared/contract.ts` |
| `SEGREDO_CRON_FILA_CRM` | `'crm_sync_cron_token'` | `supabase/functions/_shared/cron-db-token.ts` |
| `TAMANHO_PAGINA` | `1000` | `supabase/functions/_shared/digest.ts` |
| `LIMITE_POR_USUARIO` | `50` | `supabase/functions/_shared/digest.ts` |
| `TAMANHO_LOTE` | `200` | `supabase/functions/_shared/digest.ts` |
| `HORAS_DIARIO` | `24` | `supabase/functions/_shared/digest.ts` |
| `HORAS_SEMANAL` | `168` | `supabase/functions/_shared/digest.ts` |
| `GENERIC_INTERNAL_MESSAGE` | `"Erro interno"` | `supabase/functions/_shared/errors.ts` |
| `FUSO_PADRAO` | `'America/Sao_Paulo'` | `supabase/functions/_shared/fuso-operacao.ts` |
| `BUCKET_GRAVACOES` | `"call-recordings"` | `supabase/functions/_shared/gravacao.ts` |
| `IPV4_BYTES` | `4` | `supabase/functions/_shared/ip-range.ts` |
| `IPV6_BYTES` | `16` | `supabase/functions/_shared/ip-range.ts` |
| `DEFAULT_OPERATION_CAP` | `3` | `supabase/functions/_shared/operation-capacity.ts` |
| `DEFAULT_SERVICE_LEVEL_THRESHOLD` | `20` | `supabase/functions/_shared/queue-metrics.ts` |
| `DEFAULT_FETCH_TIMEOUT_MS` | `15` | `supabase/functions/_shared/resilience.ts` |
| `TRUNK` | `"11111111-2222-3333-4444-555555555555"` | `supabase/functions/_shared/sip-secret_test.ts` |
| `TRACKER_QUOTE_MAX` | `240` | `supabase/functions/_shared/tracker-detection.ts` |
| `JANELA_SEGUNDOS` | `300` | `supabase/functions/_shared/promo-tarefas/assinatura.ts` |
| `CABECALHO_ASSINATURA` | `'x-webhook-signature'` | `supabase/functions/_shared/promo-tarefas/assinatura.ts` |
| `CABECALHO_TIMESTAMP` | `'x-timestamp'` | `supabase/functions/_shared/promo-tarefas/assinatura.ts` |
| `VALOR` | `'[A-Za-z0-9_.-]+'` | `supabase/functions/_shared/promo-tarefas/chaveNegocio.ts` |
| `CABECALHO_CONTRATO` | `'x-evento-contrato'` | `supabase/functions/_shared/promo-tarefas/envelope.ts` |
| `CHAVE_PADRAO` | `'ativa'` | `supabase/functions/_shared/promo-tarefas/envelope.ts` |
| `MS_HORA` | `3` | `supabase/functions/_shared/promo-tarefas/horasUteis.ts` |
| `MS_DIA` | `86` | `supabase/functions/_shared/promo-tarefas/horasUteis.ts` |
| `MAX_HORAS_SOMA` | `20` | `supabase/functions/_shared/promo-tarefas/horasUteis.ts` |
| `MAX_DIAS` | `3700` | `supabase/functions/_shared/promo-tarefas/horasUteis.ts` |
| `STATUS_VALIDACAO` | `422` | `supabase/functions/_shared/promo-tarefas/validacao.ts` |
| `CABECALHO_DESCONTINUADO` | `'x-promo-descontinuado'` | `supabase/functions/_shared/promo-tarefas/versionamento.ts` |
| `DEFAULT_THRESHOLD` | `0.7` | `supabase/functions/chatbot-respond/index.ts` |
| `SESSIONS_PER_CONTACT` | `500` | `supabase/functions/compute-best-time/index.ts` |
| `PAGE_SIZE` | `1000` | `supabase/functions/data-lake-flush/index.ts` |
| `MAX_TEXT` | `20` | `supabase/functions/embed-kb-article/schema.ts` |
| `DIM_MIN` | `8` | `supabase/functions/enroll-voice/schema.ts` |
| `DIM_MAX` | `1024` | `supabase/functions/enroll-voice/schema.ts` |
| `AHT` | `240` | `supabase/functions/forecast-call-volume/index.ts` |
| `TARGET_SL` | `0.8` | `supabase/functions/forecast-call-volume/index.ts` |
| `SCORE_THRESHOLD` | `3.0` | `supabase/functions/generate-coaching-track/track-engine.ts` |
| `MIN_SAMPLES` | `3` | `supabase/functions/generate-coaching-track/track-engine.ts` |
| `WINDOW_DAYS` | `14` | `supabase/functions/generate-coaching-track/track-engine.ts` |
| `DEFAULT_MIN_SAMPLES` | `10` | `supabase/functions/health-check/slo-budget.ts` |
| `MAX_ENTRIES` | `5000` | `supabase/functions/ldap-sync/handler.ts` |
| `LDAP_TIMEOUT_MS` | `15000` | `supabase/functions/ldap-sync/handler.ts` |
| `NOME_SEGREDO_LDAP` | `"ldap_bind_password"` | `supabase/functions/ldap-sync/handler.ts` |
| `PRAZO_EMAIL_MS` | `8` | `supabase/functions/notify-blocked-ip/index.ts` |
| `PRAZO_EMAIL_MS` | `8` | `supabase/functions/notify-new-device/index.ts` |
| `MAX_FAX_BYTES` | `20` | `supabase/functions/ocr-virtual-fax/handler.ts` |
| `VALIDADE_SEGUNDOS` | `60` | `supabase/functions/ouvir-gravacao/index.ts` |
| `TAMANHO_MAXIMO_EMAIL` | `255` | `supabase/functions/request-password-reset/email.ts` |
| `PER_PAGE` | `1000` | `supabase/functions/request-password-reset/index.ts` |
| `ITENS_POR_EXECUCAO` | `50` | `supabase/functions/sync-crm-queue/index.ts` |
| `SEGREDO_CRON` | `'transcricao_cron_token'` | `supabase/functions/transcribe-recording/index.ts` |
| `PRAZO_DA_FILA_MS` | `25` | `supabase/functions/transcribe-recording/index.ts` |
| `POR_RODADA` | `5` | `supabase/functions/transcribe-recording/index.ts` |
| `MAX_AUDIO_BYTES` | `25` | `supabase/functions/transcribe-recording/transcrever.ts` |
| `VALIDADE_SEGUNDOS` | `3600` | `supabase/functions/turn-credentials/index.ts` |
| `MOS_RISK_THRESHOLD` | `3.5` | `supabase/functions/voip-quality-forecast/index.ts` |
| `EFFECTIVENESS_WINDOW_MS` | `2` | `supabase/functions/voip-recommendation-insights/index.ts` |
| `BASELINE_DAYS` | `7` | `supabase/functions/voip-recommendation-simulate/index.ts` |
| `MOTIVO_SEM_UDP` | `"runtime sem UDP (Deno.listenDatagram indisponivel)"` | `supabase/functions/voip-trunks-healthcheck/index.ts` |
| `TAMANHO_HALVE` | `32` | `supabase/functions/webauthn-authenticate/verify.ts` |
| `SEGREDO` | `'segredo'` | `supabase/functions/whatsapp-inbound/hmac_test.ts` |

### H.2 Prazos, expirações e janelas de tempo

| Trecho | Arquivo |
|---|---|
| `timeout: 180_000,` | `playwright.config.ts` |
| `gcTime: 30 * 60 * 1000,` | `src/App.tsx` |
| `staleTime: 5 * 60 * 1000,` | `src/App.tsx` |
| `const amanha = new Date(Date.now() + 24 * 60 * 60 * 1000);` | `src/components/ai/AICallAnalysis.tsx` |
| `const when = parsed && !Number.isNaN(parsed.getTime()) ? parsed : addHours(new Date(), 1);` | `src/components/callbacks/ScheduleCallbackDialog.tsx` |
| `date = addHours(new Date(), 1);` | `src/components/callbacks/ScheduleCallbackDialog.tsx` |
| `date = addHours(new Date(), 3);` | `src/components/callbacks/ScheduleCallbackDialog.tsx` |
| `date = setMinutes(setHours(addDays(new Date(), 1), 10), 0);` | `src/components/callbacks/ScheduleCallbackDialog.tsx` |
| `date = setMinutes(setHours(addDays(new Date(), 7), 10), 0);` | `src/components/callbacks/ScheduleCallbackDialog.tsx` |
| `await new Promise(r => setTimeout(r, 3000));` | `src/components/calls/UnifiedSoftphone.tsx` |
| `const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;` | `src/components/executive/AgentAssistDashboardCard.tsx` |
| `const since = subDays(new Date(), 7).toISOString();` | `src/components/executive/ConversationIntelligenceCard.tsx` |
| `const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();` | `src/components/executive/MultilingualDashboardCard.tsx` |
| `const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();` | `src/components/executive/OutboundComplianceCard.tsx` |
| `.lte('scheduled_at', new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString())` | `src/components/executive/PendingFollowupsCard.tsx` |
| `const timer = setTimeout(() => { handleClose(); }, 5000);` | `src/components/gamification/AchievementCelebration.tsx` |
| `const timer = setTimeout(() => setOpen(true), 2000);` | `src/components/layout/OnboardingWizard.tsx` |
| `window.setTimeout(() => finish(0), 5000);` | `src/components/queues/QueueAudioLibrary.tsx` |
| `const timer = window.setTimeout(() => setBootingTimedOut(true), 10000);` | `src/components/voice/VoiceAssistantDialog.tsx` |
| `export const REAUTH_TIMEOUT_MS = 5 * 60 * 1000;` | `src/contexts/ReauthContext.tsx` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useAgentFinancialLeaderboard.ts` |
| `const startDate = subDays(endDate, 6);` | `src/hooks/useAgentRanking.ts` |
| `ended_at: status === 'completed' ? new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000 + durationSeconds * 1000).toISOString() : null,` | `src/hooks/useAgentRanking.ts` |
| `started_at: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),` | `src/hooks/useAgentRanking.ts` |
| `from: subDays(new Date(), 7),` | `src/hooks/useAlertHistory.ts` |
| `case '3months': return subMonths(now, 3);` | `src/hooks/useCallAnalytics.ts` |
| `case 'month': return subMonths(now, 1);` | `src/hooks/useCallAnalytics.ts` |
| `case 'week': return subWeeks(now, 1);` | `src/hooks/useCallAnalytics.ts` |
| `const last7Days = Array.from({ length: 7 }, (_, i) => format(subDays(new Date(), 6 - i), 'yyyy-MM-dd'));` | `src/hooks/useCallAnalytics.ts` |
| `case 'month': return { from: subMonths(now, 1), to: now };` | `src/hooks/useCallHistory.ts` |
| `case 'week': return { from: subWeeks(now, 1), to: now };` | `src/hooks/useCallHistory.ts` |
| `gcTime: 30 * 60 * 1000,` | `src/hooks/useCallPark.ts` |
| `gcTime: 5 * 60 * 1000,` | `src/hooks/useCallPark.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useCallPark.ts` |
| `gcTime: 30 * 60 * 1000,` | `src/hooks/useCallQueues.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useCallQueues.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useCallQueuesOverview.ts` |
| `const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();` | `src/hooks/useClientErrors.ts` |
| `staleTime: 10 * 60 * 1000,` | `src/hooks/useColaboradores.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useColaboradores.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useContactInteractionMetrics.ts` |
| `if (alert.severity !== 'critical') setTimeout(() => notification.close(), 10000);` | `src/hooks/useCriticalAlertNotifications.ts` |
| `const start = new Date(now.getTime() - Math.max(days - 1, 0) * 24 * 60 * 60 * 1000);` | `src/hooks/useDealPipelineTrend.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useDealPipelineTrend.ts` |
| `gcTime: 30 * 60 * 1000,` | `src/hooks/useDialerFavorites.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useDialerFavorites.ts` |
| `case 'month': return subDays(new Date(), 30);` | `src/hooks/useExecutiveDashboard.ts` |
| `case 'week': return subDays(new Date(), 7);` | `src/hooks/useExecutiveDashboard.ts` |
| `const days = eachDayOfInterval({ start: subDays(now, 6), end: now });` | `src/hooks/useExecutiveDashboard.ts` |
| `const last7 = sessions.filter(s => new Date(s.created_at) >= subDays(now, 7)).length;` | `src/hooks/useExecutiveDashboard.ts` |
| `const prev7 = sessions.filter(s => new Date(s.created_at) >= subDays(now, 14) && new Date(s.created_at) < subDays(now, 7)).length;` | `src/hooks/useExecutiveDashboard.ts` |
| `default: return subDays(new Date(), 7);` | `src/hooks/useExecutiveDashboard.ts` |
| `const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();` | `src/hooks/useExtensionsOverview.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useFinancialImpact.ts` |
| `const timer = setTimeout(() => settle(() => { throw new Error('Timeout'); }), 5000);` | `src/hooks/useHealthCheck.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useHoldEventsOrfaos.ts` |
| `if (alert.severity !== 'critical') setTimeout(() => n.close(), 10000);` | `src/hooks/useHoldReminder.ts` |
| `staleTime: 10 * 60 * 1000,` | `src/hooks/useMinhaEquipe.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useOptimisticLockConflicts.ts` |
| `dialerIntervalRef.current = setTimeout(dial, 2000);` | `src/hooks/usePredictiveDialer.ts` |
| `gcTime: 30 * 60 * 1000,` | `src/hooks/useQueueAudioPrompts.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useQueueAudioPrompts.ts` |
| `const GOAL_NOTIFY_COOLDOWN_MS = 15 * 60 * 1000;` | `src/hooks/useQueueMetrics.ts` |
| `const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();` | `src/hooks/useQueueMetrics.ts` |
| `gcTime: 30 * 60 * 1000,` | `src/hooks/useQueueSkillRequirements.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useQueueSkillRequirements.ts` |
| `setTimeout(() => notification.close(), 10000);` | `src/hooks/useRealtimeHoldAlerts.ts` |
| `gcTime: 30 * 60 * 1000,` | `src/hooks/useRingGroups.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useRingGroups.ts` |
| `const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();` | `src/hooks/useSLA.ts` |
| `const since = new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString();` | `src/hooks/useSLA.ts` |
| `const nextHour = new Date(Date.now() + 60 * 60 * 1000).toISOString();` | `src/hooks/useScheduledCallbacks.ts` |
| `() => new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),` | `src/hooks/useSecurityAlertNotifications.ts` |
| `const start = subDays(today, 29);` | `src/hooks/useSecurityAlertNotifications.ts` |
| `const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);` | `src/hooks/useSecurityMonitoringData.ts` |
| `setTimeout(() => notification.close(), 10000);` | `src/hooks/useSecurityNotifications.ts` |
| `const interval = setInterval(updateActivity, 5 * 60 * 1000);` | `src/hooks/useSessionManager.ts` |
| `await new Promise(resolve => setTimeout(resolve, 2000));` | `src/hooks/useSipCall.ts` |
| `const umaHoraAtras = new Date(Date.now() - 60 * 60 * 1000).toISOString();` | `src/hooks/useSupervisorPanel.ts` |
| `staleTime: 2 * 60 * 1000,` | `src/hooks/useTrunkMetrics.ts` |
| `staleTime: 2 * 60 * 1000,` | `src/hooks/useUnreadConflicts.ts` |
| `gcTime: 30 * 60 * 1000,` | `src/hooks/useVoipExecutiveNarrative.ts` |
| `staleTime: 10 * 60 * 1000,` | `src/hooks/useVoipExecutiveNarrative.ts` |
| `gcTime: 30 * 60 * 1000,` | `src/hooks/useVoipExecutiveSummary.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useVoipExecutiveSummary.ts` |
| `gcTime: 30 * 60 * 1000,` | `src/hooks/useVoipQualityAlertsSummary.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useVoipQualityAlertsSummary.ts` |
| `gcTime: 15 * 60 * 1000,` | `src/hooks/useVoipRecommendationHistory.ts` |
| `staleTime: 2 * 60 * 1000,` | `src/hooks/useVoipRecommendationHistory.ts` |
| `gcTime: 30 * 60 * 1000,` | `src/hooks/useVoipRecommendationInsights.ts` |
| `staleTime: 5 * 60 * 1000,` | `src/hooks/useVoipRecommendationInsights.ts` |
| `gcTime: 15 * 60 * 1000,` | `src/hooks/useVoipRecommendations.ts` |
| `staleTime: 2 * 60 * 1000,` | `src/hooks/useVoipRecommendations.ts` |
| `staleTime: 2 * 60 * 1000,` | `src/hooks/useVoipTrunks.ts` |
| `expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(), // 5 minutes` | `src/hooks/useWebAuthn.ts` |
| `const since = new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString();` | `src/hooks/useWebhookHealthData.ts` |
| `setTimeout(trigger, 1500);` | `src/lib/security-alerts-webhook-queue.ts` |
| `const CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24h` | `src/lib/voipProactiveSnapshot.ts` |
| `const WINDOW_MS = 2 * 60 * 60 * 1000; // 2h` | `src/lib/voipRecommendationCoaching.ts` |
| `const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);` | `src/lib/webhook-health-utils.ts` |
| `return 30 * 60 * 1000; // 30 minutes default` | `src/lib/session/index.ts` |
| `timeout: 60000,` | `src/lib/webauthn/webauthn-utils.ts` |
| `from: subDays(new Date(), 7),` | `src/pages/HoldAlerts.tsx` |
| `const timeout = setTimeout(resolve, 5000);` | `src/pages/NetworkDiagnostics.tsx` |
| `setTimeout(() => setCopied(false), 2000);` | `src/pages/QRProvisioning.tsx` |
| `setTimeout(() => { navigate('/login'); }, 3000);` | `src/pages/ResetPassword.tsx` |
| `const interval = setInterval(load, 5 * 60 * 1000);` | `src/pages/Status.tsx` |
| `setTimeout(() => { navigate('/discador'); }, 3000);` | `src/pages/VerifyEmail.tsx` |
| `setTimeout(() => setCopiedId(null), 2000);` | `src/pages/VideoConference.tsx` |
| `return new Date(agora - horas * 60 * 60 * 1000).toISOString();` | `supabase/functions/_shared/digest.ts` |
| `z.number().finite().min(0).max(24 * 60 * 60 * 1000 * 365);` | `supabase/functions/_shared/numeric-schemas.ts` |
| `const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();` | `supabase/functions/check-goals/handler.ts` |
| `const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();` | `supabase/functions/check-goals/handler.ts` |
| `const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);` | `supabase/functions/check-queue-metrics/index.ts` |
| `const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);` | `supabase/functions/check-queue-metrics/index.ts` |
| `const since = new Date(Date.now() - WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();` | `supabase/functions/generate-coaching-track/index.ts` |
| `const dueAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();` | `supabase/functions/generate-coaching-track/track-engine.ts` |
| `expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()` | `supabase/functions/request-password-reset/index.ts` |
| `return new Response(JSON.stringify({ urls: [], ttl: 0 }), {` | `supabase/functions/turn-credentials/index.ts` |
| `const EFFECTIVENESS_WINDOW_MS = 2 * 60 * 60 * 1000; // 2h` | `supabase/functions/voip-recommendation-insights/index.ts` |
| `const timeout = setTimeout(() => ctrl.abort(), 4000);` | `supabase/functions/voip-trunks-healthcheck/index.ts` |
| `const t = setTimeout(() => { ws.close(); resolve(); }, 3000);` | `supabase/functions/voip-trunks-manage/handler.ts` |
| `expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),` | `supabase/functions/webauthn-challenge/index.ts` |
| `AND created_at > now() - interval '10 minutes';` | `supabase/migrations/20251225192806_31f73fb3-ef04-442d-b4bd-cc6cce94cdb8.sql` |
| `AND created_at > now() - interval '5 minutes';` | `supabase/migrations/20251225192806_31f73fb3-ef04-442d-b4bd-cc6cce94cdb8.sql` |
| `expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (now() + interval '24 hours'),` | `supabase/migrations/20251231131323_f5848ea5-ae7d-4e46-ac63-aba88d5f35bc.sql` |
| `AND created_at > now() - interval '1 hour'` | `supabase/migrations/20260418143532_ce6a3be9-4e9b-4d97-85ba-276c8ee1354c.sql` |
| `SELECT date_trunc('hour', now() - interval '23 hours') as h` | `supabase/migrations/20260507210817_17861cb9-6603-40aa-841e-9a130923b865.sql` |
| `SELECT h + interval '1 hour'` | `supabase/migrations/20260507210817_17861cb9-6603-40aa-841e-9a130923b865.sql` |
| `WHERE started_at >= now() - interval '24 hours'` | `supabase/migrations/20260507210817_17861cb9-6603-40aa-841e-9a130923b865.sql` |
| `WHERE created_at < now() - interval '90 days';` | `supabase/migrations/20260515172829_e3c28053-3fce-46b7-89d5-fee835d0b1de.sql` |
| `DELETE FROM public.audit_logs WHERE created_at < now() - interval '90 days';` | `supabase/migrations/20260516121853_6c77ecf2-fa8d-4077-af53-504bb6ba9577.sql` |
| `DELETE FROM public.performance_metrics WHERE created_at < now() - interval '30 days';` | `supabase/migrations/20260516121853_6c77ecf2-fa8d-4077-af53-504bb6ba9577.sql` |
| `WHERE started_at > now() - interval '90 days'` | `supabase/migrations/20260711153050_e3d3822b-d711-42cf-8514-1f348c336641.sql` |
| `WHERE status = 'won' AND updated_at > now() - interval '90 days'` | `supabase/migrations/20260711153050_e3d3822b-d711-42cf-8514-1f348c336641.sql` |
| `expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '7 days'),` | `supabase/migrations/20260711153050_e3d3822b-d711-42cf-8514-1f348c336641.sql` |
| `DELETE FROM public.audit_logs WHERE created_at < now() - interval '90 days';` | `supabase/migrations/20260711184851_d9161e14-4b44-49da-a117-f0770fc40585.sql` |
| `DELETE FROM public.call_quality_metrics WHERE created_at < now() - interval '90 days';` | `supabase/migrations/20260711184851_d9161e14-4b44-49da-a117-f0770fc40585.sql` |
| `DELETE FROM public.performance_metrics WHERE created_at < now() - interval '30 days';` | `supabase/migrations/20260711184851_d9161e14-4b44-49da-a117-f0770fc40585.sql` |
| `DELETE FROM public.rate_limit_logs WHERE created_at < now() - interval '7 days';` | `supabase/migrations/20260711184851_d9161e14-4b44-49da-a117-f0770fc40585.sql` |
| `AND created_at > now() - interval '7 days'` | `supabase/migrations/20260712110237_ae094d69-c026-433d-b7b1-232eb615e4cd.sql` |
| `AND created_at > now() - interval '30 days'` | `supabase/migrations/20260712112627_4ad8101d-5e02-4b1c-a570-f8338fc90f70.sql` |
| `AND started_at > now() - interval '1 hour';` | `supabase/migrations/20260722213602_011fe9c6-e570-4180-be7a-d9a276c66f2e.sql` |
| `WHERE started_at > now() - interval '15 minutes';` | `supabase/migrations/20260722213602_011fe9c6-e570-4180-be7a-d9a276c66f2e.sql` |
| `AND created_at > now() - interval '14 days';` | `supabase/migrations/20260722213827_7ee185db-587f-4046-8507-474be04327a8.sql` |
| `'host=%s port=5432 dbname=postgres user=optimistic_lock_writer password=%s sslmode=require connect_timeout=5',` | `supabase/migrations/20261122210000_optimistic_lock_audit_survives_rollback.sql` |
| `AND now() - lr.start_time > GREATEST(interval '2 hours', make_interval(mins => (c.every_minutes * 3)::int))` | `supabase/migrations/20261126170000_cron_watchdog.sql` |
| `DELETE FROM cron.job_run_details WHERE start_time < now() - interval '30 days';` | `supabase/migrations/20261126170000_cron_watchdog.sql` |
| `ELSE interval '6 hours'` | `supabase/migrations/20261126170000_cron_watchdog.sql` |
| `WHEN v_row.state = 'nunca_executou' THEN interval '24 hours'` | `supabase/migrations/20261126170000_cron_watchdog.sql` |
| `WHERE d.start_time > now() - interval '14 days'` | `supabase/migrations/20261126170000_cron_watchdog.sql` |
| `WHERE d.start_time > now() - interval '24 hours'` | `supabase/migrations/20261126170000_cron_watchdog.sql` |
| `AND created_at > now() - interval '6 hours'` | `supabase/migrations/20261129220000_queue_health_watchdog.sql` |
| `AND started_at > now() - interval '1 hour';` | `supabase/migrations/20261205000000_abandono_formula_unica.sql` |
| `WHERE started_at > now() - interval '15 minutes';` | `supabase/migrations/20261205000000_abandono_formula_unica.sql` |
| `WHERE created_at < now() - interval '180 days'` | `supabase/migrations/20261205005000_retencao_logs_por_classe.sql` |
| `WHERE created_at < now() - interval '30 days'` | `supabase/migrations/20261205005000_retencao_logs_por_classe.sql` |
| `WHERE created_at < now() - interval '90 days'` | `supabase/migrations/20261205005000_retencao_logs_por_classe.sql` |
| `AND started_at < now() - interval '1 day';` | `supabase/migrations/20261205010000_hold_events_orfaos.sql` |
| `'host=db.frjbfeamybqsejlvmqbl.supabase.co port=5432 dbname=postgres user=dp_reader password=PENDENTE sslmode=require connect_timeout=5',` | `supabase/migrations/20261206210000_espelho_colaboradores_dp.sql` |
| `DELETE FROM net._http_response WHERE created < now() - interval '1 day';` | `supabase/migrations/20261206210000_espelho_colaboradores_dp.sql` |
| `-- DELETE FROM public.audit_logs WHERE created_at < now() - interval '90 days';` | `supabase/migrations/20261215160000_auditoria_guardada_para_sempre.sql` |
| `DELETE FROM public.call_quality_metrics WHERE created_at < now() - interval '90 days';` | `supabase/migrations/20261215160000_auditoria_guardada_para_sempre.sql` |
| `DELETE FROM public.performance_metrics WHERE created_at < now() - interval '30 days';` | `supabase/migrations/20261215160000_auditoria_guardada_para_sempre.sql` |
| `DELETE FROM public.rate_limit_logs WHERE created_at < now() - interval '7 days';` | `supabase/migrations/20261215160000_auditoria_guardada_para_sempre.sql` |
| `OR (e.status = 'enviando' AND e.reservado_em < now() - interval '5 minutes'));` | `supabase/migrations/20261219234500_barramento_kit_01922_eventos.sql` |
| `else now() + least(power(2, greatest(e.tentativas, 1) - 1)::int, 32) * interval '1 minute' end,` | `supabase/migrations/20261219234500_barramento_kit_01922_eventos.sql` |
| `or (e.status = 'enviando' and e.reservado_em < now() - interval '5 minutes')` | `supabase/migrations/20261219234500_barramento_kit_01922_eventos.sql` |
| `OR (e.status = 'enviando' AND e.reservado_em < now() - interval '5 minutes'));` | `supabase/migrations/20261220121500_barramento_cron_url_helper.sql` |
| `or (t.situacao = 'enviando' and t.pedida_em < now() - interval '5 minutes')` | `supabase/migrations/20261227010000_gravacoes_acesso_por_papel.sql` |
| `delete from public.performance_metrics where created_at < now() - interval '30 days';` | `supabase/migrations/20261227020000_registros_nao_se_apagam.sql` |
| `delete from public.rate_limit_logs where created_at < now() - interval '7 days' and is_blocked is not true;` | `supabase/migrations/20261227020000_registros_nao_se_apagam.sql` |
| `and not (t.situacao in ('falhou', 'sem_texto') or (t.situacao = 'enviando' and t.pedida_em < now() - interval '5 minutes'));` | `supabase/migrations/20261227070000_transcricao_automatica.sql` |
| `or ((t.situacao = 'falhou' or (t.situacao = 'enviando' and t.pedida_em < now() - interval '15 minutes'))` | `supabase/migrations/20261227070000_transcricao_automatica.sql` |
| `when 'config' then avisado_config_em is null or avisado_config_em < now() - interval '1 day'` | `supabase/migrations/20261227070000_transcricao_automatica.sql` |
| `when 'desistiu' then avisado_desistiu_em is null or avisado_desistiu_em < now() - interval '1 day' end;` | `supabase/migrations/20261227070000_transcricao_automatica.sql` |
| `when 'servico' then avisado_servico_em is null or avisado_servico_em < now() - interval '1 day'` | `supabase/migrations/20261227070000_transcricao_automatica.sql` |
| `when 1 then max(g.criado_em) < now() - interval '1 hour'` | `supabase/migrations/20261227070000_transcricao_automatica.sql` |
| `when 2 then max(g.criado_em) < now() - interval '6 hours'` | `supabase/migrations/20261227070000_transcricao_automatica.sql` |
| `where g.situacao = 'servico_recusou' and g.criado_em > now() - interval '30 minutes')` | `supabase/migrations/20261227070000_transcricao_automatica.sql` |
| `delete from public.performance_metrics where created_at < now() - interval '30 days';` | `supabase/migrations/20261227090000_registro_travado.sql` |
| `and a.created_at > clock_timestamp() - interval '15 minutes') >= 30` | `supabase/migrations/20261227120000_login_por_conta_e_endereco.sql` |
| `and a.created_at > greatest(v_agora - interval '24 hours', coalesce((` | `supabase/migrations/20261227120000_login_por_conta_e_endereco.sql` |
| `select count(*), min(x.created_at) filter (where x.ordem = 20) + interval '15 minutes' into v_conta, v_conta_fim` | `supabase/migrations/20261227120000_login_por_conta_e_endereco.sql` |
| `v_par_fim := case when v_par >= 5 then v_par_fim + least(power(2, least(v_par - 5, 10)), 30) * interval '1 minute' end;` | `supabase/migrations/20261227120000_login_por_conta_e_endereco.sql` |
| `where a.email = p_email and a.success and a.created_at > clock_timestamp() - interval '30 days'` | `supabase/migrations/20261227120000_login_por_conta_e_endereco.sql` |
| `where a.email = v_email and not a.success and a.situacao is distinct from 'indisponivel' and a.created_at > v_agora - interval '15 minutes') x;` | `supabase/migrations/20261227120000_login_por_conta_e_endereco.sql` |
| `ELSE interval '6 hours'` | `supabase/migrations/20261228100000_historico_do_agendador_arquivado.sql` |
| `WHEN v_row.state = 'nunca_executou' THEN interval '24 hours'` | `supabase/migrations/20261228100000_historico_do_agendador_arquivado.sql` |
| `where start_time < date_trunc('day', now() - interval '30 days', 'UTC')` | `supabase/migrations/20261228100000_historico_do_agendador_arquivado.sql` |
| `set next_attempt_at = p_agora + interval '1 day',` | `supabase/migrations/20261229200000_discagem_decidida_no_banco.sql` |
| `else now() + least(power(2, greatest(e.tentativas, 1) - 1)::int, 32) * interval '1 minute' end,` | `supabase/promo-tarefas/promo_eventos_modelo.sql` |
| `or (e.status = 'enviando' and e.reservado_em < now() - interval '5 minutes')` | `supabase/promo-tarefas/promo_eventos_modelo.sql` |
| `and (t.status not in ('done', 'cancelled') or t.updated_at > now() - interval '30 days')` | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `c_abre constant interval := interval '8 hours'; -- 08:00` | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `c_fecha constant interval := interval '18 hours'; -- 18:00` | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `from (select d::date as dia from generate_series(v_ini::date, v_fim::date, interval '1 day') as d) g` | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `from generate_series((t.prazo at time zone c_fuso)::date, v_hoje, interval '1 day') as d` | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `return (v_desde + (v_resta * interval '1 hour')) at time zone c_fuso;` | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `return p_agora + p_regra.prazo_horas_corridas * interval '1 hour';` | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `return p_inicio + (p_horas * interval '1 hour');` | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `v_espera interval[] := array[interval '30 seconds', interval '1 minute', interval '2 minutes', interval '4 minutes'];` | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `v_resta := p_horas * interval '1 hour';` | `supabase/promo-tarefas/promo_tarefas_modelo.sql` |
| `now(), now() + interval '1 second', now() + interval '1 second'` | `supabase/seed/bootstrap-fixture.sql` |
| `delete from public.performance_metrics where created_at < now() - interval '30 days';` | `supabase/voltas/20261227_registro_travado.sql` |
| `delete from public.rate_limit_logs where created_at < now() - interval '7 days' and is_blocked is not true;` | `supabase/voltas/20261227_registro_travado.sql` |
| `DELETE FROM public.call_quality_metrics WHERE created_at < now() - interval '90 days';` | `supabase/voltas/20261227_registros.sql` |
| `DELETE FROM public.performance_metrics WHERE created_at < now() - interval '30 days';` | `supabase/voltas/20261227_registros.sql` |
| `DELETE FROM public.rate_limit_logs WHERE created_at < now() - interval '7 days';` | `supabase/voltas/20261227_registros.sql` |
| `WHERE created_at < now() - interval '180 days'` | `supabase/voltas/20261227_registros.sql` |
| `WHERE created_at < now() - interval '30 days'` | `supabase/voltas/20261227_registros.sql` |
| `WHERE created_at < now() - interval '90 days'` | `supabase/voltas/20261227_registros.sql` |
| `WHERE created_at < now() - interval '90 days';` | `supabase/voltas/20261227_registros.sql` |
| `or (t.situacao = 'enviando' and t.pedida_em < now() - interval '5 minutes')` | `supabase/voltas/20261227_transcricao_automatica.sql` |

### H.3 Limites de paginação

| Limite | Arquivo |
|---|---|
| 1 | `src/components/call-history/CallDetailDialog.tsx` |
| 200 | `src/components/compliance/ConsentHistoryViewer.tsx` |
| 50 | `src/components/compliance/DNCImportLogs.tsx` |
| 8 | `src/components/executive/PendingFollowupsCard.tsx` |
| 20 | `src/components/executive/QualityTrunkDashboard.tsx` |
| 50 | `src/components/executive/QualityTrunkDashboard.tsx` |
| 20 | `src/components/network/QualityAlertsCard.tsx` |
| 100 | `src/components/notification-center/useNotificationCenter.ts` |
| 1 | `src/components/queue-alerts/useQueueMetricsSettings.ts` |
| 30 | `src/components/settings/FilaCrmStatus.tsx` |
| 10 | `src/components/settings/SystemLogs.tsx` |
| 1 | `src/components/supervisor/QueueTrendChart.tsx` |
| 20 | `src/hooks/useAchievementNotifications.ts` |
| 1 | `src/hooks/useAlerts.ts` |
| 200 | `src/hooks/useAnomalyRemediationHistory.ts` |
| 50 | `src/hooks/useBestTimeToContact.ts` |
| 0 | `src/hooks/useCadences.ts` |
| 200 | `src/hooks/useConsent.ts` |
| 50 | `src/hooks/useContactAlerts.ts` |
| 200 | `src/hooks/useConversations.ts` |
| 500 | `src/hooks/useConversations.ts` |
| 20 | `src/hooks/useDNCCompliance.ts` |
| 200 | `src/hooks/useDNCCompliance.ts` |
| 10 | `src/hooks/useDashboardData.ts` |
| 1 | `src/hooks/useDeepLinkTelefone.ts` |
| 20 | `src/hooks/useExtensionAuditHistory.ts` |
| 1 | `src/hooks/useGeoBlocking.ts` |
| 50 | `src/hooks/useGeoBlocking.ts` |
| 1 | `src/hooks/useHealthCheck.ts` |
| 1 | `src/hooks/useHoldSoundAlert.ts` |
| 100 | `src/hooks/useIPWhitelist.ts` |
| 200 | `src/hooks/useKnowledgeBase.ts` |
| 50 | `src/hooks/useKnowledgeBase.ts` |
| 50 | `src/hooks/useLiveAssist.ts` |
| 100 | `src/hooks/useMeetingSummary.ts` |
| 1 | `src/hooks/useMultiChannelCall.ts` |
| 50 | `src/hooks/useNotifications.ts` |
| 0 | `src/hooks/useOptimisticLockConflicts.ts` |
| 50 | `src/hooks/useQualityMetrics.ts` |
| 1 | `src/hooks/useQueueMetrics.ts` |
| 100 | `src/hooks/useRateLimitData.ts` |
| 50 | `src/hooks/useRateLimitData.ts` |
| 0 | `src/hooks/useSLA.ts` |
| 2000 | `src/hooks/useSLA.ts` |
| 5 | `src/hooks/useSecurityDashboard.ts` |
| 20 | `src/hooks/useSecurityMonitoringData.ts` |
| 50 | `src/hooks/useSecurityMonitoringData.ts` |
| 50 | `src/hooks/useShiftSwapSuggestions.ts` |
| 1 | `src/hooks/useSupervisorPanel.ts` |
| 20 | `src/hooks/useSupervisorPanel.ts` |
| 200 | `src/hooks/useSurveys.ts` |
| 500 | `src/hooks/useTrackers.ts` |
| 1 | `src/hooks/useVoipMonitoringSettings.ts` |
| 10000 | `src/hooks/useWebhookHealthData.ts` |
| 5000 | `src/lib/exportacao-paginada.ts` |
| 200 | `src/lib/voipRecommendationCoaching.ts` |
| 500 | `src/pages/AuditLogs.tsx` |
| 1 | `src/pages/HoldAlertSettings.tsx` |
| 20 | `src/pages/NetworkDiagnostics.tsx` |
| 100 | `src/pages/Scorecards.tsx` |
| 50 | `src/pages/Scorecards.tsx` |
| 100 | `src/pages/SecurityMonitoring.tsx` |
| 100 | `src/pages/TopicDetection.tsx` |
| 20 | `src/pages/TopicDetection.tsx` |
| 50 | `src/pages/TopicDetection.tsx` |
| 200 | `src/pages/TranslationCenter.tsx` |
| 20 | `src/pages/admin/DatabaseHealth.tsx` |
| 200 | `src/pages/admin/SecurityAuditDashboard.tsx` |
| 500 | `src/pages/admin/VoiceQuality.tsx` |
| 1 | `supabase/functions/_shared/acesso-login.ts` |
| 50 | `supabase/functions/analyze-contact-profile/handler.ts` |
| 30 | `supabase/functions/analyze-live-utterance/handler.ts` |
| 50 | `supabase/functions/analyze-live-utterance/handler.ts` |
| 1 | `supabase/functions/auto-scorecard/index.ts` |
| 10 | `supabase/functions/chat-widget-session/index.ts` |
| 100 | `supabase/functions/chat-widget-session/index.ts` |
| 3 | `supabase/functions/chatbot-respond/index.ts` |
| 6 | `supabase/functions/chatbot-respond/index.ts` |
| 1 | `supabase/functions/check-goals/handler.ts` |
| 1 | `supabase/functions/check-hold-alerts/index.ts` |
| 1 | `supabase/functions/check-queue-metrics/index.ts` |
| 50 | `supabase/functions/compute-account-health/index.ts` |
| 200 | `supabase/functions/compute-best-time/index.ts` |
| 500 | `supabase/functions/compute-best-time/index.ts` |
| 20 | `supabase/functions/compute-deal-health/handler.ts` |
| 1 | `supabase/functions/data-lake-flush/index.ts` |
| 10 | `supabase/functions/detect-churn-risk/index.ts` |
| 10000 | `supabase/functions/forecast-call-volume/index.ts` |
| 50 | `supabase/functions/generate-coaching/handler.ts` |
| 80 | `supabase/functions/generate-coaching/handler.ts` |
| 20 | `supabase/functions/generate-coaching-plan/index.ts` |
| 2000 | `supabase/functions/generate-coaching-track/index.ts` |
| 1 | `supabase/functions/health-check/index.ts` |
| 1 | `supabase/functions/health-check/slo-alerta-entrega.ts` |
| 20 | `supabase/functions/ldap-sync/handler.ts` |
| 500 | `supabase/functions/suggest-shift-swaps/index.ts` |
| 1 | `supabase/functions/validate-geo/index.ts` |
| 10000 | `supabase/functions/voip-anomaly-detector/index.ts` |
| 1 | `supabase/functions/voip-anomaly-remediation/index.ts` |
| 10000 | `supabase/functions/voip-capacity-forecast/index.ts` |
| 200 | `supabase/functions/voip-diagnostic-voice-qa/index.ts` |
| 500 | `supabase/functions/voip-diagnostic-voice-qa/index.ts` |
| 2000 | `supabase/functions/voip-executive-narrative/index.ts` |
| 500 | `supabase/functions/voip-executive-narrative/index.ts` |
| 2000 | `supabase/functions/voip-executive-summary/index.ts` |
| 500 | `supabase/functions/voip-executive-summary/index.ts` |
| 100 | `supabase/functions/voip-load-test/index.ts` |
| 5000 | `supabase/functions/voip-quality-alerts-summary/index.ts` |
| 10000 | `supabase/functions/voip-quality-forecast/index.ts` |
| 10 | `supabase/functions/voip-quality-heatmap/index.ts` |
| 2000 | `supabase/functions/voip-recommendation-insights/index.ts` |
| 500 | `supabase/functions/voip-recommendation-insights/index.ts` |
| 1000 | `supabase/functions/voip-recommendation-simulate/index.ts` |
| 2000 | `supabase/functions/voip-recommendation-simulate/index.ts` |
| 2000 | `supabase/functions/voip-recommendations/index.ts` |
| 500 | `supabase/functions/voip-recommendations/index.ts` |
| 2000 | `supabase/functions/voip-sla-report/index.ts` |
| 1 | `supabase/functions/voip-trunks-healthcheck/index.ts` |
| 1 | `supabase/functions/webauthn-authenticate/index.ts` |
| 1 | `supabase/functions/whatsapp-inbound/index.ts` |
| 10 | `supabase/functions/whatsapp-inbound/index.ts` |
| 5000 | `supabase/migrations/20261203233000_agregacoes_listagens_admin.sql` |
| 1 | `supabase/migrations/20261205005600_queue_metrics_service_level_threshold.sql` |

## I. Regras implícitas em mensagens de erro/validação

| Mensagem | Arquivo |
|---|---|
| ${msg}: esperado ${JSON.stringify(b)} obtido ${JSON.stringify(a)} | `scripts/ai-context/cenarios.mjs` |
| exec_sql falhou em ${m.arquivo} (${o.nome}): ${resposta.status} ${await resposta.text()} | `scripts/ci/verificar-schema.mjs` |
| tipo desconhecido no manifesto:  | `scripts/ci/verificar-schema.mjs` |
| Credencial ausente: defina SUPABASE_DB_URL ou DB_PASSWORD no ambiente. | `scripts/diagnostico/check-cfmlmc-db.mjs` |
| Credencial ausente: defina SUPABASE_SERVICE_ROLE_KEY no ambiente. | `scripts/diagnostico/check-data.mjs` |
| Credencial ausente: defina SUPABASE_DB_URL ou DB_PASSWORD no ambiente. | `scripts/diagnostico/check-rls.mjs` |
| Credencial ausente: defina SUPABASE_DB_URL ou DB_PASSWORD no ambiente. | `scripts/diagnostico/inspect-schema.mjs` |
| Credencial ausente: defina SUPABASE_ANON_KEY no ambiente. | `scripts/diagnostico/test-api-direct.mjs` |
| Credencial ausente: defina SUPABASE_SERVICE_ROLE_KEY no ambiente. | `scripts/diagnostico/test-api-direct.mjs` |
| Credencial ausente: defina SUPABASE_ANON_KEY no ambiente. | `scripts/diagnostico/test-auth-flow.mjs` |
| Credencial ausente: defina SUPABASE_SERVICE_ROLE_KEY no ambiente. | `scripts/diagnostico/test-auth-flow.mjs` |
| Credencial ausente: defina SUPABASE_ANON_KEY no ambiente. | `scripts/diagnostico/test-authenticated-queries.mjs` |
| Credencial ausente: defina SUPABASE_SERVICE_ROLE_KEY no ambiente. | `scripts/diagnostico/test-authenticated-queries.mjs` |
| Credencial ausente: defina SUPABASE_ANON_KEY no ambiente. | `scripts/diagnostico/test-call-volume-rpc.mjs` |
| Credencial ausente: defina SUPABASE_SERVICE_ROLE_KEY no ambiente. | `scripts/diagnostico/test-call-volume-rpc.mjs` |
| Credencial ausente: defina SUPABASE_ANON_KEY no ambiente. | `scripts/diagnostico/test-dashboard-rpcs.mjs` |
| Credencial ausente: defina SUPABASE_SERVICE_ROLE_KEY no ambiente. | `scripts/diagnostico/test-dashboard-rpcs.mjs` |
| Credencial ausente: defina SUPABASE_ANON_KEY no ambiente. | `scripts/diagnostico/test-rls-access.mjs` |
| Credencial ausente: defina SUPABASE_DB_URL ou DB_PASSWORD no ambiente. | `scripts/diagnostico/test-rls-access.mjs` |
| Credencial ausente: defina SUPABASE_ANON_KEY no ambiente. | `scripts/diagnostico/test-validate-ip.mjs` |
| Credencial ausente: defina SUPABASE_SERVICE_ROLE_KEY no ambiente. | `scripts/diagnostico/test-validate-ip.mjs` |
| --entrada exige o caminho do arquivo com a resposta do banco.sql | `scripts/inventario/gerar-banco.mjs` |
| Management API ${caminho} respondeu HTTP ${res.status} | `scripts/inventario/gerar-banco.mjs` |
| SUPABASE_PROJECT_REF=${ref} nao e o banco oficial (${PROJETO_OFICIAL}). | `scripts/inventario/gerar-banco.mjs` |
| a resposta nao parece ser do banco oficial: ${comuns} tabelas em comum com o manifesto  | `scripts/inventario/gerar-banco.mjs` |
| a resposta nao parece ser do banco oficial: maior versao do ledger ${max} e menor que o limite  | `scripts/inventario/gerar-banco.mjs` |
| a resposta nao traz resumo.ledger_versao_max/ledger_registros; rode o banco.sql atual. | `scripts/inventario/gerar-banco.mjs` |
| a saida tem algo com cara de credencial; nada foi gravado. Revise banco.sql. | `scripts/inventario/gerar-banco.mjs` |
| entrada sem as chaves: ${faltando.join( | `scripts/inventario/gerar-banco.mjs` |
| entrada sem tabelas | `scripts/inventario/gerar-banco.mjs` |
| format_version ${dado.format_version} desconhecido (esperado 1) | `scripts/inventario/gerar-banco.mjs` |
| sem --entrada e sem SUPABASE_ACCESS_TOKEN: nada para ler (veja o cabecalho do script). | `scripts/inventario/gerar-banco.mjs` |
| sem foto independente do banco para conferir a origem: nem supabase/schema-manifest.json nem ${TYPES_TS} | `scripts/inventario/gerar-banco.mjs` |
| ripgrep (rg) falhou com exit ${status}; o inventário não foi gerado. | `scripts/inventario/gerar-repo.mjs` |
| ripgrep (rg) não encontrado; o inventário não pode ser gerado com segurança. | `scripts/inventario/gerar-repo.mjs` |
| O teste offline não permite consultas ao banco | `scripts/supabase_snapshot/test_snapshot.py` |
| banco indisponível na fixture | `scripts/supabase_snapshot/test_snapshot.py` |
| catálogo indisponível na fixture | `scripts/supabase_snapshot/test_snapshot.py` |
| permission denied for schema auth | `scripts/supabase_snapshot/test_snapshot.py` |
| relation  | `scripts/supabase_snapshot/test_snapshot.py` |
| statement timeout simulado | `scripts/supabase_snapshot/test_snapshot.py` |
| view removida depois da consulta ao catálogo | `scripts/supabase_snapshot/test_snapshot.py` |
| view sem permissão na fixture | `scripts/supabase_snapshot/test_snapshot.py` |
| >{stagesError}</span>}        {pendingStage && (         <div           className= | `src/components/accounts/AccountJourneyControl.tsx` |
| Erro ao carregar trunks | `src/components/admin/extensions/BulkAssignTrunkDialog.tsx` |
| Falha ao atribuir trunk | `src/components/admin/extensions/BulkAssignTrunkDialog.tsx` |
| Falha ao vincular | `src/components/admin/extensions/SeletorColaborador.tsx` |
| ; import { Badge } from  | `src/components/admin/webhook-health/WebhookSecretsCard.tsx` |
| O navegador bloqueou a cópia | `src/components/admin/webhook-health/WebhookSecretsCard.tsx` |
| Analise a transcricao antes de marcar como resolvida | `src/components/ai/AICallAnalysis.tsx` |
| Data do retorno inválida | `src/components/ai/AICallAnalysis.tsx` |
| Erro na análise | `src/components/ai/AICallAnalysis.tsx` |
| Nao foi possivel gravar a triagem | `src/components/ai/AICallAnalysis.tsx` |
| Preencha nome, telefone e data do retorno | `src/components/ai/AICallAnalysis.tsx` |
| Retorno agendado, mas a triagem nao foi gravada | `src/components/ai/AICallAnalysis.tsx` |
| Transcrição vazia | `src/components/ai/AICallAnalysis.tsx` |
| ; import {   Dialog,   DialogContent,   DialogDescription,   DialogFooter,   DialogHeader,   DialogTitle,   DialogTrigger, } from  | `src/components/auth/PasskeyManager.tsx` |
| Senha comprometida detectada | `src/components/auth/PasswordStrength.tsx` |
| Cadastre e selecione uma pesquisa antes de enviar | `src/components/call-library/SurveysPanel.tsx` |
| Informe o nome da pesquisa | `src/components/call-library/SurveysPanel.tsx` |
| Nenhuma linha atualizada | `src/components/callbacks/CallbackNotificationBadge.tsx` |
| Não foi possível concluir o retorno | `src/components/callbacks/CallbackNotificationBadge.tsx` |
|  className= | `src/components/callbacks/ScheduledCallbacksList.tsx` |
| Callback em ${minutesUntil} minutos! | `src/components/callbacks/ScheduledCallbacksList.tsx` |
| A chamada foi encerrada, mas não foi possível salvar o histórico | `src/components/calls/ActiveCallBar.tsx` |
| Erro ao gerar resumo, salvando sem resumo | `src/components/calls/ActiveCallBar.tsx` |
| Não foi possível alterar a saída de áudio | `src/components/calls/AudioOutputSelector.tsx` |
| ; import { avisoDeEquipe, useMinhaEquipe } from  | `src/components/calls/AvisoDeEquipe.tsx` |
|  className= | `src/components/calls/CrmSuggestionsCard.tsx` |
| Não foi possível ler a transcrição desta chamada | `src/components/calls/CrmSuggestionsCard.tsx` |
| Não foi possível traduzir o resumo | `src/components/calls/MeetingSummaryCard.tsx` |
|  className= | `src/components/calls/NextBestActionPanel.tsx` |
|  className= | `src/components/calls/TransferCallDialog.tsx` |
| ; import { Button } from  | `src/components/calls/UnifiedSoftphone.tsx` |
| Digite um número WhatsApp para ligar | `src/components/calls/UnifiedSoftphone.tsx` |
| Digite um número para ligar | `src/components/calls/UnifiedSoftphone.tsx` |
| Falha ao conectar ao servidor SIP | `src/components/calls/UnifiedSoftphone.tsx` |
| Falha ao salvar a gravação | `src/components/calls/UnifiedSoftphone.tsx` |
| Microfone indisponível | `src/components/calls/UnifiedSoftphone.tsx` |
| Máximo de 3 chamadas simultâneas atingido | `src/components/calls/UnifiedSoftphone.tsx` |
| Não foi possível iniciar a chamada | `src/components/calls/UnifiedSoftphone.tsx` |
| Não foi possível iniciar a gravação | `src/components/calls/UnifiedSoftphone.tsx` |
|  className= | `src/components/chat-widget/ChatConversation.tsx` |
| Falha ao gerar plano | `src/components/coaching/CoachingCopilotCard.tsx` |
| Erro ao adicionar feriado | `src/components/compliance/HolidaysManager.tsx` |
| Código de região já existe | `src/components/compliance/calling-hours/useCallingHoursManager.ts` |
| Erro ao criar | `src/components/compliance/calling-hours/useCallingHoursManager.ts` |
| Erro ao salvar | `src/components/compliance/calling-hours/useCallingHoursManager.ts` |
| Falha ao alterar status | `src/components/compliance/calling-hours/useCallingHoursManager.ts` |
| Falha ao excluir | `src/components/compliance/calling-hours/useCallingHoursManager.ts` |
| Não foi possível verificar o horário agora | `src/components/compliance/calling-hours/useCallingHoursManager.ts` |
| Você não tem permissão para criar regiões | `src/components/compliance/calling-hours/useCallingHoursManager.ts` |
|  className= | `src/components/compliance/dnc/ReconcileDNCDialog.tsx` |
| Erro ao analisar perfil | `src/components/contacts/ContactDetailSheet.tsx` |
|  className= | `src/components/contacts/CustomerJourneyTimeline.tsx` |
|  className= | `src/components/contacts/SavedFiltersBar.tsx` |
| Erro ao sincronizar com o CRM | `src/components/contacts/useContatosSync.ts` |
| Não foi possível registrar uso | `src/components/conversation-intelligence/BattleCardAlert.tsx` |
|  className= | `src/components/dashboard/ActiveCallsRealtime.tsx` |
|  className= | `src/components/dashboard/HoldTrendChart.tsx` |
| Não foi possível copiar o número | `src/components/dashboard/RecentCalls.tsx` |
|  className= | `src/components/dialer/DialerControlPanel.tsx` |
| Não foi possível mudar ${rotulo.toLowerCase()} na chamada | `src/components/dialer/DialerControlPanel.tsx` |
|  className= | `src/components/dialer/PredictiveDialerPanel.tsx` |
| Erro ao priorizar contato | `src/components/dialer/PredictiveDialerPanel.tsx` |
| >       <Card className= | `src/components/error-boundary/ChunkOutdatedFallback.tsx` |
| >           <div className= | `src/components/error-boundary/ErrorBoundary.tsx` |
| >         <Card className= | `src/components/error-boundary/ErrorBoundary.tsx` |
|  className= | `src/components/gamification/AgentGoalsProgress.tsx` |
| Não foi possível encerrar a sessão | `src/components/layout/CommandPalette.tsx` |
| Falha ao carregar ranking de agentes | `src/components/network/AgentQualityRanking.tsx` |
| Não foi possível copiar | `src/components/network/ExecutiveSummaryDialog.tsx` |
| Falha ao marcar alertas como lidos | `src/components/network/QualityAlertsCard.tsx` |
| Não foi possível carregar alertas de qualidade | `src/components/network/QualityAlertsCard.tsx` |
| Não foi possível registrar a leitura | `src/components/network/QualityForecastCard.tsx` |
| Não foi possível carregar o heatmap | `src/components/network/QualityHeatmap.tsx` |
| Historico indisponivel: o painel de recomendacoes nao carregou. | `src/components/network/RecommendationInsightsCard.tsx` |
| HTTP ${res.status} | `src/components/network/SlaReportCards.tsx` |
| Não foi possível carregar relatório SLA | `src/components/network/SlaReportCards.tsx` |
| Nao foi possivel auto-aplicar a recomendacao | `src/components/network/VoipRecommendationsPanel.tsx` |
| Nenhum alerta pendente para reconhecer | `src/components/network/VoipRecommendationsPanel.tsx` |
| Não foi possível aplicar a recomendação | `src/components/network/VoipRecommendationsPanel.tsx` |
| Erro no microfone | `src/components/network/VoipVoiceQAPanel.tsx` |
| Falha ao consultar IA | `src/components/network/VoipVoiceQAPanel.tsx` |
| Pergunta muito curta | `src/components/network/VoipVoiceQAPanel.tsx` |
| ; import {   Select,   SelectContent,   SelectItem,   SelectTrigger,   SelectValue, } from  | `src/components/park/ParkOrbitFormDialog.tsx` |
| Erro ao carregar configurações | `src/components/queue-alerts/useQueueMetricsSettings.ts` |
| Erro ao inicializar configurações | `src/components/queue-alerts/useQueueMetricsSettings.ts` |
| Erro ao salvar configurações | `src/components/queue-alerts/useQueueMetricsSettings.ts` |
| ; import { AlertTriangle } from  | `src/components/queues/QueueFormDialog.tsx` |
| ; import {   Select,   SelectContent,   SelectItem,   SelectTrigger,   SelectValue, } from  | `src/components/ringgroups/RingGroupFormDialog.tsx` |
| ; import { Button } from  | `src/components/security/NotificationPermissionBanner.tsx` |
|                        className= | `src/components/security-alerts/VirtualTimeline.tsx` |
|  && (                 <AlertRow alert={row.alert} onSelect={onSelect} onMarkRead={onMarkRead} />               )}               {row.kind ===  | `src/components/security-alerts/VirtualTimeline.tsx` |
| , day, alert: a, key:  | `src/components/security-alerts/VirtualTimeline.tsx` |
| ; day: string; alert: SecurityNotification; key: string }   \| { kind:  | `src/components/security-alerts/VirtualTimeline.tsx` |
|  className= | `src/components/security-alerts/WebhookConfigDialog.tsx` |
| Não foi possível copiar | `src/components/security-alerts/WebhookHistoryEntryRow.tsx` |
| O navegador bloqueou a cópia; selecione o texto manualmente | `src/components/settings/ChatWidgetSettings.tsx` |
| Nao foi possivel processar a fila agora | `src/components/settings/FilaCrmStatus.tsx` |
| Nao foi possivel salvar a configuracao de log | `src/components/settings/IntegracoesCrm.tsx` |
| ${fnName} executado, mas a auditoria não registrou a ação | `src/components/settings/SystemMaintenancePanel.tsx` |
| Erro ao executar ${fnName} | `src/components/settings/SystemMaintenancePanel.tsx` |
|  className= | `src/components/supervisor/QueueTrendChart.tsx` |
| Digite um nome para o perfil | `src/components/supervisor/SoundProfileManager.tsx` |
| Não foi possível guardar o perfil neste navegador | `src/components/supervisor/SoundProfileManager.tsx` |
|              className= | `src/components/supervisor/SupervisorPanel.tsx` |
| ; import { useLiveTranslation } from  | `src/components/translation/LiveTranslationPanel.tsx` |
|  className={cn(alertVariants({ variant }), className)} {...props} /> )); Alert.displayName =  | `src/components/ui/alert.tsx` |
| useFormField should be used within <FormField> | `src/components/ui/form.tsx` |
| useSidebar must be used within a SidebarProvider. | `src/components/ui/sidebar.tsx` |
| useAuthContext must be used within an AuthProvider | `src/contexts/AuthContext.tsx` |
| useCallContext must be used within CallProvider | `src/contexts/CallContext.tsx` |
| useReauthContext must be used within a ReauthProvider | `src/contexts/ReauthContext.tsx` |
| useSipContext must be used within SipProvider | `src/contexts/SipContext.tsx` |
| useTheme must be used within ThemeProvider | `src/contexts/ThemeContext.tsx` |
| Esta conta foi alterada por outro usuario. Recarregue antes de salvar. | `src/hooks/useAccountJourney.ts` |
| Etapa alterada, mas o historico nao foi registrado | `src/hooks/useAccountJourney.ts` |
| Falha ao alterar a etapa da conta | `src/hooks/useAccountJourney.ts` |
| Falha ao carregar o historico da jornada | `src/hooks/useAccountJourney.ts` |
| Esta conta foi alterada por outro usuário. Recarregando... | `src/hooks/useAccounts.ts` |
| Falha ao atualizar conta | `src/hooks/useAccounts.ts` |
| Falha ao carregar contas | `src/hooks/useAccounts.ts` |
| Falha ao criar conta | `src/hooks/useAccounts.ts` |
| Falha ao detectar risco de churn | `src/hooks/useAccounts.ts` |
| Falha ao recalcular health | `src/hooks/useAccounts.ts` |
| Erro ao carregar dados dos agentes | `src/hooks/useAgentRanking.ts` |
| Erro ao criar dados de teste | `src/hooks/useAgentRanking.ts` |
| Erro ao salvar metas | `src/hooks/useAgentRanking.ts` |
| Meta atingida, mas a notificação não foi registrada | `src/hooks/useAgentRanking.ts` |
| Só o gestor direto ou o administrador muda a meta desta pessoa | `src/hooks/useAgentRanking.ts` |
| Erro ao atualizar status | `src/hooks/useAgentStatus.ts` |
| Erro ao consultar a sessão de teste | `src/hooks/useAlerts.ts` |
| Erro ao criar alertas de teste | `src/hooks/useAlerts.ts` |
| Erro ao criar sessão de teste | `src/hooks/useAlerts.ts` |
| Erro ao verificar alertas | `src/hooks/useAlerts.ts` |
| Falha ao aplicar remediação automática | `src/hooks/useAnomalyRemediation.ts` |
| Resposta vazia da remediação | `src/hooks/useAnomalyRemediation.ts` |
| Sem ação automática mapeada | `src/hooks/useAnomalyRemediation.ts` |
| Arquivo muito grande | `src/hooks/useAvatar.ts` |
| Erro ao enviar a foto | `src/hooks/useAvatar.ts` |
| Erro ao remover a foto | `src/hooks/useAvatar.ts` |
| Formato não suportado | `src/hooks/useAvatar.ts` |
| Sessão expirada | `src/hooks/useAvatar.ts` |
| Erro ao recomputar | `src/hooks/useBestTimeToContact.ts` |
| Erro ao carregar histórico de bloqueios | `src/hooks/useBlockedAccessLogs.ts` |
| Erro ao adicionar etapa | `src/hooks/useCadences.ts` |
| Erro ao atualizar cadência | `src/hooks/useCadences.ts` |
| Erro ao atualizar etapa | `src/hooks/useCadences.ts` |
| Erro ao atualizar inscrição | `src/hooks/useCadences.ts` |
| Erro ao criar cadência | `src/hooks/useCadences.ts` |
| Erro ao excluir cadência | `src/hooks/useCadences.ts` |
| Erro ao excluir etapa | `src/hooks/useCadences.ts` |
| Erro ao inscrever contato | `src/hooks/useCadences.ts` |
| Esta cadência foi alterada por outro usuário. Recarregando... | `src/hooks/useCadences.ts` |
| Esta chamada já foi retirada ou expirou. | `src/hooks/useCallPark.ts` |
| Esta órbita está desativada. | `src/hooks/useCallPark.ts` |
| Sessão expirada. Entre novamente. | `src/hooks/useCallPark.ts` |
| Órbita não encontrada. | `src/hooks/useCallPark.ts` |
| Erro ao adicionar à playlist | `src/hooks/useCallPlaylists.ts` |
| Erro ao criar playlist | `src/hooks/useCallPlaylists.ts` |
| Não foi possível alterar o status da fila | `src/hooks/useCallQueues.ts` |
| Não foi possível atualizar a fila | `src/hooks/useCallQueues.ts` |
| Não foi possível criar a fila | `src/hooks/useCallQueues.ts` |
| Não foi possível remover a fila | `src/hooks/useCallQueues.ts` |
| Falha ao consultar IA | `src/hooks/useChatbot.ts` |
| Falha ao carregar sinais de churn | `src/hooks/useChurnRisk.ts` |
| Falha ao resolver sinal | `src/hooks/useChurnRisk.ts` |
| Nao foi possivel resolver: ${error.message} | `src/hooks/useClientErrors.ts` |
| Não foi possível gerar as recomendações. | `src/hooks/useCoaching.ts` |
| Erro ao atribuir coaching | `src/hooks/useCoachingAssignments.ts` |
| Erro ao concluir | `src/hooks/useCoachingAssignments.ts` |
| Erro ao gerar trilhas | `src/hooks/useCoachingTrack.ts` |
| Erro ao registrar consentimento | `src/hooks/useConsent.ts` |
| Não foi possível marcar o alerta como lido | `src/hooks/useContactAlerts.ts` |
| Não foi possível marcar o alerta como resolvido | `src/hooks/useContactAlerts.ts` |
| Não foi possível marcar os alertas como lidos | `src/hooks/useContactAlerts.ts` |
| Não foi possível remover o alerta | `src/hooks/useContactAlerts.ts` |
| Não foi possível verificar novos alertas | `src/hooks/useContactAlerts.ts` |
| Dados inválidos | `src/hooks/useContacts.ts` |
| Erro ao buscar contato por telefone | `src/hooks/useContacts.ts` |
| Erro ao carregar histórico de interações | `src/hooks/useContacts.ts` |
| Erro ao carregar lista de contatos | `src/hooks/useContacts.ts` |
| Erro ao remover contato | `src/hooks/useContacts.ts` |
| Este contato foi alterado por outro usuário. Recarregando... | `src/hooks/useContacts.ts` |
| ID de contato inválido | `src/hooks/useContacts.ts` |
| Não foi possível registrar a interação no histórico do contato | `src/hooks/useContacts.ts` |
| Conversa não atualizada: sem permissão ou conversa inexistente | `src/hooks/useConversations.ts` |
| Falha ao atualizar | `src/hooks/useConversations.ts` |
| Falha ao enviar mensagem | `src/hooks/useConversations.ts` |
| Mensagem enviada, mas a conversa não foi atualizada na lista. Recarregue antes de continuar. | `src/hooks/useConversations.ts` |
| Mensagem registrada na conversa, mas NÃO entregue ao cliente: este canal não tem provedor de envio integrado. | `src/hooks/useConversations.ts` |
| callSessionId ausente | `src/hooks/useCrmFieldSuggestions.ts` |
| Erro ao adicionar | `src/hooks/useDNCCompliance.ts` |
| Erro ao atualizar | `src/hooks/useDNCCompliance.ts` |
| Erro ao remover | `src/hooks/useDNCCompliance.ts` |
| Erro ao salvar | `src/hooks/useDNCCompliance.ts` |
| Erro ao atualizar meta | `src/hooks/useDashboardGoals.ts` |
| Erro ao carregar metas | `src/hooks/useDashboardGoals.ts` |
| Erro ao excluir meta | `src/hooks/useDashboardGoals.ts` |
| Erro ao salvar meta | `src/hooks/useDashboardGoals.ts` |
| Preencha todos os campos obrigatórios | `src/hooks/useDashboardGoals.ts` |
| Erro ao atualizar | `src/hooks/useDeals.ts` |
| Erro ao calcular health | `src/hooks/useDeals.ts` |
| Erro ao carregar oportunidades | `src/hooks/useDeals.ts` |
| Erro ao criar oportunidade | `src/hooks/useDeals.ts` |
| Esta oportunidade foi alterada por outro usuário. Recarregando... | `src/hooks/useDeals.ts` |
| Numero pronto para discar, mas o contato nao foi registrado. | `src/hooks/useDeepLinkTelefone.ts` |
| Telefone invalido no link | `src/hooks/useDeepLinkTelefone.ts` |
| Limite de ${MAX_FAVORITES} favoritos atingido | `src/hooks/useDialerFavorites.ts` |
| Não foi possível remover o favorito | `src/hooks/useDialerFavorites.ts` |
| Não foi possível salvar a etiqueta | `src/hooks/useDialerFavorites.ts` |
| Não foi possível salvar a nova ordem | `src/hooks/useDialerFavorites.ts` |
| Sessão expirada | `src/hooks/useDialerFavorites.ts` |
| Falha ao atualizar status | `src/hooks/useExtensionsAdmin.ts` |
| Não foi possível tirar a medalha | `src/hooks/useGamification.ts` |
| Configurações não atualizadas | `src/hooks/useGeoBlocking.ts` |
| Erro ao remover país | `src/hooks/useGeoBlocking.ts` |
| Erro ao validar IP | `src/hooks/useGeoBlocking.ts` |
| IP bloqueado | `src/hooks/useGeoBlocking.ts` |
| País não encontrado | `src/hooks/useGeoBlocking.ts` |
| Erro ao carregar histórico de violações | `src/hooks/useGoalViolations.ts` |
| Status: ${status} | `src/hooks/useHealthCheck.ts` |
| Timeout | `src/hooks/useHealthCheck.ts` |
| Notificações não suportadas | `src/hooks/useHoldReminder.ts` |
| Permissão negada | `src/hooks/useHoldReminder.ts` |
| ⚠️ Alerta de Tempo em Espera | `src/hooks/useHoldReminder.ts` |
| 🚨 Alerta Crítico de Espera | `src/hooks/useHoldReminder.ts` |
| Erro ao adicionar IP | `src/hooks/useIPWhitelist.ts` |
| Erro ao atualizar restrição | `src/hooks/useIPWhitelist.ts` |
| Erro ao carregar dados | `src/hooks/useIPWhitelist.ts` |
| Erro ao remover IP | `src/hooks/useIPWhitelist.ts` |
| Este IP já está configurado para este usuário | `src/hooks/useIPWhitelist.ts` |
| Este IP já está na whitelist | `src/hooks/useIPWhitelist.ts` |
| IP é obrigatório | `src/hooks/useIPWhitelist.ts` |
| Usuário e IP são obrigatórios | `src/hooks/useIPWhitelist.ts` |
| ${ok} de ${pendentes} artigos reindexados; ${falhas.length} falharam | `src/hooks/useKnowledgeBase.ts` |
| Falha ao reindexar a busca semântica | `src/hooks/useKnowledgeBase.ts` |
| Falha ao salvar artigo | `src/hooks/useKnowledgeBase.ts` |
| Configure o servidor LDAP primeiro | `src/hooks/useLDAPSync.ts` |
| Falha na conexão: ${result.error ??  | `src/hooks/useLDAPSync.ts` |
| Preencha servidor e Base DN | `src/hooks/useLDAPSync.ts` |
| Sincronização falhou: ${result.error ??  | `src/hooks/useLDAPSync.ts` |
| Erro ao registrar conclusão | `src/hooks/useLearning.ts` |
| Assistência ao vivo sem inteligência artificial | `src/hooks/useLiveAssist.ts` |
| Código inválido | `src/hooks/useMFA.ts` |
| Erro ao configurar SMS | `src/hooks/useMFA.ts` |
| Erro ao configurar TOTP | `src/hooks/useMFA.ts` |
| Erro ao remover fator | `src/hooks/useMFA.ts` |
| Erro ao salvar configurações | `src/hooks/useMFA.ts` |
| Resumo inexistente | `src/hooks/useMeetingSummary.ts` |
| callSessionId ausente | `src/hooks/useMeetingSummary.ts` |
| Chamada bloqueada por compliance | `src/hooks/useMultiChannelCall.ts` |
| Erro ao adicionar dispositivo | `src/hooks/useMultiDeviceRing.ts` |
| Erro ao salvar preferências | `src/hooks/useNotificationPreferences.ts` |
| Not authenticated | `src/hooks/useNotificationPreferences.ts` |
| Contato ${queueItem.name \|\| queueItem.phone} pulado | `src/hooks/usePredictiveDialer.ts` |
| Discagem não iniciada para ${queueItem.name \|\| queueItem.phone} | `src/hooks/usePredictiveDialer.ts` |
| Erro ao adicionar à fila | `src/hooks/usePredictiveDialer.ts` |
| Erro ao carregar campanhas | `src/hooks/usePredictiveDialer.ts` |
| … +313 linhas — lista completa em `context.json` | |

## J. Controle de acesso no código (checagens de perfil/permissão)

| Valor comparado | Arquivo |
|---|---|
| `supervisor` | `src/components/alerts/CallAlertsList.tsx` |
| `user` | `src/components/calls/softphone/ActiveCallDisplay.tsx` |
| `admin` | `src/components/layout/AppLayout.tsx` |
| `supervisor` | `src/components/layout/AppLayout.tsx` |
| `admin` | `src/components/layout/AppSidebar.tsx` |
| `profile` | `src/components/layout/AppSidebar.tsx` |
| `role` | `src/components/layout/MobileBottomNav.tsx` |
| `denied` | `src/components/security/NotificationPermissionBanner.tsx` |
| `granted` | `src/components/security/NotificationPermissionBanner.tsx` |
| `authState` | `src/hooks/useAuth.ts` |
| `granted` | `src/hooks/useCriticalAlertNotifications.ts` |
| `granted` | `src/hooks/useHoldReminder.ts` |
| `granted` | `src/hooks/useNotifications.ts` |
| `granted` | `src/hooks/useRealtimeHoldAlerts.ts` |
| `granted` | `src/hooks/useSecurityNotifications.ts` |
| `admin` | `src/hooks/useUnreadConflicts.ts` |
| `supervisor` | `src/hooks/useUnreadConflicts.ts` |
| `default` | `src/lib/incoming-call-alert.ts` |
| `granted` | `src/lib/incoming-call-alert.ts` |
| `agent` | `src/lib/talkRatio.ts` |
| `customer` | `src/lib/talkRatio.ts` |
| `role` | `src/lib/talkRatio.ts` |
| `supervisor` | `src/pages/CallHistory.tsx` |
| `supervisor` | `src/pages/CallPark.tsx` |
| `supervisor` | `src/pages/CallQueues.tsx` |
| `admin` | `src/pages/Index.tsx` |
| `supervisor` | `src/pages/Index.tsx` |
| `admin` | `src/pages/Knowledge.tsx` |
| `supervisor` | `src/pages/Knowledge.tsx` |
| `admin` | `src/pages/Permissions.tsx` |
| `permissionId` | `src/pages/Permissions.tsx` |
| `role` | `src/pages/Permissions.tsx` |
| `supervisor` | `src/pages/Renewals.tsx` |
| `supervisor` | `src/pages/RingGroups.tsx` |
| `admin` | `src/pages/SecurityMonitoring.tsx` |
| `admin` | `src/pages/SecurityReport.tsx` |
| `supervisor` | `src/pages/SuccessPlans.tsx` |
| `string` | `src/pages/roles/RoleAuditTrail.tsx` |
| `admin` | `src/pages/roles/RoleStatsCards.tsx` |
| `agent` | `src/pages/roles/RoleStatsCards.tsx` |
| `supervisor` | `src/pages/roles/RoleStatsCards.tsx` |
| `viewer` | `src/pages/roles/RoleStatsCards.tsx` |
| `role` | `supabase/functions/_shared/auth.ts` |
| `string` | `supabase/functions/_shared/auth.ts` |
| `agent` | `supabase/functions/analyze-talk-ratio/index.ts` |
| `customer` | `supabase/functions/analyze-talk-ratio/index.ts` |
| `role` | `supabase/functions/analyze-talk-ratio/index.ts` |
| `admin` | `supabase/functions/data-lake-flush/index.ts` |
| `admin` | `supabase/migrations/20261123000200_fix_has_role_oracle_and_debug_tables.sql` |

## K. Testes como especificação (5654 testes em 661 arquivos — nomes completos em `context.json`)

| Arquivo | Testes | Exemplos do que o sistema DEVE fazer |
|---|---|---|
| `supabase/functions/_shared/promo-tarefas/contrato.test.ts` | 75 | o registro tem os 97 contratos da espinha e dos acrescimos · cada contrato diz quem e o dono e para quem vai · tipo ou versao sem contrato registrado levanta erro (nunca passa calado) · pedido.criado com todos os ids e aprovado … |
| `src/lib/__tests__/validation-schemas.test.ts` | 67 | Primitive Schemas · uuidSchema accepts valid UUID · uuidSchema rejects invalid · emailSchema accepts valid email … |
| `src/lib/__tests__/mock-data-integrity.test.ts` | 62 | Mock Data Integrity · Contacts · has at least 5 contacts · all contacts have required fields … |
| `src/lib/__tests__/export-audit-notifications.test.ts` | 48 | Export Column Formatting · format function transforms dates · format function handles numbers · format function handles zero … |
| `src/lib/__tests__/error-boundaries.test.tsx` | 42 | ErrorBoundary: Normal rendering · renders children when no error occurs · renders multiple children · ErrorBoundary: Error catching (full mode) … |
| `src/lib/__tests__/fixes-exhaustive.test.ts` | 38 | generateBackupCodes (CSPRNG) · returns exactly 10 codes · all codes are 6 characters long · all codes use only Crockford alphabet characters … |
| `src/lib/__tests__/utilities-comprehensive.test.ts` | 37 | Password Strength · rates empty password as very weak · rates short password as weak · rates 8-char mixed as reasonable … |
| `src/lib/__tests__/accessibility-improvements.test.ts` | 36 | Accessibility: Dashboard page (Index.tsx) · main element has aria-label · stats section has aria-label for metrics · active calls section has aria-label … |
| `supabase/functions/_shared/__tests__/contrato_test.ts` | 33 | campo devolve field, message e o alias error identico a message · fieldErrorsFromZod une caminho aninhado por ponto · fieldErrorsFromZod usa _body para erro sem caminho (falha na raiz) · fieldErrorsFromZod nunca devolve lista vazia (strict com chave desconhecida) … |
| `src/hooks/__tests__/useKnowledgeBase.coverage.test.tsx` | 31 | useKbCategories · returns published categories · surfaces a query error · useKbArticles … |
| `supabase/functions/_shared/promo-tarefas/horasUteis.test.ts` | 30 | somarDiasUteis / subtrairDiasUteis: fim de semana não conta: sexta + 1 = segunda; sábado + 1 = segunda · somarDiasUteis / subtrairDiasUteis: feriado no meio da semana é pulado · somarDiasUteis / subtrairDiasUteis: feriado na sexta + na segunda: quinta + 1 = terça · somarDiasUteis / subtrairDiasUteis: virada de ano: 31/12 + 1 = 02/01 com 01/01 feriado … |
| `src/hooks/__tests__/useBusinessLogic.test.ts` | 28 | Hold Alert Type Consistency · useRealtimeHoldAlerts filters for hold_time_exceeded matching edge function · Hold reminder configuration logic · valid reminder intervals are 15, 30, 60 … |
| `supabase/functions/_shared/promo-tarefas/contrato.endpoints.test.ts` | 28 | tarefas-api válido: listar e atualizar passam, com resposta de forma fixa · tarefas-api válido: desde_seq ausente, negativo ou texto vira 0 (como sempre foi) · tarefas-api válido: chave fora do contrato é descartada, não recusada · tarefas-api: acao ausente, null, tipo errado, vazia ou desconhecida → 422 acao_desconhecida … |
| `src/lib/__tests__/dashboard-integration.test.ts` | 27 | Dashboard Integration: All improvements present in Index.tsx · imports memoized StatsCard · loads memoized CallVolumeChart on demand · imports SectionBoundary … |
| `supabase/functions/webhook-handler/__tests__/contrato.test.ts` | 27 | V1 - caso 1: payload valido e aceito · V1 - caso 1: payload valido com campos extras (catchall) e aceito · V1 - caso 2: campo obrigatorio ausente (type) -> 422 apontando o campo · V1 - caso 2: campo obrigatorio ausente (id) -> 422 apontando o campo … |
| `src/hooks/__tests__/useWebAuthn.coverage.test.tsx` | 26 | useWebAuthn · loads passkeys and reports support on mount · handles loadPasskeys error path · does not load when no user … |
| `src/lib/__tests__/agent-assist-utils.test.ts` | 26 | agent-assist-utils · rankSignals · ordena por prioridade × confiança · lida com array vazio … |
| `src/lib/__tests__/call-park.test.ts` | 25 | call-park :: clampInt · nunca lança e respeita a faixa · tolera símbolos, objetos sem primitivo e NaN · call-park :: normalizeOrbitDraft … |
| `src/lib/__tests__/logger.test.ts` | 25 | Logger Module · Basic logging methods · logger.debug calls console.debug · logger.info calls console.info … |
| `supabase/functions/_shared/promo-tarefas/envelope.test.ts` | 25 | lerChaves: vazio nao devolve chave nenhuma (fail-closed) · lerChaves: formato v1 (texto e virgula) continua valendo · lerChaves: JSON com nomes · lerChaves: JSON por sistema vira sistema.nome … |
| `src/hooks/__tests__/useDeepLinkTelefone.test.tsx` | 24 | normalizarTelefoneDeepLink · mantem E.164 que já chega pronto · normaliza celular com máscara · normaliza fixo de 10 dígitos … |
| `src/hooks/__tests__/usePredictiveDialer.coverage.test.tsx` | 24 | usePredictiveDialer · fetches campaigns on mount and exposes API · handles fetchCampaigns error branch · fetchQueue success and error branches … |
| `src/lib/__tests__/dialer-tags-and-ringtone.test.ts` | 23 | normalizeTag · sempre devolve null ou string válida para o CHECK do banco · é idempotente · rejeita entradas não textuais e vazias … |
| `src/lib/__tests__/queue-audio.test.ts` | 23 | queue-audio :: clampNumber · nunca lança e respeita a faixa para qualquer entrada · tolera símbolos e objetos sem conversão primitiva · queue-audio :: sanitizeFileName … |
| `src/hooks/__tests__/useConversations.coverage.test.tsx` | 22 | useConversations · fetches with filters applied · handles fetch error · useConversationMessages … |
| `src/hooks/__tests__/useRingtoneSettings.test.tsx` | 22 | useRingtoneSettings · aplica o valor local na montagem · perfil remoto vence o local e devolve ao storage · volume acima da faixa vindo do banco e limitado a 1 … |
| `src/lib/__tests__/performance-optimizations.test.ts` | 22 | Performance: React.memo wrapping · ${name} is wrapped with React.memo · ${name} imports memo from react · ${name} exports as named export with memo … |
| `src/lib/__tests__/queue-metrics.test.ts` | 22 | serviceLevel · devolve null para lista vazia · conta atendida dentro do limiar como 100% · limiar e inclusivo … |
| `src/lib/__tests__/ring-group.test.ts` | 22 | sanitizeExtension · sempre produz null ou uma string aceita pelo CHECK do banco · descarta caracteres inválidos preservando os válidos · clampInt … |
| `supabase/functions/whatsapp-inbound/__tests__/contrato.test.ts` | 22 | whatsapp-inbound: payload V1 valido responde 200 e grava a mensagem · whatsapp-inbound: payload V2 valido responde 200 e grava message_id · whatsapp-inbound: V1 sem from nem message devolve 422 apontando os dois · whatsapp-inbound: V2 sem message_id e timestamp devolve 422 apontando os dois … |
| `src/hooks/__tests__/useSupervisorPanel.coverage.test.tsx` | 21 | useSupervisorPanel (coverage) · loads active calls and queue metrics on mount · selecting a call fetches whisper history · sendWhisper errors when no call/message selected … |
| `src/lib/__tests__/blf.test.ts` | 21 | blf: helpers puros · safeText normaliza tipos inesperados · agentKey ignora acentos, caixa e espaços múltiplos · maskPhone preserva no máximo os 4 últimos dígitos … |
| `src/lib/__tests__/error-tracking.test.ts` | 21 | Error Tracking Module · Module exports · exports initErrorTracking function · exports getErrorReports function … |
| `supabase/functions/ldap-sync/__tests__/contrato.test.ts` | 21 | ldap-sync: payload valido passa no schema · ldap-sync (handler): action get-config responde 200 com a configuracao · ldap-sync (handler): action save-config com config aninhada responde 200 · ldap-sync: chave extra dentro de config segue aceita (passthrough, A-129) … |
| `supabase/functions/login-attempt/__tests__/login.test.ts` | 21 | senha certa: devolve a sessao, sem guardar em cache, e conclui a reserva · o endereco e o que o Cloudflare viu, e nao o que o cliente escreveu · senha errada: 401 com quantas faltam · conta inexistente, nao confirmada ou suspensa respondem igual a senha errada … |
| `supabase/functions/transcribe-recording/__tests__/transcricao.test.ts` | 21 | com permissao: registra o pedido, usa o arquivo do banco e guarda o texto · gravacao sem ligacao tambem fica guardada · sem permissao: 403, e o audio nao e baixado nem enviado · publicada antes da migration: 500, sem ler, enviar nem guardar nada … |
| `src/hooks/__tests__/useSipCall.coverage.test.tsx` | 20 | useSipCall (coverage) · initial state is disconnected · connect succeeds and registers · connect with failover shows warning … |
| `supabase/functions/_shared/promo-tarefas/chaveNegocio.test.ts` | 20 | todo formato declarado no registro é legível por este módulo · os 4 formatos do plano estão declarados nos tipos certos · formato mal escrito é recusado, não compilado em silêncio · {ciclo} e {k} só aceitam número; {id} aceita uuid e código … |
| `src/hooks/__tests__/useVoiceBiometrics.coverage.test.tsx` | 19 | useVoicePrints · loads voice prints list · enrolls successfully · enroll error path triggers toast.error … |
| `src/lib/__tests__/dialer-favorites-and-alert.test.ts` | 19 | dialer-favorites-order — simulação de centenas de cenários · preserva o conjunto de itens em qualquer movimento (PBT) · sempre gera posições densas 0..n-1 (PBT) · é imutável: nunca altera o array original … |
| `src/lib/__tests__/security-alerts-webhook.test.ts` | 19 | security-alerts-webhook · isValidHttpUrl · aceita http/https e rejeita esquemas inválidos · persistência (URL / retries) … |
| `src/lib/__tests__/webhook-health-and-export.simulation.test.ts` | 19 | webhook-health-utils · simulação massiva · ratioColor sempre retorna classe válida para qualquer entrada · aggregateEndpoints preserva invariante attempts = sent+failed acumulados · aggregateEndpoints: sortMode  … |
| `src/lib/webauthn/__tests__/webauthn-utils.coverage.test.ts` | 19 | webauthn-utils (coverage) · base64 helpers · round-trips a buffer through base64url · accepts a plain ArrayBuffer input … |
| `src/hooks/__tests__/useContactAlerts.coverage.test.tsx` | 18 | useContactAlerts · fetches alerts on mount and computes unread count · fetchAlerts with unreadOnly applies eq filter · fetchAlerts handles error and returns empty … |
| `src/hooks/__tests__/useQueueMetrics.coverage.test.tsx` | 18 | useQueueMetrics · fetches metrics and computes values · conta em espera apenas chamadas on_hold, nunca um status inventado · checkGoalStatus handles gte and lte operators … |
| `src/hooks/__tests__/useSecurityAlertNotifications.test.tsx` | 18 | useSecurityAlertNotifications · carrega a primeira pagina e expoe os alertas · sempre filtra categoria security e janela de 30 dias · filtro de origem vira eq em source_type … |
| `src/hooks/__tests__/useSecurityHooks.test.ts` | 18 | usePermissions · Permission checking logic · hasPermission returns true for existing permission · hasPermission returns false for missing permission … |
| `src/hooks/__tests__/useWavoipCall.coverage.test.tsx` | 18 | useWavoipCall · checks configuration on mount (connected) · checkConfiguration when not connected sets disconnected · checkConfiguration with supabase error sets error state … |
| `src/lib/__tests__/security-alerts-presets.test.ts` | 18 | security-alerts-presets · loadPresets · retorna [] quando storage vazio · retorna [] quando JSON inválido … |
| `supabase/functions/send-notification/__tests__/contrato.test.ts` | 18 | send-notification: payload valido passa no schema · send-notification: payload valido nao cai em 422 · send-notification: chave extra (metadata) segue ignorada · send-notification: corpo vazio devolve 422 apontando os tres obrigatorios … |
| `src/hooks/__tests__/useAgentRanking.coverage.test.tsx` | 17 | useAgentRanking (coverage) · exposes the read error instead of an empty ranking · clears the ranking error after the next successful read · fetches agent stats on mount and exposes data … |
| `src/hooks/__tests__/useClientErrors.test.tsx` | 17 | clientErrorTypeLabel · traduz os tipos conhecidos · tipo desconhecido aparece cru · useClientErrors … |
| `src/hooks/__tests__/useExtensionsAdmin.test.tsx` | 17 | useExtensionsAdmin · sem filtro devolve todos os ramais · repassa o estado de carregamento · estatisticas separam online, sem trunk e media de saude … |
| `src/lib/__tests__/softphone-utils.test.ts` | 17 | formatCallDuration · formats 0 seconds · formats under a minute · formats exact minutes … |
| `supabase/functions/approve-password-reset/__tests__/contrato.test.ts` | 17 | approve-password-reset: payload valido passa no schema · approve-password-reset (handler): payload valido aprova e responde 200 · approve-password-reset: schema nao tem campo obrigatorio (os dois sao optional) · approve-password-reset (handler): corpo vazio nao e 422, e o 400 BAD_REQUEST de index.ts:63 … |
| `src/hooks/__tests__/useLDAPSync.test.tsx` | 16 | useLDAPSync · comeca carregando e monta com a configuracao padrao · hidrata a configuracao e o historico da edge · nunca expoe a senha guardada no Vault … |
| `src/hooks/__tests__/useLoginLockout.test.ts` | 16 | useLoginLockout · check_login_lockout RPC · returns unlocked for unknown email · returns locked after 5 failed attempts … |
| `src/hooks/__tests__/useRecordings.coverage.test.tsx` | 16 | useRecordings (view gravacoes_lista) · lê a view sem filtro de papel e busca no banco, não só no que está na tela · resposta atrasada de uma busca antiga não substitui a atual · traz telefone, cliente, atendente, data, duração e origem, inclusive sem áudio … |
| `src/hooks/__tests__/useTimeOff.coverage.test.tsx` | 16 | useTimeOff · lists requests on success · list error leaves requests empty · create success shows toast … |
| `src/hooks/__tests__/useVoipTrunks.coverage.test.tsx` | 16 | useVoipTrunks (coverage) · lists trunks · lists assignments · throws when invoke returns error … |
| `src/lib/__tests__/tracing.coverage.test.ts` | 16 | tracing (coverage) · exports header name constants · returns undefined trace id/operation when no scope is active · withTrace generates id, sets operation, and clears on success … |
| `src/lib/__tests__/utils.coverage.test.ts` | 16 | utils (coverage) · merges class names · dedups tailwind conflicts · handles conditional / falsy values … |
| `supabase/functions/embed-kb-article/__tests__/contrato.test.ts` | 16 | embed-kb-article: payload valido passa no schema nos dois modos · embed-kb-article: text valido nao cai em 422 · embed-kb-article: record valido nao cai em 422 · embed-kb-article: chave extra no record continua aceita … |
| `supabase/functions/generate-summary/__tests__/contrato.test.ts` | 16 | generate-summary: payload valido passa no schema · generate-summary (handler): payload valido responde 200 com o resumo da IA · generate-summary (handler): corpo vazio e valido e responde 200 sem transcricao · generate-summary: callInfo de tipo errado devolve 422 … |
| `supabase/functions/login-attempt/__tests__/contrato.test.ts` | 16 | login-attempt: payload valido e aceito nas tres acoes · login-attempt: email com maiusculas e espacos sai normalizado (trim + lowercase) · login-attempt: chave extra nao quebra chamador antigo · login-attempt: campo obrigatorio ausente aponta o campo … |
| `supabase/functions/search-calls/__tests__/contrato.test.ts` | 16 | search-calls: payload valido passa no schema · search-calls: payload valido nao cai em 422 · search-calls: chave extra no corpo continua aceita · search-calls: query ausente devolve 422 apontando query … |
| `supabase/functions/translate-utterance/__tests__/contrato.test.ts` | 16 | translate-utterance: payload valido passa no schema · translate-utterance (handler): payload valido responde 200 com a traducao · translate-utterance: corpo vazio passa no schema e para no guard 400 da edge · translate-utterance: text ausente tambem para no guard 400 da edge … |
| `supabase/functions/voip-trunks-manage/__tests__/contrato.test.ts` | 16 | voip-trunks-manage: sem Authorization o corpo invalido ainda devolve 401, nao 422 · voip-trunks-manage: sem papel admin o corpo invalido ainda devolve 403, nao 422 · voip-trunks-manage: payload valido passa no schema · voip-trunks-manage (handler): action list responde 200 com os troncos … |
| `src/hooks/__tests__/useAvatar.test.ts` | 15 | useAvatar · does not request a signed url when there is no path · resolves a signed url for an existing avatar · clears the url when signing fails … |
| `src/hooks/__tests__/useCrmFieldSuggestions.coverage.test.tsx` | 15 | useCrmFieldSuggestions · returns empty defaults when no callSessionId (query disabled, no channel) · fetches suggestions and computes pending, wires realtime channel · query error branch throws … |
| `src/hooks/__tests__/useSuccessPlans.coverage.test.tsx` | 15 | useSuccessPlans · loads plans and milestones with accountId · loads plans without accountId · handles empty plans (no milestone fetch) … |
| `src/lib/__tests__/call-queue.test.ts` | 15 | call-queue :: clampInt · sempre devolve inteiro dentro da faixa · usa o fallback para valores não finitos · call-queue :: normalizeQueueDraft … |
| `src/lib/__tests__/safe-number.test.ts` | 15 | safe-number · safeParseInt · PBT: nunca retorna NaN, mesmo com entrada hostil · PBT: números válidos são truncados · PBT: respeita min/max clamp … |
| `src/lib/__tests__/voipRecommendationCoaching.coverage.test.ts` | 15 | voipRecommendationCoaching · schedules a coaching check with mosBefore captured · does not schedule duplicates for the same recommendation · captures null mosBefore when supabase returns empty data … |
| `supabase/functions/analyze-live-utterance/__tests__/contrato.test.ts` | 15 | analyze-live-utterance: payload valido passa no schema · analyze-live-utterance: opcionais ausentes ou null seguem aceitos · analyze-live-utterance: opcionais em null nao viram 422 no handler · analyze-live-utterance: timestampSeconds so aceita numero finito … |
| `supabase/functions/analyze-talk-ratio/__tests__/contrato.test.ts` | 15 | analyze-talk-ratio: payload valido passa no schema · analyze-talk-ratio: totalDuration ausente ou null segue aceito · analyze-talk-ratio: segments vazio e role extra seguem aceitos · analyze-talk-ratio: payload valido nao cai em 422 nem 400 … |
| `supabase/functions/voip-recommendation-simulate/__tests__/contrato.test.ts` | 15 | voip-recommendation-simulate: payload valido passa no schema · voip-recommendation-simulate: deltas ausentes ou null contam como ausentes · voip-recommendation-simulate: string numerica segue aceita (criterio do number() legado) · voip-recommendation-simulate: chave extra segue ignorada (schema nao-estrito) … |
| `supabase/functions/webauthn-authenticate/__tests__/contrato.test.ts` | 15 | webauthn-authenticate: payload valido passa no schema · webauthn-authenticate (handler): payload valido passa da validacao e chega a cripto · webauthn-authenticate: schema nao tem campo obrigatorio (os seis sao optional) · webauthn-authenticate (handler): corpo vazio nao e 422, e o 400  … |
| `scripts/ci/__tests__/base-da-publicacao.test.mjs` | 14 | a do meio foi cancelada: parte da ultima publicada, e leva as duas · em dia: parte do envio anterior, que foi publicado · repetir uma execucao antiga nao traz a versao velha de volta · repetir a ultima publicada nao tem o que publicar … |
| `src/__tests__/e527-achados.test.tsx` | 14 | canal realtime com nome por instancia (achados 2, 3 e 4) · 26: o sino conta no banco sem baixar as tabelas · falha de leitura nao vira zero nem lista vazia · achado 30: historico de alertas mostra o erro e usa lista virtualizada … |
| `src/hooks/__tests__/useCallSession.coverage.test.tsx` | 14 | useCallSession · starts a session successfully · returns null on start error · addTranscript/addAnalysis no-op without session … |
| `src/hooks/__tests__/useMultiChannelCall.coverage.test.tsx` | 14 | limite de chamadas simultaneas do agente (etapa 118) · respeita max_concurrent_calls = 1 do agente em vez do 3 do navegador · cai no teto de 3 quando o agente nao informa o limite · nao aceita limite acima do teto absoluto … |
| `src/hooks/__tests__/useReauth.coverage.test.tsx` | 14 | useReauth · needsReauth true sem verificação prévia · requestReauth marca isRequired · verifyWithPassword sucesso atualiza lastVerified e dispensa reauth … |
| `src/hooks/__tests__/useScheduledCallbacks.coverage.test.tsx` | 14 | useScheduledCallbacks · loads pending callbacks and upcoming count on mount · fetchCallbacks with status filter and error branch · fetchUpcomingCount error branch … |
| `src/lib/__tests__/dnc-reconcile.test.ts` | 14 | normalizarTelefone · leva o numero BR para a forma canonica +55 · cai para digitos quando nao da para reconhecer a forma BR · reconciliarDNC … |
| `src/lib/__tests__/safe-date.test.ts` | 14 | safe-date · entradas hostis nunca lançam · PBT: qualquer string arbitrária é tolerada · PBT: qualquer número (inclui NaN, ±Infinity, valores fora do range) é tolerado · null / undefined /  … |
| `src/lib/__tests__/sync-history.test.ts` | 14 | sync-history · sanitizeEntry só aceita timestamps finitos e positivos · nunca ultrapassa o limite de entradas · appendEntry mantém a entrada mais recente no topo … |
| `src/lib/__tests__/talkRatio.test.ts` | 14 | computeTalkRatio · returns zeros for empty input · chamada sem áudio não é classificada como ideal · duração zero com segmentos não gera NaN nem veredito … |
| `src/lib/__tests__/voice-preferences.test.ts` | 14 | voice-preferences (PBT) · clampTtsRate sempre devolve valor finito no intervalo permitido · nextTtsRate percorre apenas passos válidos · ciclo de velocidades é fechado e volta ao início … |
| `src/lib/__tests__/webhook-health-utils.test.ts` | 14 | ratioColor · retorna muted quando attempts=0 · classifica faixas por ratio · aggregateEndpoints … |
| `src/lib/notifications/__tests__/index.coverage.test.ts` | 14 | notifications · sendNotification · returns success when edge function succeeds · returns error when edge function returns error … |
| `supabase/functions/analyze-sentiment/__tests__/contrato.test.ts` | 14 | analyze-sentiment: payload valido passa no schema · analyze-sentiment: callSessionId ausente ou null segue aceito · analyze-sentiment: callSessionId null nao vira 422 no handler · analyze-sentiment: chave extra continua ignorada … |
| `supabase/functions/data-lake-flush/__tests__/contrato.test.ts` | 14 | data-lake-flush: payload valido passa no schema · data-lake-flush (handler): payload valido responde 200 so com o dataset pedido · data-lake-flush (handler): corpo vazio nao vira 422 — exporta os tres datasets · data-lake-flush (handler): datasets que nao e lista devolve 422 … |
| `supabase/functions/detect-key-moments/__tests__/contrato.test.ts` | 14 | detect-key-moments: payload valido passa no schema · detect-key-moments: persist ausente ou null segue aceito · detect-key-moments: persist booleano continua recusado · detect-key-moments: chave extra continua ignorada … |
| `supabase/functions/elevenlabs-conversation-token/__tests__/contrato.test.ts` | 14 | elevenlabs-conversation-token: payload valido passa no schema · elevenlabs-conversation-token (handler): payload valido responde 200 com a URL assinada · elevenlabs-conversation-token (handler): useDefaultAgent usa o agente padrao do ambiente · elevenlabs-conversation-token: schema nao tem campo obrigatorio (os dois sao optional) … |
| `supabase/functions/enforce-sla/__tests__/index.test.ts` | 14 | enforce-sla: prioriza política de canal específico sobre  · enforce-sla: prioriza prioridade específica sobre  · enforce-sla: canal exato vence combinação genérica · enforce-sla: cai no fallback  … |
| `supabase/functions/notify-blocked-ip/__tests__/contrato.test.ts` | 14 | notify-blocked-ip: payload valido passa no schema · notify-blocked-ip: payload valido nao cai em 422 · notify-blocked-ip: opcional ausente ou null segue aceito · notify-blocked-ip: ip e timestamp ausentes devolvem 422 apontando os dois … |
| `supabase/functions/notify-new-device/__tests__/contrato.test.ts` | 14 | notify-new-device: payload valido passa no schema · notify-new-device: payload valido nao cai em 422 · notify-new-device: opcional ausente ou null segue aceito · notify-new-device: ip e timestamp ausentes devolvem 422 apontando os dois … |
| `supabase/functions/sip-config/__tests__/contrato.test.ts` | 14 | sip-config: payload valido passa no schema · sip-config (handler): action check responde 200 com o trunk do agente · sip-config (handler): a senha do Vault nao vai no corpo e a linha e registravel · sip-config (handler): tronco sem credencial no Vault nao e registravel … |
| `supabase/functions/translate-summary/__tests__/contrato.test.ts` | 14 | translate-summary: payload valido passa no schema · translate-summary (handler): payload valido responde 200 com a traducao em cache · translate-summary: corpo vazio passa no schema e para no guard 400 da edge · translate-summary: so targetLang tambem para no guard 400 da edge … |
| `supabase/functions/verify-voice/__tests__/contrato.test.ts` | 14 | verify-voice: payload valido passa no schema · verify-voice (handler): payload valido responde 200 com o veredito · verify-voice: corpo vazio passa no schema e para no guard 400 da edge · verify-voice: embedding vazio ou curto demais para no guard 400, nao em 422 … |
| `supabase/functions/voip-diagnostic-voice-qa/__tests__/contrato.test.ts` | 14 | voip-diagnostic-voice-qa: payload valido passa no schema · voip-diagnostic-voice-qa: period ausente ou null segue opcional · voip-diagnostic-voice-qa: chave extra segue ignorada (schema nao-estrito) · voip-diagnostic-voice-qa (handler): payload valido responde 200, nao 422 … |
| `supabase/functions/webhook-handler/__tests__/handler.test.ts` | 14 | handler: sem ?v= e corpo V1 valido nao cai em 422 (grava na inbox) · handler: ?v=v2 com corpo so de id+type devolve 422 apontando source/timestamp/data · handler: ?v=v2 com corpo V2 completo e aceito e grava o source como provider · handler: corpo V1 invalido (sem type) devolve 422 e nao grava na inbox … |
| `src/components/layout/__tests__/e527-acessibilidade.test.tsx` | 13 | Landmarks da aplicacao (E527) · AppLayout expoe um unico <main> nativo e o Index nao aninha outro · Contraste das telas (E527) · sidebar usa o token cheio e o tema escuro sobe o foreground para 74% … |
| `src/components/layout/__tests__/e527-cancelar-restantes.test.tsx` | 13 | E527 achado 61 - Cancelar nao exclui (listas restantes) · alertas do contato no sino do topo · lista de alertas de contatos · exclusao em lote no dialogo de alertas … |
| `src/hooks/__tests__/useCadences.crud.test.tsx` | 13 | useCadences: edicao e exclusao · updateCadence envia o patch junto com a version atual e recarrega · updateCadence alterna is_active mantendo a version do registro · updateCadence trata conflito de version recarregando a lista … |
| `src/hooks/__tests__/useContacts.coverage.test.tsx` | 13 | useContacts (coverage) · fetches contacts on mount · fetchContacts with search filter · getContactByPhone success and not found … |
| `src/hooks/__tests__/useDashboardData.coverage.test.tsx` | 13 | useDashboardData · useDashboardStats success · useDashboardStats error · useAgentsListData success returns data … |
| `src/hooks/__tests__/useSurveys.coverage.test.tsx` | 13 | useSurveys · carrega respostas e calcula nps · npsScore null quando sem scores válidos · trata erro de carregamento … |
| `src/hooks/__tests__/useVoicePreferences.test.tsx` | 13 | useVoicePreferences · nasce com a fala ligada quando o navegador suporta · nasce com a fala desligada quando nao ha suporte · assina voiceschanged so quando ha suporte … |
| `src/lib/__tests__/edgeError.test.ts` | 13 | etapa 213 — leitor unico de erro das edges · le o envelope padrao { code, message, fields } · le o formato legado { error: string } — o mais comum no repositorio · le o formato { success: false, error: { message } } do wavoip/webauthn … |
| `src/lib/__tests__/executive-dashboard-utils.test.ts` | 13 | getPeriodLabel · returns correct label for today · returns correct label for week · returns correct label for month … |
| `supabase/functions/_shared/promo-tarefas/versionamento.test.ts` | 13 | lerData: só AAAA-MM-DD de calendário vira data; o resto some (env mal escrita não vira cabeçalho) · lerModoEnvelope: v1 (padrão), v2 e transicao; qualquer outra coisa é v1 · cabeçalhos: Deprecation @epoch (RFC 9745), Sunset em data HTTP (RFC 8594), datas mais cedo vencem · registro: a marca vale só para a versão marcada; a v2 e os outros tipos seguem em dia … |
| `supabase/functions/analyze-call/__tests__/contrato.test.ts` | 13 | analyze-call: payload valido passa no schema · analyze-call: callInfo ausente segue aceito (optional) · analyze-call (handler): payload valido responde 200 com a analise · analyze-call: transcript ausente devolve 422 apontando transcript … |
| `supabase/functions/enroll-voice/__tests__/contrato.test.ts` | 13 | enroll-voice: payload valido passa no schema nas duas formas · enroll-voice: payload valido nao cai em 422 · enroll-voice: uma amostra simples tambem passa no handler · enroll-voice: embedding ausente devolve 422 apontando embedding … |
| `supabase/functions/score-call/__tests__/contrato.test.ts` | 13 | score-call: payload valido passa no schema · score-call: chave extra segue ignorada (schema nao-estrito) · score-call (handler): payload valido responde 200 com o scorecard gravado · score-call: corpo vazio aponta os dois obrigatorios … |
| `supabase/functions/voip-anomaly-remediation/__tests__/contrato.test.ts` | 13 | voip-anomaly-remediation: payload valido passa no schema · voip-anomaly-remediation: chave extra segue ignorada (schema nao-estrito) · voip-anomaly-remediation: null nos opcionais conta como ausente (como o legado) · voip-anomaly-remediation (handler): payload valido responde 200 com o plano … |
| `supabase/functions/voip-executive-narrative/__tests__/contrato.test.ts` | 13 | voip-executive-narrative: payload valido passa no schema · voip-executive-narrative: format ausente ou null segue opcional · voip-executive-narrative: chave extra segue ignorada (schema nao-estrito) · voip-executive-narrative (handler): payload valido responde 200, nao 422 … |
| `supabase/functions/voip-executive-summary/__tests__/index.test.ts` | 13 | computeHealthScore — perfeito = 100 · computeHealthScore — fórmula ponderada correta · computeHealthScore — cobre só as dimensões medidas · computeHealthScore — cobertura < 2 devolve null … |
| `supabase/functions/voip-failover-notifier/__tests__/contrato.test.ts` | 13 | voip-failover-notifier: sem token o corpo invalido ainda devolve 401, nao 422 · voip-failover-notifier: payload valido passa no schema · voip-failover-notifier (handler): payload valido responde 200 e notifica os agentes · voip-failover-notifier: corpo vazio passa pela validacao e responde 200 … |
| `supabase/functions/voip-recommendation-insights/__tests__/index.test.ts` | 13 | rejeita requisição sem JWT · rejeita período inválido (validação oneOf) · buildHeatmap gera 7×24 = 168 buckets · buildHeatmap incrementa bucket correto … |
| `supabase/functions/webauthn-authenticate/__tests__/verify.test.ts` | 13 | verify: assercao legitima e aceita e devolve signCount · verify: assinatura de OUTRA chave e rejeitada · verify: desafio diferente e rejeitado (replay) · verify: origem estranha e rejeitada (phishing) … |
| `src/components/layout/__tests__/AppSidebar.test.tsx` | 12 | routeRoles (E088) · declara o papel em cada nivel da hierarquia (A-292 fechou as rotas sem papel) · AppSidebar — filtro por papel (E089) · agente não vê itens de rota com roles (Executivo, Logs de Auditoria) … |
| `src/components/ui/__tests__/confirmar-exclusao.telas.test.tsx` | 12 | E527: exclusao de um toque passa a pedir confirmacao · participante do grupo de toque · papel do usuario · contato da fila do discador … |
| `src/hooks/__tests__/useAlerts.coverage.test.tsx` | 12 | useAlerts · mostra a falha de leitura em vez de dizer que nao ha alerta · loads alerts and computes counts · applies filters … |
| `src/hooks/__tests__/useGamification.coverage.test.tsx` | 12 | useGamification · loads data successfully and computes rankings · runs without agentId (skips agent-scoped fetches) · handles fetch errors on all tables … |
| `src/hooks/__tests__/useLiveAssist.coverage.test.tsx` | 12 | useLiveAssist · is disabled (no fetch) without callSessionId · loads signals and subscribes to realtime when callSessionId present · analyze invokes edge function when throttle allows … |
| `src/hooks/__tests__/useRingGroups.test.tsx` | 12 | useRingGroups · carrega grupos, participantes e agentes · agrupa participantes por grupo · erro em grupos reprova o hook … |
| `src/hooks/__tests__/useSessionManager.coverage.test.tsx` | 12 | useSessionManager · loads sessions and creates current session · revokes a non-current session · revokes the current session and signs out … |
| `src/hooks/__tests__/useTestWebhook.test.tsx` | 12 | useTestWebhook · URL invalida barra antes de qualquer envio · URL vazia sem erro mostra o texto padrao de URL · segredo invalido barra o envio … |
| `src/hooks/__tests__/useWebhookSecrets.test.tsx` | 12 | useWebhookSecrets · lista os segredos ordenados por provedor · cadastra provedor normalizado e invalida o cache · distingue rotação de cadastro na mensagem de sucesso … |
| `src/lib/__tests__/call-audio.test.ts` | 12 | findAudioSender · prefere o sender com trilha de audio · cai para o primeiro sender quando nao ha trilha de audio · devolve null sem senders … |
| `src/lib/__tests__/guard-edge-numeric.test.ts` | 12 | guard-edge-numeric — Regra 1 (z.number sem .finite) · detecta z.number() em qualquer disposição de whitespace · aceita z.number().finite() com whitespace variável · ignora z.number() dentro de comentários e strings … |
| `src/lib/__tests__/meeting-summary-utils.test.ts` | 12 | isValidActionItem · aceita item válido · rejeita prioridade inválida · rejeita sem descrição … |
| `src/lib/__tests__/security-alerts-webhook-validation.test.ts` | 12 | validateWebhookConfig · aceita config mínima válida sem erros nem avisos · aceita URL vazia (= remover config) · rejeita URL inválida: %s … |
| `src/lib/validation/__tests__/zod-schemas.property.test.ts` | 12 | Zod schemas — property-based (1000 runs cada) · uuidSchema aceita UUIDs válidos · uuidSchema rejeita strings arbitrárias não-UUID · emailSchema aceita emails válidos … |
| `src/pages/__tests__/Cadences.crud.test.tsx` | 12 | Cadences: acoes de edicao e exclusao na tela · mostra os controles de editar, ativar/desativar e excluir na cadencia · desativar a cadencia grava is_active=false pelo id · salvar o dialogo de edicao envia nome e descricao … |
| `supabase/functions/auto-scorecard/__tests__/contrato.test.ts` | 12 | auto-scorecard: as duas grafias passam no schema · auto-scorecard: call_session_id valido nao cai em 422 · auto-scorecard: callSessionId (camelCase) nao cai em 422 · auto-scorecard: corpo vazio devolve 422 apontando call_session_id … |
| `supabase/functions/compute-best-time/__tests__/contrato.test.ts` | 12 | compute-best-time: payload valido passa no schema · compute-best-time: payload valido nao cai em 422 · compute-best-time: corpo {} segue valido (nenhum campo e obrigatorio) · compute-best-time: contact_id numero devolve 422 … |
| `supabase/functions/extract-crm-fields/__tests__/contrato.test.ts` | 12 | extract-crm-fields: payload valido passa no schema · extract-crm-fields: opcional ausente, null e chave extra seguem aceitos · extract-crm-fields: payload valido nao cai em 422 · extract-crm-fields: corpo vazio devolve 422 apontando os obrigatorios … |
| `supabase/functions/generate-meeting-summary/__tests__/contrato.test.ts` | 12 | generate-meeting-summary: payload valido passa no schema · generate-meeting-summary (handler): payload valido responde 200 com o resumo salvo · generate-meeting-summary: callSessionId ausente devolve 400 BAD_REQUEST, nao 422 · generate-meeting-summary: callSessionId vazio cai no mesmo 400 BAD_REQUEST … |
| `supabase/functions/ocr-virtual-fax/__tests__/contrato.test.ts` | 12 | ocr-virtual-fax: payload valido passa no schema · ocr-virtual-fax (handler): payload valido responde 200 com o fax e a contagem · ocr-virtual-fax: corpo vazio passa no schema e para no guard 400 da edge · ocr-virtual-fax: fax_id de tipo errado devolve 422 … |
| `supabase/functions/record-consent/__tests__/contrato.test.ts` | 12 | record-consent: payload valido passa no schema · record-consent: opcional ausente, null e chave extra seguem aceitos · record-consent: payload valido nao cai em 422 · record-consent: corpo vazio devolve 422 apontando channel e consent_type … |
| `supabase/functions/request-password-reset/__tests__/contrato.test.ts` | 12 | request-password-reset: payload valido passa no schema e normaliza · request-password-reset: payload valido nao cai em 422 · request-password-reset: email ausente devolve 422 apontando email · request-password-reset: email numero devolve 422 … |
| `supabase/functions/send-survey/__tests__/contrato.test.ts` | 12 | send-survey: payload valido passa no schema · send-survey (handler): payload valido responde 200 com o response_id · send-survey (handler): corpo vazio nao vira 422 — cai no 400 de negocio · send-survey (handler): survey_id de tipo errado devolve 422 apontando survey_id … |
| `supabase/functions/voice-command/__tests__/contrato.test.ts` | 12 | voice-command: payload valido passa no schema · voice-command (handler): payload valido responde 200 com o comando interpretado · voice-command: corpo vazio passa no schema e para no guard 400 da edge · voice-command: audio de tipo errado devolve 422 … |
| `supabase/functions/whatsapp-rewrite/__tests__/contrato.test.ts` | 12 | whatsapp-rewrite: payload valido passa no schema · whatsapp-rewrite: payload valido nao cai em 422 · whatsapp-rewrite: message ausente devolve 422 apontando message · whatsapp-rewrite: message numero devolve 422 … |
| `scripts/ci/__tests__/prova-ramal.test.mjs` | 11 | prova do ramal · acha a senha solta no corpo · acha a senha aninhada na credencial · acha mesmo com outro nome … |
| `src/components/ui/__tests__/search-input.test.tsx` | 11 | SearchInput · renderiza com placeholder e valor · chama onValueChange ao digitar · mostra botão limpar somente quando há valor … |
| `src/hooks/__tests__/useAccounts.coverage.test.tsx` | 11 | useAccounts coverage · handles load error · create success · create error returns null … |
| `src/hooks/__tests__/useAnomalyRemediation.coverage.test.tsx` | 11 | useAnomalyRemediation · applied success · idempotent_skip → info · dryRun → info … |
| `src/hooks/__tests__/useAuth.coverage.test.tsx` | 11 | useAuth · calls getSession on mount and exposes API · hasRole false without profile, true with matching role · handles SIGNED_OUT auth state change … |
| `src/hooks/__tests__/useDNCCompliance.coverage.test.tsx` | 11 | useDNCCompliance · loads queries and getSettingValue parses values · checkDNC success and error branches · checkCallingHours success and error branches … |
| `src/hooks/__tests__/useExecutiveDashboard.coverage.test.tsx` | 11 | useExecutiveDashboard helpers · getPeriodLabel covers all periods and fallback · formatDuration formats minutes and seconds · useExecutiveDashboardData … |
| `src/hooks/__tests__/useNotifications.coverage.test.tsx` | 11 | useNotifications · loads notifications and unread count · marks single and all as read · archives a notification … |
| `src/hooks/__tests__/usePersistedTagFilter.test.tsx` | 11 | usePersistedTagFilter · comeca em  · sem login mantem o valor do escopo anonimo · hidrata do escopo do usuario quando logado … |
| `src/hooks/__tests__/usePredictivePacing.test.tsx` | 11 | useCampaignPacing · nao consulta o banco sem campanha selecionada · passa o id da campanha para a funcao do banco · propaga erro do banco em vez de devolver dado vazio … |
| `src/hooks/__tests__/useScorecards.coverage.test.tsx` | 11 | useScorecards · loads templates and criteria without callSessionId · exposes the template read error instead of an empty model list · clears the template error on the next successful read … |
| `src/hooks/__tests__/useTrackers.coverage.test.tsx` | 11 | useTrackers · loads trackers on mount (success) · logs error when load fails · createTracker success path … |
| `src/hooks/__tests__/useWebhookQueue.test.tsx` | 11 | useWebhookQueue · carrega a fila persistida e instala o auto-flush · fila vazia tem idade zero · idade e do item mais antigo, nao do mais novo … |
| `src/hooks/auth/__tests__/useAuthSession.coverage.test.tsx` | 11 | withTimeout · resolves when the promise resolves first · rejects with message on timeout · useAuthSession … |
| `src/lib/__tests__/edge-cases-stress.test.ts` | 11 | Edge Cases & Boundary Tests · Password generation stress tests · generates 100 unique passwords · all generated passwords meet minimum strength … |
| `src/lib/__tests__/holdReminderSounds.coverage.test.tsx` | 11 | holdReminderSounds · createNotificationSound plays two oscillators (timer branch) · createUrgentSound plays three beeps over time · formatHoldTime formats both branches … |
| `src/lib/__tests__/voice-biometrics.coverage.test.ts` | 11 | voice-biometrics: isValidEmbedding · accepts an array of correct dimension with finite numbers · rejects non-arrays · rejects wrong-length arrays … |
| `src/lib/__tests__/voipProactiveSnapshot.coverage.test.ts` | 11 | voipProactiveSnapshot · isProactiveEnabled reflects localStorage pref · setProactiveEnabled writes the pref · shouldRunProactiveCheck false when disabled … |
| `src/lib/audio/__tests__/preferredDevices.test.ts` | 11 | preferredDevices · guarda e le a preferencia por aparelho e limpa no padrao · sem preferencia usa o padrao do sistema · aplica o aparelho escolhido preservando as opcoes da chamada … |
| `supabase/functions/_shared/__tests__/resilient-fetch.test.ts` | 11 | resilientFetch: sucesso em 2xx passa direto · resilientFetch: 500 é reciclado e sucede na 3ª tentativa · resilientFetch: 404 NÃO é reciclado · resilientFetch: 500 esgota retries e propaga … |
| `supabase/functions/_shared/promo-tarefas/assinatura.compativel.test.ts` | 11 | dialeto do kit: carimbo + corpo · dialeto do corpo só passa no modo transicao · aceita hex cru, sem o prefixo sha256= · recusa corpo alterado nos dois dialetos … |
| `supabase/functions/health-check/__tests__/slo-alerta_test.ts` | 11 | bucketDe: mesma janela devolve a mesma chave · decidirAlerta: operational sem budget esgotado nao alerta · decidirAlerta: outage e critico e nomeia o componente · decidirAlerta: degraded e aviso, nao critico … |
| `supabase/functions/health-check/__tests__/slo-budget_test.ts` | 11 | budget - sem falhas mantem o budget intacto · budget - falha igual a tolerancia zera o budget · budget - falha acima da tolerancia escala o burn rate · budget - metade da tolerancia entra em warning … |
| `supabase/functions/realtime-analysis/__tests__/contrato.test.ts` | 11 | realtime-analysis: payload valido passa no schema · realtime-analysis: opcional ausente, null e chave extra seguem aceitos · realtime-analysis: speakerRole fora de  · realtime-analysis: payload valido nao cai em 422 … |
| `supabase/functions/score-call-attempt/__tests__/contrato.test.ts` | 11 | score-call-attempt: payload valido passa no schema · score-call-attempt: opcional ausente, null e chave extra seguem aceitos · score-call-attempt: payload valido nao cai em 422 · score-call-attempt: phone ausente devolve 422 apontando phone … |
| `supabase/functions/webauthn-challenge/__tests__/contrato.test.ts` | 11 | webauthn-challenge: payload valido passa no schema · webauthn-challenge: payload valido nao cai em 422 · webauthn-challenge: email ausente devolve 422 apontando email · webauthn-challenge: email ausente ou null passa no schema … |
| `src/components/admin/extensions/__tests__/SeletorColaborador.badge.test.tsx` | 10 | SeletorColaborador — badge de cargo e departamento · mostra cargo e departamento do colaborador vinculado · nao mostra badge nenhum quando o ramal nao tem vinculo · omite o departamento quando o DP nao preencheu … |
| `src/components/admin/webhook-health/__tests__/WebhookSecretsCard.test.tsx` | 10 | WebhookSecretsCard · mostra estado vazio com chamada para cadastrar quando nao ha segredo · nunca renderiza o segredo completo antes de revelar · revela e copia o valor completo quando o admin pede … |
| `src/components/dialer/phone/__tests__/phone-dialer.test.ts` | 10 | phone-utils · sanitiza entrada removendo caracteres inválidos · formata número BR no display · valida se o número é discável … |
| `src/hooks/__tests__/useAccountJourney.coverage.test.tsx` | 10 | useAccountJourney · carrega as etapas ativas e traduz a chave para o nome · mantem a chave visivel quando a etapa nao esta cadastrada · expoe erro na tela quando a leitura das etapas falha … |
| `src/hooks/__tests__/useAgentFinancialLeaderboard.test.tsx` | 10 | useAgentFinancialLeaderboard · consulta a funcao com a janela padrao de 30 dias · respeita a janela informada · resposta nula vira lista vazia … |
| `src/hooks/__tests__/useCallPark.test.tsx` | 10 | useCallPark · carrega orbitas e chamadas estacionadas · agrupa as estacionadas por orbita · nextFreeSlot pula a vaga ocupada e devolve null para orbita inexistente … |
| `src/hooks/__tests__/useCallQueues.test.tsx` | 10 | useCallQueues · carrega filas e participantes · conta so participantes ativos por fila · erro na leitura de filas reprova o hook … |
| `src/hooks/__tests__/useDashboardGoals.coverage.test.tsx` | 10 | useDashboardGoals · fetches goals on mount · handles fetch error · opens dialog for new and for editing … |
| `src/hooks/__tests__/useDashboardLayout.coverage.test.tsx` | 10 | useDashboardLayout · initializes with default layout when nothing stored · initializes from stored layout · saves a new layout and persists to localStorage … |
| `src/hooks/__tests__/useGeoBlocking.coverage.test.tsx` | 10 | useGeoBlocking · carrega settings, restrictions e logs · inicializa settings quando ausentes · atualiza settings com sucesso … |
| `src/hooks/__tests__/useIPWhitelist.coverage.test.tsx` | 10 | useIPWhitelist · does not fetch when not admin · fetches data when admin · publishes the read error instead of an empty list … |
| `src/hooks/__tests__/useLiveTranslation.coverage.test.tsx` | 10 | useLiveTranslation · returns initial state · does nothing without callSessionId or empty text · queues short utterances below minWords without invoking … |
| `src/hooks/__tests__/useMeetingSummary.coverage.test.tsx` | 10 | useMeetingSummary · loads summary and runs generate/update/share · disabled when no callSessionId · generate handles skipped response … |
| `src/hooks/__tests__/useReauth.grant.test.tsx` | 10 | Reauth grant persistido (HMAC) · grava grant assinado no sessionStorage apos verificar · rehidrata lastVerified em nova montagem (nao exige reauth) · descarta grant com assinatura invalida … |
| `src/hooks/__tests__/useVoipQualityMonitor.coverage.test.tsx` | 10 | useVoipQualityMonitor · returns unknown state when no peer connection · collects stats and computes MOS for a good connection · uses candidate-pair RTT fallback and tolerates packet loss … |
| `src/lib/__tests__/dialing-gate.test.ts` | 10 | dialing-gate (etapa 297) · normaliza o numero para digitos · reconhece os numeros de emergencia · emergencia disca sem consultar nada … |
| `src/lib/__tests__/hash-endpoint.test.ts` | 10 | hashEndpoint · gera hash de exatamente 12 caracteres hexadecimais · é determinístico (mesma URL → mesmo hash) · diferencia URLs quase idênticas (path) … |
| `src/lib/__tests__/language-detection.test.ts` | 10 | language-detection · detects Portuguese with diacritics · detects English stopwords · detects Spanish via ñ … |
| `src/lib/__tests__/security-alerts-webhook-validation.property.test.ts` | 10 | validateWebhookConfig — property-based (fast-check) · draft canônico válido nunca bloqueia (sem errors) · qualquer inteiro fora de faixa produz erro no campo · espaços em URL sempre produzem erro em url … |
| `src/lib/__tests__/utils.test.ts` | 10 | cn (classname utility) · merges class names · handles conditional classes · handles undefined and null … |
| `src/lib/compliance/__tests__/discagem.test.ts` | 10 | regras de compliance na discagem (etapas 121 e 123) · libera quando nao ha historico nem limite estourado · recusa ao atingir o maximo de tentativas do dia · recusa quando o intervalo minimo ainda nao passou e diz quanto falta … |
| `src/lib/recordings/__tests__/ouvirGravacao.test.ts` | 10 | ouvirGravacao · devolve o link curto e o id da escuta · traduz %i %s com mensagem clara · cai no texto por código quando a função só devolve o status … |
| `src/pages/__tests__/Recordings.escutaPorPapel.test.tsx` | 10 | Recordings — escutar por papel, sem baixar · toca pelo botão Ouvir, identificado pela data e hora da ligação · mostra os campos das ligações antigas: telefone, cliente, atendente, duração e origem · não oferece baixar nem excluir em lugar nenhum … |
| `src/pages/__tests__/Status.test.tsx` | 10 | Status — sem medição (E092) · mostra  · mostra  · Status — erro no carregamento (E093) … |
| `supabase/functions/analyze-contact-profile/__tests__/contrato.test.ts` | 10 | analyze-contact-profile: payload valido passa no schema · analyze-contact-profile: uuid fora do padrao 1-5 segue aceito · analyze-contact-profile: chave extra continua ignorada · analyze-contact-profile: payload valido nao cai em 422 nem 400 … |
| `supabase/functions/check-calling-hours/__tests__/contrato.test.ts` | 10 | check-calling-hours: payload valido passa no schema · check-calling-hours (handler): payload valido responde 200 com a janela · check-calling-hours (handler): corpo vazio nao vira 422 — cai no default BR · check-calling-hours (handler): region_code de tipo errado devolve 422 … |
| `supabase/functions/check-dnc/__tests__/contrato.test.ts` | 10 | check-dnc: payload valido passa no schema · check-dnc (handler): payload valido responde 200 com o veredito do banco · check-dnc (handler): corpo vazio nao vira 422 — cai no 400 de negocio · check-dnc (handler): phone de tipo errado devolve 422 apontando phone … |
| `supabase/functions/compute-account-health/__tests__/contrato.test.ts` | 10 | compute-account-health: payload valido responde 200 com health_score · compute-account-health: account_id de tipo errado devolve 422 · compute-account-health: account_id acima de 100 caracteres devolve 422 · compute-account-health: exatamente 100 caracteres segue aceito … |
| `supabase/functions/compute-deal-health/__tests__/contrato.test.ts` | 10 | compute-deal-health: payload valido responde 200 com healthScore · compute-deal-health: dealId de tipo errado devolve 422 · compute-deal-health: dealId acima de 100 caracteres devolve 422 · compute-deal-health: exatamente 100 caracteres segue aceito … |
| `supabase/functions/detect-churn-risk/__tests__/contrato.test.ts` | 10 | detect-churn-risk: payload valido responde 200 com churn_risk_score · detect-churn-risk: account_id de tipo errado devolve 422 · detect-churn-risk: account_id acima de 100 caracteres devolve 422 · detect-churn-risk: exatamente 100 caracteres segue aceito … |
| `supabase/functions/generate-coaching/__tests__/contrato.test.ts` | 10 | generate-coaching: payload valido passa no schema · generate-coaching (handler): payload valido responde 200 com as recomendacoes · generate-coaching: agentId ausente devolve 422 apontando agentId · generate-coaching: agentId de tipo errado devolve 422 … |
| `supabase/functions/generate-coaching-plan/__tests__/contrato.test.ts` | 10 | generate-coaching-plan: payload valido passa no schema · generate-coaching-plan (handler): payload valido responde 200 com o plano · generate-coaching-plan: agent_name ausente devolve 400 proprio, nao 422 · generate-coaching-plan: agent_name vazio cai no mesmo 400 proprio … |
| `supabase/functions/redact-sensitive-audio/__tests__/contrato.test.ts` | 10 | redact-sensitive-audio: payload valido passa no schema · redact-sensitive-audio: chave extra e id nao-UUID seguem aceitos · redact-sensitive-audio: payload valido nao cai em 422 · redact-sensitive-audio: callSessionId ausente devolve 422 apontando o campo … |
| `src/components/calls/__tests__/UnifiedSoftphone.falhas.test.tsx` | 9 | UnifiedSoftphone — estados de falha (etapa 233) · mostra o estado do registro SIP da propria linha no cabecalho · mostra o motivo da falha e tenta de novo quando o operador clica em Tentar agora · repete o registro automaticamente com espera crescente … |
| `src/components/error-boundary/__tests__/ErrorBoundary.chunk.test.tsx` | 9 | ehFalhaDeChunk · reconhece os formatos de erro de chunk dos navegadores · não confunde erro comum de aplicação com falha de chunk · tentarRecarregarPorChunk … |
| `src/components/voice-security/__tests__/RedactionLogCard.test.tsx` | 9 | RedactionLogCard · mostra o estado vazio quando nao ha execucao registrada · lista a execucao com sessao abreviada, padroes e ocorrencias · explica o total de ocorrencias no cabecalho … |
| `src/contexts/__tests__/SipContext.test.tsx` | 9 | SipProvider · exp?e o motor compartilhado para os filhos · aplica mute pedido no estado da chamada SIP · aplica espera pedida no estado da chamada SIP … |
| `src/hooks/__tests__/useAchievementNotifications.coverage.test.tsx` | 9 | useAchievementNotifications (coverage) · não injeta badge inválida quando o enriquecimento falha · subscribes to channels and exposes initial state · handles a new badge award and shows a toast (no agent filter) … |
| `src/hooks/__tests__/useAgentStatus.coverage.test.tsx` | 9 | useAgentStatus (coverage) · fetches agents on mount · setAgent selects and toasts; clearAgent clears · updateStatus returns false without selected agent … |
| `src/hooks/__tests__/useAlertPresets.test.tsx` | 9 | useAlertPresets · carrega os presets ja salvos na montagem · applyPreset entrega o preset ao chamador e avisa o usuario · savePreset sem nome nao grava nada … |
| `src/hooks/__tests__/useCallPlaylists.coverage.test.tsx` | 9 | useCallPlaylists (coverage) · loads playlists on mount · handles list error · createPlaylist success and error … |
| `src/hooks/__tests__/useCallTimers.coverage.test.tsx` | 9 | useCallTimers · startDurationTimer increments duration each second · startDurationTimer clears existing timer when restarted · stopDurationTimer stops increments … |
| `src/hooks/__tests__/useCallTransfer.coverage.test.tsx` | 9 | useCallTransfer · blind transfer stays pending until confirmed instead of auto-completing on a timer · attended transfer puts call on hold and does not auto-complete · completeTransfer returns early when call not found … |
| `src/hooks/__tests__/useCoaching.coverage.test.tsx` | 9 | useCoaching · returns empty without agentId (no fetch) · fetches recommendations and subscribes · handles fetch error … |
| `src/hooks/__tests__/useConferenceRecording.coverage.test.tsx` | 9 | useConferenceRecording (coverage) · auto-starts recording and fires onRecordingStarted · does not start when conference is null · saves recording when conference ends and fires onRecordingSaved … |
| `src/hooks/__tests__/useCriticalAlertNotifications.coverage.test.tsx` | 9 | useCriticalAlertNotifications · initAudioContext returns and memoizes an AudioContext · requestNotificationPermission returns true when granted · playAlertSound exercises all patterns (warning + critical) … |
| `src/hooks/__tests__/useDealPipelineTrend.test.tsx` | 9 | useDealPipelineTrend · le a tabela de retratos filtrando pelo inicio do periodo e em ordem cronologica · usa periodo de 7 dias por escolha da tela · propaga erro de leitura para a tela … |
| `src/hooks/__tests__/useDebouncedSearchParam.test.tsx` | 9 | useDebouncedSearchParam · hidrata a partir da URL · debounce: uma rajada de setValue commita apenas uma vez · string vazia aplica imediatamente (bypass debounce) … |
| `src/hooks/__tests__/useExtensionsOverview.scenarios.test.ts` | 9 | useExtensionsOverview — 50+ cenários de agregação · lista vazia retorna array vazio · 1 agente sem chamadas: call_count_7d=0 · 1 agente com 3 chamadas: count=3, média correta … |
| `src/hooks/__tests__/useKbArticleHistory.test.tsx` | 9 | useKbArticleHistory · nao consulta o banco sem artigo selecionado · filtra por artigo, ordena do mais recente e limita o resultado · propaga erro de leitura para a tela … |
| `src/hooks/__tests__/useMFA.coverage.test.tsx` | 9 | useMFA · loads factors and settings · enrollTOTP success and error · enrollPhone success and error … |
| `src/hooks/__tests__/useQualityTrendAnalyzer.coverage.test.tsx` | 9 | useQualityTrendAnalyzer · não faz nada quando desabilitado · ignora MOS null ou não finito · detecta degradação progressiva e persiste alerta … |
| `src/hooks/__tests__/useRedactionLog.test.tsx` | 9 | useRedactionLog · le redaction_log com as colunas esperadas e ordena do mais recente · respeita o limite informado · devolve lista vazia quando a tabela nao tem linhas … |
| `src/hooks/__tests__/useSLA.coverage.test.tsx` | 9 | useSLA · useSlaPolicies loads policies · useSlaPolicies surfaces error · useSlaCompliance computes compliance … |
| `src/hooks/__tests__/useSecurityDashboard.coverage.test.tsx` | 9 | useSecurityDashboard · returns early without userId · loads data and computes full score · computes lower score branches (no mfa, many sessions, ip off, no alerts) … |
| `src/hooks/__tests__/useShiftSwapSuggestions.test.tsx` | 9 | useShiftSwapSuggestions · lista as 50 sugestoes mais recentes · sem linhas devolve lista vazia · erro do banco vira isError … |
| `src/hooks/__tests__/useShifts.coverage.test.tsx` | 9 | useShifts coverage · loads shifts and templates without weekStart · loads shifts with weekStart (gte/lt branch) · exposes CRUD mutations and runs createShift success … |
| `src/hooks/auth/__tests__/useAuthActions.coverage.test.tsx` | 9 | useAuthActions · signIn success returns data and loads profile · signIn catch branch when request throws · signIn catch branch with non-Error rejection … |
| `src/lib/__tests__/device-identity.test.ts` | 9 | device-identity · sanitize sempre respeita o CHECK do banco (trim + limite) · sanitize é idempotente · sanitize rejeita não-strings … |
| `src/lib/__tests__/errorReporter.test.ts` | 9 | errorReporter · nao monta linha sem usuario autenticado · grava so o pathname da rota (query e hash ficam de fora) · trunca mensagem e stack nos limites da tabela … |
| `src/lib/recordings/__tests__/escuta.test.ts` | 9 | escuta de gravações por papel · mapeia papel para escopo de escuta · atendente ouve só as próprias · atendente sem nome no perfil não ouve nada (não dá para provar que é dele) … |
| `src/pages/__tests__/SlaViolations.test.tsx` | 9 | SlaViolations · mostra os indicadores do periodo · lista contato, motivo e atraso de cada violacao · mostra vazio quando nao ha violacao … |
| `src/pages/__tests__/VideoConference.duploClique.test.tsx` | 9 | VideoConference - duplo clique (etapa 218) · cria uma unica reuniao quando o botao e clicado duas vezes rapido · inicia uma unica vez quando o botao de iniciar e tocado duas vezes rapido · VideoConference - encerrar reuniao (fluxo completo) … |
| `supabase/functions/__tests__/geo-decision.test.ts` | 9 | allowlist: pais listado e permitido · allowlist: pais fora da lista e bloqueado · blocklist: pais listado e bloqueado · blocklist: pais fora da lista e permitido … |
| `supabase/functions/_shared/__tests__/auth_test.ts` | 9 | auth: requireUser sem header Authorization devolve 401 · auth: requireUser com header que nao e Bearer devolve 401 · auth: header Bearer vazio devolve 401 · auth: erro de credencial devolve o envelope com CORS da origem do chamador … |
| `supabase/functions/_shared/__tests__/resilience.test.ts` | 9 | retry: sucesso na primeira tentativa não dorme · retry: exponencial sem jitter é determinístico · retry: respeita shouldRetry (não repete em 4xx) · retry: repete em 429 e 5xx … |
| `supabase/functions/auto-scorecard/__tests__/upstream-falha.test.ts` | 9 | auto-scorecard: caminho feliz grava scorecard e respostas · auto-scorecard: IA sem prazo devolve 503 sem gravar nada · auto-scorecard: 429 do provedor devolve 503 sem gravar nada · auto-scorecard: 500 do provedor devolve 503 sem gravar nada … |
| `supabase/functions/compute-adherence/__tests__/contrato.test.ts` | 9 | compute-adherence: payload valido responde 200 com a aderencia do dia · compute-adherence: corpo {} usa a data de hoje e responde 200 · compute-adherence: date de tipo errado devolve 422 · compute-adherence: date acima de 40 caracteres devolve 422 … |
| `supabase/functions/compute-deal-health/__tests__/index.test.ts` | 9 | compute-deal-health: recencyScore decresce 5 pts/dia, mín 0 · compute-deal-health: recencyScore = 100 quando hoje · compute-deal-health: sentimentScore neutro = 50 · compute-deal-health: sentimentScore 100% positivo = 100 … |
| `supabase/functions/forecast-deals/__tests__/contrato.test.ts` | 9 | forecast-deals: payload valido responde 200 com o forecast · forecast-deals: corpo {} usa o default  · forecast-deals: period de tipo errado devolve 422 · forecast-deals: period acima de 20 caracteres devolve 422 … |
| `supabase/functions/whatsapp-inbound/__tests__/descontinuacao.test.ts` | 9 | descontinuacao: payload v1 responde o MESMO 200 de antes, so ganhando os cabecalhos · descontinuacao: a mensagem continua sendo GRAVADA com a v1 descontinuada · descontinuacao: 422 de payload v1 invalido segue no formato unico e leva os cabecalhos · descontinuacao: 400 INVALID_JSON do v1 tambem leva os cabecalhos … |
| `scripts/ci/__tests__/verificar-schema.test.mjs` | 8 | objeto existe -> presente · constraint so vale se a definicao contem os valores exigidos · migration com objeto ausente vira veredito ausente e lista o objeto · migration sem objeto conferivel nao conta como falha … |
| `src/components/admin/extensions/__tests__/VinculosPessoas.test.tsx` | 8 | Pessoas: login, ramal e colaborador do DP · mostra a situação de cada login e quantas pessoas vieram do DP · o ramal traz a pessoa que já tinha, e as três pontas vão juntas ao banco · não oferece ramal ou pessoa de outro login, nem quem foi desligado … |
| `src/components/calls/__tests__/CrmSuggestionsCard.test.tsx` | 8 | CrmSuggestionsCard · explica o vazio em vez de sumir da tela · mostra carregando enquanto a consulta roda · mostra o erro da consulta … |
| `src/components/calls/live-transcription/__tests__/useLiveTranscription.test.ts` | 8 | useLiveTranscription · estado inicial é seguro · define erro quando getUserMedia falha · startRecording ativa gravação e stopRecording faz cleanup … |
| `src/components/executive/__tests__/DealPipelineTrendCard.test.tsx` | 8 | DealPipelineTrendCard · mostra carregamento enquanto a serie nao chega · explica quando ainda nao existe retrato no periodo · mostra erro com opcao de tentar de novo … |
| `src/components/knowledge/__tests__/ArticleHistoryCard.test.tsx` | 8 | ArticleHistoryCard · mostra carregamento enquanto a leitura nao termina · explica o vazio em vez de deixar a area muda · mostra erro e permite tentar de novo … |
| `src/hooks/__tests__/pageVisibility.gating.test.tsx` | 8 | etapa 253: poll de painel respeita a visibilidade da aba · ${file} usa usePageVisibility · ${file} nao tem refetchInterval sempre ligado · useQualityMetrics entrega refetchInterval falso com a aba oculta … |
| `src/hooks/__tests__/slaBreach.test.ts` | 8 | describeSlaBreach · sem primeira resposta e prazo vencido: culpa a primeira resposta · primeira resposta dentro do prazo mas resolucao atrasada · resolucao ainda em aberto conta o atraso contra agora … |
| `src/hooks/__tests__/useCallQueuesOverview.test.tsx` | 8 | parseCallQueuesOverview · deriva os membros desativados a partir de total menos ativos · nunca devolve desativados negativo quando o total vem menor que os ativos · devolve lista vazia para payload que nao e array … |
| `src/hooks/__tests__/useCallRecording.coverage.test.tsx` | 8 | useCallRecording · starts recording successfully · handles start recording failure · stopAndSaveRecording returns null when no recorder … |
| `src/hooks/__tests__/useCoachingTrack.test.tsx` | 8 | useCoachingTrack · sucesso sem trilhas explica que nada foi analisado no periodo · sucesso com trilhas informa a quantidade criada · sucesso sem trilhas mas com agentes pulados mostra os motivos … |
| `src/hooks/__tests__/useHoldReminder.coverage.test.tsx` | 8 | useHoldReminder (coverage) · exposes settings and toggles · triggers warning then critical alerts as hold time crosses thresholds · mantem o mesmo intervalo de 1 s quando as chamadas em espera mudam de estado … |
| `src/hooks/__tests__/useSavedFilters.coverage.test.tsx` | 8 | useSavedFilters · carrega os filtros salvos da entidade · expõe mensagem e lista vazia quando a leitura falha · salva o filtro com o usuário autenticado … |
| `src/hooks/__tests__/useSecurityMonitoringData.coverage.test.tsx` | 8 | useSecurityMonitoringData · fetches logs, alerts and computes stats · erro de leitura vira alarme, nao tranquilidade · limpa o erro na leitura seguinte bem-sucedida … |
| `src/hooks/__tests__/useSecurityNotifications.coverage.test.tsx` | 8 | useSecurityNotifications · detects support and initial permission · requestPermission granted path · requestPermission denied path … |
| `src/hooks/__tests__/useSyncHistory.test.tsx` | 8 | useSyncHistory · carrega o historico do usuario na montagem · recarrega quando o usuario muda · accepts usuario nulo (escopo anonimo) … |
| `src/hooks/__tests__/useVoipAutoRemediation.coverage.test.tsx` | 8 | useVoipAutoRemediation · registra a sugestão em voip_recommendation_actions com a sessão da chamada · marca applied quando o agente aceita a reconexão · sugere remediação e dispara toast de erro … |
| `src/hooks/__tests__/useWebhookHealthData.test.tsx` | 8 | useWebhookHealthData · carrega a janela de 72h com paginas de 1000 · pede a proxima pagina somente quando o lote veio cheio · lote incompleto encerra a paginacao … |
| `src/hooks/__tests__/useWhatsappRewrite.test.tsx` | 8 | useWhatsappRewrite · invokes whatsapp-rewrite e retorna o texto reescrito · usa tone e context informados · retorna null sem invocar quando a mensagem é vazia … |
| `src/hooks/auth/__tests__/useAuthProfile.coverage.test.tsx` | 8 | useAuthProfile · returns profile data on success · returns null and logs on error · returns null when query throws … |
| `src/lib/__tests__/outbound-scoring.test.ts` | 8 | outbound-scoring · bloqueia números em DNC com score 0 · penaliza fortemente fora do horário permitido · aplica score base sem histórico suficiente … |
| `src/lib/__tests__/phone-normalization.property.test.ts` | 8 | phone-normalization — property-based (1000+ runs) · stripNonDigits preserva apenas dígitos (e + inicial) · normalizeBrPhone aceita 10-11 dígitos crus e prefixa +55 · normalizeBrPhone rejeita strings não numéricas longas … |
| `src/lib/__tests__/security-alerts-webhook-queue.test.ts` | 8 | security-alerts-webhook-queue · enqueues and loads items · caps queue at 50 entries · notifies subscribers on change … |
| `src/lib/__tests__/security-alerts-webhook.property.test.ts` | 8 | sendExportWebhook — property-based (fast-check) · URL inválida sempre curto-circuita sem tentativas · 4xx não-retriável (exceto 408/429) ⇒ attempts === 1 · status retriável persistente ⇒ attempts === maxAttempts … |
| `src/lib/__tests__/voice-command-history.test.ts` | 8 | voice-command-history · sanitiza qualquer entrada sem lançar e respeita o limite de tamanho · nunca excede o número máximo de entradas · faz dedupe case-insensitive mantendo o comando no topo … |
| `src/lib/__tests__/webrtc-config.test.ts` | 8 | getIceServers · sem TURN configurado devolve so STUN · inclui TURN com a credencial efemera da edge · reaproveita a credencial em cache entre chamadas … |
| `src/pages/admin/__tests__/CronHealthCard.test.tsx` | 8 | CronHealthCard · mostra esqueleto enquanto carrega · avisa quando nao ha cron agendado · exibe job saudavel com cadencia e execucoes … |
| `src/pages/roles/__tests__/useRoles.test.ts` | 8 | useRoles · carrega roles e enriquece com email/nome · mostra erro ao carregar falhar · addRole retorna false quando usuário não existe … |
| `supabase/functions/_shared/__tests__/cors.test.ts` | 8 | cors: origem de producao (Vercel) e ecoada · cors: origem desconhecida nao recebe Access-Control-Allow-Origin · cors: subdominio arbitrario de lovable.app nao e aceito por padrao · cors: preview da Lovable em uso continua liberado pela lista … |
| `supabase/functions/_shared/promo-tarefas/contrato.receptor.test.ts` | 8 | lerModoContrato: so aceita avisar e exigir; qualquer outra coisa e off · off: nada muda — corpo fora do contrato ainda entra (como antes da etapa) · avisar: entra, mas o defeito fica no log em vez de sumir · exigir: 422 com o motivo, e a caixa de entrada nao e tocada … |
| `supabase/functions/approve-password-reset/__tests__/index.test.ts` | 8 | approve-password-reset: pedido inexistente · approve-password-reset: pedido pendente dentro do prazo e aprovavel · approve-password-reset: pedido ja aprovado nao e reaprovado · approve-password-reset: pedido vencido e recusado e marcado como expirado … |
| `supabase/functions/chat-widget-session/__tests__/contrato.test.ts` | 8 | chat-widget-session: payload valido passa no schema · chat-widget-session: payload valido nao cai em 422 · chat-widget-session: corpo vazio segue sendo sessao nova · chat-widget-session: action desconhecida devolve 422 no formato unico … |
| `supabase/functions/check-hold-alerts/__tests__/index.test.ts` | 8 | check-hold-alerts: abaixo do limiar de aviso nao gera alerta · check-hold-alerts: limiar de aviso gera warning · check-hold-alerts: limiar critico gera critical · check-hold-alerts: warning existente e promovido a critical … |
| `supabase/functions/ouvir-gravacao/__tests__/contrato.test.ts` | 8 | ouvir-gravacao: payload valido devolve 200 com link e validade · ouvir-gravacao: corpo vazio devolve 422 apontando gravacao_id · ouvir-gravacao: gravacao_id vazio ou fora de UUID devolve 422 · ouvir-gravacao: gravacao_id de tipo errado devolve 422 apontando o campo … |
| `supabase/functions/ouvir-gravacao/__tests__/index.test.ts` | 8 | permitido: registra a escuta e so entao entrega o link de 60 s · sem permissao: 403 e nenhum link no corpo · falha ao registrar: 500 e nenhum link · resposta inesperada do banco nao vira permissao … |
| `supabase/functions/transcribe-recording/__tests__/contrato.test.ts` | 8 | transcribe-recording: payload valido nao cai em 422 · transcribe-recording: recordingId ausente ou vazio devolve 422 apontando recordingId · transcribe-recording: so recordingId passa da validacao · transcribe-recording: filePath vazio passa no schema e na validacao … |
| `supabase/functions/voip-recommendations/__tests__/index.test.ts` | 8 | buildRecommendations - sistema saudável retorna lista vazia · buildRecommendations - capacidade saturada gera crítico de prioridade máxima · buildRecommendations - múltiplos sinais ordenados por prioridade descendente · buildRecommendations - jitter alto gera ação de função (testar conexão) … |
| `src/components/accounts/__tests__/AccountJourneyControl.test.tsx` | 7 | AccountJourneyControl · mostra o nome da etapa, nao a chave crua · mantem a chave visivel quando a etapa nao esta cadastrada · confirma a troca com motivo e recarrega a lista … |
| `src/components/admin/extensions/__tests__/HealthScoreBadge.test.tsx` | 7 | HealthScoreBadge — 100+ cenários · exibe ícone good (ShieldCheck) quando score >= 80 · exibe ícone warn (AlertTriangle) quando 50-79 · exibe ícone bad (Heart) quando < 50 … |
| `src/components/calls/__tests__/ActiveCallBar.espera.test.tsx` | 7 | ActiveCallBar: botao de espera · pede a espera ao contexto da chamada, que e quem grava o hold_event · mostra o estado de espera vindo do contexto, nao de um estado local · ActiveCallBar: botao de microfone … |
| `src/components/contacts/__tests__/ContactCard.test.tsx` | 7 | ContactCard - menu  · expõe o acionador  · o botão de e-mail aponta para mailto e não seleciona o cartão · clicar no cartão continua selecionando o contato … |
| `src/components/gamification/__tests__/AgentGoalsProgress.test.tsx` | 7 | AgentGoalsProgress · deixa as ligações antigas fora da contagem das metas · conta as chamadas do agente no periodo em vez de mostrar zero fixo · conta so a semana corrente, a partir de segunda-feira … |
| `src/components/queues/__tests__/QueueSkillRequirements.test.tsx` | 7 | QueueSkillRequirements · mostra o nome da habilidade e o vazio quando nao ha requisito · lista requisito com proficiencia e peso e remove pelo botao · nao deixa adicionar sem escolher habilidade … |
| `src/components/renewals/__tests__/RenewalDialog.test.tsx` | 7 | RenewalDialog · edita a partir da renovacao e envia o payload normalizado · status terminal preenche closed_at, porque o campo existia e nada o gravava · reabrir uma renovacao ja fechada limpa closed_at … |
| `src/hooks/__tests__/use-toast.coverage.test.tsx` | 7 | use-toast (coverage) · adds a toast and exposes state via useToast · dismisses a toast and removes it after delay · updates a toast in place … |
| `src/hooks/__tests__/useActiveCallsRealtime.coverage.test.tsx` | 7 | useActiveCallsRealtime (coverage) · loads active calls and holds, computes derived data · filters by selected agent and hold status · starts a tick interval when there are active calls … |
| `src/hooks/__tests__/useAlertHistory.coverage.test.tsx` | 7 | useAlertHistory · loads with empty stats when there are no alerts · computes severity counts, read rate, types and daily stats · applies search, severity and type filters … |
| `src/hooks/__tests__/useAuditLog.coverage.test.tsx` | 7 | useAuditLog · logEvent chama rpc com os parâmetros corretos · logEvent registra erro quando rpc retorna error · logEvent captura exceção lançada … |
| `src/hooks/__tests__/useBestTimeToContact.coverage.test.tsx` | 7 | useBestTimeToContact (coverage) · loads pattern and top patterns when contactId provided · does not query single pattern when no contactId (disabled) · recompute success path … |
| `src/hooks/__tests__/useCallHistory.coverage.test.tsx` | 7 | useCallHistory · fetches sessions on mount and maps summary · handles fetch error branch · exercises filters, setters, presets and clearFilters … |
| `src/hooks/__tests__/useCallMediaInfo.test.tsx` | 7 | rotuloCodec · normaliza mimeType para o rotulo curto · useCallMediaInfo · le codec e RTT reais do getStats … |
| `src/hooks/__tests__/useCallMediaInjection.test.ts` | 7 | useCallMediaInjection · marca o audio como tocando quando a injecao funciona · tocar o mesmo audio de novo para a reproducao · troca de audio encerrando o anterior … |
| `src/hooks/__tests__/useContactInteractionMetrics.test.tsx` | 7 | parseContactInteractionMetrics · converte o jsonb da RPC e ordena os mapas por quantidade · nao quebra com payload vazio, nulo ou com formato errado · useContactInteractionMetrics … |
| `src/hooks/__tests__/useDeviceDetection.coverage.test.tsx` | 7 | useDeviceDetection · returns device info helpers · detects new device when existing sessions and new IP · no notification when no existing sessions … |
| `src/hooks/__tests__/useDeviceLabel.test.ts` | 7 | useDeviceLabel · hidrata com o valor local antes de qualquer rede · adota o apelido do perfil quando este dispositivo ainda usa o rotulo padrao · apelido local manual vence o perfil e e promovido para o perfil quando este esta vazio … |
| `src/hooks/__tests__/useExtensionAudit.scenarios.test.ts` | 7 | useExtensionAudit — cenários (fire-and-forget) · envia RPC log_audit_event com payload correto · lida com erro do RPC sem lançar (fire-and-forget) · lida com exception do RPC sem propagar … |
| … +361 linhas — lista completa em `context.json` | | |

## L. Eventos de webhook tratados (contratos com sistemas externos)

_nenhum item encontrado_

## M. Efeitos colaterais (e-mail, SMS, cobrança, fila — não são idempotentes por padrão)

| Chamada | Arquivo |
|---|---|
| `notifySessionExpired` | `src/App.tsx` |
| `notify` | `src/components/callbacks/ScheduledCallbacksList.tsx` |
| `invoke(` | `src/components/calls/ActiveCallBar.tsx` |
| `invoke(` | `src/components/calls/MeetingSummaryCard.tsx` |
| `invoke(` | `src/components/calls/UnifiedSoftphone.tsx` |
| `invoke(` | `src/components/coaching/CoachingCopilotCard.tsx` |
| `invoke(` | `src/components/contacts/ContactDetailSheet.tsx` |
| `notify_on_critical` | `src/components/dashboard/DashboardGoalsSettings.tsx` |
| `notify_on_warning` | `src/components/dashboard/DashboardGoalsSettings.tsx` |
| `invoke(` | `src/components/dashboard/SystemIntegrityDashboard.tsx` |
| `invoke(` | `src/components/network/CapacityForecastChart.tsx` |
| `invoke(` | `src/components/network/QualityHeatmap.tsx` |
| `invoke(` | `src/components/network/SlaReportCards.tsx` |
| `invoke(` | `src/components/settings/FilaCrmStatus.tsx` |
| `invoke(` | `src/components/settings/SystemMaintenancePanel.tsx` |
| `.add('dark'` | `src/contexts/ThemeContext.tsx` |
| `invoke(` | `src/hooks/useAccounts.ts` |
| `notifyNewBadge` | `src/hooks/useAchievementNotifications.ts` |
| `invoke(` | `src/hooks/useAdherence.ts` |
| `notifyError` | `src/hooks/useAgentRanking.ts` |
| `invoke(` | `src/hooks/useAlerts.ts` |
| `invoke(` | `src/hooks/useBestTimeToContact.ts` |
| `invoke(` | `src/hooks/useCallScoring.ts` |
| `invoke(` | `src/hooks/useCallSearch.ts` |
| `enqueue(` | `src/hooks/useCallSession.ts` |
| `invoke(` | `src/hooks/useCallSession.ts` |
| `invoke(` | `src/hooks/useChatbot.ts` |
| `invoke(` | `src/hooks/useCoaching.ts` |
| `invoke(` | `src/hooks/useCoachingTrack.ts` |
| `invoke(` | `src/hooks/useConsent.ts` |
| `invoke(` | `src/hooks/useContactAlerts.ts` |
| `invoke(` | `src/hooks/useCrmFieldSuggestions.ts` |
| `notify_on_critical` | `src/hooks/useDashboardGoals.ts` |
| `notify_on_warning` | `src/hooks/useDashboardGoals.ts` |
| `invoke(` | `src/hooks/useDealForecast.ts` |
| `invoke(` | `src/hooks/useDeals.ts` |
| `invoke(` | `src/hooks/useDeviceDetection.ts` |
| `notify` | `src/hooks/useDeviceDetection.ts` |
| `notifyError` | `src/hooks/useDeviceDetection.ts` |
| `invoke(` | `src/hooks/useForecastVolume.ts` |
| `invoke(` | `src/hooks/useGeoBlocking.ts` |
| `notify_on_block` | `src/hooks/useGeoBlocking.ts` |
| `invoke(` | `src/hooks/useHealthCheck.ts` |
| `notify_on_critical` | `src/hooks/useHoldSoundAlert.ts` |
| `notify_on_warning` | `src/hooks/useHoldSoundAlert.ts` |
| `invoke(` | `src/hooks/useIPValidation.ts` |
| `invoke(` | `src/hooks/useKeyMoments.ts` |
| `invoke(` | `src/hooks/useKnowledgeBase.ts` |
| `invoke(` | `src/hooks/useLDAPSync.ts` |
| `invoke(` | `src/hooks/useLiveAssist.ts` |
| `invoke(` | `src/hooks/useLiveTranslation.ts` |
| `invoke(` | `src/hooks/useLoginLockout.ts` |
| `invoke(` | `src/hooks/useMeetingSummary.ts` |
| `notify_incoming_calls` | `src/hooks/useNotificationPreferences.ts` |
| `notify_missed_calls` | `src/hooks/useNotificationPreferences.ts` |
| `notify_sound` | `src/hooks/useNotificationPreferences.ts` |
| `notify_voicemail` | `src/hooks/useNotificationPreferences.ts` |
| `invoke(` | `src/hooks/usePredictivePacing.ts` |
| `invoke(` | `src/hooks/useQueueMetrics.ts` |
| `notify_on_critical` | `src/hooks/useQueueMetrics.ts` |
| `notify_on_warning` | `src/hooks/useQueueMetrics.ts` |
| `invoke(` | `src/hooks/useRecordings.ts` |
| `invoke(` | `src/hooks/useSLA.ts` |
| `invoke(` | `src/hooks/useScorecards.ts` |
| `invoke(` | `src/hooks/useShiftSwapSuggestions.ts` |
| `invoke(` | `src/hooks/useSipCall.ts` |
| `invoke(` | `src/hooks/useSurveys.ts` |
| `notify` | `src/hooks/useSyncHistory.ts` |
| `invoke(` | `src/hooks/useTalkRatio.ts` |
| `invoke(` | `src/hooks/useTrunkHealth.ts` |
| `invoke(` | `src/hooks/useVirtualFaxOcr.ts` |
| `invoke(` | `src/hooks/useVoiceBiometrics.ts` |
| `invoke(` | `src/hooks/useVoiceCommand.ts` |
| `invoke(` | `src/hooks/useVoipDiagnosticVoiceQA.ts` |
| `invoke(` | `src/hooks/useVoipExecutiveNarrative.ts` |
| `invoke(` | `src/hooks/useVoipExecutiveSummary.ts` |
| `invoke(` | `src/hooks/useVoipQualityAlertsSummary.ts` |
| `invoke(` | `src/hooks/useVoipQualityForecast.ts` |
| `notify_ops_volume_drop` | `src/hooks/useVoipRecommendationActions.ts` |
| `notify_supervisor_quality_drift` | `src/hooks/useVoipRecommendationActions.ts` |
| `invoke(` | `src/hooks/useVoipRecommendationHistory.ts` |
| `invoke(` | `src/hooks/useVoipRecommendationInsights.ts` |
| `invoke(` | `src/hooks/useVoipRecommendationSimulate.ts` |
| `invoke(` | `src/hooks/useVoipRecommendations.ts` |
| `invoke(` | `src/hooks/useVoipTrunks.ts` |
| `invoke(` | `src/hooks/useWavoipCall.ts` |
| `invoke(` | `src/hooks/useWebAuthn.ts` |
| `notify_bloat_hotspots` | `src/integrations/supabase/types.ts` |
| `notify_idle_indexes` | `src/integrations/supabase/types.ts` |
| `notify_incoming_calls` | `src/integrations/supabase/types.ts` |
| `notify_missed_calls` | `src/integrations/supabase/types.ts` |
| `notify_on_block` | `src/integrations/supabase/types.ts` |
| `notify_on_critical` | `src/integrations/supabase/types.ts` |
| `notify_on_warning` | `src/integrations/supabase/types.ts` |
| `notify_sound` | `src/integrations/supabase/types.ts` |
| `notify_voicemail` | `src/integrations/supabase/types.ts` |
| `invoke(` | `src/lib/entrar.ts` |
| `invoke(` | `src/lib/geo.ts` |
| `enqueue(` | `src/lib/pendingCallWrites.ts` |
| `notifySessionExpired` | `src/lib/session-expiry.ts` |
| `invoke(` | `src/lib/tracing.ts` |
| `invoke(` | `src/lib/webrtc-config.ts` |
| `invoke(` | `src/lib/dialer/dialing-gate.ts` |
| `invoke(` | `src/lib/notifications/index.ts` |
| `sendNotification` | `src/lib/notifications/index.ts` |
| `invoke(` | `src/lib/recordings/ouvirGravacao.ts` |
| `invoke(` | `src/pages/ExternalRecordingsImport.tsx` |
| `invoke(` | `src/pages/ForgotPassword.tsx` |
| `notify` | `src/pages/GeoBlocking.tsx` |
| `notify_on_block` | `src/pages/GeoBlocking.tsx` |
| `notify_on_critical` | `src/pages/HoldAlertSettings.tsx` |
| `notify_on_warning` | `src/pages/HoldAlertSettings.tsx` |
| `invoke(` | `src/pages/Login.tsx` |
| `notify` | `src/pages/Login.tsx` |
| `invoke(` | `src/pages/ObservabilityDashboard.tsx` |
| `invoke(` | `src/pages/PasswordResetApproval.tsx` |
| `notify_incoming_calls` | `src/pages/Settings.tsx` |
| `notify_missed_calls` | `src/pages/Settings.tsx` |
| `notify_sound` | `src/pages/Settings.tsx` |
| `notify_voicemail` | `src/pages/Settings.tsx` |
| `invoke(` | `src/pages/admin/SecurityAuditDashboard.tsx` |
| `invoke(` | `src/pages/admin/SloDashboard.tsx` |
| `notify_on_block` | `supabase/functions/_shared/acesso-login.ts` |
| `.add('sem_resposta'` | `supabase/functions/_shared/ai-chat.ts` |
| `notify_on_critical` | `supabase/functions/check-goals/handler.ts` |
| `notify_on_warning` | `supabase/functions/check-goals/handler.ts` |
| `notify` | `supabase/functions/notify-blocked-ip/index.ts` |
| `notify` | `supabase/functions/notify-blocked-ip/schema.ts` |
| `notify` | `supabase/functions/notify-new-device/index.ts` |
| `notify` | `supabase/functions/notify-new-device/schema.ts` |
| `notify_on_block` | `supabase/functions/validate-geo/index.ts` |
| `notify_ops_volume_drop` | `supabase/functions/voip-anomaly-remediation/index.ts` |
| `notify_supervisor_quality_drift` | `supabase/functions/voip-anomaly-remediation/index.ts` |
| `notifyInsertErr` | `supabase/functions/voip-failover-notifier/handler.ts` |
| `notify_critical_event` | `supabase/migrations/20250103000000_triggers.sql` |
| `notify_critical_event_trigger` | `supabase/migrations/20250103000000_triggers.sql` |
| `notify_on_critical` | `supabase/migrations/20251223220228_f4ebbaa7-ea1c-447d-a07b-e1c0f583963d.sql` |
| `notify_on_warning` | `supabase/migrations/20251223220228_f4ebbaa7-ea1c-447d-a07b-e1c0f583963d.sql` |
| `notify_on_critical` | `supabase/migrations/20251224142716_d2c04aae-f048-4e7c-b447-1d6e3a840412.sql` |
| `notify_on_warning` | `supabase/migrations/20251224142716_d2c04aae-f048-4e7c-b447-1d6e3a840412.sql` |
| `notify_on_block` | `supabase/migrations/20260315143858_create_geo_tables_retroativo.sql` |
| `notify_lock_conflict_hotspot` | `supabase/migrations/20260418134513_8f99e4ad-bf44-4a71-b2ac-bc59c555a283.sql` |
| `notify_trunk_offline` | `supabase/migrations/20260418143532_ce6a3be9-4e9b-4d97-85ba-276c8ee1354c.sql` |
| `notify_bloat_hotspots` | `supabase/migrations/20260712110237_ae094d69-c026-433d-b7b1-232eb615e4cd.sql` |
| `notify_idle_indexes` | `supabase/migrations/20260712112627_4ad8101d-5e02-4b1c-a570-f8338fc90f70.sql` |
| `notify_suspicious_index_drop_activity` | `supabase/migrations/20260712115542_c8c86e0b-f57f-45aa-a5d4-d11855cbc993.sql` |
| `notify_webhook_failure_spike` | `supabase/migrations/20260712195929_25a722b8-6454-47c7-993c-ca936114bac7.sql` |
| `notify_bloat_hotspots` | `supabase/migrations/20260712220202_52e516fc-3b1c-45ce-9c00-3dd4f6acb406.sql` |
| `notify_idle_indexes` | `supabase/migrations/20260712220202_52e516fc-3b1c-45ce-9c00-3dd4f6acb406.sql` |
| `notify_lock_conflict_hotspot` | `supabase/migrations/20260712220202_52e516fc-3b1c-45ce-9c00-3dd4f6acb406.sql` |
| `notify_suspicious_index_drop_activity` | `supabase/migrations/20260712220202_52e516fc-3b1c-45ce-9c00-3dd4f6acb406.sql` |
| `notify_trunk_offline` | `supabase/migrations/20260712220202_52e516fc-3b1c-45ce-9c00-3dd4f6acb406.sql` |
| `notify_webhook_failure_spike` | `supabase/migrations/20260712220202_52e516fc-3b1c-45ce-9c00-3dd4f6acb406.sql` |
| `notify_bloat_hotspots` | `supabase/migrations/20261122183000_hardening_revoke_internal_functions.sql` |
| `notify_idle_indexes` | `supabase/migrations/20261122183000_hardening_revoke_internal_functions.sql` |
| `notify_lock_conflict_hotspot` | `supabase/migrations/20261122183000_hardening_revoke_internal_functions.sql` |
| `notify_suspicious_index_drop_activity` | `supabase/migrations/20261122183000_hardening_revoke_internal_functions.sql` |
| `notify_trunk_offline` | `supabase/migrations/20261122183000_hardening_revoke_internal_functions.sql` |
| `notify_webhook_failure_spike` | `supabase/migrations/20261122183000_hardening_revoke_internal_functions.sql` |
| `notify_lock_conflict_hotspot` | `supabase/migrations/20261122240000_policies_read_user_roles.sql` |
| `notify_bloat_hotspots` | `supabase/migrations/20261122270000_notification_recipients_use_user_roles.sql` |
| `notify_idle_indexes` | `supabase/migrations/20261122270000_notification_recipients_use_user_roles.sql` |
| `notify_suspicious_index_drop_activity` | `supabase/migrations/20261122270000_notification_recipients_use_user_roles.sql` |
| `notify_trunk_offline` | `supabase/migrations/20261122270000_notification_recipients_use_user_roles.sql` |
| `notify_webhook_failure_spike` | `supabase/migrations/20261122270000_notification_recipients_use_user_roles.sql` |
| `notify_incoming_calls` | `supabase/migrations/20261123120000_user_preferences.sql` |
| `notify_missed_calls` | `supabase/migrations/20261123120000_user_preferences.sql` |
| `notify_sound` | `supabase/migrations/20261123120000_user_preferences.sql` |
| `notify_voicemail` | `supabase/migrations/20261123120000_user_preferences.sql` |
| `notify_ops_volume_drop` | `supabase/migrations/20261204220000_check_colunas_governadas.sql` |
| `notify_supervisor_quality_drift` | `supabase/migrations/20261204220000_check_colunas_governadas.sql` |
| `notify_bloat_hotspots` | `supabase/migrations/20261212150000_reagendar_jobs_manutencao.sql` |
| `notify_idle_indexes` | `supabase/migrations/20261212150000_reagendar_jobs_manutencao.sql` |
| `notify_ops_volume_drop` | `supabase/migrations/20261213001000_reconnect_sip_na_trilha.sql` |
| `notify_supervisor_quality_drift` | `supabase/migrations/20261213001000_reconnect_sip_na_trilha.sql` |

## N. Regras citadas em comentários do código

| Comentário | Arquivo |
|---|---|
| Corrigir isso é refatoração própria, não pode vir de carona num bump | `eslint.config.js` |
| Mesmo motivo do drawer: a lista de colaboradores do DP não pode entrar no chunk da tela. | `src/components/admin/extensions/ExtensionsTable.tsx` |
| Envia apenas os primeiros 5 caracteres (k-anonymity) | `src/components/auth/PasswordStrength.tsx` |
| Requer mínimo de 8 caracteres e caractere especial como obrigatórios | `src/components/auth/PasswordStrength.tsx` |
| Etapa 279: a tela de "sem permissão" precisa dizer o que fazer. Ela recebe | `src/components/auth/ProtectedRoute.tsx` |
| So quem arquiva baixa o formulario: a tela do historico ja esta no limite de tamanho. | `src/components/call-history/CallDetailDialog.tsx` |
| Mesma lista da tela de gravações: sem linha com áudio, a pessoa não pode ouvir esta | `src/components/call-history/CallDetailDialog.tsx` |
| prazo das acoes (due_suggestion), sentimento por participante e o follow-up. | `src/components/calls/MeetingSummaryCard.tsx` |
| A-212: "Ignorar" nao pode chamar markUsed — o botao registrava a sugestao como | `src/components/calls/NextBestActionPanel.tsx` |
| sipCall é estável (criado uma vez); setDbSessionId usa apenas um ref interno | `src/components/calls/UnifiedSoftphone.tsx` |
| Sem call aqui o motivo ja foi dito ao operador: limite de linhas no | `src/components/calls/UnifiedSoftphone.tsx` |
| Motivo: selecao inicial do agente: incluir `selectedAgentId` reexecutaria o efeito apenas para reafirmar o mesmo valor. | `src/components/coaching/CoachingPanel.tsx` |
| LGPD Consent Required */} | `src/components/compliance/ComplianceSettings.tsx` |
| Renderiza nada quando há apenas a opção "Todos" (nenhuma etiqueta em uso), | `src/components/dialer/phone/FavoriteTagFilter.tsx` |
| Lido em paginas: o banco devolve no maximo 1000 linhas por consulta, e a semana passa disso. | `src/components/gamification/AgentGoalsProgress.tsx` |
| o index.js ja opera no limite e o motor cresce com cada hook de VoIP. | `src/components/layout/AppLayout.tsx` |
| não carrega (profile === null), mantém apenas os itens sem `roles`, | `src/components/layout/AppSidebar.tsx` |
| não carrega, cada grupo mantém apenas os itens sem `roles` (menu mínimo). | `src/components/layout/AppSidebar.tsx` |
| e usa `location.pathname` apenas para reiniciar a animação ao trocar de página. | `src/components/navigation/NavigationProgress.tsx` |
| entrada (etapa 251) e segue sendo carregada apenas pelas rotas lazy que a usam. | `src/components/navigation/PageTransition.tsx` |
| antigo não existe mais no servidor. Este limite dá uma segunda chance (rede | `src/components/navigation/RouteSuspenseFallback.tsx` |
| Lógica de auto-apply: apenas critical + function (categoria infra implícita) | `src/components/network/VoipRecommendationsPanel.tsx` |
| Uma faixa desativada depois de salva não pode permanecer selecionada. | `src/components/queues/QueueAudioSlotSelect.tsx` |
| * Omitido quando a leitura nao pode gerar analise paga: o botao nao aparece. */ | `src/components/recordings/TranscriptionDialog.tsx` |
| painel nao pode mostrar a chamada como transferida. | `src/contexts/SipContext.tsx` |
| Teto explicito: sem .limit() o PostgREST devolve no maximo 1000 linhas e o painel | `src/hooks/useActiveCallsRealtime.ts` |
| ').eq('status', 'active').order('started_at', { ascending: false }).limit(ACTIVE_ROWS_LIMIT); | `src/hooks/useActiveCallsRealtime.ts` |
| ').is('ended_at', null).order('started_at', { ascending: false }).limit(ACTIVE_ROWS_LIMIT); | `src/hooks/useActiveCallsRealtime.ts` |
| Falha de leitura nao pode virar "nenhum alerta": a tela diria zero quando na verdade nao conseguiu ler. | `src/hooks/useAlerts.ts` |
| autenticada ate a proxima consulta falhar. Reagimos apenas a remocao do | `src/hooks/useAuth.ts` |
| Erro exposto: a tela de seguranca nao pode dizer "0 bloqueios" quando a | `src/hooks/useBlockedAccessLogs.ts` |
| mostra no maximo isso; os contadores por pais vem das mesmas linhas. | `src/hooks/useBlockedAccessLogs.ts` |
| A-102 / etapa 156: sem limite a lista de inscricoes cresce indefinidamente na tela. | `src/hooks/useCadences.ts` |
| trocar o filtro durante um "carregar mais" nao pode anexar a pagina antiga na lista nova. | `src/hooks/useCallHistory.ts` |
| ').order('recorded_at', { ascending: false }).limit(RECORDINGS_LIMIT); | `src/hooks/useCallRecording.ts` |
| chamada. O limite de tentativas do dia conta outbound em call_sessions | `src/hooks/useCallSession.ts` |
| (useDNCCompliance), entao discagem ativa nunca somava e a regra | `src/hooks/useCallSession.ts` |
| Etapa 035: falha de leitura nao pode virar "nao esta na DNC". Quem | `src/hooks/useDNCCompliance.ts` |
| discagem quando o RPC estava fora do ar ou sem permissao. | `src/hooks/useDNCCompliance.ts` |
| Paginas de 50 + desempate por id: o kanban nao pode receber o corte de 1000 | `src/hooks/useDeals.ts` |
| * - Digitar rapidamente atualiza `inputValue` imediatamente e enfileira apenas | `src/hooks/useDebouncedSearchParam.ts` |
| * Aceita apenas os sistemas conhecidos; qualquer outro valor vira null. */ | `src/hooks/useDeepLinkTelefone.ts` |
| salva, ele não pode afirmar que foi (etapa 207). | `src/hooks/useDialerFavorites.ts` |
| Sem permissao o banco nao devolve erro: so nao apaga nenhuma linha. | `src/hooks/useGamification.ts` |
| ').limit(1).maybeSingle(); | `src/hooks/useGeoBlocking.ts` |
| ').order('created_at', { ascending: false }).limit(50); | `src/hooks/useGeoBlocking.ts` |
| de existir: nao se liga sem lista. A constraint do banco repete a regra. | `src/hooks/useGeoBlocking.ts` |
| mesmo país não pode estar nas duas listas ao mesmo tempo. | `src/hooks/useGeoBlocking.ts` |
| ').order('created_at', { ascending: false }).limit(100), | `src/hooks/useIPWhitelist.ts` |
| o comportamento historico (somente publicados). | `src/hooks/useKnowledgeBase.ts` |
| * mínimo de palavras para disparar tradução */ | `src/hooks/useLiveTranslation.ts` |
| * Etapa 118 (A-035): o limite real vem do agente (`agents.max_concurrent_calls`, | `src/hooks/useMultiChannelCall.ts` |
| nao a regra. Sem agente configurado, vale o teto. | `src/hooks/useMultiChannelCall.ts` |
| Etapa 118: limite do agente logado, recarregado quando ele troca. | `src/hooks/useMultiChannelCall.ts` |
| A lista entregue ao contexto troca somente quando um campo que nao seja o | `src/hooks/useMultiChannelCall.ts` |
| Ref: quem chama passa uma funcao nova a cada render, e o canal nao pode reabrir por isso. | `src/hooks/useNotifications.ts` |
| Autoplay bloqueado pelo navegador nao pode quebrar o painel: o som e acessorio. | `src/hooks/useNotifications.ts` |
| Troca de usuario no mesmo navegador nao pode herdar o progresso do anterior. | `src/hooks/useOnboardingProgress.ts` |
| Devolve `null` quando a discagem foi bloqueada (compliance, limite de | `src/hooks/usePredictiveDialer.ts` |
| Discagem SIP real do discador: a sessao multicanal (compliance, limite e | `src/hooks/usePredictiveDialer.ts` |
| Etapa 078: falha ao discar nao pode deixar o contato preso em | `src/hooks/usePredictiveDialer.ts` |
| operador registrava o desfecho e a linha seguia ocupada, contando no limite | `src/hooks/usePredictiveDialer.ts` |
| critica nao repetimos o toast. O intervalo minimo existe para o caso de a | `src/hooks/useQueueMetrics.ts` |
| pelo intervalo minimo, ele nao pode reaparecer no ciclo seguinte. | `src/hooks/useQueueMetrics.ts` |
| No maximo um alarme por meta a cada 15 min: e o que impede a metrica que | `src/hooks/useQueueMetrics.ts` |
| ').order('created_at', { ascending: false }).limit(100), | `src/hooks/useRateLimitData.ts` |
| ').order('created_at', { ascending: false }).limit(50), | `src/hooks/useRateLimitData.ts` |
| Só isso é "em preparação"; sem permissão, rede ou qualquer outra falha continua sendo erro. | `src/hooks/useRecordings.ts` |
| A função de transcrição confere a mesma permissão pelo id da gravação. | `src/hooks/useRecordings.ts` |
| Falhar aqui nao pode impedir o usuario de atender a chamada. | `src/hooks/useRingtoneSettings.ts` |
| apaga um prazo que ja passou, entao a conformidade tambem precisa ve-las. | `src/hooks/useSLA.ts` |
| * A conversa ja passou do prazo de resolucao? (so quem venceu entra na conta) */ | `src/hooks/useSLA.ts` |
| Etapa 238: a conta (situacoes avaliadas E prazo vencido -- etapa 112) roda | `src/hooks/useSLA.ts` |
| * Classifica o prazo estourado de uma conversa marcada como sla_breached. | `src/hooks/useSLA.ts` |
| Marcada como violada mas sem prazo vencido calculável: mantém o rótulo genérico | `src/hooks/useSLA.ts` |
| * Conversas que estao fora do prazo neste instante e que o `enforce-sla` ainda | `src/hooks/useSLA.ts` |
| Motivo: e uma lista auxiliar; falhar aqui nao pode derrubar a lista principal. | `src/hooks/useSLA.ts` |
| Etapa 238: o `.limit(2000)` era o PostgREST cortando em silencio — a | `src/hooks/useSLA.ts` |
| ').order('created_at', { ascending: false }).limit(5), | `src/hooks/useSecurityDashboard.ts` |
| ').order('created_at', { ascending: false }).limit(50); | `src/hooks/useSecurityMonitoringData.ts` |
| ').order('created_at', { ascending: false }).limit(20); | `src/hooks/useSecurityMonitoringData.ts` |
| (no maximo 1 hora), nao no instante do clique. | `src/hooks/useSessionManager.ts` |
| * Número/ramal do chamador (somente dígitos quando disponível). */ | `src/hooks/useSipCall.ts` |
| ').eq('supervisor_name', supervisorNameRef.current).eq('status', 'active').order('started_at', { ascending: false }).limit(1).maybeSingle(); | `src/hooks/useSupervisorPanel.ts` |
| ').eq('call_session_id', callId).order('created_at', { ascending: false }).limit(20); | `src/hooks/useSupervisorPanel.ts` |
| ").order("created_at", { ascending: false }).limit(500); | `src/hooks/useTrackers.ts` |
| Apenas admin/supervisor têm acesso (gated por RLS de optimistic_lock_conflicts). | `src/hooks/useUnreadConflicts.ts` |
| * O DP é o dono da pessoa (`rh_colaboradores_espelho`, somente leitura). Aqui só se guarda a ligação, por | `src/hooks/useVinculosPessoas.ts` |
| * Registra a mudança no histórico curto de sincronização. Nunca deve | `src/hooks/useVoicePreferences.ts` |
| * Grava um patch no perfil; falhas são acessórias e apenas logadas. */ | `src/hooks/useVoicePreferences.ts` |
| iniciada" — a interface nao deve afirmar chamada inexistente. | `src/hooks/useWavoipCall.ts` |
| * A validação delega para `validateWebhookConfig` — o hook expõe o resultado | `src/hooks/useWebhookConfig.ts` |
| (`validation`) para a UI renderizar mensagens inline por campo e bloqueia | `src/hooks/useWebhookConfig.ts` |
| base já validado; garantimos apenas que max >= base ao persistir | `src/hooks/useWebhookConfig.ts` |
| validação (para UI inline) | `src/hooks/useWebhookConfig.ts` |
| Etapa 238: o `.limit(10000)` era um teto que o PostgREST corta em silencio | `src/hooks/useWebhookHealthData.ts` |
| * Mostra apenas o final do segredo; o valor completo só sai na ação de revelar/copiar. */ | `src/hooks/useWebhookSecrets.ts` |
| Le apenas papeis ativos e nao expirados, aplicando precedencia | `src/hooks/auth/useAuthProfile.ts` |
| somente se o usuario nao tiver nenhum papel em user_roles. | `src/hooks/auth/useAuthProfile.ts` |
| Telemetria e acessoria: nao pode quebrar a pagina do usuario. | `src/hooks/telemetry/useTelemetry.ts` |
| (botao, link) nao pode ativar a linha por borbulhamento. | `src/lib/a11y-clickable.ts` |
| — apenas duplicatas próximas no tempo (ruído da IA) são colapsadas. | `src/lib/agent-assist-utils.ts` |
| * Mascara telefone preservando apenas os 4 últimos dígitos. */ | `src/lib/blf.ts` |
| * O softphone envia apenas o microfone. Para o cliente ouvir musica em espera | `src/lib/call-audio.ts` |
| * slot_end - slot_start <= 99 → no máximo 100 vagas por órbita. */ | `src/lib/call-park.ts` |
| `otherActiveOrbits` deve conter apenas órbitas ativas diferentes da editada. | `src/lib/call-park.ts` |
| * Rótulo do resumo de tempo limite ("3 min", "45 s"). */ | `src/lib/call-park.ts` |
| * Aceita apenas UUIDs — impede enviar lixo em colunas com FK. */ | `src/lib/call-queue.ts` |
| * Erros de negócio que o banco também rejeitaria — antecipados na UI | `src/lib/call-queue.ts` |
| * Usada apenas para exibir "alterado em <dispositivo>" nas preferências | `src/lib/device-identity.ts` |
| derivado do user agent, e nunca deve ser usado para autorização. | `src/lib/device-identity.ts` |
| Colapsa espaços, remove caracteres de controle e trunca no limite do CHECK. | `src/lib/device-identity.ts` |
| e `tag = btrim(tag)`, então a normalização aqui é a mesma regra aplicada antes | `src/lib/dialer-favorite-tags.ts` |
| * Limite de caracteres imposto pelo CHECK da coluna `tag`. */ | `src/lib/dialer-favorite-tags.ts` |
| - `UNTAGGED_FILTER` → apenas itens sem etiqueta válida; | `src/lib/dialer-favorite-tags.ts` |
| * Retorna apenas os itens cuja posição mudou em relação ao valor original — | `src/lib/dialer-favorites-order.ts` |
| 401/403: sem sessao ou sem permissao | `src/lib/edgeError.ts` |
| * Detalhe do aviso quando a edge esta fora do ar ou no limite de uso: `toast.error('Titulo', ...(await motivoDaEdge(e)))`. | `src/lib/edgeError.ts` |
| E100/PR #752: o canal WhatsApp-Voz (wavoip) responde 501 — a mensagem não pode | `src/lib/elevenlabs-stub.ts` |
| * Só para testes: zera o estado de dedupe/limite. */ | `src/lib/errorReporter.ts` |
| * `true` quando o relato deve ser gravado (fora da janela de dedupe e do teto). */ | `src/lib/errorReporter.ts` |
| num `.limit(5000)` unico (etapa 238). | `src/lib/exportacao-paginada.ts` |
| um `limit(5000)` nao devolve 5000 linhas, devolve 1000 e mente ao usuario | `src/lib/exportacao-paginada.ts` |
| gravado por inteiro: apenas os últimos dígitos, o suficiente para o agente | `src/lib/favorite-sync-labels.ts` |
| * Mascara um telefone preservando apenas os últimos dígitos. | `src/lib/favorite-sync-labels.ts` |
| - trunkOnline: +20 (apenas se hasTrunk) | `src/lib/health-score.ts` |
| restritos, SSR/JSDOM e contextos sem permissão de áudio/notificações. | `src/lib/incoming-call-alert.ts` |
| Não solicita permissão aqui: pedido sem gesto do usuário é bloqueado | `src/lib/incoming-call-alert.ts` |
| e polui a UX. A permissão é requisitada em `ensureNotificationPermission`. | `src/lib/incoming-call-alert.ts` |
| * Solicita permissão de notificação a partir de um gesto do usuário. */ | `src/lib/incoming-call-alert.ts` |
| - Dev: console com prefixo estruturado. Prod: apenas warn/error. | `src/lib/logger.ts` |
| * Store mínimo do estado de navegação, alimentado pelo Suspense das rotas. | `src/lib/navigation-progress-store.ts` |
| Limite de 20 itens; o mais antigo é descartado quando excede. | `src/lib/pendingCallWrites.ts` |
| * Erros de negócio antecipados na UI (o banco também os rejeitaria). */ | `src/lib/queue-audio.ts` |
| nenhum CHECK constraint nem o trigger de validação pode falhar depois disto. | `src/lib/ring-group.ts` |
| * Erros de negócio que o banco também rejeitaria — antecipados na UI | `src/lib/ring-group.ts` |
| * Tempo máximo de toque antes de cair na ação de "ninguém atendeu". | `src/lib/ring-group.ts` |
| subscriber isolado, nunca deve derrubar o helper */ } | `src/lib/safe-number.ts` |
| * Wrapper central de validação Zod. | `src/lib/schema.ts` |
| from '@/lib/validation/schemas'; | `src/lib/schema.ts` |
| from '@/lib/validation/contact-schema'; | `src/lib/schema.ts` |
| from '@/lib/validation/voip-trunk'; | `src/lib/schema.ts` |
| from '@/lib/validation/auth'; | `src/lib/schema.ts` |
| recusa antes para dar a mensagem certa em vez de "sem permissao". | `src/lib/scorecardTransitions.ts` |
| Mantém no máximo MAX_ENTRIES entradas ordenadas do mais recente ao mais antigo. | `src/lib/security-alerts-webhook-history.ts` |
| * Extrai apenas headers da allowlist (case-insensitive) para persistência segura. */ | `src/lib/security-alerts-webhook-history.ts` |
| * Validação centralizada da configuração do webhook de exportação. | `src/lib/security-alerts-webhook-validation.ts` |
| Retry: apenas para falhas transitórias (network/timeout, 408, 429, 5xx). | `src/lib/security-alerts-webhook.ts` |
| Timeout curto: webhook não deve travar a UX de exportação. | `src/lib/security-alerts-webhook.ts` |
| * Insere no topo e mantém no máximo `MAX_SYNC_HISTORY_ENTRIES` itens. */ | `src/lib/sync-history.ts` |
| * Etapa 166: validacao de UUID para colunas com FK. | `src/lib/uuid.ts` |
| * Validação rápida do vetor (consistência entre captura e backend). */ | `src/lib/voice-biometrics.ts` |
| truncado no limite aceito pelo banco. | `src/lib/voice-preferences.ts` |
| * Limite espelhado do CHECK `user_profiles_voice_tts_voice_len`. */ | `src/lib/voice-preferences.ts` |
| caracteres de controle ou acima do limite do banco). | `src/lib/voice-preferences.ts` |
| Se o aparelho sumiu (desconectado, permissao revogada) cai para o padrao do sistema | `src/lib/audio/preferredDevices.ts` |
| * O endpoint tem `verify_jwt = false`: roda sem login e se protege por rate limit | `src/lib/chat-widget/client.ts` |
| `SELECT status, count(*) FROM conversations GROUP BY 1` devolveu apenas | `src/lib/conversations/transitions.ts` |
| * Transicoes permitidas. Regra de produto: | `src/lib/conversations/transitions.ts` |
| `check-calling-hours` existiam e a regra de negocio ja estava no banco | `src/lib/dialer/dialing-gate.ts` |
| * Regra de emergencia: 190/191/192/193 nunca passam por lista de nao-perturbe | `src/lib/dialer/dialing-gate.ts` |
| property-based testing (Onda D4). Deve espelhar 1:1 a lógica em produção. | `src/lib/dialer/predictive-pace.ts` |
| * Lotes para o `.in()` do PostgREST, que tem limite de tamanho de URL. */ | `src/lib/dnc/reconcile.ts` |
| * Classifica um MOS. O antigo limite de 3,6 para "mediano" foi dobrado em | `src/lib/metrics/mos.ts` |
| * Espera media em segundos, apenas sobre chamadas com espera mensuravel. */ | `src/lib/metrics/queue.ts` |
| O time também ouve as próprias chamadas (a regra do atendente continua valendo). | `src/lib/recordings/escuta.ts` |
| * Regra pronta para a lista da tela: o papel e o nome vêm do login, o atendente | `src/lib/recordings/escuta.ts` |
| no meio; o endereço devolvido não expira. Quem chama libera ao trocar de gravação ou fechar. | `src/lib/recordings/ouvirGravacao.ts` |
| * Zod schemas for runtime validation of API responses and form inputs. | `src/lib/validation/schemas.ts` |
| Extraído do componente para a camada central de validação. | `src/lib/validation/voip-trunk.ts` |
| Motivo: selecao inicial do agente: incluir `selectedAgentId` reexecutaria o efeito apenas para reafirmar o mesmo valor. | `src/pages/AgentRanking.tsx` |
| So quem abre a lista de arquivadas baixa a lista: a tela ja esta no limite de tamanho. | `src/pages/CallHistory.tsx` |
| * Fica fora do AppLayout de propósito: dentro de um iframe o cliente não deve ver | `src/pages/ChatWidget.tsx` |
| * Chave do checkbox. Separador que nao existe em uuid: a permissao tem hifens, | `src/pages/Permissions.tsx` |
| (etapa 091). Editar permissao de um papel que ninguem tem cria expectativa falsa. | `src/pages/Permissions.tsx` |
| Gesto do usuário: momento válido para pedir permissão de notificação. | `src/pages/PhoneDialer.tsx` |
| ').order('created_at', { ascending: false }).limit(100); | `src/pages/SecurityMonitoring.tsx` |
| Sem permissão o navegador esconde os nomes dos aparelhos: reenumera agora. | `src/pages/Settings.tsx` |
| consulta devolve no maximo 90 linhas em vez de ate 20.000. | `src/pages/Status.tsx` |
| ').order('created_at', { ascending: false }).limit(200), | `src/pages/TranslationCenter.tsx` |
| ').order('created_at', { ascending: false }).limit(200), | `src/pages/admin/SecurityAuditDashboard.tsx` |
| ').order('created_at', { ascending: false }).limit(200), | `src/pages/admin/SecurityAuditDashboard.tsx` |
| consumidor -- ela nao pode receber grant direto para `authenticated` porque le | `src/pages/admin/database-health/IndexUsageCard.tsx` |
| * Cliente minimo de leitura/escrita nas tabelas usadas aqui. O | `supabase/functions/_shared/acesso-login.ts` |
| * Regra de pais: as mesmas tabelas e a mesma funcao pura do `validate-geo`. */ | `supabase/functions/_shared/acesso-login.ts` |
| * Regra de IP: as mesmas tabelas e o mesmo casamento do `validate-ip`. */ | `supabase/functions/_shared/acesso-login.ts` |
| * Regra de acesso por IP, a mesma do `validate-ip`, sem precisar de sessao. | `supabase/functions/_shared/acesso-por-ip.ts` |
| recusado, e a lista do usuario nao fura isso (regra do validate-ip). | `supabase/functions/_shared/acesso-por-ip.ts` |
| * Historico deve vir ordenado por `changed_at` e pode incluir o ultimo ponto | `supabase/functions/_shared/adherence.ts` |
| * Prazo de cada envio, em milissegundos. */ | `supabase/functions/_shared/ai-chat.ts` |
| * Regra: nenhum `fetch` com URL derivada de dado do usuário ou de configuração | `supabase/functions/_shared/allowed-hosts.ts` |
| deve sair sem passar por `assertSafeOutboundUrl`. | `supabase/functions/_shared/allowed-hosts.ts` |
| `allowPrivate` remove apenas o bloqueio de faixas privadas. | `supabase/functions/_shared/allowed-hosts.ts` |
| forma tambem nao pode virar papel nenhum por acidente. | `supabase/functions/_shared/auth.ts` |
| * Cálculo de prazo em minutos úteis, respeitando o horário comercial da | `supabase/functions/_shared/business-hours.ts` |
| Agenda sem nenhuma janela utilizável não pode travar o job: cai no prazo | `supabase/functions/_shared/business-hours.ts` |
| a declaracao de `verify_jwt` e a regra de autenticacao do proprio destino. | `supabase/functions/_shared/chamadas_internas_test.ts` |
| * Retorna o IP do cliente apenas quando ele e um literal valido; senao null. */ | `supabase/functions/_shared/client-ip.ts` |
| * Contrato unico de validacao das edges: um so formato de erro 422 e um so | `supabase/functions/_shared/contract.ts` |
| formas com um codigo so. Daqui para frente toda falha de validacao de corpo | `supabase/functions/_shared/contract.ts` |
| *   422 { code: "VALIDATION_ERROR", message: "Validation failed", fields: [{ field, message, error }] } | `supabase/functions/_shared/contract.ts` |
| * A origem importa porque a reacao a uma versao desconhecida nao pode ser a mesma | `supabase/functions/_shared/contract.ts` |
| ser servida e `sucessora` a versao para onde o integrador deve migrar. | `supabase/functions/_shared/contract.ts` |
| SECURITY DEFINER, executavel apenas por postgres/service_role | `supabase/functions/_shared/cron-db-token.ts` |
| `::` representa no minimo um grupo zerado. | `supabase/functions/_shared/ip-range.ts` |
| da validacao de IP. `is_cidr` nao e consultado porque o prefixo diz tudo. | `supabase/functions/_shared/ip-range.ts` |
| * Classifica um MOS. O antigo limite de 3,6 para "mediano" foi dobrado em | `supabase/functions/_shared/mos.ts` |
| e garante que apenas números finitos sejam aceitos. | `supabase/functions/_shared/numeric-schemas_test.ts` |
| * Espera media em segundos, apenas sobre chamadas com espera mensuravel. */ | `supabase/functions/_shared/queue-metrics.ts` |
| * Check rate limit using persistent DB function. | `supabase/functions/_shared/rate-limit.ts` |
| ---------- Prazo de fetch ---------- | `supabase/functions/_shared/resilience.ts` |
| * Prazo padrao de uma chamada externa: 15 s. */ | `supabase/functions/_shared/resilience.ts` |
| * `fetch` com prazo. Sem signal do chamador, uma chamada pendurada aborta em | `supabase/functions/_shared/resilience.ts` |
| `timeoutMs` em vez de esperar o limite da plataforma. O erro e um | `supabase/functions/_shared/resilience.ts` |
| * Condicoes sao AND: todas precisam bater para a regra valer. Vence a de menor | `supabase/functions/_shared/routing-rules.ts` |
| `priority` (100 = padrao). Campo desconhecido derruba a condicao - regra com | `supabase/functions/_shared/routing-rules.ts` |
| erro de digitacao nao pode casar com todo mundo. | `supabase/functions/_shared/routing-rules.ts` |
| * Primeira regra que casa (menor `priority` vence) com as acoes ja aplicadas. */ | `supabase/functions/_shared/routing-rules.ts` |
| Erro de leitura vira lista vazia: cadastro de skill ausente nao pode impedir | `supabase/functions/_shared/routing-rules.ts` |
| - `score-call` dividia pelo maximo de TODOS os criterios do template; | `supabase/functions/_shared/scorecard.ts` |
| * Denominador escolhido: somente os criterios pontuados. Um criterio que o | `supabase/functions/_shared/scorecard.ts` |
| avaliador (humano ou IA) nao pode julgar nao deve contar contra o agente. | `supabase/functions/_shared/scorecard.ts` |
| * Respostas usadas no calculo, com a nota ja limitada ao maximo do criterio. */ | `supabase/functions/_shared/scorecard.ts` |
| (a IA pode devolver nota acima do maximo) e ignorando criterios desconhecidos. | `supabase/functions/_shared/scorecard.ts` |
| Etapa 022: o XOR saiu. Tronco sem segredo no Vault NAO pode ser lido por caminho | `supabase/functions/_shared/sip-secret_test.ts` |
| a regra pura que decide o que casa, para o chamador so persistir o resultado. | `supabase/functions/_shared/tracker-detection.ts` |
| * Minusculas e sem acento: "Prazo" casa com "prazo" e "atraso" com "Atraso". */ | `supabase/functions/_shared/tracker-detection.ts` |
| aparecem na conversa (uma regra "cliente insatisfeito + reembolso" nao pode | `supabase/functions/_shared/tracker-detection.ts` |
| `match_type` desconhecido e ignorado - regra quebrada nunca casa com todos. | `supabase/functions/_shared/tracker-detection.ts` |
| * Lightweight input validation helpers for Edge Functions. | `supabase/functions/_shared/validate-schema.ts` |
| Provides Zod-like schema validation without external dependencies. | `supabase/functions/_shared/validate-schema.ts` |
| Um unico modulo de validacao para as edge functions. Os helpers declarativos | `supabase/functions/_shared/validator.ts` |
| "patch": { "status": "doing", "prazo": "..." } } | `supabase/functions/_shared/promo-tarefas/api.ts` |
| para coluna cheia ou além do limite por pessoa do quadro (A-05), cancelar sem | `supabase/functions/_shared/promo-tarefas/api.ts` |
| `validacao.ts` (`erro`, `codigo`, `mensagem`, `campos`). | `supabase/functions/_shared/promo-tarefas/api.ts` |
| * Recusa do banco que é validação (422), com o campo do `patch` que a causou. */ | `supabase/functions/_shared/promo-tarefas/api.ts` |
| Recusa de regra = validação: formato único, com `ok`, `campo` e `versao` do banco ao lado. | `supabase/functions/_shared/promo-tarefas/api.ts` |
| * A-05: tarefas criadas FORA da coluna pedida pela regra, porque ela estava cheia. */ | `supabase/functions/_shared/promo-tarefas/banco.ts` |
| * 0.23.0: nada neste sistema usa o tipo (regra ativa, robô ou espelho). O evento fica | `supabase/functions/_shared/promo-tarefas/banco.ts` |
| guardado com esse motivo e volta quando a regra existir (`tarefa_inbox_sem_tratador`). | `supabase/functions/_shared/promo-tarefas/banco.ts` |
| * 0.23.0: regra `para_cada` cuja lista não veio no evento (ex.: pedido.formalizado v1, sem itens). */ | `supabase/functions/_shared/promo-tarefas/banco.ts` |
| * Chave de negócio do evento (E015): o que decide se dois publishes são o MESMO | `supabase/functions/_shared/promo-tarefas/chaveNegocio.ts` |
| * Limite: o banco cobra chave NÃO VAZIA e unicidade por tipo; o formato por tipo é | `supabase/functions/_shared/promo-tarefas/chaveNegocio.ts` |
| repagamento depois de um estorno publica evento NOVO em vez de ser engolido. | `supabase/functions/_shared/promo-tarefas/chaveNegocio.ts` |
| (validacao.ts): caminho sem o prefixo `payload.` (`dados.valor_total`). | `supabase/functions/_shared/promo-tarefas/contrato.ts` |
| * Formato da chave de negocio do publish (E015). Ver chaveNegocio.ts. */ | `supabase/functions/_shared/promo-tarefas/contratos.gerado.ts` |
| * `ids` sem a correlação: é o que o contrato do tipo descreve (só ids de negócio). */ | `supabase/functions/_shared/promo-tarefas/envelope.ts` |
| + campos no formato único de validacao.ts; a edge responde 422). | `supabase/functions/_shared/promo-tarefas/eventos.ts` |
| A correlação é metadado do envelope, não id de negócio: fica fora da conferência. | `supabase/functions/_shared/promo-tarefas/eventos.ts` |
| mesma regra no `eventos-inbox` e no `tarefas-inbox`. `envelope.ids` já vem | `supabase/functions/_shared/promo-tarefas/eventos.ts` |
| orçamento, prazo de entrega e prazo de tarefa contam por aqui. Este arquivo | `supabase/functions/_shared/promo-tarefas/horasUteis.ts` |
| * Local de quem recebe o prazo (cliente, filial): filtra estadual e municipal. */ | `supabase/functions/_shared/promo-tarefas/horasUteis.ts` |
| * Prazo = `inicio` + `horas` úteis. Prazo que cai no fim do expediente fica no | `supabase/functions/_shared/promo-tarefas/horasUteis.ts` |
| 2. `tarefas.chave_idempotencia` única (`regra:chave_de_negocio`) → dois eventos do mesmo fato, uma tarefa; | `supabase/functions/_shared/promo-tarefas/inbox.ts` |
| * Validação: envelope fora do contrato (EnvelopeSchema) → 422 no formato único | `supabase/functions/_shared/promo-tarefas/inbox.ts` |
| de validacao.ts. `modoContrato` (padrão `off`, nada muda) confere também o | `supabase/functions/_shared/promo-tarefas/inbox.ts` |
| mesma regra do `eventos-inbox` — `v2` recusa o que falta, `transicao` aceita | `supabase/functions/_shared/promo-tarefas/inbox.ts` |
| * Formato ÚNICO da recusa por validação (HTTP 422) em todas as edges do kit | `supabase/functions/_shared/promo-tarefas/validacao.ts` |
| número/lista/texto abaixo do mínimo | `supabase/functions/_shared/promo-tarefas/validacao.ts` |
| o valor é bem formado, mas a regra do quadro/tarefa não deixa | `supabase/functions/_shared/promo-tarefas/validacao.ts` |
| * Regra de compatibilidade retroativa: enquanto uma versão está descontinuada | `supabase/functions/_shared/promo-tarefas/versionamento.ts` |
| * Escritas de negócio (tabelas), sem contar as RPCs de controle como o rate limit. */ | `supabase/functions/_shared/testing/backend-falso.ts` |
| Limit is 10000 | `supabase/functions/analyze-call/analyze-call_test.ts` |
| Input validation with auditing for 422 errors | `supabase/functions/analyze-call/handler.ts` |
| mudanca de transporte, so mudou a validacao do corpo (schema Zod + formato | `supabase/functions/analyze-contact-profile/handler.ts` |
| // A regra saiu do validador declarativo que estava embutido no handler | `supabase/functions/analyze-contact-profile/schema.ts` |
| mudanca de transporte, so mudou a validacao do corpo (schema Zod + formato | `supabase/functions/analyze-live-utterance/handler.ts` |
| // Cada regra saiu do validador declarativo que estava embutido no handler | `supabase/functions/analyze-live-utterance/schema.ts` |
| mudanca de transporte, so mudou a validacao do corpo (schema Zod + formato | `supabase/functions/analyze-sentiment/handler.ts` |
| // Cada regra saiu do validador declarativo que estava embutido no handler | `supabase/functions/analyze-sentiment/schema.ts` |
| // Cada regra saiu do validador declarativo que estava embutido no handler | `supabase/functions/analyze-talk-ratio/schema.ts` |
| * Um vencimento ilegivel nao vira "expirado": o pedido segue para aprovacao. */ | `supabase/functions/approve-password-reset/regra.ts` |
| "call_session_id required" por um JSON quebrado. | `supabase/functions/auto-scorecard/index.ts` |
| 422 { code: "VALIDATION_ERROR", message: "Validation failed", fields } de | `supabase/functions/auto-scorecard/index.ts` |
| `_shared/contract.ts` no lugar do 400 { error: "call_session_id required" } | `supabase/functions/auto-scorecard/index.ts` |
| required" }` (sem `code`) quando o valor era vazio. | `supabase/functions/auto-scorecard/schema.ts` |
| Chamador que manda `"call_session_id": null` nao pode virar 422 de tipo: o | `supabase/functions/auto-scorecard/schema.ts` |
| `confidence` esta em `required` no tool schema, mas o modelo pode omitir: | `supabase/functions/chatbot-respond/index.ts` |
| mudou a resposta da falha de validacao de corpo, que agora e o 422 do formato | `supabase/functions/check-alerts/handler.ts` |
| Edge function ausente: existiam apenas os testes. Sem ela o discador nao tinha | `supabase/functions/check-calling-hours/index.ts` |
| Edge function ausente: existiam apenas os testes. As regras de negocio | `supabase/functions/check-dnc/index.ts` |
| Create a dummy call session for the alert (since call_session_id is required) | `supabase/functions/check-goals/handler.ts` |
| ').limit(1).maybeSingle(); | `supabase/functions/check-hold-alerts/index.ts` |
| Regra de severidade do alerta de tempo de espera, fora do handler HTTP para | `supabase/functions/check-hold-alerts/severity.ts` |
| Desativada de proposito: conflito de edicao e registro e nao se apaga (regra do dono, 12/2026). | `supabase/functions/cleanup-lock-conflicts/index.ts` |
| Desativada de proposito: gravacao de ligacao nao se apaga (regra do dono, 12/2026). | `supabase/functions/cleanup-recordings/index.ts` |
| entao a anon key publica nao pode ser suficiente para invoca-las. | `supabase/functions/compute-account-health/index.ts` |
| Histórico considerado por contato, igual ao `.limit(500)` que existia por contato. | `supabase/functions/compute-best-time/index.ts` |
| Contrato de corpo da edge. A regra veio do validador declarativo legado que | `supabase/functions/compute-best-time/schema.ts` |
| e impedem que string sem limite nenhum siga para a consulta. | `supabase/functions/compute-best-time/schema.ts` |
| Alerta, tentativa de login e bloqueio de conta sao registro: nao se apagam (regra do dono). | `supabase/functions/database-cleanup/handler.ts` |
| entao a anon key publica nao pode ser suficiente para invoca-las. | `supabase/functions/detect-churn-risk/index.ts` |
| entao a anon key publica nao pode ser suficiente para invoca-las. | `supabase/functions/detect-key-moments/index.ts` |
| // Cada regra saiu do validador declarativo que estava embutido no handler | `supabase/functions/detect-key-moments/schema.ts` |
| (`index.ts`, logo apos a validacao), entao aceitar booleano aqui mudaria o | `supabase/functions/detect-key-moments/schema.ts` |
| 2. Se for trigger, atualizar o banco. Se for busca, apenas retornar. | `supabase/functions/embed-kb-article/index.ts` |
| validacao de corpo com corpo de erro proprio, sem `code` — virou o `.refine` | `supabase/functions/embed-kb-article/schema.ts` |
| fechada nao desfaz o prazo que ja passou. | `supabase/functions/enforce-sla/handler.ts` |
| Sem configuração ativa, `business_hours_only` cai no prazo por tempo | `supabase/functions/enforce-sla/handler.ts` |
| depois do prazo violou o SLA. Resolucao ATE o prazo nao viola. | `supabase/functions/enforce-sla/handler.ts` |
| … +97 linhas — lista completa em `context.json` | |
