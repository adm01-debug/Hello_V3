# public.call_control_audit_logs

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 6 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `call_session_id` | `text` | sim |  |  |  |
| 3 | `event_type` | `text` | não |  |  | table_modification = trigger audit_table_change (20260515173641); call_start/... = acoes de controle de chamada (20260509184955); listen_start/listen_stop = useSupervisorPanel:257/276; create/update/delete = voip-trunks-manage. Medido em producao: 95 linhas, table_modification e call_start. Etapa 140. |
| 4 | `source` | `text` | não |  |  |  |
| 5 | `details` | `jsonb` | sim |  |  |  |
| 6 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| call_control_audit_logs_event_type_check | CHECK | `CHECK (event_type = ANY (ARRAY['table_modification'::text, 'call_start'::text, 'call_end'::text, 'listen_start'::text, 'listen_stop'::text, 'hold'::text, 'unhold'::text, 'mute'::text, 'unmute'::text, 'transfer'::text, 'create'::text, 'update'::text, 'delete'::text]))` |  |  | sim |
| call_control_audit_logs_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| call_control_audit_logs_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX call_control_audit_logs_pkey ON public.call_control_audit_logs USING btree (id)` |
| idx_audit_logs_created | btree | created_at | não | sim |  | `CREATE INDEX idx_audit_logs_created ON public.call_control_audit_logs USING btree (created_at DESC)` |
| idx_audit_logs_session | btree | call_session_id | não | sim |  | `CREATE INDEX idx_audit_logs_session ON public.call_control_audit_logs USING btree (call_session_id)` |
| idx_call_control_audit_logs_created_brin | brin | created_at | não | sim |  | `CREATE INDEX idx_call_control_audit_logs_created_brin ON public.call_control_audit_logs USING brin (created_at) WITH (pages_per_range='32')` |


## Policies (RLS)

### `Admins can view call control audit`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `( SELECT is_admin_or_supervisor() AS is_admin_or_supervisor)` |
| WITH CHECK |  |

### `Admins have full access to call_control_audit_logs`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin()` |
| WITH CHECK |  |

### `Agents can view own audit logs`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_admin_or_supervisor() OR (source = (( SELECT auth.jwt() AS jwt) ->> 'email'::text)))` |
| WITH CHECK |  |

### `Agents log own call control events`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(is_admin_or_supervisor() OR (source = (( SELECT auth.jwt() AS jwt) ->> 'email'::text)) OR (source = (( SELECT auth.uid() AS uid))::text))` |

### `historico_por_equipe`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `(( SELECT gravacao_ve_todas() AS gravacao_ve_todas) OR (call_session_id IN ( SELECT (cs.id)::text AS id    FROM call_sessions cs)) OR ((event_type = 'table_modification'::text) AND (call_session_id IS NULL)))` |
| WITH CHECK | `true` |

### `trilha_de_registro_so_admin`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `((event_type <> 'table_modification'::text) OR (COALESCE((details ->> 'table'::text), ''::text) <> ALL (ARRAY['audit_logs'::text, 'security_alerts'::text, 'call_control_audit_logs'::text])) OR ( SELECT is_admin() AS is_admin))` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| registro_guarda_anterior | AFTER | UPDATE | ROW | always | public.audit_table_change |
| registro_nao_apaga | BEFORE | DELETE | ROW | always | public.registro_recusa_apagar |
| registro_nao_trunca | BEFORE | TRUNCATE | STATEMENT | always | public.registro_recusa_apagar |


## Grants

| role | privilégios |
|---|---|
| anon | INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
| authenticated | INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
| service_role | INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
