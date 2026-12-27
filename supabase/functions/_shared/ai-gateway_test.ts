/**
 * Trava o provedor do chat de IA: DeepSeek, so no Flash e com o raciocinio desligado.
 * Trocar qualquer um dos tres muda a fatura, entao precisa quebrar aqui antes.
 */
import { assert, assertEquals } from 'jsr:@std/assert@1';
import { AI_CHAT_DEFAULTS, AI_CHAT_MODEL, AI_CHAT_URL } from './ai-gateway.ts';

const DIR = new URL('../', import.meta.url);

/** Recurso que o DeepSeek nao oferece: embeddings e PDF embutido na mensagem. */
const FICAM_NO_OPENROUTER = ['embed-kb-article', 'ocr-virtual-fax'];

async function fontesDasEdges(): Promise<Array<{ nome: string; fonte: string }>> {
  const fontes: Array<{ nome: string; fonte: string }> = [];
  for await (const item of Deno.readDir(DIR)) {
    if (!item.isDirectory || item.name.startsWith('_')) continue;
    // Desde a migracao para o contrato 422 o handler pode morar em `handler.ts`
    // (o index.ts fica so com `serve(handler)`), entao ler so index.ts perdia a
    // chamada de IA de 8 edges.
    const partes: string[] = [];
    for (const arquivo of ['index.ts', 'handler.ts']) {
      try {
        partes.push(await Deno.readTextFile(new URL(`${item.name}/${arquivo}`, DIR)));
      } catch (erro) {
        if (!(erro instanceof Deno.errors.NotFound)) throw erro;
      }
    }
    if (partes.length) fontes.push({ nome: item.name, fonte: partes.join('\n') });
  }
  return fontes.sort((a, b) => a.nome.localeCompare(b.nome));
}

Deno.test('chat de IA: endereco do DeepSeek, modelo Flash e raciocinio desligado', () => {
  assertEquals(AI_CHAT_URL, 'https://api.deepseek.com/chat/completions');
  assertEquals(AI_CHAT_MODEL, 'deepseek-flash');
  assertEquals(AI_CHAT_DEFAULTS, { model: 'deepseek-flash', thinking: { type: 'disabled' } });
});

Deno.test('chat de IA: so embeddings e PDF continuam no OpenRouter', async () => {
  const noOpenRouter = (await fontesDasEdges())
    .filter(({ fonte }) => /openrouter\.ai|OPENROUTER_API_KEY/.test(fonte))
    .map(({ nome }) => nome);
  assertEquals(noOpenRouter, FICAM_NO_OPENROUTER);
});

Deno.test('chat de IA: toda edge usa o ponto unico, sem endereco nem modelo proprio', async () => {
  const doChat = (await fontesDasEdges()).filter(({ fonte }) => /ai-(gateway|chat)\.ts|DEEPSEEK_API_KEY|deepseek/.test(fonte));
  assert(doChat.length >= 20, `esperava pelo menos 20 edges de chat, achei ${doChat.length}`);
  const foraDoPadrao = doChat
    .filter(({ fonte }) =>
      !(fonte.includes('conversarComIa(') || (fonte.includes('AI_CHAT_URL,') && fonte.includes('...AI_CHAT_DEFAULTS,'))) ||
      /api\.deepseek\.com|deepseek-[a-z]|\bmodel:|\bthinking:/.test(fonte)
    )
    .map(({ nome }) => nome);
  assertEquals(foraDoPadrao, []);
});

Deno.test('chat de IA: cada edge pede vaga no teto do dia com o proprio nome', async () => {
  const trocadas = (await fontesDasEdges()).flatMap(({ nome, fonte }) =>
    [...fonte.matchAll(/conversarComIa\(\s*([^,\s]+)/g)].filter((m) => m[1].slice(1, -1) !== nome).map((m) => `${nome}: ${m[1]}`)
  );
  assertEquals(trocadas, []);
});
