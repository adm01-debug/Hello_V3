-- Etapa 134 — contact_interactions existe em producao mas nenhuma migration a cria.
--
-- Descoberto ao aplicar as migrations num Postgres vazio (scripts/ci/apply-migrations.sh):
-- 13 migrations fazem CREATE POLICY / CREATE INDEX / ALTER TABLE em
-- public.contact_interactions, e **nenhuma** faz CREATE TABLE. O banco de producao
-- tem a tabela (0 linhas, RLS ligada, 3 policies, 5 indices) porque ela foi criada
-- fora do ledger — por isso a falha so aparece ao tentar subir um ambiente novo.
-- A aplicacao usa a tabela de verdade (src/hooks/useContacts.ts e a edge
-- analyze-contact-profile), entao nao se trata de estrutura morta.
--
-- Definicao copiada de producao em 2026-12-04 (tipos, defaults, NOT NULL, FKs,
-- CHECK de interaction_type, indices e policies conferidos um a um). A trigger
-- trg_interactions_recalc_deals e recriada junto, porque recalcula a saude dos
-- deals abertos do contato a cada interacao registrada.

create table if not exists public.contact_interactions (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.contacts(id) on delete cascade,
  call_session_id  uuid references public.call_sessions(id) on delete set null,
  interaction_type text not null default 'call',
  direction        text,
  summary          text,
  transcript       text,
  sentiment        text,
  topics           text[],
  duration_seconds integer,
  agent_name       text,
  metadata         jsonb default '{}'::jsonb,
  created_at       timestamptz not null default now(),
  constraint contact_interactions_interaction_type_check
    check (interaction_type = any (array['call','email','meeting','whatsapp','note','task','survey','visit']))
);

comment on table public.contact_interactions is
  'Historico de interacoes por contato (chamada, e-mail, WhatsApp...). Estrutura que existia so em producao; migration criada na etapa 134.';

create index if not exists idx_contact_interactions_contact_id
  on public.contact_interactions (contact_id);
create index if not exists idx_contact_interactions_call_session_id
  on public.contact_interactions (call_session_id);
create index if not exists idx_contact_interactions_created
  on public.contact_interactions (created_at desc);
create index if not exists idx_contact_interactions_type
  on public.contact_interactions (interaction_type);

alter table public.contact_interactions enable row level security;

drop policy if exists "Admins can manage contact_interactions" on public.contact_interactions;
create policy "Admins can manage contact_interactions"
  on public.contact_interactions for all to authenticated
  using (public.is_admin_or_supervisor());

drop policy if exists "Role-based view contact_interactions" on public.contact_interactions;
create policy "Role-based view contact_interactions"
  on public.contact_interactions for select to authenticated
  using (public.is_admin_or_supervisor()
         or (agent_name = public.get_user_agent_name() and public.is_active_agent(agent_name)));

drop policy if exists "Agents can insert own interactions" on public.contact_interactions;
create policy "Agents can insert own interactions"
  on public.contact_interactions for insert to authenticated
  with check (public.is_admin_or_supervisor() or public.is_active_agent(agent_name));

create or replace function public.trg_recalc_deals_on_interaction()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_deal_id uuid;
begin
  for v_deal_id in
    select id from public.deals
     where contact_id = new.contact_id and status = 'open'
  loop
    perform public.recalc_deal_health(v_deal_id);
  end loop;
  return new;
end;
$function$;

drop trigger if exists trg_interactions_recalc_deals on public.contact_interactions;
create trigger trg_interactions_recalc_deals
  after insert on public.contact_interactions
  for each row execute function public.trg_recalc_deals_on_interaction();
