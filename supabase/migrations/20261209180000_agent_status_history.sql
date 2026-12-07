-- Etapa 296 - Historico de status do agente (aderencia a escala).
--
-- Medido no repositorio em 2026-12-09: `compute-adherence` lia
-- `agent_status_history`, tabela que nunca existiu em nenhuma migration. O
-- `.from("agent_status_history" as never)` falhava, `statusHistory` vinha nulo
-- e a funcao caia no ramo "assume aderencia total", devolvendo 100% para todo
-- mundo, todo dia. O painel "Aderencia a Escala" mostrava nota cheia sem ter
-- medido nada.
--
-- `agents.status` guarda apenas o estado atual (available/busy/away/offline,
-- vocabulario da etapa 117). Sem historico nao ha como calcular minutos em
-- atendimento. Esta migration cria a tabela e o gatilho que registra cada
-- mudanca, para o calculo ter fonte real.

CREATE TABLE IF NOT EXISTS public.agent_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id UUID REFERENCES public.agents(id) ON DELETE SET NULL,
  agent_name TEXT NOT NULL,
  status TEXT NOT NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  source TEXT NOT NULL DEFAULT 'app',
  CONSTRAINT agent_status_history_status_check
    CHECK (status IN ('available', 'busy', 'away', 'offline'))
);

CREATE INDEX IF NOT EXISTS idx_agent_status_history_agent_time
  ON public.agent_status_history (agent_name, changed_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_status_history_time
  ON public.agent_status_history (changed_at DESC);

ALTER TABLE public.agent_status_history ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.agent_status_history TO authenticated;

DROP POLICY IF EXISTS "Agentes veem o proprio historico, supervisores todos"
  ON public.agent_status_history;
CREATE POLICY "Agentes veem o proprio historico, supervisores todos"
  ON public.agent_status_history FOR SELECT TO authenticated
  USING (is_admin_or_supervisor() OR get_user_agent_name() = agent_name);

-- Escrita so pelo gatilho: nenhuma policy de INSERT/UPDATE/DELETE para
-- `authenticated`, entao ninguem forja historico pelo PostgREST. A funcao roda
-- como dona da tabela e por isso grava mesmo com RLS ligada.
CREATE OR REPLACE FUNCTION public.registrar_mudanca_status_agente()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.agent_status_history (agent_id, agent_name, status, source)
  VALUES (NEW.id, NEW.name, NEW.status, 'gatilho');

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_agents_status_history ON public.agents;
CREATE TRIGGER trg_agents_status_history
  AFTER INSERT OR UPDATE OF status ON public.agents
  FOR EACH ROW EXECUTE FUNCTION public.registrar_mudanca_status_agente();

-- Ponto de partida: o estado atual de cada agente vira a primeira linha. Sem
-- isso o calculo do dia da aplicacao ficaria sem referencia ate a proxima
-- mudanca de status.
INSERT INTO public.agent_status_history (agent_id, agent_name, status, source)
SELECT a.id, a.name, a.status, 'migracao'
  FROM public.agents a
 WHERE a.status IS NOT NULL
   AND NOT EXISTS (
     SELECT 1 FROM public.agent_status_history h
      WHERE h.agent_id = a.id
   );

COMMENT ON TABLE public.agent_status_history IS
  'Transicoes de agents.status (etapa 296). Fonte de compute-adherence para minutos reais em atendimento; escrita exclusiva do gatilho trg_agents_status_history.';
