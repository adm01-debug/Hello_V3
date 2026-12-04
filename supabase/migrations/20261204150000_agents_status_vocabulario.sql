-- Etapa 117 — Um vocabulario so para o status do agente.
--
-- Medido em producao em 2026-12-04: `agents.status` NAO tinha nenhum CHECK
-- (as listas do historico vinham de CREATE TABLEs que nao vigoram) e a unica
-- linha tinha `offline`. O front gravava `available`/`busy`/`away`/`offline`
-- e o painel de fila contava `on_call` e `break`, que ninguem escrevia.
--
-- Ordem importa (A-092): primeiro normaliza os valores, DEPOIS cria o CHECK.
-- Invertido, o ALTER aborta e, como o CLI envolve o arquivo numa transacao,
-- o resto da migration se perde.

-- 1) Normalizacao dos valores do vocabulario antigo.
UPDATE public.agents
   SET status = CASE lower(trim(status))
                  WHEN 'online'      THEN 'available'
                  WHEN 'on_call'     THEN 'busy'
                  WHEN 'em_chamada'  THEN 'busy'
                  WHEN 'break'       THEN 'away'
                  WHEN 'em_pausa'    THEN 'away'
                  WHEN 'pausa'       THEN 'away'
                  ELSE status
                END
 WHERE lower(trim(status)) IN ('online', 'on_call', 'em_chamada', 'break', 'em_pausa', 'pausa');

-- 2) Qualquer valor ainda fora do conjunto vira `offline` (o padrao do app),
--    em vez de impedir a constraint.
UPDATE public.agents
   SET status = 'offline'
 WHERE status IS NULL
    OR lower(trim(status)) NOT IN ('available', 'busy', 'away', 'offline');

UPDATE public.agents SET status = lower(trim(status))
 WHERE status <> lower(trim(status));

-- 3) Default e CHECK.
ALTER TABLE public.agents ALTER COLUMN status SET DEFAULT 'offline';

-- O CHECK tem de ser RECRIADO, nao so criado quando falta: em qualquer banco
-- que passou por 20250102000000_hello_production ele ja existe com o
-- vocabulario antigo ('online','break') e sobrevive a normalizacao acima,
-- deixando o painel gravar um valor que o front nao conhece.
ALTER TABLE public.agents DROP CONSTRAINT IF EXISTS agents_status_check;

DO $$
BEGIN
  ALTER TABLE public.agents
    ADD CONSTRAINT agents_status_check
    CHECK (status IN ('available', 'busy', 'away', 'offline'));
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;

COMMENT ON COLUMN public.agents.status IS
  'Vocabulario unico (etapa 117): available = disponivel para receber chamada; busy = em chamada; away = em pausa; offline = fora. Fonte: src/lib/agentStatus.ts.';