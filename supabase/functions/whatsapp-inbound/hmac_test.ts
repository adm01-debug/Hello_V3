import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { hmacHex } from '../_shared/webhook-signature.ts';

const URL_ = 'https://cfmlmcdyjuotqobjapng.supabase.co/functions/v1/whatsapp-inbound';
const CORPO = JSON.stringify({ message_id: 'msg-hmac-1', from: '5511988887777', message: 'oi' });

function comAmbiente(vars: Record<string, string | undefined>): () => void {
  const antes: Record<string, string | undefined> = {};
  for (const k of Object.keys(vars)) {
    antes[k] = Deno.env.get(k);
    if (vars[k] === undefined) Deno.env.delete(k);
    else Deno.env.set(k, vars[k]!);
  }
  return () => {
    for (const k of Object.keys(vars)) {
      if (antes[k] === undefined) Deno.env.delete(k);
      else Deno.env.set(k, antes[k]!);
    }
  };
}

function post(headers: Record<string, string>): Request {
  return new Request(URL_, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: CORPO,
  });
}

const SEGREDO = 'segredo';
const semBanco = { SUPABASE_URL: undefined, SUPABASE_SERVICE_ROLE_KEY: undefined };

async function responder(segredo: string | undefined, headers: Record<string, string>): Promise<Response> {
  // Sem banco: quem passa da assinatura para no 500, e nada e gravado.
  const restaurar = comAmbiente({ WAVOIP_WEBHOOK_SECRET: segredo, ...semBanco });
  try {
    const { handler } = await import('./index.ts');
    return await handler(post(headers));
  } finally {
    restaurar();
  }
}

for (const [caso, segredo, headers] of [
  ['assinatura errada', SEGREDO, { 'x-signature': 'nao-e-a-assinatura' }],
  ['assinatura feita com outro segredo', SEGREDO, { 'x-signature': hmacHex(CORPO, 'outro') }],
  ['assinatura de outro corpo', SEGREDO, { 'x-signature': hmacHex(CORPO + ' ', SEGREDO) }],
  ['sem cabecalho de assinatura', SEGREDO, {}],
  ['segredo nao cadastrado', undefined, { 'x-signature': hmacHex(CORPO, '') }],
  ['segredo vazio', '', { 'x-signature': hmacHex(CORPO, '') }],
  ['segredo nao cadastrado e sem cabecalho', undefined, {}],
] as [string, string | undefined, Record<string, string>][]) {
  Deno.test(`whatsapp-inbound: ${caso} devolve 401`, async () => {
    const res = await responder(segredo, headers);
    assertEquals(res.status, 401);
    assertEquals((await res.json()).code, 'invalid_signature');
  });
}

Deno.test('whatsapp-inbound: assinatura correta passa pela verificacao', async () => {
  for (const sinal of [hmacHex(CORPO, SEGREDO), `sha256=${hmacHex(CORPO, SEGREDO)}`]) {
    const res = await responder(SEGREDO, { 'x-signature': sinal });
    assertEquals(res.status, 500);
    await res.body?.cancel();
  }
});
