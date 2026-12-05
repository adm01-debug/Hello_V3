// Etapa 020 — a senha do tronco SIP sai do XOR e vai para o Vault.
//
// O esquema antigo (XOR em base64 com a service_role como chave) guardava a senha
// "cifrada" na propria tabela: quem tem service_role le a tabela E a chave, ou seja,
// nao havia protecao nenhuma. Aqui a senha mora no Vault (pgcrypto, AES-GCM), com uma
// chave que so o banco conhece, e a edge le pelo RPC que valida o papel do chamador.
//
// Etapa 022 — o XOR saiu. A senha so existe no Vault: gravar usa `gravarNoVault` e ler
// usa `lerDoVault`. Tronco sem segredo no Vault responde "sem credencial" e o front
// pede para regravar, em vez de aceitar uma cifra cujo prefixo de chave e texto
// conhecido. A coluna `sip_password_encrypted` foi removida pela migration da etapa 022.

export const VAULT_PREFIX = "sip_trunk_";

export function nomeDoSegredo(trunkId: string): string {
  return `${VAULT_PREFIX}${trunkId}`;
}

/** Nome usado no Vault. Derivado do id (uuid) para ser unico e reversivel. */
export function idDoNomeDoSegredo(nome: string): string | null {
  if (!nome.startsWith(VAULT_PREFIX)) return null;
  const id = nome.slice(VAULT_PREFIX.length);
  return /^[0-9a-f-]{36}$/i.test(id) ? id : null;
}

interface ClienteVault {
  // deno-lint-ignore no-explicit-any
  rpc: (fn: string, args?: Record<string, unknown>) => PromiseLike<{ data: any; error: any }>;
}

/** Cria ou atualiza o segredo do tronco. Idempotente. */
export async function gravarNoVault(
  cliente: ClienteVault,
  trunkId: string,
  senha: string,
  descricao = "Senha do tronco SIP (etapa 020)",
): Promise<void> {
  const nome = nomeDoSegredo(trunkId);
  const { error } = await cliente.rpc("voip_trunk_secret_upsert", {
    p_nome: nome,
    p_valor: senha,
    p_descricao: descricao,
  });
  if (error) throw new Error(`vault: ${error.message ?? error}`);
}

/** Le e decifra o segredo do tronco. Devolve null quando nao existe. */
export async function lerDoVault(cliente: ClienteVault, trunkId: string): Promise<string | null> {
  const { data, error } = await cliente.rpc("voip_trunk_secret_read", {
    p_nome: nomeDoSegredo(trunkId),
  });
  if (error) throw new Error(`vault: ${error.message ?? error}`);
  return typeof data === "string" && data.length > 0 ? data : null;
}

export async function apagarDoVault(cliente: ClienteVault, trunkId: string): Promise<void> {
  const { error } = await cliente.rpc("voip_trunk_secret_delete", {
    p_nome: nomeDoSegredo(trunkId),
  });
  if (error) throw new Error(`vault: ${error.message ?? error}`);
}

/**
 * Resolve a senha em claro de um tronco pelo Vault. Devolve `{ senha, origem }` ou
 * `null` quando o tronco nao tem segredo gravado (etapa 022: sem caminho legado).
 */
export async function resolverSenhaDoTrunk(
  cliente: ClienteVault,
  trunk: { id: string; vault_secret_name?: string | null },
): Promise<{ senha: string; origem: "vault" } | null> {
  if (!trunk.vault_secret_name) return null;
  const doVault = await lerDoVault(cliente, trunk.id);
  return doVault ? { senha: doVault, origem: "vault" } : null;
}
