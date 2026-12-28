-- Volta de 20261227100000_auditoria_recuperada.sql.
--
-- NAO e migration e nenhum workflow roda este arquivo: e para uma emergencia, com decisao do dono.
-- Tira so as funcoes. As linhas que voltaram ficam: auditoria nao se apaga.
begin;
drop function if exists public.auditoria_recuperar(text);
drop function if exists public.auditoria_recuperar_linhas(jsonb, date);
commit;
