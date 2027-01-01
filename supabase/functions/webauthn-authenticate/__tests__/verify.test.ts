// Prova que o verificador de assercao WebAuthn realmente barra o ataque
// que existia: antes, quem conhecesse um credential_id valido recebia um
// magic link da conta. Aqui geramos um par de chaves P-256 real, assinamos
// uma assercao valida e depois a mutamos de todas as formas relevantes.

import {
  assert,
  assertEquals,
  assertRejects,
  assertThrows,
} from "https://deno.land/std@0.208.0/assert/mod.ts";
import {
  base64UrlToBytes,
  derParaCru,
  verificarAssercao,
  WebAuthnError,
} from "../verify.ts";

const ORIGEM = "https://hello-v3.vercel.app";
const RP_ID = "hello-v3.vercel.app";
const CHALLENGE = "desafio-de-teste-1234567890";

function b64url(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

interface Fixture {
  publicKey: string;
  assertion: {
    clientDataJSON: string;
    authenticatorData: string;
    signature: string;
  };
  privateKey: CryptoKey;
}

async function criarFixture(opts?: {
  origin?: string;
  challenge?: string;
  flags?: number;
}): Promise<Fixture> {
  const par = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"],
  ) as CryptoKeyPair;

  const spki = await crypto.subtle.exportKey("spki", par.publicKey);

  const clientData = JSON.stringify({
    type: "webauthn.get",
    challenge: opts?.challenge ?? CHALLENGE,
    origin: opts?.origin ?? ORIGEM,
  });
  const clientDataBytes = new TextEncoder().encode(clientData);

  const rpIdHash = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(RP_ID)),
  );
  const authData = new Uint8Array(new ArrayBuffer(37));
  authData.set(rpIdHash, 0);
  authData[32] = opts?.flags ?? 0x05; // UP + UV
  new DataView(authData.buffer).setUint32(33, 7, false);

  const clientHash = new Uint8Array(
    await crypto.subtle.digest("SHA-256", clientDataBytes),
  );
  const assinado = new Uint8Array(authData.length + clientHash.length);
  assinado.set(authData, 0);
  assinado.set(clientHash, authData.length);

  const sig = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    par.privateKey,
    assinado,
  );

  return {
    publicKey: b64url(spki),
    privateKey: par.privateKey,
    assertion: {
      clientDataJSON: b64url(clientDataBytes),
      authenticatorData: b64url(authData),
      // O browser manda DER; o runtime de teste entrega o formato cru r||s.
      signature: b64url(cruParaDer(new Uint8Array(sig))),
    },
  };
}

function entrada(fx: Fixture, over: Record<string, unknown> = {}) {
  return {
    ...fx.assertion,
    challengeEsperado: CHALLENGE,
    publicKey: fx.publicKey,
    origensPermitidas: [ORIGEM],
    ...over,
  };
}

Deno.test("verify: assercao legitima e aceita e devolve signCount", async () => {
  const fx = await criarFixture();
  const r = await verificarAssercao(entrada(fx));
  assertEquals(r.signCount, 7);
  assertEquals(r.origem, ORIGEM);
});

Deno.test("verify: assinatura de OUTRA chave e rejeitada", async () => {
  // O coracao do ataque antigo: possuir o credential_id nao basta.
  const legitima = await criarFixture();
  const atacante = await criarFixture();
  await assertRejects(
    () =>
      verificarAssercao(
        entrada(legitima, { signature: atacante.assertion.signature }),
      ),
    WebAuthnError,
    "assinatura invalida",
  );
});

Deno.test("verify: desafio diferente e rejeitado (replay)", async () => {
  const fx = await criarFixture();
  await assertRejects(
    () => verificarAssercao(entrada(fx, { challengeEsperado: "outro-desafio" })),
    WebAuthnError,
    "desafio nao corresponde",
  );
});

Deno.test("verify: origem estranha e rejeitada (phishing)", async () => {
  const fx = await criarFixture({ origin: "https://evil.example.com" });
  await assertRejects(
    () => verificarAssercao(entrada(fx)),
    WebAuthnError,
    "origem nao permitida",
  );
});

Deno.test("verify: sem verificacao do usuario (UV) e rejeitado", async () => {
  const fx = await criarFixture({ flags: 0x01 }); // UP sem UV
  await assertRejects(
    () => verificarAssercao(entrada(fx)),
    WebAuthnError,
    "verificacao do usuario nao confirmada",
  );
});

Deno.test("verify: tipo de cerimonia errado e rejeitado", async () => {
  const fx = await criarFixture();
  const clientData = b64url(
    new TextEncoder().encode(
      JSON.stringify({
        type: "webauthn.create",
        challenge: CHALLENGE,
        origin: ORIGEM,
      }),
    ),
  );
  await assertRejects(
    () => verificarAssercao(entrada(fx, { clientDataJSON: clientData })),
    WebAuthnError,
  );
});

Deno.test("verify: authenticatorData truncado e rejeitado", async () => {
  const fx = await criarFixture();
  await assertRejects(
    () =>
      verificarAssercao(entrada(fx, { authenticatorData: b64url(new Uint8Array(10)) })),
    WebAuthnError,
    "authenticatorData truncado",
  );
});

