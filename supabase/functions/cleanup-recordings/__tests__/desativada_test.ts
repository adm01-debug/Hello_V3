// Nenhuma gravacao se apaga: 410 para qualquer chamada, e nenhum caminho de exclusao no codigo.
import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { handler } from '../index.ts';

Deno.test('cleanup-recordings: cron, administrador e anonimo recebem 410', async () => {
  const chamadas: Record<string, string>[] = [{}, { Authorization: 'Bearer qualquer' }];
  for (const cabecalhos of chamadas) {
    const res = handler(new Request('http://localhost/x', { method: 'POST', headers: cabecalhos }));
    assertEquals(res.status, 410);
    assertEquals((await res.json()).code, 'DESATIVADA');
  }
});

Deno.test('cleanup-recordings: sem chamada de exclusao no codigo', async () => {
  const fonte = await Deno.readTextFile(new URL('../index.ts', import.meta.url));
  assertEquals(/\.delete\(|\.remove\(|createClient/.test(fonte), false);
});
