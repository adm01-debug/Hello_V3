/**
 * E296 ? a ligacao recebida de numero desconhecido vira lead captado no
 * contrato `lead.captado@1`, sem passar pelo Bitrix.
 *
 * Aqui, sem banco nem rede: o que o produtor do Hello manda passa pelo
 * recebedor do kit com o contrato ligado (modo `bloquear`), e o que sai
 * continua sendo um envelope v1 valido com HMAC conferido pelo recebedor.
 */
import { assert, assertEquals } from 'jsr:@std/assert@1';
import { cabecalhosAssinados } from './assinatura.ts';
import { criarHandlerRecebedor, type CaixaDeEntrada } from './eventos.ts';

const SEGREDO = 'segredo-de-teste-sem-valor-em-producao';
const SESSION_ID = '44444444-4444-4444-8444-444444444444';

/** O que `public.publica_lead_captado()` grava: origem 'hello', telefone so digitos, campanha da ligacao. */
function eventoDoHello(telefone: string) {
  return {
    evento_id: '55555555-5555-4555-8555-555555555555',
    tipo: 'lead.captado',
    versao: 1,
    origem: 'hello',
    ocorrido_em: '2027-01-01T12:00:00Z',
    chave_negocio: `lead:${SESSION_ID}:captado`,
    ids: { lead_captado_id: SESSION_ID, hello_call_session_id: SESSION_ID },
    dados: {
      captado_em: '2027-01-01T12:00:00Z',
      origem_sistema: 'hello',
      canal: 'telefone',
      telefone,
      campanha: 'ligacao-recebida',
      nome: null,
    },
  };
}

async function entregar(corpo: unknown) {
  const recebidos: string[] = [];
  const caixa: CaixaDeEntrada = {
    receber(e) {
      recebidos.push(`${e.tipo}@${e.versao ?? 1}:${e.ids.lead_captado_id}`);
      return Promise.resolve(true);
    },
  };
  const handler = criarHandlerRecebedor({ segredos: [SEGREDO], caixa, modoContrato: 'exigir' });
  const texto = JSON.stringify(corpo);
  const res = await handler(new Request('http://local/eventos-inbox', {
    method: 'POST',
    headers: await cabecalhosAssinados(SEGREDO, texto),
    body: texto,
  }));
  return { status: res.status, corpo: await res.json(), recebidos };
}

Deno.test('E296: lead.captado do Hello entra no contrato v1 com contrato bloqueante', async () => {
  const r = await entregar(eventoDoHello('11987654321'));
  assertEquals(r.status, 200);
  assertEquals(r.corpo, { ok: true, repetido: false });
  assertEquals(r.recebidos, [`lead.captado@1:${SESSION_ID}`]);
});

Deno.test('E296: numero com DDD+55 entra inteiro e sem pontuacao, como o produtor manda', async () => {
  const r = await entregar(eventoDoHello('5511987654321'));
  assertEquals(r.status, 200);
  assertEquals(r.recebidos.length, 1);
});

Deno.test('E296: nome ausente nao quebra o contrato (ligacao de desconhecido nao tem nome)', async () => {
  const corpo = eventoDoHello('11987654321');
  delete (corpo.dados as Record<string, unknown>).nome;
  const r = await entregar(corpo);
  assertEquals(r.status, 200);
});

Deno.test('E296: telefone curto demais e recusado pelo contrato antes de virar lead', async () => {
  const r = await entregar(eventoDoHello('123456'));
  assertEquals(r.status, 422);
  assert(!('ok' in r.corpo) || r.corpo.ok !== true);
  assertEquals(r.recebidos, []);
});

Deno.test('E296: envelope sem assinatura valida nao vira lead', async () => {
  const texto = JSON.stringify(eventoDoHello('11987654321'));
  const res = await criarHandlerRecebedor({
    segredos: [SEGREDO],
    caixa: { receber: () => Promise.resolve(true) },
    modoContrato: 'exigir',
  })(new Request('http://local/eventos-inbox', {
    method: 'POST',
    headers: await cabecalhosAssinados('outro-segredo', texto),
    body: texto,
  }));
  assertEquals(res.status, 401);
});
