# Realtime

## Publications

| publication | all tables | insert | update | delete | truncate |
|---|---|---|---|---|---|
| supabase_realtime | não | sim | sim | sim | sim |
| supabase_realtime_messages_publication | não | sim | não | não | não |

## Tabelas publicadas (Postgres Changes)

| publication | tabela | replica identity |
|---|---|---|
| supabase_realtime | public.agent_badges | default |
| supabase_realtime | public.agents | default |
| supabase_realtime | public.audit_logs | default |
| supabase_realtime | public.barge_in_sessions | default |
| supabase_realtime | public.blocked_access_logs | default |
| supabase_realtime | public.cadence_enrollments | default |
| supabase_realtime | public.cadence_steps | default |
| supabase_realtime | public.cadences | default |
| supabase_realtime | public.call_alerts | default |
| supabase_realtime | public.call_sessions | default |
| supabase_realtime | public.coaching_recommendations | default |
| supabase_realtime | public.contact_alerts | default |
| supabase_realtime | public.conversation_messages | default |
| supabase_realtime | public.conversations | default |
| supabase_realtime | public.crm_field_suggestions | default |
| supabase_realtime | public.crm_sync_queue | default |
| supabase_realtime | public.deals | default |
| supabase_realtime | public.dialer_campaigns | default |
| supabase_realtime | public.dialer_queue | default |
| supabase_realtime | public.goal_violations | default |
| supabase_realtime | public.hold_alert_settings | default |
| supabase_realtime | public.hold_events | default |
| supabase_realtime | public.live_assist_signals | default |
| supabase_realtime | public.live_sentiment_snapshots | default |
| supabase_realtime | public.notifications | default |
| supabase_realtime | public.parked_calls | default |
| supabase_realtime | public.rate_limit_alerts | default |
| supabase_realtime | public.scheduled_callbacks | default |
| supabase_realtime | public.security_alerts | default |
| supabase_realtime | public.user_profiles | default |
| supabase_realtime | public.voip_trunk_usage_metrics | default |
| supabase_realtime | public.voip_trunks | default |
| supabase_realtime | public.whisper_messages | default |
| supabase_realtime_messages_publication | realtime.messages |  |

## Broadcast / Presence (policies em realtime.messages)

_nenhum_
