-- Volta de 20261227050000_teto_diario_ia.sql.
--
-- NAO e migration e nenhum workflow roda este arquivo: e para uma emergencia, com decisao do dono.
-- ATENCAO: as funcoes que pedem vaga passam a recusar tudo. Para so parar de barrar, aumente o teto em
-- system_settings (`ia_teto_diario`), sem usar esta volta.
-- Ficam a contagem e a configuracao: nada e apagado.
begin;
drop function if exists public.ia_reservar(text);
commit;
