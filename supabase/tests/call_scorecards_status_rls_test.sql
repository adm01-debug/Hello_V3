-- Etapa 108 — CHECK de status em call_scorecards.
-- Roda contra o banco real (modo=verificar); toda escrita e revertida.
BEGIN;

SELECT plan(5);

SELECT has_constraint(
  'public', 'call_scorecards', 'call_scorecards_status_check',
  'FALHA 1: a constraint call_scorecards_status_check nao existe'
);

INSERT INTO public.call_scorecards (agent_name, status, ai_generated)
VALUES ('gate-etapa-108', 'draft', true);

SELECT is(
  (SELECT status FROM public.call_scorecards WHERE agent_name = 'gate-etapa-108'),
  'draft',
  'FALHA 2: avaliacao por IA precisa poder nascer como rascunho'
);

SELECT throws_ok(
  $$ INSERT INTO public.call_scorecards (agent_name, status, ai_generated)
     VALUES ('gate-etapa-108', 'enviado', true) $$,
  '23514',
  NULL,
  'FALHA 3: status fora do vocabulario precisa ser recusado pelo banco'
);

SELECT throws_ok(
  $$ INSERT INTO public.call_scorecards (agent_name, status, ai_generated)
     VALUES ('gate-etapa-108', NULL, true) $$,
  '23502',
  NULL,
  'FALHA 4: status nulo precisa continuar recusado'
);

SELECT is(
  (SELECT count(*)::int FROM pg_constraint
    WHERE conrelid = 'public.call_scorecards'::regclass
      AND contype = 'c'
      AND conname = 'call_scorecards_status_check'),
  1,
  'FALHA 5: exatamente uma constraint de status'
);

SELECT * FROM finish();
ROLLBACK;