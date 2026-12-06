-- Etapa 068: a 20261205010000_hold_events_orfaos.sql (PR #607) foi para producao com
-- outra versao -- `20261205090000_hold_events_orfaos.sql`. O corpo e o mesmo; o
-- ledger `public.schema_migrations` tem a versao antiga e nao a do repositorio,
-- entao a fila de migrations continuaria tentando reaplicar um arquivo que ja
-- rodou.
--
-- Esta migration so alinha o ledger com o que ja esta aplicado: nenhuma DDL.
-- Idempotente: se a linha ja existir, nao faz nada.
-- O ledger public.schema_migrations nasce em 20250101000000_versioning.sql (e no
-- harness so depois do bootstrap), entao num banco criado do zero ele ainda pode
-- nao existir aqui -- nesse caso nao ha o que alinhar.
do $$
begin
  if to_regclass('public.schema_migrations') is null then
    raise notice 'ledger public.schema_migrations ainda nao existe; nada a alinhar';
    return;
  end if;

  insert into public.schema_migrations (version, name, checksum)
  select '20261205010000',
         '20261205010000_hold_events_orfaos.sql',
         coalesce((select checksum from public.schema_migrations
                    where version = '20261205090000'), '')
   where not exists (select 1 from public.schema_migrations where version = '20261205010000')
     and exists (select 1 from public.schema_migrations where version = '20261205090000');
end $$;
