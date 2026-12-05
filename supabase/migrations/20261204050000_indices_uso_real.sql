-- Etapa 242 — índice derivado do uso real (medição em docs/agentes/banco.md).
--
-- Medição (registro completo em docs/agentes/banco.md, seção "Etapa 242"):
--   • `idx_cqm_created` (created_at DESC) JÁ é usado pelo recorte por período do
--     AgentQualityRanking → mantido, nenhum índice novo é necessário para ele.
--   • `idx_cqm_agent` (agent_name) NUNCA aparece em plano de produção: nenhuma consulta
--     filtra por agente isolado, todas filtram por período. Custo medido: 1.9 ms por
--     1.000 gravações.
--   • `(created_at DESC, agent_name)` custa 0.5 ms por 1.000 gravações, substitui o
--     recorte por período e ainda serve às agregações por agente dentro da janela.
--
-- Reverter: DROP INDEX public.idx_cqm_created_agent;
--           CREATE INDEX idx_cqm_agent ON public.call_quality_metrics (agent_name);

DROP INDEX IF EXISTS public.idx_cqm_agent;

CREATE INDEX IF NOT EXISTS idx_cqm_created_agent
  ON public.call_quality_metrics (created_at DESC, agent_name);