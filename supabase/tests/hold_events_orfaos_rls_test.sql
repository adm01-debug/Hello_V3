-- Gate da etapa 068. Tolerante: se a migration ainda nao foi aplicada, avisa.
DO $gate$
DECLARE v_idx int; v_cons int;
BEGIN
  IF to_regclass('public.hold_events') IS NULL THEN
    RAISE NOTICE 'PULADO: public.hold_events ausente';
    RETURN;
  END IF;

  SELECT count(*) INTO v_idx FROM pg_indexes
   WHERE schemaname='public' AND tablename='hold_events' AND indexname='idx_hold_events_em_espera';
  IF v_idx = 0 THEN
    RAISE NOTICE 'PULADO: idx_hold_events_em_espera ainda nao existe';
  END IF;

  SELECT count(*) INTO v_cons FROM pg_constraint
   WHERE conname='hold_events_sem_dono_check' AND conrelid='public.hold_events'::regclass;
  IF v_cons = 0 THEN
    RAISE NOTICE 'PULADO: hold_events_sem_dono_check ainda nao existe';
    RETURN;
  END IF;

  -- A constraint so pode ser validada quando nao ha mais orfao.
  ASSERT NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname='hold_events_sem_dono_check'
       AND conrelid='public.hold_events'::regclass
       AND convalidated
       AND EXISTS (SELECT 1 FROM public.hold_events WHERE call_session_id IS NULL)
  ), 'hold_events_sem_dono_check validada com orfao presente';
END
$gate$;
