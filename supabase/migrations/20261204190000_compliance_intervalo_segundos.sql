-- Etapa 123 (A-026): a mesma configuracao tinha duas unidades.
--   `20260103145030_...sql:104` semeou '60' descrito como minutos;
--   `20261122310000_seed_compliance_baseline.sql:12` semeou '3600' como segundos.
-- A tela rotula "minutos" com max 480 e exibia 3600.
--
-- Padronizamos em SEGUNDOS no banco (unidade menos ambigua para intervalo) e a
-- tela converte para minutos (ComplianceSettings.tsx).
--
-- Heuristica: valores abaixo de 481 seriam minutos (o campo da tela so vai ate 480).
-- Medido antes em producao: { "min_interval_between_calls": 3600 } -> nenhuma linha
-- a converter. O log fica no NOTICE mesmo assim, para o proximo diagnostico saber.
DO $mig$
DECLARE
  v_antes text;
  v_convertidas int := 0;
BEGIN
  SELECT setting_value::text INTO v_antes
  FROM public.compliance_settings
  WHERE setting_key = 'min_interval_between_calls';

  IF v_antes IS NULL THEN
    RAISE NOTICE 'Etapa 123: min_interval_between_calls ausente; nada a converter.';
    RETURN;
  END IF;

  IF (v_antes #>> '{}')::numeric BETWEEN 1 AND 480 THEN
    UPDATE public.compliance_settings
    SET setting_value = to_jsonb(((v_antes #>> '{}')::numeric * 60)::int)
    WHERE setting_key = 'min_interval_between_calls';
    GET DIAGNOSTICS v_convertidas = ROW_COUNT;
    RAISE NOTICE 'Etapa 123: min_interval_between_calls % (minutos) -> segundos; % linha(s).', v_antes, v_convertidas;
  ELSE
    RAISE NOTICE 'Etapa 123: min_interval_between_calls = % (ja em segundos ou fora da faixa); nada a converter.', v_antes;
  END IF;
END
$mig$;

COMMENT ON COLUMN public.compliance_settings.setting_value IS
  'Etapa 123: min_interval_between_calls esta em SEGUNDOS (a tela converte para minutos).';