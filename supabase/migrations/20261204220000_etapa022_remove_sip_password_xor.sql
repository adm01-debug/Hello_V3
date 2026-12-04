-- Etapa 022 -- remove o XOR e a coluna `sip_password_encrypted` de `voip_trunks`.
--
-- Contexto (docs/qa/04-PLANO.md, etapa 022): a senha do tronco era "cifrada" com XOR
-- tendo a service_role como chave e o literal `fallback-key` como fallback. XOR com
-- chave repetida nao e cifra: o prefixo do JWT (`eyJhbGciOi...`) e texto conhecido, o
-- que entrega os primeiros bytes da chave; rotacionar a service_role tornaria todas as
-- senhas ilegiveis. A etapa 020 levou a senha para o Vault (`voip_trunk_secret_*` +
-- `vault_secret_name`) e a edge passou a ler de la.
--
-- Medido em producao em 2026-12-05 antes de remover:
--   select count(*) filter (where vault_secret_name is not null) com_cofre,
--          count(*) filter (where sip_password_encrypted is not null) com_xor
--     from voip_trunks;
--   -> 1 / 1, e o valor decifrado do cofre e identico ao da coluna legada.
-- Ou seja: nenhuma senha existe SO na coluna antiga -- remover nao perde dado.
--
-- A edge `_shared/sip-secret.ts` perdeu `xorCifrar`/`xorDecifrar` na mesma PR: gravar
-- sem Vault agora falha com mensagem clara em vez de cair numa cifra quebrada.
--
-- Guard: aborta se algum tronco tiver senha legada e nenhum segredo no cofre -- nesse
-- caso a linha precisa ser regravada por quem administra a telefonia antes desta
-- migration, e apagar a coluna destruiria a unica copia.
--
-- Reversao: recria a coluna vazia (`add column sip_password_encrypted text`). O valor
-- nao volta, e nao deve: ele vivia no cofre no momento da remocao.

do $$
declare v_orfaos int;
begin
  select count(*) into v_orfaos
    from public.voip_trunks
   where sip_password_encrypted is not null
     and vault_secret_name is null;

  if v_orfaos > 0 then
    raise exception 'etapa 022: % tronco(s) com senha legada e sem segredo no Vault; regrave a senha desses troncos antes de remover a coluna', v_orfaos;
  end if;
end;
$$;

alter table public.voip_trunks drop column if exists sip_password_encrypted;
