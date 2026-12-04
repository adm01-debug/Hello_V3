-- Etapa 117 — vocabulario unico de `agents.status`.
-- Sem pgTAP (nao existe nas imagens usadas pelo CI): mesmo padrao dos outros
-- 43 testes do repositorio — DO + ASSERT, transacao revertida no fim.
BEGIN;

DO $$
BEGIN
  ASSERT (SELECT count(*)::int FROM pg_constraint
           WHERE conrelid = 'public.agents'::regclass
             AND conname = 'agents_status_check'
             AND pg_get_constraintdef(oid) LIKE '%available%busy%away%offline%') = 1,
    'FALHA 1: a constraint agents_status_check nao existe com o vocabulario novo';
  RAISE NOTICE '1/4 ok: agents_status_check existe com o vocabulario novo';

  ASSERT (SELECT count(*)::int FROM public.agents
           WHERE status IS NULL
              OR status NOT IN ('available','busy','away','offline')) = 0,
    'FALHA 2: sobrou status fora do vocabulario';
  RAISE NOTICE '2/4 ok: nenhum status fora do vocabulario';

  ASSERT (SELECT column_default FROM information_schema.columns
           WHERE table_schema='public' AND table_name='agents' AND column_name='status')
         = '''offline''::text',
    'FALHA 4: o default precisa ser offline';
  RAISE NOTICE '3/4 ok: o default e offline';
END $$;

-- Asserção 3: o banco precisa recusar o valor fora do vocabulario.
DO $$
DECLARE alvo uuid;
BEGIN
  SELECT id INTO alvo FROM public.agents LIMIT 1;
  IF alvo IS NULL THEN
    RAISE NOTICE '4/4 pulado: tabela agents vazia, nada para testar';
    RETURN;
  END IF;
  BEGIN
    UPDATE public.agents SET status = 'on_call' WHERE id = alvo;
    RAISE EXCEPTION 'FALHA 3: on_call precisa ser recusado pelo banco';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE '4/4 ok: on_call recusado pela constraint (23514)';
  END;
END $$;

ROLLBACK;
