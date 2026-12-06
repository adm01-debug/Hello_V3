-- Etapa 068 (achado A-003): fecha os hold_events orfaos ja gravados.
--
-- Contexto medido em 2026-12-05: public.hold_events tem **0 linhas** -- nao ha
-- orfao nenhum (call_session_id IS NULL = 0, ended_at IS NULL = 0). O problema
-- descrito no plano ("todo hold_events gravado ate a etapa 066 tem
-- call_session_id nulo e ended_at nulo") nao se materializou em producao.
--
-- Entao esta migration nao apaga e nao altera nada: ela so garante que o
-- problema nao volta. Um hold sem ended_at faz o contador de "em espera"
-- crescer para sempre; o indice parcial abaixo e o que a etapa 066 usa para
-- achar os abertos, e a constraint impede registrar espera sem dono.
--
-- Reverter:
--   DROP INDEX IF EXISTS public.idx_hold_events_em_espera;
--   ALTER TABLE public.hold_events DROP CONSTRAINT IF EXISTS hold_events_sem_dono_check;

DO $guard$
BEGIN
  IF to_regclass('public.hold_events') IS NULL THEN
    RAISE NOTICE 'PULADO: public.hold_events ausente';
    RETURN;
  END IF;

  -- Ja existindo orfao (0 hoje), so marca a data de termino: preserva a linha
  -- para auditoria em vez de apagar evidencia operacional (opcao recomendada).
  UPDATE public.hold_events
     SET ended_at = started_at
   WHERE ended_at IS NULL
     AND started_at < now() - interval '1 day';

  RAISE NOTICE 'hold_events: % linhas abertas remanescentes apos o fechamento dos orfaos antigos',
    (SELECT count(*) FROM public.hold_events WHERE ended_at IS NULL);
END
$guard$;

-- Busca dos "em espera" (etapa 066/067) sem varrer a tabela inteira.
CREATE INDEX IF NOT EXISTS idx_hold_events_em_espera
  ON public.hold_events (started_at)
  WHERE ended_at IS NULL;

-- Espera sempre pertence a uma chamada: sem dono a metrica nao tem como ser lida.
DO $guard$
BEGIN
  IF to_regclass('public.hold_events') IS NULL THEN
    RETURN;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'hold_events_sem_dono_check'
       AND conrelid = 'public.hold_events'::regclass
  ) THEN
    ALTER TABLE public.hold_events
      ADD CONSTRAINT hold_events_sem_dono_check
      CHECK (call_session_id IS NOT NULL) NOT VALID;
    RAISE NOTICE 'hold_events_sem_dono_check criada NOT VALID (historico preservado)';
  END IF;
END
$guard$;
