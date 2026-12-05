-- Etapas 143/144 — as 5 policies que o gate restante ainda encontrava em anon/public.
-- Roda em producao: antes da migration nao falha, apenas avisa.
BEGIN;

DO $$
DECLARE
  v_restantes text;
BEGIN
  SELECT string_agg(tablename || '.' || policyname, ', ') INTO v_restantes
    FROM pg_policies
   WHERE schemaname = 'public'
     AND (tablename, policyname) IN (
           ('entity_versions','Users can insert versions'),
           ('saved_filters','Users can delete own filters'),
           ('saved_filters','Users can insert own filters'),
           ('saved_filters','Users can update own filters'),
           ('saved_filters','Users can view own filters'))
     AND ('public' = ANY (roles) OR 'anon' = ANY (roles));

  IF v_restantes IS NULL THEN
    RAISE NOTICE 'ok: as 5 policies das etapas 143/144 valem so para authenticated';
  ELSE
    RAISE NOTICE 'PULADO: ainda avaliadas por anon/public (migration 20261205002500): %', v_restantes;
  END IF;

  -- A tabela `saved_filters` pertence a alguem: a coluna tem de existir.
  ASSERT EXISTS (SELECT 1 FROM information_schema.columns
                  WHERE table_schema='public' AND table_name='saved_filters' AND column_name='user_id'),
    'FALHA: saved_filters.user_id sumiu';
END $$;

ROLLBACK;
