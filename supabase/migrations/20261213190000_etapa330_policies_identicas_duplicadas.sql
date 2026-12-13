-- ETAPA 330 - remover as unicas policies realmente identicas do schema public.
--
-- Medicao em producao (2026-12-13, pg_policies agrupado por
-- tablename + cmd + roles + qual + with_check): existem 2 grupos com mais de uma
-- policy identica, ambos PERMISSIVE / to authenticated / INSERT / with check (false):
--
--   audit_logs      "Block direct insert audit_logs"  e  "Deny direct insert audit_logs"
--   login_attempts  "Block direct insert login_attempts" e "Deny direct insert login_attempts public"
--
-- Em cada par a segunda policy nao acrescenta nada: a uniao de duas regras `false`
-- continua `false`, entao o INSERT direto segue barrado com uma so. Fica a de nome
-- mais recente (criada em 20260404160553 / 20260404153529), sai a antiga.
--
-- As outras linhas do advisor `multiple_permissive_policies` NAO entram aqui: sao
-- policies PERMISSIVE distintas (roles ou expressoes diferentes) cuja uniao e o
-- comportamento de hoje. Remover qualquer uma delas muda o resultado do RLS - a
-- tentativa anterior (379 drops por `tabela|comando`) derrubou a suite inteira de
-- RLS no banco virgem e foi descartada.
--
-- Idempotente: `drop policy if exists`.

begin;

drop policy if exists "Deny direct insert audit_logs" on public.audit_logs;
drop policy if exists "Block direct insert login_attempts" on public.login_attempts;

commit;
