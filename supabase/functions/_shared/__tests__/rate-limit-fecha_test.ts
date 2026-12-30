/**
 * Etapa 012: rate limit que falha fechado nas edges que gastam dinheiro.
 *
 * Se a checagem de rate limit cair (RPC `check_rate_limit` fora do ar, banco
 * indisponivel), o caminho antigo (`onError: 'allow'`, o padrao) deixava a edge
 * seguir - e cada chamada paga modelo de IA. A regra vale para toda edge que
 * fala com provedor de IA; este teste le os arquivos para que uma edge nova
 * sem `onError: 'deny'` apareca aqui em vez de aparecer na fatura.
 */
import { assert, assertEquals } from 'jsr:@std/assert@1';

const DIR = new URL('../../', import.meta.url);

// Desde a migracao para o contrato 422 o handler pode morar em `handler.ts` (o
// index.ts fica so com `serve(handler)`), entao ler so index.ts deixava a
// chamada de IA de 8 edges invisivel para este teste.
async function fonteDaEdge(nome: string): Promise<string | null> {
  const partes: string[] = [];
  for (const arquivo of ['index.ts', 'handler.ts']) {
    try {
      partes.push(await Deno.readTextFile(new URL(`${nome}/${arquivo}`, DIR)));
    } catch (erro) {
      if (!(erro instanceof Deno.errors.NotFound)) throw erro;
    }
  }
  return partes.length ? partes.join('\n') : null;
}

async function edgesComIA(): Promise<string[]> {
  const encontradas: string[] = [];
  for await (const item of Deno.readDir(DIR)) {
    if (!item.isDirectory || item.name.startsWith('_') || item.name === '__tests__') continue;
    const fonte = await fonteDaEdge(item.name);
    if (fonte === null) continue;
    if (!/openrouter|ai-gateway|ai-chat|gemini-|gpt-4o|claude-/.test(fonte)) continue;
    encontradas.push(item.name);
  }
  return encontradas.sort();
}

Deno.test('toda edge que paga IA tem teto de requisicoes', async () => {
  const edges = await edgesComIA();
  assert(edges.length >= 10, `esperava pelo menos 10 edges de IA, achei ${edges.length}`);
  // G140: cinco edges falavam com a IA sem teto nenhum. O teste antigo pulava
  // justamente quem nao tinha `checkRateLimitDB`, entao o esquecimento passava
  // verde; agora ele e o que reprova.
  const semTeto: string[] = [];
  for (const edge of edges) {
    const fonte = (await fonteDaEdge(edge)) ?? '';
    if (!fonte.includes('checkRateLimitDB(')) semTeto.push(edge);
  }
  assertEquals(semTeto, [], `edges pagas sem teto de requisicoes: ${semTeto.join(', ')}`);
});

Deno.test('toda edge que paga IA fecha o rate limit quando a checagem cai', async () => {
  const edges = await edgesComIA();
  assert(edges.length >= 10, `esperava pelo menos 10 edges de IA, achei ${edges.length}`);
  const semDeny: string[] = [];
  for (const edge of edges) {
    const fonte = (await fonteDaEdge(edge)) ?? '';
    if (!fonte.includes("onError: 'deny'")) semDeny.push(edge);
  }
  assertEquals(semDeny, [], `edges pagas sem onError:'deny': ${semDeny.join(', ')}`);
});
