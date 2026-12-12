-- Registra em voip_recommendation_actions a sugestao de reconectar o SIP feita
-- durante a chamada. O hook useVoipAutoRemediation so mostrava o toast e a
-- sugestao morria com a sessao do navegador (item H2-12 da auditoria): nao
-- havia trilha de quem foi avisado, com qual MOS, nem se o agente aceitou.
--
-- `reconnect_sip` entra no CHECK de action_type porque e uma acao pre-aprovada
-- propria da tela de chamada, diferente das acoes do catalogo de recomendacoes
-- (pause_campaign, throttle_concurrent_calls, ...).
--
-- Idempotente: o CHECK e recriado com a lista completa, incluindo as 11 acoes
-- que ja existiam.

ALTER TABLE public.voip_recommendation_actions
  DROP CONSTRAINT IF EXISTS voip_recommendation_actions_action_type_check;

ALTER TABLE public.voip_recommendation_actions
  ADD CONSTRAINT voip_recommendation_actions_action_type_check
  CHECK (action_type = ANY (ARRAY[
    'pause_campaign'::text,
    'throttle_concurrent_calls'::text,
    'add_agents'::text,
    'shift_codec'::text,
    'force_codec_opus_low'::text,
    'preheat_warmup'::text,
    'pause_outbound_campaigns'::text,
    'notify_supervisor_quality_drift'::text,
    'notify_ops_volume_drop'::text,
    'acknowledge'::text,
    'noop'::text,
    'reconnect_sip'::text
  ]));