#!/usr/bin/env node
// Etapa 021 (A-070) — move as senhas de tronco SIP do XOR antigo para o Vault.
//
// A senha antiga esta em voip_trunks.sip_password_encrypted (XOR base64 com a
// SUPABASE_SERVICE_ROLE_KEY como chave). Decifrar exige a chave viva, por isso
// este script e rodado pelo dono e nao por migration SQL.
//
// O que faz, por tronco com vault_secret_name nulo:
//   1. decifra o XOR;
//   2. recusa gravar se o resultado nao for texto imprimivel (senha corrompida);
//   3. grava no Vault via vault.create_secret/update_secret;
//   4. preenche voip_trunks.vault_secret_name;
//   5. nunca apaga sip_password_encrypted e nunca imprime a senha.
//
// Uso:
//   SUPABASE_DB_URL='postgres://...' SUPABASE_SERVICE_ROLE_KEY='...' \
//     node scripts/migracao-vault-trunks/migrar.mjs [--dry-run]
//
// Sem SUPABASE_DB_URL o script falha: nao existe host padrao (A-115).

import pg from "pg";

const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const DSN = process.env.SUPABASE_DB_URL;
const DRY = process.argv.includes("--dry-run");

function falhar(msg) {
  console.error(`erro: ${msg}`);
  process.exit(1);
}

if (!DSN) falhar("SUPABASE_DB_URL nao definida (o script nao tem host padrao)");
if (!SERVICE_KEY) falhar("SUPABASE_SERVICE_ROLE_KEY nao definida: sem ela o XOR nao pode ser decifrado");

function xorDecifrar(cipher) {
  const bytes = Buffer.from(cipher, "base64");
  const chave = Buffer.from(SERVICE_KEY, "utf8");
  const out = Buffer.alloc(bytes.length);
  for (let i = 0; i < bytes.length; i++) out[i] = bytes[i] ^ chave[i % chave.length];
  return out.toString("utf8");
}

function textoImprimivel(valor) {
  return valor.length > 0 && [...valor].every((c) => {
    const n = c.codePointAt(0);
    return n >= 32 && n !== 127;
  });
}

const client = new pg.Client({ connectionString: DSN });
await client.connect();

try {
  const { rows } = await client.query(
    `select id, name, sip_password_encrypted
       from public.voip_trunks
      where vault_secret_name is null
        and sip_password_encrypted is not null
      order by created_at`,
  );

  console.log(`troncos pendentes: ${rows.length}`);

  let ok = 0;
  let pulados = 0;

  for (const t of rows) {
    let senha;
    try {
      senha = xorDecifrar(t.sip_password_encrypted);
    } catch (e) {
      console.log(`- ${t.id} (${t.name}): PULADO — base64 invalido (${e.message})`);
      pulados++;
      continue;
    }

    if (!textoImprimivel(senha)) {
      console.log(`- ${t.id} (${t.name}): PULADO — decifra nao produziu texto imprimivel`);
      pulados++;
      continue;
    }

    // A senha literal (import de dados de teste) nao esta em XOR: se o valor
    // bruto for igual ao cifrado, o campo guarda texto claro de origem.
    const nome = `sip_trunk_${t.id}`;

    if (DRY) {
      console.log(`- ${t.id} (${t.name}): MIGRARIA para ${nome}`);
      ok++;
      continue;
    }

    await client.query("begin");
    try {
      const existe = await client.query("select id from vault.secrets where name = $1", [nome]);
      if (existe.rowCount === 0) {
        await client.query(
          "select vault.create_secret($1, $2, $3)",
          [senha, nome, `Senha do tronco ${t.name} (etapa 021)`],
        );
      } else {
        await client.query(
          "select vault.update_secret($1, $2, $3, $4)",
          [existe.rows[0].id, senha, nome, `Senha do tronco ${t.name} (etapa 021)`],
        );
      }
      await client.query("update public.voip_trunks set vault_secret_name = $1 where id = $2", [nome, t.id]);
      await client.query("commit");
      console.log(`- ${t.id} (${t.name}): ok (${senha.length} caracteres)`);
      ok++;
    } catch (e) {
      await client.query("rollback");
      console.log(`- ${t.id} (${t.name}): FALHOU — ${e.message}`);
      pulados++;
    }
  }

  console.log(`\nmigrados: ${ok} · pulados: ${pulados}${DRY ? " · modo dry-run (nada gravado)" : ""}`);
  process.exit(pulados > 0 ? 2 : 0);
} finally {
  await client.end();
}
