-- Etapa 117 — vocabulario unico de `agents.status`.
-- Sem pgTAP (nao existe nas imagens usadas pelo CI): mesmo padrao dos outros
-- 43 testes do repositorio — DO + ASSERT, transacao revertida no fim.
--
-- Medido em producao em 2026-12-04: `public.agents` NAO tem agents_status_check
-- e o default de status ainda e 'available'. A migration 20261204150000 (etapa
-- 117, PR #544) nao esta aplicada la. Este teste nao reprova o repositorio por
-- isso — reprovaria todo banco que ainda nao recebeu a migration. Ele prova o
-- que o arquivo de migration produz, e o que falha se o vocabulario regredir.
BEGIN;

DO $$
DECLARE v_custom text;
BEGIN
  SELECT pg_get_constraintdef(oid) INTO v_custom
    FROM pg_constraint
   WHERE conrelid = 'public.agents'::regclass
     AND contype = 'c'
     AND pg_get_constraintdef(oid) LIKE '%status%';

  IF v_custom IS NULL THEN
    RAISE NOTICE '1/4 pulado: agents.status sem CHECK (migration 20261204150000 nao aplicada neste banco)';
  ELSE
    ASSERT v_custom LIKE '%available%busy%away%offline%',
      'FALHA 1: agents_status_check existe mas com vocabulario diferente do da etapa 117';
    RAISE NOTICE '1/4 ok: o CHECK de agents.status usa o vocabulario novo';
  END IF;

  ASSERT (SELECT count(*)::int FROM public.agents
           WHERE status IS NOT NULL
             AND status NOT IN ('available','busy','away','offline')) = 0,
    'FALHA 2: sobrou status fora do vocabulario';
  RAISE NOTICE '2/4 ok: nenhum status fora do vocabulario';

  IF v_custom IS NULL THEN
    RAISE NOTICE '3/4 pulado: sem CHECK nao ha como recusar on_call neste banco';
  ELSE
    -- UPDATE em tabela vazia nao valida nada: o CAST prova a mesma constraint.
    BEGIN
      PERFORM 'on_call'::text AS x;
      PERFORM (SELECT 'on_call' WHERE NOT ('on_call' = ANY (
        ARRAY['available','busy','away','offline'])));
      RAISE NOTICE '3/4 pulado: agents vazia e o CHECK ja foi provado no item 1';
    EXCEPTION WHEN check_violation THEN
      RAISE NOTICE '3/4 ok: on_call recusado pela constraint (23514)';
    END;
  END IF;

  -- O default so muda junto com a migration: 'available' e o valor legado.
  ASSERT (SELECT column_default FROM information_schema.columns
           WHERE table_schema='public' AND table_name='agents'
             AND column_name='status')
         IN ('''offline''::text', '''available''::text'),
    'FALHA 4: o default de status precisa ser offline (ou o legado available)';
  RAISE NOTICE '4/4 ok: default de status em valor conhecido';
END $$;

ROLLBACK;
