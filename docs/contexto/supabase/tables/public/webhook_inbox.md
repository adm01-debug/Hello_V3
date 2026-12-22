# public.webhook_inbox

> Entrada dos webhooks externos (etapa 226). Chave de idempotencia (provider, event_id): o mesmo evento reenviado nao cria linha nova. Payload de cliente — apenas service_role acessa.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 0 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `provider` | `text` | não |  |  |  |
| 3 | `event_id` | `text` | não |  |  | Id do evento no provedor de origem. Junto com provider forma a chave de idempotencia. |
| 4 | `event_type` | `text` | não |  |  |  |
| 5 | `payload` | `jsonb` | não |  |  |  |
| 6 | `status` | `text` | não | `'received'::text` |  |  |
| 7 | `attempts` | `integer` | não | `0` |  |  |
| 8 | `last_error` | `text` | sim |  |  |  |
| 9 | `received_at` | `timestamp with time zone` | não | `now()` |  |  |
| 10 | `processed_at` | `timestamp with time zone` | sim |  |  |  |
| 11 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 12 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| webhook_inbox_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| webhook_inbox_provider_event_unique | UNIQUE | `UNIQUE (provider, event_id)` |  |  | sim |
| webhook_inbox_status_check | CHECK | `CHECK (status = ANY (ARRAY['received'::text, 'queued'::text, 'processed'::text, 'failed'::text, 'ignored'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_webhook_inbox_received_at | btree | received_at | não | sim |  | `CREATE INDEX idx_webhook_inbox_received_at ON public.webhook_inbox USING btree (received_at)` |
| idx_webhook_inbox_status_received | btree | status, received_at | não | sim | `(status = ANY (ARRAY['received'::text, 'failed'::text]))` | `CREATE INDEX idx_webhook_inbox_status_received ON public.webhook_inbox USING btree (status, received_at) WHERE (status = ANY (ARRAY['received'::text, 'failed'::text]))` |
| webhook_inbox_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX webhook_inbox_pkey ON public.webhook_inbox USING btree (id)` |
| webhook_inbox_provider_event_unique | btree | provider, event_id | sim | sim |  | `CREATE UNIQUE INDEX webhook_inbox_provider_event_unique ON public.webhook_inbox USING btree (provider, event_id)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| webhook_inbox_touch | BEFORE | UPDATE | ROW | enabled | public.webhook_inbox_touch |


## Grants

| role | privilégios |
|---|---|
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
