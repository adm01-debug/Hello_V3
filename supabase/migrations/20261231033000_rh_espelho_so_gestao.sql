-- E196: o espelho de colaboradores do DP era legivel por QUALQUER pessoa logada.
--
-- A policy nascia com `USING (true)` (20261206210000_espelho_colaboradores_dp.sql:50)
-- sobre nome, nome social, e-mail, matricula, cargo, CBO, data de admissao e data de
-- desligamento de toda a empresa. As telas que consomem (`/colaboradores` e
-- `/admin/extensions`) ja exigiam supervisor|admin em `protectedRoutes.tsx:150` e `:201`,
-- mas isso e so a tela: quem chama a API direto com o token de atendente lia tudo, porque
-- o GRANT de SELECT existia e a policy nao filtrava.
--
-- Regra da E196: "RH so para gestao". Passam a ler supervisor e admin; atendente nao le,
-- e o sync de hora em hora continua pela edge (service_role, que ignora RLS).
--
-- `get_user_role()` e a fonte unica de papel: honra `is_active` e `expires_at`
-- (migration 20261122250000), diferente de ler `user_roles` direto.

BEGIN;

DROP POLICY IF EXISTS "Equipe ve o espelho de colaboradores" ON public.rh_colaboradores_espelho;
CREATE POLICY "Gestao ve o espelho de colaboradores"
  ON public.rh_colaboradores_espelho FOR SELECT
  TO authenticated
  USING (public.get_user_role() IN ('supervisor', 'admin'));

DROP POLICY IF EXISTS "Equipe ve o estado do espelho de colaboradores" ON public.rh_colaboradores_espelho_estado;
CREATE POLICY "Gestao ve o estado do espelho de colaboradores"
  ON public.rh_colaboradores_espelho_estado FOR SELECT
  TO authenticated
  USING (public.get_user_role() IN ('supervisor', 'admin'));

COMMIT;
