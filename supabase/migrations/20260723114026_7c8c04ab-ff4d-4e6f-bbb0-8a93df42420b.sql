DO $$ BEGIN
  IF to_regprocedure('public.trigger_auto_scorecard()') IS NOT NULL THEN
    REVOKE EXECUTE ON FUNCTION public.trigger_auto_scorecard() FROM PUBLIC, anon, authenticated;
    GRANT EXECUTE ON FUNCTION public.trigger_auto_scorecard() TO service_role;
  END IF;
END $$;