-- Etapa 117 — vocabulario unico de `agents.status`.
BEGIN;
SELECT plan(4);

SELECT is(
  (SELECT count(*)::int FROM pg_constraint
    WHERE conrelid = 'public.agents'::regclass
      AND conname = 'agents_status_check'
      AND pg_get_constraintdef(oid) LIKE '%available%busy%away%offline%'),
  1,
  'FALHA 1: a constraint agents_status_check nao existe com o vocabulario novo'
);

SELECT is(
  (SELECT count(*)::int FROM public.agents
    WHERE status IS NULL
       OR status NOT IN ('available','busy','away','offline')),
  0,
  'FALHA 2: sobrou status fora do vocabulario'
);

SELECT throws_ok(
  $$ UPDATE public.agents SET status = 'on_call' WHERE id = (SELECT id FROM public.agents LIMIT 1) $$,
  '23514',
  NULL,
  'FALHA 3: on_call precisa ser recusado pelo banco'
);

SELECT is(
  (SELECT column_default FROM information_schema.columns
    WHERE table_schema='public' AND table_name='agents' AND column_name='status'),
  '''offline''::text',
  'FALHA 4: o default precisa ser offline'
);

SELECT * FROM finish();
ROLLBACK;