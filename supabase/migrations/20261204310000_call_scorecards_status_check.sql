-- Etapa 108 — `call_scorecards.status` sem CHECK.
--
-- Medido em producao em 2026-12-05: `public.call_scorecards` nao tinha nenhuma
-- constraint CHECK; o valor de status era o que a edge escrevesse. As tres telas
-- usam draft/submitted/approved, e a tela de avaliacoes so oferece "Enviar" a
-- partir de draft, entao qualquer outro valor ficaria invisivel no fluxo.
--
-- A tabela estava vazia em producao no momento da medicao (0 linhas), mas a
-- migration confere antes para valer em qualquer banco que ja tenha linhas.

DO $$
DECLARE v_fora integer;
BEGIN
  SELECT count(*)::int INTO v_fora
    FROM public.call_scorecards
   WHERE status IS NULL
      OR status NOT IN ('draft', 'submitted', 'approved');

  IF v_fora > 0 THEN
    RAISE EXCEPTION
      'call_scorecards: % linha(s) com status fora de draft/submitted/approved; normalize antes de aplicar',
      v_fora;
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
