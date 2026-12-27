-- Volta de 20261227040000_historico_por_equipe.sql.
--
-- NAO e migration e nenhum workflow roda este arquivo: e para uma emergencia, com decisao do dono.
-- ATENCAO: devolve ao gestor o historico de TODAS as equipes. Antes, confira o vinculo login-ramal-pessoa e o
-- superior no DP, que costumam ser a causa de alguem nao ver o que deveria.
-- Ficam a coluna `criada_por` e as funcoes: nada e apagado, e a tela so deixa de ter o que avisar.
begin;
do $volta$
declare
  v_tabela text;
begin
  for v_tabela in select tablename from pg_policies where schemaname = 'public' and policyname = 'historico_por_equipe' loop
    execute format('drop policy historico_por_equipe on public.%I', v_tabela);
  end loop;
end
$volta$;
commit;
