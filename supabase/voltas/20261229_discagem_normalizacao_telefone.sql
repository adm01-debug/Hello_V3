-- A volta da normalizacao de telefone (recado 4854) esta em
-- 20261229_discagem_decidida_no_banco.sql: ela devolve check_dnc ao texto exato e
-- remove public.telefone_normalizado(text).
--
-- Este arquivo nao tem o que desfazer sozinho; existe para a etapa aparecer com
-- volta propria e para o conferente poder executa-lo sem efeito.
select 1;
