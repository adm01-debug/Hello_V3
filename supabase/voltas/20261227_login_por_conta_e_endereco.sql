-- Volta de 20261227120000_login_por_conta_e_endereco.sql.
--
-- NAO e migration e nenhum workflow roda este arquivo: e para uma emergencia, com decisao do dono.
-- ATENCAO: antes, publique a `login-attempt` anterior (#971); a nova nao funciona sem estas funcoes.
-- Ficam as colunas `situacao` e `rede` e as tentativas: registro nao se apaga.
begin;
drop function if exists public.login_concluir(uuid, text);
drop function if exists public.login_reservar(text, text, text);
drop function if exists public.login_situacao(text, text);
drop function if exists public.login_rede_conhecida(text, text);
drop function if exists public.login_rede(text);
drop trigger if exists registro_guarda_anterior on public.login_attempts;
create trigger registro_guarda_anterior after update on public.login_attempts for each row
  when (old.* is distinct from new.*) execute function public.audit_table_change();
alter table public.login_attempts enable always trigger registro_guarda_anterior;
commit;
