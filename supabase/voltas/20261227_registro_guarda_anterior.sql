-- Volta de 20261227110000_registro_guarda_anterior.sql: alterar registro deixa de guardar o valor anterior.
--
-- NAO e migration e nenhum workflow roda este arquivo: e para uma emergencia, com decisao do dono.
-- O que ja foi guardado fica, e a regra de quem ve tambem.
do $volta$
declare
  v record;
begin
  for v in select tgrelid::regclass as tabela from pg_trigger where tgname = 'registro_guarda_anterior' and not tgisinternal loop
    execute format('drop trigger registro_guarda_anterior on %s', v.tabela);
  end loop;
end
$volta$;
