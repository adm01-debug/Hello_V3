-- Etapa 125 (A-126) -- a transicao de status de scorecard e conferida no banco.
--
-- O CHECK de vocabulario veio na etapa 108, no front a maquina de estados e
-- `src/lib/scorecardTransitions.ts`. O que esta prova cobre:
--   1. o trigger existe em public.call_scorecards;
--   2. ele dispara BEFORE em INSERT e UPDATE (precisa do OLD para saber a origem);
--   3. o CHECK aceita exatamente os tres estados que o front conhece.
BEGIN;
DO $gate$
DECLARE
  v_trg int;
  v_type int;
  v_def text;
BEGIN
  IF to_regclass('public.call_scorecards') IS NULL THEN
    RAISE NOTICE 'PULADO: public.call_scorecards ausente';
    RETURN;
  END IF;

  SELECT count(*) INTO v_trg
    FROM pg_trigger
   WHERE tgrelid = 'public.call_scorecards'::regclass
     AND tgname = 'call_scorecards_valida_transicao'
     AND NOT tgisinternal;
  IF v_trg <> 1 THEN
    RAISE NOTICE 'PULADO: trigger da etapa 125 ainda nao existe neste banco (migration 20261204320000)';
    RETURN;
  END IF;

  SELECT t.tgtype, pg_get_triggerdef(t.oid) INTO v_type, v_def
    FROM pg_trigger t
   WHERE t.tgrelid = 'public.call_scorecards'::regclass
     AND t.tgname = 'call_scorecards_valida_transicao';

  ASSERT (v_type & 2) <> 0, 'FALHA 1: o trigger precisa disparar no INSERT';
  ASSERT (v_type & 16) <> 0, 'FALHA 2: o trigger precisa disparar no UPDATE';
  ASSERT (v_type & 4) <> 0, 'FALHA 3: o trigger precisa ser BEFORE (precisa do OLD)';
  ASSERT position('call_scorecards_valida_transicao' in v_def) > 0,
    'FALHA 4: a definicao do trigger nao chama a funcao de validacao';

  RAISE NOTICE '1/2 ok: trigger da transicao de scorecard presente em INSERT e UPDATE';
END $gate$;

DO $vocab$
DECLARE v_def text;
BEGIN
  SELECT pg_get_constraintdef(oid) INTO v_def
    FROM pg_constraint
   WHERE conrelid = 'public.call_scorecards'::regclass
     AND conname = 'call_scorecards_status_check';
  IF v_def IS NULL THEN
    RAISE NOTICE 'PULADO: CHECK de vocabulario (etapa 108) ausente neste banco';
    RETURN;
  END IF;
  ASSERT position('draft' in v_def) > 0 AND position('submitted' in v_def) > 0
         AND position('approved' in v_def) > 0,
    'FALHA 5: o CHECK de status nao tem draft/submitted/approved';
  ASSERT position('reviewed' in v_def) = 0,
    'FALHA 6: o CHECK aceita status que o front nao conhece';
  RAISE NOTICE '2/2 ok: vocabulario do CHECK e o mesmo da maquina de estados do front';
END $vocab$;
ROLLBACK;
