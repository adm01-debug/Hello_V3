-- Volta da migration 20261229180000_porta_indicadores_360_hello.sql: tira a porta
-- e a tabela de chaves. Nao apaga dado de negocio: a porta so le.
drop function if exists public.indicadores_360_hello(timestamptz);
drop function if exists public.indicadores_360_hello(text);
drop table if exists public.indicadores_360_chaves;