Deno.test("verify: chave publica ilegivel e rejeitada", async () => {
  const fx = await criarFixture();
  await assertRejects(
    () => verificarAssercao(entrada(fx, { publicKey: b64url(new Uint8Array([1, 2, 3])) })),
    WebAuthnError,
    "chave publica nao e P-256/SPKI",
  );
});

// ---------------------------------------------------------------------------
// AUT-3: o aparelho real manda a assinatura em DER, nao no formato cru que o
// crypto.subtle aceita. Antes desta correcao, TODO login por passkey de aparelho
// de verdade era recusado com "assinatura invalida".
// ---------------------------------------------------------------------------

/** Cru r||s (64 bytes) -> DER SEQUENCE { INTEGER r, INTEGER s }. */
function cruParaDer(cru: Uint8Array): Uint8Array {
  const inteiro = (valor: Uint8Array): number[] => {
    let i = 0;
    while (i < valor.length - 1 && valor[i] === 0x00) i++;
    const corpo = Array.from(valor.slice(i));
    // inteiro do DER e com sinal: primeiro bit ligado ganha zero na frente.
    if (corpo[0] & 0x80) corpo.unshift(0x00);
    return [0x02, corpo.length, ...corpo];
  };
  const r = inteiro(cru.slice(0, 32));
  const s = inteiro(cru.slice(32));
  const corpo = [...r, ...s];
  return new Uint8Array([0x30, corpo.length, ...corpo]);
}

async function assinaturaDer(
  opts?: { origin?: string; challenge?: string },
): Promise<{
  publicKey: string;
  assertion: { clientDataJSON: string; authenticatorData: string; signature: string };
  cru: Uint8Array;
}> {
  const par = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"],
  ) as CryptoKeyPair;
  const spki = await crypto.subtle.exportKey("spki", par.publicKey);

  const clientDataBytes = new TextEncoder().encode(JSON.stringify({
    type: "webauthn.get",
    challenge: opts?.challenge ?? CHALLENGE,
    origin: opts?.origin ?? ORIGEM,
  }));
  const rpIdHash = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(RP_ID)),
  );
  const authData = new Uint8Array(new ArrayBuffer(37));
  authData.set(rpIdHash, 0);
  authData[32] = 0x05;
  new DataView(authData.buffer).setUint32(33, 3, false);
  const clientHash = new Uint8Array(await crypto.subtle.digest("SHA-256", clientDataBytes));
  const assinado = new Uint8Array(authData.length + clientHash.length);
  assinado.set(authData, 0);
  assinado.set(clientHash, authData.length);

  const cru = new Uint8Array(
    await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, par.privateKey, assinado),
  );
  return {
    publicKey: b64url(spki),
    cru,
    assertion: {
      clientDataJSON: b64url(clientDataBytes),
      authenticatorData: b64url(authData),
      signature: b64url(cruParaDer(cru)),
    },
  };
}

Deno.test("verify: assinatura em DER, como o aparelho real manda, e aceita", async () => {
  const fx = await assinaturaDer();
  const r = await verificarAssercao({
    ...fx.assertion,
    challengeEsperado: CHALLENGE,
    publicKey: fx.publicKey,
    origensPermitidas: [ORIGEM],
  });
  assertEquals(r.signCount, 3);
});

Deno.test("verify: assinatura em DER de outra chave e rejeitada", async () => {
  const legitima = await assinaturaDer();
  const atacante = await assinaturaDer();
  await assertRejects(
    () => verificarAssercao({
      ...legitima.assertion,
      signature: atacante.assertion.signature,
      challengeEsperado: CHALLENGE,
      publicKey: legitima.publicKey,
      origensPermitidas: [ORIGEM],
    }),
    WebAuthnError,
    "assinatura invalida",
  );
});

Deno.test("derParaCru: assinatura que nao e DER e recusada", () => {
  assertThrows(
    () => derParaCru(new Uint8Array([0x01, 0x02, 0x03])),
    WebAuthnError,
    "assinatura nao esta em DER",
  );
});

Deno.test("derParaCru: zero de sinal e tamanho menor que 32 sao normalizados", () => {
  // r = 0x80 seguido de 31 zeros (vira negativo no DER: ganha 0x00 na frente)
  // e s = 0x01 (inteiro de 1 byte, precisa ir para o fim dos 32 bytes).
  const r = [0x02, 33, 0x00, 0x80, ...new Array(31).fill(0x00)];
  const s = [0x02, 1, 0x01];
  const corpo = [...r, ...s];
  const cru = derParaCru(new Uint8Array([0x30, corpo.length, ...corpo]));
  assertEquals(cru.length, 64);
  assertEquals(cru[0], 0x80);
  assertEquals([...cru.slice(1, 32)], new Array(31).fill(0x00));
  assertEquals([...cru.slice(32, 63)], new Array(31).fill(0x00));
  assertEquals(cru[63], 0x01);
});

Deno.test("verify: base64url decodifica corretamente", () => {
  const bytes = base64UrlToBytes("AAECAw");
  assertEquals([...bytes], [0, 1, 2, 3]);
  assert(bytes instanceof Uint8Array);
});
