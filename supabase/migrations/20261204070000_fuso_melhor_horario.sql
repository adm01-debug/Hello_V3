-- Etapa 116 — a "melhor hora para contatar" precisa saber em que fuso os números
-- estão. A agregação passa a usar `AT TIME ZONE` com um fuso IANA gravado no banco,
-- e a tela mostra o fuso em vez de adivinhar. Números calculados antes disso estão
-- 3 h errados no Brasil, então a coluna de fuso é NULL neles: a tela marca como
-- desatualizado em vez de exibir hora errada.
--
-- Reversão: ALTER TABLE public.contact_engagement_patterns DROP COLUMN timezone;

ALTER TABLE public.contact_engagement_patterns
  ADD COLUMN IF NOT EXISTS timezone TEXT;

COMMENT ON COLUMN public.contact_engagement_patterns.timezone IS
  'Fuso IANA usado para calcular best_hour/best_day_of_week. NULL = padrão antigo (UTC), recalcular.';