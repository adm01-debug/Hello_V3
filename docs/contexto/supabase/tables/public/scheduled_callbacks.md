# public.scheduled_callbacks

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 5 |
| realtime (publication) | sim |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `contact_id` | `uuid` | sim |  |  |  |
| 3 | `caller_name` | `text` | não |  |  |  |
| 4 | `caller_phone` | `text` | não |  |  |  |
| 5 | `scheduled_at` | `timestamp with time zone` | não |  |  |  |
| 6 | `notes` | `text` | sim |  |  |  |
| 7 | `status` | `text` | não | `'pending'::text` |  |  |
| 8 | `priority` | `text` | não | `'normal'::text` |  |  |
| 9 | `assigned_agent` | `text` | sim |  |  |  |
| 10 | `created_by` | `text` | sim |  |  |  |
| 11 | `completed_at` | `timestamp with time zone` | sim |  |  |  |
| 12 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 13 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 14 | `criada_por` | `uuid` | sim | `auth.uid()` |  | Login que criou a linha pela tela. O banco preenche; o cliente nao escolhe. Nulo = entrou pelo servidor. |
| 15 | `atendente_ref` | `text` | sim |  |  | De quem e: agente:<agents.id>. O banco tira do nome na gravacao; decide quem ve. Nulo = so o administrador. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| scheduled_callbacks_contact_id_fkey | FOREIGN KEY | `FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| scheduled_callbacks_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.ai_call_triage | ai_call_triage_follow_up_callback_id_fkey | follow_up_callback_id | SET NULL |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_scheduled_callbacks_contact_id | btree | contact_id | não | sim |  | `CREATE INDEX idx_scheduled_callbacks_contact_id ON public.scheduled_callbacks USING btree (contact_id)` |
| idx_scheduled_callbacks_pending | btree | assigned_agent, scheduled_at | não | sim | `(status = 'pending'::text)` | `CREATE INDEX idx_scheduled_callbacks_pending ON public.scheduled_callbacks USING btree (assigned_agent, scheduled_at) WHERE (status = 'pending'::text)` |
| idx_scheduled_callbacks_scheduled_at | btree | scheduled_at | não | sim |  | `CREATE INDEX idx_scheduled_callbacks_scheduled_at ON public.scheduled_callbacks USING btree (scheduled_at)` |
| idx_scheduled_callbacks_status | btree | status | não | sim |  | `CREATE INDEX idx_scheduled_callbacks_status ON public.scheduled_callbacks USING btree (status)` |
| scheduled_callbacks_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX scheduled_callbacks_pkey ON public.scheduled_callbacks USING btree (id)` |


## Policies (RLS)

### `Admins can delete scheduled_callbacks`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin_or_supervisor()` |
| WITH CHECK |  |

### `Role-based update scheduled_callbacks`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_admin_or_supervisor() OR (assigned_agent = get_user_agent_name()) OR (created_by = get_user_agent_name()))` |
| WITH CHECK |  |

### `Role-based view scheduled_callbacks`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_admin_or_supervisor() OR (assigned_agent = get_user_agent_name()))` |
| WITH CHECK |  |

### `Supervisors can insert scheduled_callbacks`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `is_admin_or_supervisor()` |

### `historico_por_equipe`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `(( SELECT gravacao_ve_todas() AS gravacao_ve_todas) OR (atendente_ref IN ( SELECT gravacao_atendentes_visiveis() AS gravacao_atendentes_visiveis)) OR (criada_por IN ( SELECT logins_visiveis() AS logins_visiveis)))` |
| WITH CHECK | `true` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| preenche_criada_por | BEFORE | INSERT OR UPDATE | ROW | enabled | public.preenche_criada_por |
| update_scheduled_callbacks_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |
| zz_preenche_atendente_ref | BEFORE | INSERT OR UPDATE | ROW | enabled | public.preenche_atendente_ref |


## Grants

| role | privilégios |
|---|---|
| anon | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| authenticated | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
