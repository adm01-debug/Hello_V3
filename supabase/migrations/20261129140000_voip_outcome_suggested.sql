-- Etapa 177: a auto-remediacao nunca executou nada (nao havia fetch nem RPC) e gravava
-- outcome='auto_applied', alimentando um KPI de efetividade sobre acoes que nao aconteceram.
-- Passa a gravar 'suggested' e os registros antigos sao reclassificados a partir da data de corte
-- usada no codigo (VOIP_REMEDIATION_HONEST_SINCE, em voip-anomaly-remediation/index.ts).

ALTER TABLE public.voip_recommendation_actions
  DROP CONSTRAINT IF EXISTS voip_recommendation_actions_outcome_check;

ALTER TABLE public.voip_recommendation_actions
  ADD CONSTRAINT voip_recommendation_actions_outcome_check
  CHECK (outcome IN ('applied','snoozed','dismissed','auto_applied','suggested'));

-- Registros de auto-remediacao anteriores a correcao nao foram aplicados de fato.
UPDATE public.voip_recommendation_actions
   SET outcome = 'suggested'
 WHERE outcome = 'auto_applied'
   AND applied_at < '2026-11-29T00:00:00Z'::timestamptz;

COMMENT ON COLUMN public.voip_recommendation_actions.outcome IS
  'applied = o usuario aplicou de fato; suggested = a IA sugeriu, nada foi executado; auto_applied = legado pre-2026-11-29, ja reclassificado.';
