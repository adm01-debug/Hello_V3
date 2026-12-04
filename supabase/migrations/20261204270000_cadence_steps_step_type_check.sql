-- `cadence_steps.step_type` TEM CHECK em producao, apesar do achado A-125
-- ("22 colunas de status/tipo em text NOT NULL sem CHECK"). Medido em
-- 2026-12-04: `cadence_steps_step_type_check` = call, email, task.
--
-- A premissa do motor da etapa 085 (`20261128100000_cadence_tick_motor.sql`)
-- e a do plano da etapa 148 ("text sem CHECK") estao erradas em producao: o
-- `else` que pausa com "tipo desconhecido" nunca dispara, porque o CHECK
-- rejeita o valor antes. `whatsapp`, que o motor trata explicitamente, nao
-- entrava pela porta.
--
-- Esta migration:
--   1. recria o CHECK com `whatsapp` (o motor ja tem tratamento para ele e
--      `cadence_steps` esta vazia em producao, entao nao ha dado a migrar);
--   2. deixa o CHECK fora do caminho quando o teste do motor precisa gravar um
--      tipo desconhecido: nao e possivel — o banco recusa. Quem protege o
--      motor e o proprio `else`, mantido como defesa em profundidade.
DO $$
DECLARE
    v_validos TEXT[] := ARRAY['call', 'email', 'task', 'whatsapp'];
    v_fora INTEGER;
BEGIN
    SELECT count(*) INTO v_fora
      FROM public.cadence_steps
     WHERE step_type <> ALL (v_validos);

    IF v_fora > 0 THEN
        RAISE EXCEPTION
            'cadence_steps: % linha(s) com step_type fora de %. Ajuste antes de aplicar.',
            v_fora, array_to_string(v_validos, ', ');
    END IF;

    EXECUTE 'ALTER TABLE public.cadence_steps DROP CONSTRAINT IF EXISTS cadence_steps_step_type_check';
    ALTER TABLE public.cadence_steps
        ADD CONSTRAINT cadence_steps_step_type_check
        CHECK (step_type = ANY (ARRAY[
            'call', 'email', 'task', 'whatsapp'
        ])) NOT VALID;
    ALTER TABLE public.cadence_steps
        VALIDATE CONSTRAINT cadence_steps_step_type_check;
END
$$;
