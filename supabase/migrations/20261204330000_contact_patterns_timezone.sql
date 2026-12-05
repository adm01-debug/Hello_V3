-- Etapa 116 (A-033): "melhor hora para contatar" estava 3 h errada.
--
-- `compute-best-time` montava a hora de parede com `d.getHours()`, que no
-- runtime do Deno devolve UTC — 14 h locais viravam 17 h. A tela exibia o
-- numero salvo como se fosse hora local.
--
-- A hora passa a sair de `calling_hours_config.timezone` (o mesmo fuso que o
-- `enforce-sla` usa). Guardar o fuso junto do padrao calculado evita que a tela
-- precise adivinhar qual fuso valia no momento do calculo.
ALTER TABLE public.contact_engagement_patterns
  ADD COLUMN IF NOT EXISTS timezone text NOT NULL DEFAULT 'America/Sao_Paulo';

COMMENT ON COLUMN public.contact_engagement_patterns.timezone IS
  'Fuso em que best_hour/hourly_distribution foram calculados (etapa 116). Padroes antigos, calculados em UTC, ficam com o default e devem ser recalculados.';

-- Padroes calculados antes desta migration estao em UTC: apagar o valor seria
-- perder o historico, entao ficam marcados como obsoletos por `computed_at`
-- anterior a aplicacao, mas o numero errado nao pode continuar na tela.
-- Verificado em 2026-12-04: a tabela tem 0 linhas em producao.
DO $$
DECLARE
    v_obsoletos integer;
BEGIN
    SELECT count(*) INTO v_obsoletos
      FROM public.contact_engagement_patterns
     WHERE best_hour IS NOT NULL;

    IF v_obsoletos > 0 THEN
        RAISE NOTICE
            'etapa 116: % padrao(oes) em UTC serao recalculados (best_hour zerado para nao exibir a hora errada)',
            v_obsoletos;
        UPDATE public.contact_engagement_patterns
           SET best_hour = NULL,
               hourly_distribution = '{}'::jsonb,
               computed_at = 'epoch'::timestamptz
         WHERE best_hour IS NOT NULL;
    END IF;
END
$$;
