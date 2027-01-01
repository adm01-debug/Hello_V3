-- Teto diario de IA: chatbot e reescrita de WhatsApp sobem de 20 (padrao) para 100 usos por dia, somando a empresa.
--
-- As duas funcoes passam a pedir vaga em `ia_reservar` (PR 1064). Sao de uso continuo no atendimento, e 20 por dia
-- travaria a equipe. Decisao do dono em 31/12/2026.
--
-- So acrescenta: valor que o administrador ja tenha posto para uma delas fica como esta. Idempotente.
-- Quando a chave nao existe, nasce com o mesmo padrao da 20261227050000 e as duas funcoes em 100: aplicar esta
-- migration antes daquela, ou num banco cujo apply parou no meio, deixava o chatbot recusando tudo pelo padrao
-- de `ia_reservar()` sem linha (nenhuma vaga), e o ensaio do banco novo reprovava.
-- `padrao` segue 20: subir o padrao valeria para qualquer funcao nova e aumentaria gasto sem decisao.
-- Volta: supabase/voltas/20261231_teto_ia_chatbot_whatsapp.sql
do $$
begin
  insert into public.system_settings (key, value, description)
  values ('ia_teto_diario',
          '{"padrao": 20, "funcoes": {"chatbot-respond": 100, "whatsapp-rewrite": 100}}'::jsonb,
          'Chamadas de IA por funcao e por dia. `padrao` vale para quem nao esta em `funcoes`. Zero desliga a funcao.')
  on conflict (key) do nothing;

  update public.system_settings
     set value = jsonb_set(value, '{funcoes}',
           '{"chatbot-respond": 100, "whatsapp-rewrite": 100}'::jsonb || coalesce(value -> 'funcoes', '{}'::jsonb))
   where key = 'ia_teto_diario'
     and jsonb_typeof(value) = 'object'
     and jsonb_typeof(coalesce(value -> 'funcoes', '{}'::jsonb)) = 'object';

  if not found then
    raise exception 'ia_teto_diario fora do formato: `value` precisa ser um objeto JSON com `funcoes` objeto';
  end if;
end $$;