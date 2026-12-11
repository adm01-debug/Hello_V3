-- dashboard_layout: persiste o layout de widgets do dashboard por usuario em
-- user_preferences, no mesmo padrao das demais preferencias (E076/E077).
-- Antes disso useDashboardLayout.ts so gravava em localStorage: o layout nao
-- sobrevivia a troca de navegador/dispositivo, ao contrario de dashboard_goals
-- (hook irmao) que ja persiste no banco. Ver docs/estado/hooks-parte1.md.
ALTER TABLE public.user_preferences
  ADD COLUMN IF NOT EXISTS dashboard_layout JSONB;

COMMENT ON COLUMN public.user_preferences.dashboard_layout IS
  'Layout de widgets do dashboard (array de {id, visible}); null = usa o padrao do cliente';
