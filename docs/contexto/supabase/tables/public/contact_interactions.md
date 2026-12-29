# public.contact_interactions

> Historico de interacoes por contato (chamada, e-mail, WhatsApp...). Estrutura que existia so em producao; migration criada na etapa 134.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 4 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `contact_id` | `uuid` | não |  |  |  |
| 3 | `call_session_id` | `uuid` | sim |  |  |  |
| 4 | `interaction_type` | `text` | não | `'call'::text` |  | call\|chat\|email\|note (vocabulario do comentario da coluna em 20251223013407). Tabela vazia em 2026-12-05: nao houve dado para validar. Etapa 140. |
| 5 | `direction` | `text` | sim |  |  |  |
| 6 | `summary` | `text` | sim |  |  |  |
| 7 | `transcript` | `text` | sim |  |  |  |
| 8 | `sentiment` | `text` | sim |  |  |  |
| 9 | `topics` | `text[]` | sim |  |  |  |
| 10 | `duration_seconds` | `integer` | sim |  |  |  |
| 11 | `agent_name` | `text` | sim |  |  |  |
| 12 | `metadata` | `jsonb` | sim | `'{}'::jsonb` |  |  |
| 13 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 14 | `criada_por` | `uuid` | sim | `auth.uid()` |  | Login que criou a linha pela tela. O banco preenche; o cliente nao escolhe. Nulo = entrou pelo servidor. |
| 15 | `atendente_ref` | `text` | sim |  |  | De quem e: agente:<agents.id>. O banco tira do nome na gravacao; decide quem ve. Nulo = so o administrador. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| contact_interactions_call_session_id_fkey | FOREIGN KEY | `FOREIGN KEY (call_session_id) REFERENCES call_sessions(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| contact_interactions_contact_id_fkey | FOREIGN KEY | `FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| contact_interactions_interaction_type_check | CHECK | `CHECK (interaction_type = ANY (ARRAY['call'::text, 'chat'::text, 'email'::text, 'note'::text]))` |  |  | sim |
| contact_interactions_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| contact_interactions_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX contact_interactions_pkey ON public.contact_interactions USING btree (id)` |
| idx_contact_interactions_call_session_id | btree | call_session_id | não | sim |  | `CREATE INDEX idx_contact_interactions_call_session_id ON public.contact_interactions USING btree (call_session_id)` |
| idx_contact_interactions_contact_id | btree | contact_id | não | sim |  | `CREATE INDEX idx_contact_interactions_contact_id ON public.contact_interactions USING btree (contact_id)` |
| idx_contact_interactions_created | btree | created_at | não | sim |  | `CREATE INDEX idx_contact_interactions_created ON public.contact_interactions USING btree (created_at DESC)` |
| idx_contact_interactions_type | btree | interaction_type | não | sim |  | `CREATE INDEX idx_contact_interactions_type ON public.contact_interactions USING btree (interaction_type)` |


## Policies (RLS)

### `Admins can manage contact_interactions`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin_or_supervisor()` |
| WITH CHECK |  |

### `Agents can insert own interactions`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(is_admin_or_supervisor() OR is_active_agent(agent_name))` |

### `Role-based view contact_interactions`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_admin_or_supervisor() OR ((agent_name = get_user_agent_name()) AND is_active_agent(agent_name)))` |
| WITH CHECK |  |

### `historico_por_equipe`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `(( SELECT gravacao_ve_todas() AS gravacao_ve_todas) OR (call_session_id IN ( SELECT cs.id    FROM call_sessions cs)) OR (atendente_ref IN ( SELECT gravacao_atendentes_visiveis() AS gravacao_atendentes_visiveis)) OR (criada_por IN ( SELECT logins_visiveis() AS logins_visiveis)))` |
| WITH CHECK | `true` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| preenche_criada_por | BEFORE | INSERT OR UPDATE | ROW | enabled | public.preenche_criada_por |
| trg_interactions_recalc_deals | AFTER | INSERT | ROW | enabled | public.trg_recalc_deals_on_interaction |
| zz_preenche_atendente_ref | BEFORE | INSERT OR UPDATE | ROW | enabled | public.preenche_atendente_ref |


## Grants

| role | privilégios |
|---|---|
| anon | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| authenticated | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
