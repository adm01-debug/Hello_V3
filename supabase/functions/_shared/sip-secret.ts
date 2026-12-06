// Etapa 020 — a senha do tronco SIP sai do XOR e vai para o Vault.
//
// O esquema antigo (XOR em base64 com a service_role como chave) guardava a senha
// "cifrada" na propria tabela: quem tem service_role le a tabela E a chave, ou seja,
// nao havia protecao nenhuma. Aqui a senha mora no Vault (pgcrypto, AES-GCM), com uma
// chave que so o banco conhece, e a edge le pelo RPC que valida o papel do chamador.
//
// Compatibilidade: linhas antigas sem `vault_secret_name` continuam sendo lidas pelo
// XOR decifrado com SUPABASE_SERVICE_ROLE_KEY, exatamente como antes, para a etapa 021
// poder migrar os valores sem derrubar chamada em producao. Só essas linhas antigas
// ainda entregam a senha ao navegador (o `sip.js` precisa dela); tronco migrado para o
// Vault so entrega `has_password` e o front recusa conectar com aviso claro.

const LEGACY_FALLBACK = "fallback-key";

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

function chaveLegada(): Uint8Array {
  const segredo = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? LEGACY_FALLBACK;
  return new TextEncoder().encode(segredo);
}

/** Decifra o formato antigo. So para leitura — a escrita nova nunca usa isto. */
export function xorDecifrar(cipher: string): string {
  const bytes = Uint8Array.from(atob(cipher), (c) => c.charCodeAt(0));
  const key = chaveLegada();
  const out = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) out[i] = bytes[i] ^ key[i % key.length];
  return new TextDecoder().decode(out);
}

/** Grava o formato antigo. Existe para os testes e para nao quebrar dado importado. */
export function xorCifrar(plain: string): string {
  const bytes = new TextEncoder().encode(plain);
  const key = chaveLegada();
  const out = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) out[i] = bytes[i] ^ key[i % key.length];
  return btoa(String.fromCharCode(...out));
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
 * Resolve a senha em claro de um tronco, na ordem:
 *   1. Vault (linhas novas / migradas na etapa 021);
 *   2. XOR legado (linhas ainda nao migradas).
 * Devolve `{ senha, origem }` ou `null` quando nao ha nada gravado.
 */
export async function resolverSenhaDoTrunk(
  cliente: ClienteVault,
  trunk: { id: string; vault_secret_name?: string | null; sip_password_encrypted?: string | null },
): Promise<{ senha: string; origem: "vault" | "legado" } | null> {
  if (trunk.vault_secret_name) {
    const doVault = await lerDoVault(cliente, trunk.id);
    if (doVault) return { senha: doVault, origem: "vault" };
  }
  if (trunk.sip_password_encrypted) {
    try {
      return { senha: xorDecifrar(trunk.sip_password_encrypted), origem: "legado" };
    } catch {
      return null;
    }
  }
  return null;
}
