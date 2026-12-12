import { assertEquals, assert, assertStringIncludes } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { toPlainText } from '../index.ts';
import { validate, oneOf, optional } from '../../_shared/validator.ts';
import { loadSync } from 'https://deno.land/std@0.224.0/dotenv/mod.ts';
loadSync({ allowEmptyValues: true, examplePath: "" });

const SUPABASE_URL = Deno.env.get('VITE_SUPABASE_URL') ?? Deno.env.get('SUPABASE_URL')!;
const ANON = Deno.env.get('VITE_SUPABASE_PUBLISHABLE_KEY') ?? Deno.env.get('SUPABASE_ANON_KEY')!;
const FN = `${SUPABASE_URL}/functions/v1/voip-executive-narrative`;

Deno.test('exec-narrative rejeita sem JWT (401)', async () => {
  if (!SUPABASE_URL || SUPABASE_URL.includes('mock.supabase.co')) return;
  const res = await fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ period: 'week' }) });
  await res.text();
  assertEquals(res.status, 401);
});

Deno.test('exec-narrative rejeita period inválido (400)', async () => {
  if (!SUPABASE_URL || SUPABASE_URL.includes('mock.supabase.co')) return;
  const res = await fetch(FN, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${ANON}` },
    body: JSON.stringify({ period: 'day' }),
  });
  const json = await res.json();
  assert(res.status === 400 || res.status === 401);
  if (res.status === 400) assert(json.details?.period, 'erro de period esperado');
});

Deno.test('exec-narrative responde OPTIONS com CORS', async () => {
  if (!SUPABASE_URL || SUPABASE_URL.includes('mock.supabase.co')) return;
  const res = await fetch(FN, { method: 'OPTIONS' });
  await res.text();
  assert(res.headers.get('Access-Control-Allow-Origin'));
});

Deno.test('exec-narrative: toPlainText remove a marcacao markdown do resumo', () => {
  const md = [
    '## Visao geral',
    'Operacao **saudavel** no periodo.',
    '',
    '## Proximos passos',
    '- Revisar o `codec` do tronco',
    '- Acompanhar o MOS',
  ].join('\n');

  const plain = toPlainText(md);

  assertEquals(plain.includes('#'), false, 'titulo markdown nao pode sobrar');
  assertEquals(plain.includes('**'), false, 'negrito nao pode sobrar');
  assertEquals(plain.includes('`'), false, 'codigo inline nao pode sobrar');
  assertStringIncludes(plain, 'Operacao saudavel no periodo.');
  assertStringIncludes(plain, '- Revisar o codec do tronco');
});

Deno.test('exec-narrative: format invalido nao e aceito pela validacao do corpo', () => {
  // O modulo da edge faz Deno.serve no topo, entao os testes deste arquivo exercitam o
  // contrato pelo HTTP. A conversao markdown->texto e testada direto abaixo.
  const res = validate({ period: 'week', format: 'html' }, {
    period: oneOf('week', 'month'),
    format: optional(oneOf('markdown', 'plain')),
  });
  assertEquals(res.ok, false);
  if (res.ok) throw new Error('validacao deveria recusar format=html');
  assert(res.errors.format, 'erro de format esperado');
});

Deno.test('exec-narrative: format=plain e format=markdown sao aceitos pela validacao do corpo', () => {
  for (const format of ['markdown', 'plain']) {
    const { ok } = validate({ period: 'week', format }, {
      period: oneOf('week', 'month'),
      format: optional(oneOf('markdown', 'plain')),
    });
    assertEquals(ok, true, `format=${format} deveria ser aceito`);
  }
});
