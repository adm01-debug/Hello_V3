/**
 * Verificacao de assercao WebAuthn (ES256) no servidor.
 *
 * Antes desta correcao a edge apenas conferia se o `credential_id` existia
 * na tabela e emitia um magic link. Nao verificava assinatura, desafio nem
 * origem — ou seja, quem conhecesse um `credential_id` valido entrava na
 * conta correspondente sem possuir a passkey. Aqui a assercao precisa
 * fechar criptograficamente contra a chave publica registrada.
 */

export class WebAuthnError extends Error {
  constructor(message: string, readonly code: string) {
    super(message);
    this.name = "WebAuthnError";
  }
}

export function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const b64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export interface AssertionInput {
  clientDataJSON: string;
  authenticatorData: string;
  signature: string;
  /** Desafio esperado, em base64url, exatamente como foi enviado ao browser. */
  challengeEsperado: string;
  /** Chave publica registrada (SPKI DER em base64url). */
  publicKey: string;
  /** Origens aceitas (ex.: https://hello-v3.vercel.app). */
  origensPermitidas: string[];
}

export interface AssertionResultado {
  signCount: number;
  origem: string;
}

/**
 * Valida a assercao e lanca `WebAuthnError` em qualquer desvio.
 * Retorna o signCount para detectar clonagem de autenticador.
 */
export async function verificarAssercao(
  input: AssertionInput,
): Promise<AssertionResultado> {
  const clientDataBytes = base64UrlToBytes(input.clientDataJSON);
  let clientData: { type?: string; challenge?: string; origin?: string };
  try {
    clientData = JSON.parse(new TextDecoder().decode(clientDataBytes));
  } catch {
    throw new WebAuthnError("clientDataJSON invalido", "client_data_malformado");
  }

  if (clientData.type !== "webauthn.get") {
    throw new WebAuthnError(
      `tipo de cerimonia inesperado: ${clientData.type}`,
      "tipo_invalido",
    );
  }

  const challenge = clientData.challenge ?? "";
  if (!constantTimeEqual(challenge, input.challengeEsperado)) {
    throw new WebAuthnError("desafio nao corresponde", "challenge_invalido");
  }

  const origem = clientData.origin ?? "";
  if (!input.origensPermitidas.includes(origem)) {
    throw new WebAuthnError(`origem nao permitida: ${origem}`, "origem_invalida");
  }

  const authData = base64UrlToBytes(input.authenticatorData);
  if (authData.length < 37) {
    throw new WebAuthnError("authenticatorData truncado", "auth_data_invalido");
  }

  // rpIdHash (32 bytes) deve bater com o RP configurado (o host).
  const rpIdHash = authData.slice(0, 32);
  const hostEsperado = hostDaOrigem(origem);
  const hashEsperado = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(hostEsperado)),
  );
  if (!bufEqual(rpIdHash, hashEsperado)) {
    throw new WebAuthnError("rpIdHash nao corresponde", "rp_id_invalido");
  }

  const flags = authData[32];
  const userPresent = (flags & 0x01) !== 0;
  const userVerified = (flags & 0x04) !== 0;
  if (!userPresent) {
    throw new WebAuthnError("presenca do usuario nao confirmada", "up_ausente");
  }
  if (!userVerified) {
    throw new WebAuthnError(
      "verificacao do usuario nao confirmada",
      "uv_ausente",
    );
  }

  const view = new DataView(authData.buffer, authData.byteOffset, authData.byteLength);
  const signCount = view.getUint32(33, false);

  // Assinatura cobre authenticatorData || SHA256(clientDataJSON).
  const clientDataHash = new Uint8Array(
    await crypto.subtle.digest("SHA-256", clientDataBytes),
  );
  const assinado = new Uint8Array(authData.length + clientDataHash.length);
  assinado.set(authData, 0);
  assinado.set(clientDataHash, authData.length);

  const chave = await importarChavePublica(input.publicKey);
  // WebAuthn manda a assinatura ECDSA em DER (como o autenticador a produz); o
  // crypto.subtle do Deno so aceita o par r||s cru de 64 bytes. Mandar o DER
  // direto fazia a verificacao recusar TODA assinatura real de aparelho.
  const valida = await crypto.subtle.verify(
    { name: "ECDSA", hash: "SHA-256" },
    chave,
    derParaCru(base64UrlToBytes(input.signature)),
    assinado,
  );
  if (!valida) {
    throw new WebAuthnError("assinatura invalida", "assinatura_invalida");
  }

  return { signCount, origem };
}

