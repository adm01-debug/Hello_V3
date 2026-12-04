-- Etapa 142 (A-068): com o bloqueio geografico ligado e a lista do modo vazia,
-- validate-geo devolvia `allowed: true` e a tela dizia "ativo". O caso deixa de
-- existir: `enabled = true` exige ao menos um pais na lista do modo corrente.
--
-- Estado medido ao escrever (2026-12-04): geo_settings com 1 linha, enabled=false,
-- geo_restrictions com 0 linhas -> a constraint pode ser criada sem normalizar nada.
CREATE OR REPLACE FUNCTION public.geo_settings_exige_lista()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.enabled IS TRUE THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.geo_restrictions
      WHERE restriction_type = CASE WHEN NEW.mode = 'blocklist' THEN 'blocked' ELSE 'allowed' END
    ) THEN
      RAISE EXCEPTION 'Ative o bloqueio geografico so depois de cadastrar ao menos um pais na lista do modo'
        USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.geo_settings_exige_lista() IS
  'Etapa 142: nao permite enabled=true sem pais na lista do modo (allowlist->allowed, blocklist->blocked).';

DROP TRIGGER IF EXISTS geo_settings_exige_lista ON public.geo_settings;
CREATE TRIGGER geo_settings_exige_lista
  BEFORE INSERT OR UPDATE ON public.geo_settings
  FOR EACH ROW EXECUTE FUNCTION public.geo_settings_exige_lista();

-- O ultimo pais da lista do modo ativo nao pode ser removido sem desligar antes.
CREATE OR REPLACE FUNCTION public.geo_restrictions_protege_ultimo()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_mode text;
  v_enabled boolean;
BEGIN
  SELECT mode, enabled INTO v_mode, v_enabled FROM public.geo_settings LIMIT 1;
  IF v_enabled IS NOT TRUE THEN
    RETURN OLD;
  END IF;
  IF OLD.restriction_type <> (CASE WHEN v_mode = 'blocklist' THEN 'blocked' ELSE 'allowed' END) THEN
    RETURN OLD;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.geo_restrictions
    WHERE restriction_type = OLD.restriction_type AND id <> OLD.id
  ) THEN
    RAISE EXCEPTION 'Desligue o bloqueio geografico antes de remover o ultimo pais da lista'
      USING ERRCODE = '23514';
  END IF;
  RETURN OLD;
END;
$$;

COMMENT ON FUNCTION public.geo_restrictions_protege_ultimo() IS
  'Etapa 142: com o bloqueio ativo, remover o ultimo pais da lista do modo e recusado.';

DROP TRIGGER IF EXISTS geo_restrictions_protege_ultimo ON public.geo_restrictions;
CREATE TRIGGER geo_restrictions_protege_ultimo
  BEFORE DELETE ON public.geo_restrictions
  FOR EACH ROW EXECUTE FUNCTION public.geo_restrictions_protege_ultimo();