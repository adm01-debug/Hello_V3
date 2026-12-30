// Testes Deno para voip-quality-alerts-summary
import { loadSync } from 'https://deno.land/std@0.224.0/dotenv/mod.ts';
loadSync({ allowEmptyValues: true, examplePath: "" });
import { assertEquals, assertExists } from 'https://deno.land/std@0.224.0/assert/mod.ts';

const SUPABASE_URL = Deno.env.get('VITE_SUPABASE_URL') ?? Deno.env.get('SUPABASE_URL') ?? '';

// Os testes de contrato da mesma suite semeiam "https://test.invalid" para nao
// tocar a rede. Com os arquivos rodando em paralelo o valor lido aqui pode ser
// esse: sem esta lista o teste tentava resolver o DNS e quebrava a suite inteira.
const URL_FALSA = /^(https:\/\/)?(test\.invalid|example\.(com|invalid|org)|localhost)/i;
const ehEnderecoDeTeste = (u: string | undefined) => !u || URL_FALSA.test(u) || u.includes('mock.supabase.co');
const ANON = Deno.env.get('VITE_SUPABASE_PUBLISHABLE_KEY') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const FN_URL = `${SUPABASE_URL}/functions/v1/voip-quality-alerts-summary`;

async function call(opts: { period?: string; auth?: string | null } = {}) {
  const url = new URL(FN_URL);
  if (opts.period) url.searchParams.set('period', opts.period);
  const headers: Record<string, string> = { apikey: ANON };
  if (opts.auth !== null) headers['Authorization'] = opts.auth ?? `Bearer ${ANON}`;
  const res = await fetch(url.toString(), { headers });
  const text = await res.text();
  return { status: res.status, headers: res.headers, body: text ? JSON.parse(text) : null };
}

Deno.test('voip-quality-alerts-summary: exige Authorization', async () => {
  if (ehEnderecoDeTeste(SUPABASE_URL)) return;
  const r = await call({ auth: null });
  assertEquals(r.status, 401);
  assertEquals(r.body.error, 'Unauthorized');
});

Deno.test('voip-quality-alerts-summary: aceita period válido', async () => {
  if (ehEnderecoDeTeste(SUPABASE_URL)) return;
  for (const p of ['day', 'week', 'month']) {
    const r = await call({ period: p });
    assertEquals([200, 401].includes(r.status), true);
  }
});

Deno.test('voip-quality-alerts-summary: rejeita period inválido', async () => {
  if (ehEnderecoDeTeste(SUPABASE_URL)) return;
  const r = await call({ period: 'forever' });
  assertEquals([400, 401].includes(r.status), true);
});

Deno.test('voip-quality-alerts-summary: responde com x-request-id', async () => {
  if (ehEnderecoDeTeste(SUPABASE_URL)) return;
  const r = await call({ auth: null });
  assertExists(r.headers.get('x-request-id'));
});
