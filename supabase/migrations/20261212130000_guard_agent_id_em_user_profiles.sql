-- A policy "Users update own profile" (`20260805130000_fix_user_profiles_recursion.sql:21-26`)
-- permite ao usuario autenticado atualizar qualquer coluna da propria linha de
-- `user_profiles`. A protecao das colunas sensiveis ficou dependendo do trigger
-- `prevent_role_escalation`, que reverte apenas `role`.
--
-- `agent_id` ficou sem nenhuma guarda: medido em producao em 2026-12-12, o papel
-- `authenticated` tem UPDATE nas 23 colunas da tabela, incluindo `agent_id`, e o
-- trigger so trata `role`. Com isso qualquer usuario autenticado podia apontar o
-- proprio perfil para o `agent_id` de outra pessoa, e ~20 policies usam
-- `get_user_agent_id()` para autorizar leitura/escrita de dados do agente
-- (chamadas, metas, ranking) -- ou seja, era escalada de acesso a dados alheios.
--
-- Correcao minima: o mesmo trigger passa a reverter tambem `agent_id`. Admin
-- continua podendo vincular agentes pela tela de usuarios (`is_admin_user`), e o
-- bypass `app.role_sync_in_progress` cobre escritas internas de sincronizacao.
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF OLD.role IS DISTINCT FROM NEW.role THEN
    -- Escrita interna do sync_profile_role_from_user_roles: papel ja validado
    -- em user_roles, que e a fonte de verdade.
    IF current_setting('app.role_sync_in_progress', true) = 'on' THEN
      RETURN NEW;
    END IF;
    IF NOT is_admin_user(auth.uid()) THEN
      NEW.role := OLD.role;
    END IF;
  END IF;

  IF OLD.agent_id IS DISTINCT FROM NEW.agent_id THEN
    IF current_setting('app.role_sync_in_progress', true) = 'on' THEN
      RETURN NEW;
    END IF;
    -- A escalada so existe quando a requisicao vem do papel `authenticated`
    -- (policy "Users update own profile"). Escritas internas -- service_role,
    -- migrations e os testes de banco que montam o vinculo usuario->agente --
    -- nao chegam por esse papel e mantem acesso. `current_setting('role')` e o
    -- unico sinal confiavel aqui: dentro desta funcao SECURITY DEFINER o
    -- `current_user` e sempre o dono da funcao.
    IF current_setting('role', true) = 'authenticated' AND NOT is_admin_user(auth.uid()) THEN
      NEW.agent_id := OLD.agent_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;
