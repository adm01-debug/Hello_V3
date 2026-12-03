-- Etapa 118 (A-035): o limite de chamadas simultaneas do agente existia so
-- como constante no navegador (MAX_SIMULTANEOUS_CALLS = 3). A coluna nasceu
-- em 20250102000000, mas nao esta aplicada em producao (sonda de 28/11:
-- "column max_concurrent_calls does not exist"). Idempotente e com default 1,
-- que e o valor que o historico previa — ninguem ganha nem perde capacidade
-- nesta migration, so passa a existir a configuracao.
ALTER TABLE public.agents
  ADD COLUMN IF NOT EXISTS max_concurrent_calls INTEGER NOT NULL DEFAULT 1;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'agents_max_concurrent_calls_check'
  ) THEN
    ALTER TABLE public.agents
      ADD CONSTRAINT agents_max_concurrent_calls_check
      CHECK (max_concurrent_calls BETWEEN 1 AND 5);
  END IF;
END $$;

COMMENT ON COLUMN public.agents.max_concurrent_calls IS
  'Quantas chamadas este agente atende ao mesmo tempo. Teto absoluto de 5 na interface.';
