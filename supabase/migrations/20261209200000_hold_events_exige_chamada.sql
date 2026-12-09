-- Etapa 068 (fechamento): o CHECK que impede `hold_event` sem chamada.
--
-- O defeito A-003 (evento de espera gravado sem chamada) foi corrigido no codigo
-- na etapa 066, mas o banco nunca ganhou a guarda pelo caminho do repositorio.
-- Medido em producao em 2026-12-09:
--   hold_events_exige_chamada   CHECK ((call_session_id IS NOT NULL))  validada
--   hold_events_sem_dono_check  CHECK ((call_session_id IS NOT NULL))  NOT VALID
-- e `git grep hold_events_exige_chamada origin/main` nao achava nenhuma migration
-- que a criasse: ela entrou por fora. Num banco criado do zero (CI "Banco
-- descartavel", clone, staging) so a `NOT VALID` nasce -- o defeito voltaria a
-- ser aceito em todo ambiente que nao seja producao.
--
-- Idempotente. NAO apaga evidencia: se houver orfao, aborta com a contagem e o
-- operador decide (public.hold_events_orfaos() conta, hold_events_marcar_orfaos()
-- marca). Medido antes de escrever isto: 0 linhas em public.hold_events.

DO $$
DECLARE
  v_orfaos bigint;
BEGIN
  IF to_regclass('public.hold_events') IS NULL THEN
    RAISE NOTICE 'Etapa 068: public.hold_events nao existe neste banco -- nada a fazer';
    RETURN;
  END IF;

  SELECT count(*) INTO v_orfaos FROM public.hold_events WHERE call_session_id IS NULL;
  IF v_orfaos > 0 THEN
    RAISE EXCEPTION
      'Etapa 068: % hold_event(s) sem call_session_id. Rode public.hold_events_orfaos() e decida entre marcar (hold_events_marcar_orfaos) ou apagar antes de aplicar.',
      v_orfaos;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.hold_events'::regclass
       AND conname = 'hold_events_exige_chamada'
  ) THEN
    ALTER TABLE public.hold_events
      ADD CONSTRAINT hold_events_exige_chamada CHECK (call_session_id IS NOT NULL);
    RAISE NOTICE 'Etapa 068: hold_events_exige_chamada criada (validada)';
  END IF;

  -- A `hold_events_sem_dono_check` (NOT VALID, 20261205010000) tem exatamente o
  -- mesmo predicado. Com a validada no lugar ela so duplica a checagem a cada
  -- escrita -- sem ganho de garantia.
  IF EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.hold_events'::regclass
       AND conname = 'hold_events_sem_dono_check'
       AND NOT convalidated
  ) THEN
    ALTER TABLE public.hold_events DROP CONSTRAINT hold_events_sem_dono_check;
    RAISE NOTICE 'Etapa 068: hold_events_sem_dono_check (NOT VALID, duplicata) removida';
  END IF;
END $$;

COMMENT ON CONSTRAINT hold_events_exige_chamada ON public.hold_events IS
  'Etapa 068: evento de espera sempre pertence a uma chamada. Defeito A-003 (hold_event sem call_session_id) recusado pelo banco, nao so pelo codigo.';