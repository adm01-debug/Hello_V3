// O que nao pode acontecer aqui: link entregue sem permissao ou sem registro da escuta.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { type Dependencias, handler, VALIDADE_SEGUNDOS } from "../index.ts";

const ID = "11111111-1111-4111-8111-111111111111";
const LINK = "https://exemplo.invalid/arquivo?token=x";

function pedir(corpo: unknown = { gravacao_id: ID }): Request {
  return new Request("http://localhost/functions/v1/ouvir-gravacao", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer x" },
    body: JSON.stringify(corpo),
  });
}

function montar(
  registro: { data?: unknown; error?: unknown },
  outras: Partial<Dependencias> = {},
) {
  const passos: string[] = [];
  const deps: Dependencias = {
    // deno-lint-ignore no-explicit-any
    autenticar: (() => Promise.resolve({
      user: { id: "u1" },
      supabase: {
        rpc: (nome: string, args: { p_gravacao: string }) => {
          passos.push(`${nome}:${args.p_gravacao}`);
          return Promise.resolve({ data: null, error: null, ...registro });
        },
      },
    })) as any,
    arquivo: () => { passos.push("arquivo"); return Promise.resolve({ caminho: "recordings/b.webm" }); },
    assinar: (_c, s) => { passos.push(`assinar:${s}`); return Promise.resolve(LINK); },
    ...outras,
  };
  return { deps, passos };
}

Deno.test("permitido: registra a escuta e so entao entrega o link de 60 s", async () => {
  const { deps, passos } = montar({ data: { permitido: true, escuta_id: "e1" } });
  const res = await handler(pedir(), deps);
  assertEquals(res.status, 200);
  assertEquals(await res.json(), { url: LINK, expira_em_segundos: 60, escuta_id: "e1" });
  assertEquals(VALIDADE_SEGUNDOS, 60);
  assertEquals(passos, ["arquivo", "assinar:60", `gravacao_registrar_escuta:${ID}`]);
  assertEquals(res.headers.get("Cache-Control"), "no-store");
});

Deno.test("sem permissao: 403 e nenhum link no corpo", async () => {
  const { deps } = montar({ data: { permitido: false, motivo: "SEM_PERMISSAO", escuta_id: "e2" } });
  const res = await handler(pedir(), deps);
  const corpo = await res.text();
  assertEquals(res.status, 403);
  assertEquals(JSON.parse(corpo).code, "SEM_PERMISSAO");
  assertEquals(corpo.includes("token="), false);
});

Deno.test("falha ao registrar: 500 e nenhum link", async () => {
  const { deps } = montar({ error: new Error("banco fora") });
  const res = await handler(pedir(), deps);
  const corpo = await res.text();
  assertEquals(res.status, 500);
  assertEquals(corpo.includes("token="), false);
  assertEquals(corpo.includes("banco fora"), false);
});

Deno.test("resposta inesperada do banco nao vira permissao", async () => {
  for (const data of [null, {}, { permitido: "true" }]) {
    const res = await handler(pedir(), montar({ data }).deps);
    assertEquals(res.status, 403);
    await res.body?.cancel();
  }
});

Deno.test("arquivo ausente: 404 SEM_AUDIO e nada registrado como ouvido", async () => {
  const { deps, passos } = montar({ data: { permitido: true } }, { assinar: () => Promise.resolve(null) });
  const res = await handler(pedir(), deps);
  assertEquals(res.status, 404);
  assertEquals((await res.json()).code, "SEM_AUDIO");
  assertEquals(passos, ["arquivo"]);
});

Deno.test("sem caminho utilizavel: 404 e o armazenamento nem e consultado", async () => {
  const { deps, passos } = montar({ data: { permitido: true } }, { arquivo: () => Promise.resolve({ caminho: null }) });
  const res = await handler(pedir(), deps);
  assertEquals([res.status, (await res.json()).code], [404, "SEM_AUDIO"]);
  assertEquals(passos, []);
});

Deno.test("gravacao inexistente: 404; id invalido: 422; GET: 405; sem sessao: 401", async () => {
  const semLinha = await handler(pedir(), montar({}, { arquivo: () => Promise.resolve(null) }).deps);
  assertEquals(semLinha.status, 404);
  assertEquals((await semLinha.json()).code, "NAO_ENCONTRADA");

  const invalido = await handler(pedir({ gravacao_id: "1 or 1=1" }), montar({}).deps);
  assertEquals(invalido.status, 422);
  await invalido.body?.cancel();

  const get = await handler(new Request("http://localhost/x"), montar({}).deps);
  assertEquals(get.status, 405);
  await get.body?.cancel();

  const { deps } = montar({}, {
    // deno-lint-ignore no-explicit-any
    autenticar: (() => Promise.resolve(new Response("{}", { status: 401 }))) as any,
  });
  const anonimo = await handler(pedir(), deps);
  assertEquals(anonimo.status, 401);
  await anonimo.body?.cancel();
});

Deno.test("publicada antes da migration: 500, sem consultar o armazenamento nem devolver link", async () => {
  const ausente = Object.assign(new Error("Could not find the function"), { code: "PGRST202" });
  const { deps, passos } = montar({ error: ausente }, { arquivo: () => Promise.reject(ausente) });
  const res = await handler(pedir(), deps);
  assertEquals([res.status, (await res.text()).includes("http")], [500, false]);
  assertEquals(passos, []);
});
