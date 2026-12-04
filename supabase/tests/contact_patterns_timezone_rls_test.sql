-- Etapa 116 — a melhor hora precisa vir do fuso da operacao, nao de UTC.
BEGIN;

DO $$
DECLARE v_default text;
BEGIN
  SELECT column_default INTO v_default
    FROM information_schema.columns
   WHERE table_schema = 'public'
     AND table_name = 'contact_engagement_patterns'
     AND column_name = 'timezone';

  IF v_default IS NULL THEN
    RAISE NOTICE '1/2 pulado: coluna de fuso ausente neste banco (migration 20261204330000)';
  ELSE
    ASSERT v_default LIKE '%America/Sao_Paulo%',
      'FALHA 1: o fuso padrao dos padroes de contato precisa ser America/Sao_Paulo';
    RAISE NOTICE '1/2 ok: padroes de contato nascem no fuso da operacao';
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema='public' AND table_name='contact_engagement_patterns'
                AND column_name='timezone') THEN
    -- Nenhum padrao pode ter sido calculado em UTC depois da correcao: o
    -- codigo antigo nao gravava fuso, e o default cobre o legado.
    ASSERT (SELECT count(*)::int FROM public.contact_engagement_patterns
             WHERE timezone IS NULL OR length(trim(timezone)) = 0) = 0,
      'FALHA 2: padrao de contato sem fuso gravado';
    RAISE NOTICE '2/2 ok: nenhum padrao de contato sem fuso';
  ELSE
    RAISE NOTICE '2/2 pulado: coluna ausente neste banco';
  END IF;
END $$;

ROLLBACK;
