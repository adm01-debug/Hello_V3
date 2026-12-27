/** Escolha do provedor de IA: ordem por configuracao, reserva quando falta chave ou resposta, e mensagem clara. */
import { assertEquals, assertRejects } from 'jsr:@std/assert@1';
import { conversarComIa, IaIndisponivelError } from './ai-chat.ts';

const DS = 'https://api.deepseek.com/chat/completions';
const OR = 'https://openrouter.ai/api/v1/chat/completions';
const LITE = 'google/gemini-2.5-flash-lite';

interface Envio { url: string; chave: string | null; corpo: Record<string, unknown> }

/** `respostas`: por endereco, o status devolvido; 'queda' = sem resposta. */
function simular(ambiente: Record<string, string>, respostas: Record<string, number | 'queda'> = {}) {
  const envios: Envio[] = [];
  return {
    envios,
    opcoes: {
      reservar: () => Promise.resolve(true),
      ler: (nome: string) => ambiente[nome],
      enviar: (url: string, init: RequestInit) => {
        envios.push({ url, chave: new Headers(init.headers).get('authorization'), corpo: JSON.parse(String(init.body)) });
        const r = respostas[url] ?? 200;
        return r === 'queda' ? Promise.reject(new DOMException('prazo', 'TimeoutError')) : Promise.resolve(new Response('{}', { status: r }));
      },
    },
  };
}
const MSG = { messages: [{ role: 'user', content: 'oi' }] };
const AMBAS = { DEEPSEEK_API_KEY: 'ds', OPENROUTER_API_KEY: 'or' };

Deno.test('sem a chave da DeepSeek, o OpenRouter atende', async () => {
  const { envios, opcoes } = simular({ DEEPSEEK_API_KEY: '  ', OPENROUTER_API_KEY: 'or' });
  const { resposta, modelo } = await conversarComIa('teste', MSG, opcoes);
  assertEquals([resposta.status, modelo], [200, LITE]);
  assertEquals(envios, [{ url: OR, chave: 'Bearer or', corpo: { ...MSG, model: LITE } }]);
});

Deno.test('com a chave, a DeepSeek assume sozinha, no Flash e sem raciocinio', async () => {
  const { envios, opcoes } = simular(AMBAS);
  const { modelo } = await conversarComIa('teste', MSG, opcoes);
  assertEquals(modelo, 'deepseek-flash');
  assertEquals(envios, [{ url: DS, chave: 'Bearer ds', corpo: { ...MSG, model: 'deepseek-flash', thinking: { type: 'disabled' } } }]);
});

for (const falha of [401, 402, 429, 500, 'queda'] as const) {
  Deno.test(`DeepSeek falhou (${falha}): a reserva atende`, async () => {
    const { envios, opcoes } = simular(AMBAS, { [DS]: falha });
    const { modelo } = await conversarComIa('teste', MSG, opcoes);
    assertEquals([modelo, envios.map((e) => e.url)], [LITE, [DS, OR]]);
  });
}

Deno.test('a ordem vem da configuracao, e quem fica fora dela nao e chamado', async () => {
  const invertida = simular({ ...AMBAS, AI_CHAT_PROVEDORES: 'OpenRouter, deepseek' }, { [OR]: 500 });
  await conversarComIa('teste', MSG, invertida.opcoes);
  assertEquals(invertida.envios.map((e) => e.url), [OR, DS]);

  const so = simular({ ...AMBAS, AI_CHAT_PROVEDORES: 'deepseek' }, { [DS]: 500 });
  await assertRejects(() => conversarComIa('teste', MSG, so.opcoes), IaIndisponivelError, 'não respondeu agora');
  assertEquals(so.envios.map((e) => e.url), [DS]);
});

