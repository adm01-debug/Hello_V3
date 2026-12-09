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

-- Etapa 068: as rotinas da orfa-marcacao existiam so em producao ate a auditoria
-- de trabalho parcial (20261208130000 as recriou). Sem este bloco, apaga-las de
-- novo passa em qualquer gate: nenhum outro teste as exercita.
DO $rotinas$
DECLARE v_args text; v_def text;
BEGIN
  IF to_regprocedure('public.hold_events_orfaos()') IS NULL THEN
    RAISE NOTICE 'PULADO: public.hold_events_orfaos() ausente da fila';
    RETURN;
  END IF;

  ASSERT (SELECT count(*) FROM pg_proc p
           WHERE p.oid = 'public.hold_events_orfaos()'::regprocedure
             AND p.prosecdef
             AND p.proconfig @> ARRAY['search_path=public']) = 1,
    'hold_events_orfaos sem SECURITY DEFINER com search_path fixo';

  v_def := pg_get_function_result('public.hold_events_orfaos()'::regprocedure);
  ASSERT v_def LIKE '%sem_sessao%' AND v_def LIKE '%sem_fim%' AND v_def LIKE '%sem_sessao_e_fim%',
    'hold_events_orfaos nao devolve os tres numeros da etapa 068';

  ASSERT to_regprocedure('public.hold_events_marcar_orfaos(boolean)') IS NOT NULL,
    'hold_events_marcar_orfaos(boolean) ausente da fila';

  -- O padrao tem de continuar sendo contar, nao alterar: sem ele uma chamada
  -- desavisada fecharia todos os hold_events abertos.
  v_args := pg_get_function_arguments('public.hold_events_marcar_orfaos(boolean)'::regprocedure);
  ASSERT v_args LIKE '%DEFAULT true%',
    'hold_events_marcar_orfaos perdeu p_dry_run DEFAULT true';

  RAISE NOTICE 'OK: rotinas da etapa 068 presentes, SECURITY DEFINER e dry-run por padrao';
END
$rotinas$;