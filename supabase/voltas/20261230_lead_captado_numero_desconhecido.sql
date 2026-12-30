-- Volta da migration 20261230153000_lead_captado_numero_desconhecido.sql (E296).
--
-- Tira o gatilho, a funcao e o tipo `lead.captado` da lista do destino `singu`.
-- Nao apaga dado de negocio: o gatilho so publica, nunca grava em `call_sessions`.
-- Eventos ja publicados ficam na outbox/fila de falha para auditoria.

drop trigger if exists z_lead_captado_publica on public.call_sessions;
drop function if exists public.publica_lead_captado();

-- `unnest` so tem escopo dentro do FROM: na clausula WHERE acima ele nao e coluna
-- (foi o "column unnest does not exist" que reprovou a volta). O alias `t` resolve.
update public.evento_destinos
   set tipos = (select array_agg(distinct t.tipo order by t.tipo)
                  from unnest(evento_destinos.tipos) as t(tipo)
                 where t.tipo <> 'lead.captado')
 where nome = 'singu'
   and 'lead.captado' = any (tipos);