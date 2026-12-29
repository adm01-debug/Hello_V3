# Vault (somente nomes — valores nunca são exportados)

| nome | descrição | criado em |
|---|---|---|
| auto_scorecard_token | Bearer usado pelo trigger_auto_scorecard ao chamar a edge auto-scorecard | 2026-11-26 00:15:15.447994+00:00 |
| cleanup_lock_conflicts_cron_token | Token do cron semanal de purga de optimistic_lock_conflicts (>90 dias) | 2026-11-22 02:39:26.437636+00:00 |
| cleanup_recordings_cron_token | Token do cron diario de retencao de gravacoes (180 dias) | 2026-11-22 15:59:17.618880+00:00 |
| coaching_cron_token | Token do cron de coaching (D4) | 2026-11-22 00:52:23.452551+00:00 |
| colaboradores_dp_cron_token | Token do cron horario da edge sync-colaboradores-dp | 2026-12-08 22:15:56.393925+00:00 |
| crm_sync_cron_token | Token do job de 5 min que processa public.crm_sync_queue pela edge sync-crm-queue | 2026-11-26 21:46:00.832533+00:00 |
| data_lake_cron_token | Token do cron diario do data-lake-flush (03:00 UTC) | 2026-11-22 16:58:44.649607+00:00 |
| dialer_cron_token | Token do cron do discador preditivo | 2026-11-22 00:52:23.452551+00:00 |
| dp_hellov3_dsn | DSN leitura do DP (role dp_reader) | 2026-12-08 22:15:56.393925+00:00 |
| edge_functions_base_url | Base das edge functions, usada por public.edge_function_url(slug) | 2026-11-26 00:15:15.447994+00:00 |
| enforce_sla_cron_token | Token do job de 10 min que dispara a edge enforce-sla | 2026-12-06 20:13:34.769793+00:00 |
| optimistic_lock_dblink_dsn | Role de privilegio minimo usado pelo trigger enforce_optimistic_lock via dblink | 2026-11-22 02:36:16.535732+00:00 |
| promo_eventos_cron_secret | x-cron-secret do job de 1 min que dispara a edge eventos-despachante | 2026-12-20 12:07:07.228918+00:00 |
| promo_eventos_hmac_champions | HMAC Hello->Champions (barramento promo-tarefas) | 2026-12-20 14:53:17.042161+00:00 |
| queue_metrics_cron_token | Token do cron queue-metrics-check (etapa 150) | 2026-12-04 19:12:41.140408+00:00 |
| sip_trunk_1efcfe51-bf9b-49b7-95a7-d36e63f3b084 | Senha do tronco SIP (cadastrado 2026-12-11) | 2026-12-11 11:08:44.808659+00:00 |
| sip_trunk_a141b4f8-3f38-4698-90c7-8e0d898ca10f | Tronco Principal Teste - senha SIP (etapa 018/019) | 2026-12-04 12:19:12.596799+00:00 |
| transcricao_cron_token | Token da tarefa que transcreve as ligacoes novas pela transcribe-recording | 2026-12-28 20:37:04.943278+00:00 |
| trunk_health_cron_token | Token do job de 5 min que dispara a edge voip-trunks-healthcheck | 2026-12-06 20:13:35.822389+00:00 |
