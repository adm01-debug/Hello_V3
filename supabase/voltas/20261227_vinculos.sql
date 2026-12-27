-- Volta de 20261227012000_vinculo_login_ramal_pessoa.sql.
-- NAO e migration e nenhum workflow roda este arquivo. Os vinculos ja gravados ficam como estao.
-- Antes: publique a tela sem a aba "Pessoas", que chama esta funcao.
drop function if exists public.vincular_login_ramal_pessoa(uuid, uuid, uuid, boolean);