/** Tamanho do par r||s da curva P-256: 32 bytes para cada metade. */
const TAMANHO_HALVE = 32;

/**
 * Converte a assinatura ECDSA em DER (SEQUENCE { INTEGER r, INTEGER s }) para o
 * formato cru r||s que o crypto.subtle espera. Os inteiros do DER podem vir
 * com zero a esquerda para nao virar negativo e podem ser menores que 32 bytes
 * quando o numero comeca com zero binario; ambos os casos sao normalizados.
 */
export function derParaCru(der: Uint8Array): Uint8Array<ArrayBuffer> {
  // Formato cru (r||s, 64 bytes): o crypto.subtle do runtime ja entrega assim.
  // O aparelho real manda DER; as duas formas sao aceitas porque as duas sao
  // assinaturas ECDSA P-256 legais sobre os mesmos bytes assinados.
  if (der.length === TAMANHO_HALVE * 2 && der[0] !== 0x30) return new Uint8Array(der);

  if (der.length < 2 || der[0] !== 0x30) {
    throw new WebAuthnError("assinatura nao esta em DER", "assinatura_invalida");
  }

  // Long form: o tamanho da SEQUENCE pode vir em 1 ou 3 bytes (0x81/0x82).
  let pos = 1;
  let tamSequencia = der[pos];
  if (tamSequencia & 0x80) {
    const bytesTamanho = tamSequencia & 0x7f;
    if (bytesTamanho < 1 || bytesTamanho > 2 || der.length < pos + 1 + bytesTamanho) {
      throw new WebAuthnError("tamanho da assinatura ilegivel", "assinatura_invalida");
    }
    tamSequencia = 0;
    for (let i = 0; i < bytesTamanho; i++) {
      tamSequencia = (tamSequencia << 8) | der[pos + 1 + i];
    }
    pos += 1 + bytesTamanho;
  } else {
    pos += 1;
  }
  if (tamSequencia !== der.length - pos) {
    throw new WebAuthnError("tamanho da assinatura nao confere", "assinatura_invalida");
  }

  const lerInteiro = (): Uint8Array => {
    if (pos + 2 > der.length || der[pos] !== 0x02) {
      throw new WebAuthnError("inteiro da assinatura ausente", "assinatura_invalida");
    }
    const tam = der[pos + 1];
    const inicio = pos + 2;
    if (inicio + tam > der.length || tam === 0) {
      throw new WebAuthnError("inteiro da assinatura truncado", "assinatura_invalida");
    }
    let valor = der.slice(inicio, inicio + tam);
    pos = inicio + tam;
    // Zero de sinal do DER (inteiro que viraria negativo) sai antes do padding.
    while (valor.length > TAMANHO_HALVE && valor[0] === 0x00) {
      valor = valor.slice(1);
    }
    if (valor.length > TAMANHO_HALVE) {
      throw new WebAuthnError("inteiro da assinatura maior que P-256", "assinatura_invalida");
    }
    const cheio = new Uint8Array(new ArrayBuffer(TAMANHO_HALVE));
    cheio.set(valor, TAMANHO_HALVE - valor.length);
    return cheio;
  };

  const r = lerInteiro();
  const s = lerInteiro();
  if (pos !== der.length) {
    throw new WebAuthnError("sobra dado na assinatura", "assinatura_invalida");
  }

  const cru = new Uint8Array(new ArrayBuffer(TAMANHO_HALVE * 2));
  cru.set(r, 0);
  cru.set(s, TAMANHO_HALVE);
  return cru;
}

async function importarChavePublica(publicKey: string): Promise<CryptoKey> {
  let spki: Uint8Array<ArrayBuffer>;
  try {
    spki = base64UrlToBytes(publicKey);
  } catch {
    throw new WebAuthnError("chave publica ilegivel", "public_key_invalida");
  }
  if (spki.length === 0) {
    throw new WebAuthnError("chave publica vazia", "public_key_invalida");
  }
  try {
    return await crypto.subtle.importKey(
      "spki",
      spki,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["verify"],
    );
  } catch {
    throw new WebAuthnError("chave publica nao e P-256/SPKI", "public_key_invalida");
  }
}

function hostDaOrigem(origem: string): string {
  try {
    return new URL(origem).hostname;
  } catch {
    throw new WebAuthnError(`origem malformada: ${origem}`, "origem_invalida");
  }
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function bufEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
