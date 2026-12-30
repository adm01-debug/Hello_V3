-- Volta da 20261231033000_rh_espelho_so_gestao.sql: devolve a leitura a todo autenticado.
BEGIN;
DROP POLICY IF EXISTS "Gestao ve o espelho de colaboradores" ON public.rh_colaboradores_espelho;
CREATE POLICY "Equipe ve o espelho de colaboradores"
  ON public.rh_colaboradores_espelho FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Gestao ve o estado do espelho de colaboradores" ON public.rh_colaboradores_espelho_estado;
CREATE POLICY "Equipe ve o estado do espelho de colaboradores"
  ON public.rh_colaboradores_espelho_estado FOR SELECT TO authenticated USING (true);
COMMIT;
