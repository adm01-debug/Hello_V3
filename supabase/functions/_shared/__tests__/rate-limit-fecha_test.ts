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

async function edgesComIA(): Promise<string[]> {
  const encontradas: string[] = [];
  for await (const item of Deno.readDir(DIR)) {
    if (!item.isDirectory || item.name.startsWith('_') || item.name === '__tests__') continue;
    let fonte: string;
    try {
      fonte = await Deno.readTextFile(new URL(`${item.name}/index.ts`, DIR));
    } catch {
      continue;
    }
    if (!/openrouter|ai-gateway|gemini-|gpt-4o|claude-/.test(fonte)) continue;
    if (!fonte.includes('checkRateLimitDB')) continue;
    encontradas.push(item.name);
  }
  return encontradas.sort();
}

Deno.test('toda edge que paga IA fecha o rate limit quando a checagem cai', async () => {
  const edges = await edgesComIA();
  assert(edges.length >= 10, `esperava pelo menos 10 edges de IA, achei ${edges.length}`);
  const semDeny: string[] = [];
  for (const edge of edges) {
    const fonte = await Deno.readTextFile(new URL(`${edge}/index.ts`, DIR));
    if (!fonte.includes("onError: 'deny'")) semDeny.push(edge);
  }
  assertEquals(semDeny, [], `edges pagas sem onError:'deny': ${semDeny.join(', ')}`);
});
