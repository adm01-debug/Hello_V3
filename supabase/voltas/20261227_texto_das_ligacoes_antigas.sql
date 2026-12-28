-- Volta de 20261227080000_texto_das_ligacoes_antigas.sql.
--
-- NAO e migration e nenhum workflow roda este arquivo: e para uma emergencia, com decisao do dono.
-- Fecha a leitura e a carga. O texto fica guardado: nada e apagado, e aplicar a migration de novo reabre tudo.
begin;
drop function if exists public.transcricao_antiga(uuid);
drop function if exists public.ligacoes_com_texto(uuid[]);
drop function if exists public.carga_bitrix_textos(jsonb);
drop function if exists public.carga_bitrix_conferir_textos();
commit;
