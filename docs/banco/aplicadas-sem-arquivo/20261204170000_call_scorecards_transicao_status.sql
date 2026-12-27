-- Etapa 125 (A-126): a transicao de status de scorecard passa a ser conferida no
-- banco, nao so no front. O CHECK de vocabulario veio na etapa 108.
--
-- Regra: `draft -> submitted` e o envio pelo proprio avaliado e fica com qualquer
-- agente. Todo o resto mexe em avaliacao ja enviada e exige admin/supervisor — a
-- mesma funcao que ja governa a policy "Supervisors manage scorecards".
--
-- Trigger (e nao policy) porque RLS so olha linha, nao o valor anterior: sem o
-- OLD nao da para saber de qual status se esta saindo.
CREATE OR REPLACE FUNCTION public.call_scorecards_valida_transicao()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;

  -- Envio pelo avaliado. INSERT ja nasce draft (default) e nao passa por aqui.
  IF NEW.status = 'submitted' AND (TG_OP = 'INSERT' OR OLD.status = 'draft') THEN
    RETURN NEW;
  END IF;

  IF NOT public.is_admin_or_supervisor() THEN
    RAISE EXCEPTION 'Somente supervisor ou admin altera uma avaliacao ja enviada'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS call_scorecards_valida_transicao ON public.call_scorecards;
CREATE TRIGGER call_scorecards_valida_transicao
  BEFORE UPDATE OR INSERT ON public.call_scorecards
  FOR EACH ROW EXECUTE FUNCTION public.call_scorecards_valida_transicao();

COMMENT ON FUNCTION public.call_scorecards_valida_transicao() IS
  'Etapa 125: draft->submitted livre; qualquer outra mudanca de status exige admin/supervisor.';