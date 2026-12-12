-- Etapa 316 - restaurar a tabela dos requisitos de habilidade por fila.
--
-- Contexto (2026-12-12): src/hooks/useQueueSkillRequirements.ts le e grava em
-- public.queue_skill_requirements, e a tela CallQueues.tsx mostra a contagem de
-- requisitos por fila (QueueCard) e abre o QueueSkillDialog para editar. A tabela
-- nao existe em producao (to_regclass('public.queue_skill_requirements') = null):
-- salvar requisito devolve "Nao foi possivel salvar o requisito" e a fila com
-- strategy = 'skillbased' fica sem nenhuma configuracao possivel.
--
-- A tabela nasceu em 20260417000338_f03874c1 (linhas 118-131) e foi derrubada na
-- etapa 149 (20261211140000_drop_tabelas_sem_consumidor_etapa149.sql) porque a
-- medicao de 2026-12-05 nao achou consumidor em src/ -- mas useQueueSkillRequirements.ts,
-- QueueSkillDialog e QueueCard ja existiam e continuaram chamando a tabela. Esta
-- migration devolve a MESMA definicao (colunas, tipos, unique, FK, indices e os
-- nomes das policies que 20260417124027_d4a7b08a reinstalou), para o schema nao
-- divergir do que foi desenhado, e acrescenta o que faltava: grants explicitos e
-- anon revogado.

-- Definicao identica a 20260417000338_f03874c1 (linhas 118-126).
CREATE TABLE IF NOT EXISTS public.queue_skill_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  queue_name TEXT NOT NULL,
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  min_proficiency INTEGER NOT NULL DEFAULT 3 CHECK (min_proficiency BETWEEN 1 AND 5),
  weight NUMERIC NOT NULL DEFAULT 1.0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (queue_name, skill_id)
);

COMMENT ON TABLE public.queue_skill_requirements IS
  'Requisitos de habilidade que uma fila exige para distribuir por strategy = skillbased. A fila e identificada pelo name (call_queues.name). A chave do upsert do hook e (queue_name, skill_id).';

-- Indice de 20260711192442_41aba975, com o mesmo nome.
CREATE INDEX IF NOT EXISTS idx_queue_skill_requirements_skill_id
  ON public.queue_skill_requirements(skill_id);
CREATE INDEX IF NOT EXISTS idx_queue_skill_requirements_queue_name
  ON public.queue_skill_requirements(queue_name);

ALTER TABLE public.queue_skill_requirements ENABLE ROW LEVEL SECURITY;

-- Policy de leitura na versao de 20260417124027_d4a7b08a (auth.uid() IS NOT NULL).
DROP POLICY IF EXISTS "Authenticated view queue requirements" ON public.queue_skill_requirements;
CREATE POLICY "Authenticated view queue requirements"
  ON public.queue_skill_requirements FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Escrita: admin/supervisor -- o mesmo criterio do canManage do QueueSkillDialog.
DROP POLICY IF EXISTS "Admin/supervisor manage queue requirements" ON public.queue_skill_requirements;
CREATE POLICY "Admin/supervisor manage queue requirements"
  ON public.queue_skill_requirements FOR ALL TO authenticated
  USING (public.is_admin_or_supervisor())
  WITH CHECK (public.is_admin_or_supervisor());

-- Grants explicitos: a tabela foi recriada depois de a etapa 149 a derrubar, entao
-- nao herda privilegio nenhum do desenho antigo.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.queue_skill_requirements TO authenticated;
GRANT ALL ON public.queue_skill_requirements TO service_role;
REVOKE ALL ON public.queue_skill_requirements FROM anon;
