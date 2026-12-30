-- Volta de 20261229200000_discagem_decidida_no_banco.sql: devolve a reivindicacao
-- sem a consulta a pode_discar (a funcao pode_discar fica no banco, sem uso).
--
-- NAO e migration e nenhum workflow roda este arquivo. So com ordem do dono.
create or replace function public.claim_next_dialer_contact(p_campaign_id uuid)
returns setof public.dialer_queue
language sql
security definer
set search_path = public
as $$
  update public.dialer_queue q
     set status = 'dialing',
         attempts = q.attempts + 1,
         last_attempt_at = now()
   where q.id = (
     select dq.id
       from public.dialer_queue dq
      where dq.campaign_id = p_campaign_id
        and dq.status = 'pending'
        and (dq.next_attempt_at is null or dq.next_attempt_at <= now())
        and auth.uid() is not null
      order by dq.priority desc, dq.created_at asc
        for update skip locked
      limit 1
   )
  returning q.*;
$$;

-- Contato que a reivindicacao nova afastou por bloqueio volta ao texto anterior
-- (ela era a unica que gravava esses motivos em result_notes).
update public.dialer_queue
   set result_notes = null
 where result_notes ~ '^(Número na lista|Número vazio|Titular pediu|Fora do hor)';