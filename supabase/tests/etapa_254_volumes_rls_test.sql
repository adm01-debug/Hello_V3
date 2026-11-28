-- Sonda somente leitura: volumes das listas longas (etapa 254).
DO $$
DECLARE
  n_camp int; n_conv int; n_msg int; n_alert int; n_sess int; n_cont int;
BEGIN
  SELECT count(*) INTO n_camp FROM dialer_campaigns;
  SELECT count(*) INTO n_conv FROM conversations;
  SELECT count(*) INTO n_msg FROM conversation_messages;
  SELECT count(*) INTO n_alert FROM security_alerts;
  SELECT count(*) INTO n_sess FROM call_sessions;
  SELECT count(*) INTO n_cont FROM contacts;
  RAISE NOTICE 'VOLUME campanhas=% conversas=% mensagens=% alertas=% sessoes=% contatos=%',
    n_camp, n_conv, n_msg, n_alert, n_sess, n_cont;
END $$;
