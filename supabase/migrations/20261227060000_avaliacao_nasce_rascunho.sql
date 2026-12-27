-- Avaliacao que nasce em rascunho nao passa pela regra de quem altera avaliacao ja enviada.
--
-- O gatilho da 20261204320000 tambem dispara no INSERT, e o rascunho caia na exigencia de administrador ou gestor
-- logado. As funcoes `score-call` e `auto-scorecard` gravam pelo servidor, sem login: a gravacao era recusada
-- depois de a IA ja ter sido paga.
--
-- Nada muda para as pessoas: quem pode inserir continua sendo decidido pela regra da tabela (so administrador e
-- gestor), e mexer em avaliacao enviada continua exigindo os dois, inclusive para o servidor.
-- Idempotente. Volta: supabase/voltas/20261227_avaliacao_nasce_rascunho.sql.
create or replace function public.call_scorecards_valida_transicao()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' and new.status = 'draft' then
    return new;
  end if;

  if tg_op = 'UPDATE' and new.status is not distinct from old.status then
    return new;
  end if;

  -- Envio pelo avaliado.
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

comment on function public.call_scorecards_valida_transicao() is
  'Nascer rascunho e draft->submitted: livres (a RLS decide quem). Qualquer outra mudanca de status exige admin/supervisor.';
