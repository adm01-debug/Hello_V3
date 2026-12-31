\set ON_ERROR_STOP on
begin;
-- Em producao o singu assina lead.captado e ligacao.registrada; aqui ele entra
-- com contato.criado para o teste medir a publicacao do contato.
update public.evento_destinos set ativo = true,
       tipos = array['lead.captado','ligacao.registrada','contato.criado']
 where nome = 'singu';

create or replace function public.t_recusa() returns trigger language plpgsql as $t$
begin
  if new.tipo in ('ligacao.registrada','contato.criado') then
    raise exception 'barramento fora (teste)' using errcode = '08006';
  end if;
  return new;
end; $t$;
create trigger t_recusa before insert on public.outbox for each row execute function public.t_recusa();

insert into public.call_sessions (id, caller_phone, status, direction, started_at)
values ('b1111111-0000-4000-8000-000000000001', '(11) 93333-2222', 'completed', 'inbound', now() - interval '3 min');
select '1-ligacao-gravou' as prova, count(*) = 1 as ok from public.call_sessions where id='b1111111-0000-4000-8000-000000000001';
select '1-falha-registrada' as prova, count(*)>=1 as ok from public.evento_publicacao_falha
 where tipo='ligacao.registrada' and chave_negocio='ligacao:b1111111-0000-4000-8000-000000000001' and motivo='gatilho_falhou';

insert into public.contacts (id, phone, name, created_at)
values ('b2222222-0000-4000-8000-000000000002', '11944445555', 'Contato de teste', now());
select '2-contato-gravou' as prova, count(*) = 1 as ok from public.contacts where id='b2222222-0000-4000-8000-000000000002';
select '2-falha-registrada' as prova, count(*)>=1 as ok from public.evento_publicacao_falha
 where tipo='contato.criado' and chave_negocio='contato:b2222222-0000-4000-8000-000000000002' and motivo='gatilho_falhou';

drop trigger t_recusa on public.outbox;
drop function public.t_recusa();

insert into public.call_sessions (id, caller_phone, agent_name, status, direction, started_at)
values ('b3333333-0000-4000-8000-000000000003', '(11) 97777-6666', 'Ana', 'completed', 'inbound', now() - interval '2 min');
update public.call_sessions set agent_name='Ana' where id='b3333333-0000-4000-8000-000000000003' and false;
select '3-publica-normal' as prova, count(*) = 1 as ok from public.outbox where chave_unica='ligacao:b3333333-0000-4000-8000-000000000003';

insert into public.contacts (id, phone, name, created_at)
values ('b4444444-0000-4000-8000-000000000004', '11955556666', 'Outro contato', now());
select '4-publica-contato' as prova, count(*) = 1 as ok from public.outbox where chave_unica='contato:b4444444-0000-4000-8000-000000000004';

select '5-campos-ligacao' as prova, (dados ? 'telefone' and dados ? 'origem_sistema' and dados ? 'status' and dados ? 'duracao_segundos' and dados ? 'agente' and dados ? 'iniciada_em') as ok
  from public.outbox where chave_unica='ligacao:b3333333-0000-4000-8000-000000000003';
select '6-campos-contato' as prova, (dados ? 'telefone' and dados ? 'nome' and dados ? 'origem' and dados ? 'criado_em') as ok
  from public.outbox where chave_unica='contato:b4444444-0000-4000-8000-000000000004';
select '7-entregas-criadas' as prova, count(*) >= 1 as ok from public.outbox_entregas e
  join public.outbox o on o.evento_id = e.evento_id where o.chave_unica='ligacao:b3333333-0000-4000-8000-000000000003';
rollback;