-- Volta de 20261230120000_lead_captado_do_hello.sql
update public.evento_destinos
   set tipos = array_remove(tipos, 'lead.captado')
 where nome = 'singu';
drop trigger if exists z_lead_captado_publica on public.call_sessions;
drop function if exists public.publica_lead_captado();
