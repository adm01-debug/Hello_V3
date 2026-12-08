-- Etapa 164 ? a triagem da analise de IA deixa de viver so na tela.
--
-- Medido em 2026-12-08: `src/components/ai/AICallAnalysis.tsx` chamava
-- `marcarResolvido` (linha 132) e a funcao so fazia `setTriage('resolved')`; o
-- caminho irmao, `agendarFollowUp` (linha 152), ja persistia em
-- `scheduled_callbacks` via `createCallback` (`useScheduledCallbacks.ts:92`).
-- Resultado: o analista marcava a chamada como resolvida, trocava de tela e a
-- marcacao sumia, enquanto o retorno agendado sobrevivia. Nada no banco guardava
-- a triagem, e a analise e feita sobre transcricao colada (sem
-- `call_session_id`), logo `call_analyses`/`call_summaries` nao servem de ancora.
--
-- A tabela guarda uma linha por (transcricao, analista). A chave e o hash
-- SHA-256 da transcricao: reanalisar o mesmo texto devolve a triagem anterior, e
-- textos diferentes nao colidem.

CREATE TABLE IF NOT EXISTS public.ai_call_triage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transcript_hash text NOT NULL,
  triage text NOT NULL,
  sentiment text,
  key_topics text[] NOT NULL DEFAULT '{}',
  transcript_excerpt text,
  follow_up_callback_id uuid REFERENCES public.scheduled_callbacks(id) ON DELETE SET NULL,
  created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ai_call_triage_triage_check CHECK (triage IN ('resolved', 'follow_up')),
  CONSTRAINT ai_call_triage_transcript_hash_check CHECK (transcript_hash ~ '^[0-9a-f]{64}$')
);

COMMENT ON TABLE public.ai_call_triage IS
  'Etapa 164: triagem feita pelo analista sobre a analise de IA de uma transcricao (resolvida ou com retorno agendado). Uma linha por transcricao e analista.';
COMMENT ON COLUMN public.ai_call_triage.transcript_hash IS
  'SHA-256 (hex) da transcricao analisada. Ancora da triagem: AICallAnalysis nao tem call_session_id.';
COMMENT ON COLUMN public.ai_call_triage.follow_up_callback_id IS
  'Retorno criado em scheduled_callbacks quando a triagem foi follow_up.';

CREATE UNIQUE INDEX IF NOT EXISTS ai_call_triage_hash_analista_uidx
  ON public.ai_call_triage (transcript_hash, created_by);

ALTER TABLE public.ai_call_triage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Analista grava a propria triagem" ON public.ai_call_triage;
CREATE POLICY "Analista grava a propria triagem"
  ON public.ai_call_triage FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid());

DROP POLICY IF EXISTS "Analista le a propria triagem e gestao le todas" ON public.ai_call_triage;
CREATE POLICY "Analista le a propria triagem e gestao le todas"
  ON public.ai_call_triage FOR SELECT TO authenticated
  USING (created_by = auth.uid() OR is_admin_or_supervisor());

DROP POLICY IF EXISTS "Analista atualiza a propria triagem" ON public.ai_call_triage;
CREATE POLICY "Analista atualiza a propria triagem"
  ON public.ai_call_triage FOR UPDATE TO authenticated
  USING (created_by = auth.uid())
  WITH CHECK (created_by = auth.uid());

REVOKE ALL ON public.ai_call_triage FROM anon;
GRANT SELECT, INSERT, UPDATE ON public.ai_call_triage TO authenticated;
