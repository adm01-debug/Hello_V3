-- E296 -- confirmacao do que ja existe na main: a ligacao recebida de numero
-- desconhecido ja sai do Hello como `lead.captado@1` para o destino `singu`
-- (migration 20261230153000, gatilho z_lead_captado_publica em call_sessions).
-- Nada a mudar de esquema. Esta consulta so confere o estado no banco.
--
-- Esperado: gatilho presente, funcao publica_lead_captado() presente e o
-- destino `singu` assinando `lead.captado` (ativo pode ser false: ligar o
-- envio e decisao do dono, nao desta etapa).
select exists (
         select 1 from pg_trigger
          where tgname = 'z_lead_captado_publica' and not tgisinternal)            as gatilho_presente,
       exists (
         select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'public' and p.proname = 'publica_lead_captado')      as funcao_presente,
       exists (
         select 1 from public.evento_destinos
          where nome = 'singu' and 'lead.captado' = any (tipos))                  as singu_assina_lead_captado,
       (select ativo from public.evento_destinos where nome = 'singu')            as singu_ativo;