Deno.test('o modelo da reserva troca por configuracao', async () => {
  const { envios, opcoes } = simular({ OPENROUTER_API_KEY: 'or', AI_CHAT_MODELO_RESERVA: ' outro/modelo ' });
  assertEquals((await conversarComIa('teste', MSG, opcoes)).modelo, 'outro/modelo');
  assertEquals(envios[0].corpo.model, 'outro/modelo');
});

Deno.test('ninguem atendeu: a mensagem diz o que falta', async () => {
  const semChave = simular({});
  await assertRejects(() => conversarComIa('teste', MSG, semChave.opcoes), IaIndisponivelError, 'sem chave de acesso');
  assertEquals(semChave.envios.length, 0);
  await assertRejects(() => conversarComIa('teste', MSG, simular(AMBAS, { [DS]: 'queda', [OR]: 503 }).opcoes), IaIndisponivelError, 'não respondeu agora');
  await assertRejects(() => conversarComIa('teste', MSG, simular(AMBAS, { [DS]: 402, [OR]: 402 }).opcoes), IaIndisponivelError, 'créditos');
  await assertRejects(() => conversarComIa('teste', MSG, simular({ OPENROUTER_API_KEY: 'or' }, { [OR]: 401 }).opcoes), IaIndisponivelError, 'sem chave de acesso');
  await assertRejects(() => conversarComIa('teste', MSG, simular(AMBAS, { [DS]: 401, [OR]: 402 }).opcoes), IaIndisponivelError, 'não respondeu agora');
  await assertRejects(() => conversarComIa('teste', MSG, simular({ ...AMBAS, AI_CHAT_PROVEDORES: 'toString,outro' }).opcoes), IaIndisponivelError, 'sem chave de acesso');
});

Deno.test('sem vaga no teto do dia, ou sem conseguir contar, ninguem e chamado', async () => {
  const pedidos: string[] = [];
  const cheio = simular(AMBAS);
  await assertRejects(() => conversarComIa('score-call', MSG, { ...cheio.opcoes, reservar: (f) => (pedidos.push(f), Promise.resolve(false)) }), IaIndisponivelError, 'limite de uso');
  assertEquals([pedidos, cheio.envios.length], [['score-call'], 0]);

  const semBanco = simular(AMBAS);
  await assertRejects(() => conversarComIa('score-call', MSG, { ...semBanco.opcoes, reservar: () => Promise.reject(new Error('fora')) }), IaIndisponivelError, 'conferir o limite');
  assertEquals(semBanco.envios.length, 0);
});

Deno.test('sem chave nenhuma nao gasta vaga, e a reserva por falha usa uma so', async () => {
  let vagas = 0;
  const contar = { reservar: () => (vagas += 1, Promise.resolve(true)) };
  await assertRejects(() => conversarComIa('teste', MSG, { ...simular({}).opcoes, ...contar }), IaIndisponivelError);
  assertEquals(vagas, 0);
  await conversarComIa('teste', MSG, { ...simular(AMBAS, { [DS]: 500 }).opcoes, ...contar });
  assertEquals(vagas, 1);
});

Deno.test('insistir tenta de novo no mesmo provedor antes de passar ao proximo', async () => {
  const { opcoes } = simular({ DEEPSEEK_API_KEY: 'ds', OPENROUTER_API_KEY: 'or' });
  const original = globalThis.fetch;
  const chamados: string[] = [];
  globalThis.fetch = ((url: string) => {
    chamados.push(url);
    return Promise.resolve(new Response('{}', { status: url === DS ? 503 : 200 }));
  }) as typeof fetch;
  try {
    const { modelo } = await conversarComIa('teste-insistir', MSG, { ...opcoes, enviar: undefined, insistir: true });
    assertEquals([modelo, chamados], [LITE, [DS, DS, DS, OR]]);
    chamados.length = 0;
    await conversarComIa('teste-sem-insistir', MSG, { ...opcoes, enviar: undefined });
    assertEquals(chamados, [DS, OR]);
  } finally {
    globalThis.fetch = original;
  }
});
