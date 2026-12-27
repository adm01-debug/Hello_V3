-- Volta de 20261227060000_avaliacao_nasce_rascunho.sql: a versao da 20261204320000.
--
-- NAO e migration e nenhum workflow roda este arquivo: e para uma emergencia, com decisao do dono.
-- ATENCAO: `score-call` e `auto-scorecard` voltam a pagar a IA e a perder a avaliacao na gravacao.
begin;
create or replace function public.call_scorecards_valida_transicao()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then
    return new;
  end if;
  if new.status = 'submitted' and (tg_op = 'INSERT' or old.status = 'draft') then
    return new;
  end if;
  if not public.is_admin_or_supervisor() then
    raise exception 'Somente supervisor ou admin altera uma avaliacao ja enviada'
      using errcode = '42501';
  end if;
  return new;
end;
$$;
commit;
