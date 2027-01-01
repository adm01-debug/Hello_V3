-- Volta de 20261231131500_teto_ia_chatbot_whatsapp.sql.
--
-- NAO e migration e nenhum workflow roda este arquivo: e para uma emergencia, com decisao do dono.
-- Tira as duas funcoes de `funcoes`; elas voltam ao `padrao` (20). A chave fica.
begin;
update public.system_settings
   set value = value #- '{funcoes,chatbot-respond}' #- '{funcoes,whatsapp-rewrite}'
 where key = 'ia_teto_diario'
   and jsonb_typeof(value) = 'object';
commit;