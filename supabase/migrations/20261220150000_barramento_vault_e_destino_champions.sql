-- Barramento promo-tarefas 0.19.28 no Hello: o despachante lê do Vault o segredo
-- do cron e o segredo de cada destino, e o primeiro destino entra em produção.
--
-- Por quê: o Hello não consegue gravar env var nas edges (Management API 403),
-- então o despachante (0.19.28) consulta estas duas funções com service_role.
-- Os valores ficam só no Vault ('promo_eventos_cron_secret' e
-- 'promo_eventos_hmac_champions'); esta migration não contém nenhum segredo.
--
-- Destino 'champions': recebe 'ligacao.registrada' no eventos-inbox do
-- Champions, que grava a ligação no histórico do cliente (Champions,
-- migration 20270216000000). Só ligações com origem_sistema = 'champions'
-- viram registro lá; o resto é recebido e ignorado.
--
-- Funções copiadas de supabase/promo-tarefas/promo_eventos_modelo.sql (4.1b e 4.1c).
-- Reverter: update public.evento_destinos set ativo = false where nome = 'champions';
--           drop function public.eventos_segredo_destino(text);
--           drop function public.eventos_cron_valido(text);

create or replace function public.eventos_cron_valido(p_token text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_token is null or length(p_token) < 32 or to_regclass('vault.decrypted_secrets') is null then
    return false;
  end if;
  return exists (
    select 1 from vault.decrypted_secrets s
     where s.name = 'promo_eventos_cron_secret' and s.decrypted_secret = p_token
  );
end;
$$;
revoke all on function public.eventos_cron_valido(text) from public, anon, authenticated;
grant execute on function public.eventos_cron_valido(text) to service_role;

create or replace function public.eventos_segredo_destino(p_nome text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v text;
begin
  if p_nome is null or p_nome !~ '^PROMO_EVENTOS_[A-Z0-9_]+$'
     or to_regclass('vault.decrypted_secrets') is null
     or not exists (select 1 from public.evento_destinos d where d.segredo_env = p_nome) then
    return null;
  end if;
  select s.decrypted_secret into v
    from vault.decrypted_secrets s
   where s.name = lower(p_nome)
   limit 1;
  return v;
end;
$$;
revoke all on function public.eventos_segredo_destino(text) from public, anon, authenticated;
grant execute on function public.eventos_segredo_destino(text) to service_role;

insert into public.evento_destinos (nome, url, tipos, segredo_env, nome_chave, ativo)
values ('champions',
        'https://usyxfpqlsspldubptrdl.supabase.co/functions/v1/eventos-inbox',
        array['ligacao.registrada'],
        'PROMO_EVENTOS_HMAC_CHAMPIONS',
        'ativa',
        true)
on conflict (nome) do update
   set url = excluded.url, tipos = excluded.tipos,
       segredo_env = excluded.segredo_env, ativo = true;
