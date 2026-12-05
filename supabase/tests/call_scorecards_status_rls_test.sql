-- Etapa 108 — scorecard gerado por IA nasce draft e o status tem vocabulario fechado.
BEGIN;

DO $$
DECLARE v_def text;
BEGIN
  SELECT pg_get_constraintdef(oid) INTO v_def
    FROM pg_constraint
   WHERE conrelid = 'public.call_scorecards'::regclass
     AND conname = 'call_scorecards_status_check';

  IF v_def IS NULL THEN
    RAISE NOTICE '1/3 pulado: call_scorecards_status_check ainda nao existe neste banco (migration 20261204310000)';
  ELSE
    ASSERT v_def LIKE '%draft%submitted%approved%',
      'FALHA 1: o CHECK de status nao aceita draft/submitted/approved';
    RAISE NOTICE '1/3 ok: status aceita draft, submitted e approved';
  END IF;

  ASSERT (SELECT count(*)::int FROM public.call_scorecards
           WHERE status NOT IN ('draft','submitted','approved')) = 0,
    'FALHA 2: sobrou scorecard com status fora do vocabulario';
  RAISE NOTICE '2/3 ok: nenhuma linha com status invalido';

  ASSERT (SELECT column_default FROM information_schema.columns
           WHERE table_schema='public' AND table_name='call_scorecards'
             AND column_name='status') = '''draft''::text',
    'FALHA 3: o default de status precisa ser draft';
  RAISE NOTICE '3/3 ok: scorecard nasce draft por default';
END $$;

ROLLBACK;
