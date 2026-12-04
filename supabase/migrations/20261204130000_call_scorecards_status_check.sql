-- Etapa 108 — Um scorecard automatico nao deve nascer "enviado".
--
-- Antes, `auto-scorecard` gravava `status = 'submitted'` e `score-call`
-- gravava `'draft'`: a revisao humana era pulada conforme a rota que avaliou
-- a chamada. As duas rotas passam a gravar `draft` e nao existia CHECK algum
-- em `call_scorecards.status`, entao qualquer texto era aceito pelo banco.
--
-- O CHECK usa os tres estados que a tela ja conhece
-- (`STATUS_LABEL` em `src/pages/Scorecards.tsx:15-19`). Scorecards antigos
-- em `submitted` continuam validos: a regra vale para os novos.

DO $$
DECLARE
  v_invalidos text;
BEGIN
  -- A constraint nao pode ser criada com dado fora da lista; se houver, o
  -- run aborta aqui com a lista na mensagem em vez de falhar depois.
  SELECT string_agg(DISTINCT coalesce(status, '<null>'), ', ')
    INTO v_invalidos
    FROM public.call_scorecards
   WHERE status IS NULL
      OR status NOT IN ('draft', 'submitted', 'approved');

  IF v_invalidos IS NOT NULL THEN
    RAISE EXCEPTION 'status fora do vocabulario em call_scorecards: %', v_invalidos;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.call_scorecards'::regclass
       AND conname = 'call_scorecards_status_check'
  ) THEN
    ALTER TABLE public.call_scorecards
      ADD CONSTRAINT call_scorecards_status_check
      CHECK (status IN ('draft', 'submitted', 'approved'));
  END IF;
END $$;

COMMENT ON COLUMN public.call_scorecards.status IS
  'draft = rascunho (toda avaliacao por IA nasce aqui, etapa 108); submitted = enviado para revisao; approved = aprovado por supervisor.';