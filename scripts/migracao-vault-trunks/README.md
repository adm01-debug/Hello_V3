# Migrar senhas de tronco SIP para o Vault (etapa 021)

O `voip_trunks.sip_password_encrypted` guardava a senha em **XOR base64** usando a
`SUPABASE_SERVICE_ROLE_KEY` como chave. Isso não é cifra: o prefixo de um JWT é texto
conhecido, então os primeiros bytes da chave saem de qualquer ciphertext. E rotacionar
a chave torna **todas** as senhas ilegíveis, derrubando a telefonia.

O script move as senhas para o Supabase Vault, que é cifrado e auditável.

## Rodar

```bash
SUPABASE_DB_URL='postgres://...' \
SUPABASE_SERVICE_ROLE_KEY='...' \
  node scripts/migracao-vault-trunks/migrar.mjs --dry-run
```

Confira a lista e rode de novo sem `--dry-run`.

## O que ele garante

- **Nada é apagado.** `sip_password_encrypted` fica como está; só `vault_secret_name` é preenchido.
- **Nada é impresso em claro.** O relatório mostra só o tamanho da senha.
- Se a decifra não produzir texto imprimível, o tronco é **pulado** com aviso — nunca grava lixo.
- Cada tronco roda numa transação: falhou, nada mudou.
- Sem `SUPABASE_DB_URL` o script falha. Não existe host de produção embutido (A-115).

## Depois

```sql
select count(*) from public.voip_trunks
 where sip_password_encrypted is not null and vault_secret_name is null;
-- esperado: 0
```

Com 0 pendentes, a etapa 022 pode remover a coluna antiga.
