-- Etapa 316 - a tabela dos requisitos de habilidade por fila nunca chegou ao banco.
--
-- Contexto (2026-12-12): src/hooks/useQueueSkillRequirements.ts le e grava em
-- public.queue_skill_requirements, e a tela CallQueues.tsx mostra a contagem de
-- requisitos por fila (QueueCard) e abre o QueueSkillDialog para editar. A tabela,
-- porem, nao existe em producao (to_regclass('public.queue_skill_requirements') = null)
-- e nenhuma migration do repo a criava: salvar um requisito devolvia
-- "Nao foi possivel salvar o requisito" e a distribuicao por `strategy = 'skillbased'`
-- ficava sem nenhuma configuracao possivel.
--
-- O contrato desta migration e o bloco queue_skill_requirements de
-- src/integrations/supabase/types.ts (id, created_at, queue_name, skill_id,
-- min_proficiency, weight, FK skill_id -> skills.id). As colunas saem exatamente
-- nesse formato para o types.ts continuar verdadeiro.

create table if not exists public.queue_skill_requirements (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  queue_name text not null check (length(btrim(queue_name)) between 1 and 120),
  skill_id uuid not null references public.skills(id) on delete cascade,
  -- Limites espelhados em MIN_PROFICIENCY_RANGE / WEIGHT_RANGE do hook.
  min_proficiency smallint not null default 3 check (min_proficiency between 1 and 5),
  weight numeric(4,2) not null default 1 check (weight between 0.1 and 10),
  -- Chave do upsert do hook: onConflict: 'queue_name,skill_id'.
  constraint queue_skill_requirements_queue_skill_uniq unique (queue_name, skill_id)
);

comment on table public.queue_skill_requirements is
  'Requisitos de habilidade que uma fila exige para distribuir por strategy = skillbased. A fila e identificada pelo name (call_queues.name).';

create index if not exists queue_skill_requirements_queue_name_idx
  on public.queue_skill_requirements (queue_name);

create index if not exists queue_skill_requirements_skill_id_idx
  on public.queue_skill_requirements (skill_id);

alter table public.queue_skill_requirements enable row level security;

-- Leitura: qualquer usuario autenticado (agente precisa saber a exigencia da fila).
drop policy if exists "Authenticated read queue skill requirements" on public.queue_skill_requirements;
create policy "Authenticated read queue skill requirements"
  on public.queue_skill_requirements for select
  to authenticated
  using (true);

-- Escrita: so admin/supervisor, o mesmo criterio de canManage do QueueSkillDialog.
drop policy if exists "Admin and supervisor manage queue skill requirements" on public.queue_skill_requirements;
create policy "Admin and supervisor manage queue skill requirements"
  on public.queue_skill_requirements for all
  to authenticated
  using (public.is_admin_or_supervisor())
  with check (public.is_admin_or_supervisor());

grant select on public.queue_skill_requirements to authenticated;
grant insert, update, delete on public.queue_skill_requirements to authenticated;
grant all on public.queue_skill_requirements to service_role;
revoke all on public.queue_skill_requirements from anon;
