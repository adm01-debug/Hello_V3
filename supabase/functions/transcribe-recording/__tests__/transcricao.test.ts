// So transcreve quem pode ouvir, o arquivo e o do banco (nunca o que o cliente mandar), o texto fica
// guardado e nao se paga duas vezes pelo mesmo audio. Toda a rede passa por um fetch falso.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";
import { montarTrechos } from "../trechos.ts";

const ID = "11111111-1111-4111-8111-111111111111";
const LIGACAO = "22222222-2222-4222-8222-222222222222";
const handler = await capturarHandler(() => import("../index.ts"));

type Cenario = {
  chave?: string;
  decisao?: Record<string, unknown>;
  guardados?: unknown[];
  ligacao?: string | null;
  vaga?: Record<string, unknown>;
  caminho?: string | null;
  servico?: () => Response;
  gravou?: boolean;
  /** Banco ainda sem as funcoes das migrations. */
  semBanco?: boolean;
  /** A tarefa agendada no lugar da pessoa: o que esta na fila, e por gravacao o que a reserva responde. */
  tarefa?: { fila?: string[]; tokenVale?: boolean; vagas?: Record<string, Record<string, unknown>>; semArquivo?: string[] };
};
const RESERVA = "33333333-3333-4333-8333-333333333333";

async function transcrever(c: Cenario = {}) {
  const ambiente: Record<string, string | undefined> = {
    SUPABASE_URL: "http://banco.invalid", SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "servico",
    ELEVENLABS_API_KEY: "chave" in c ? c.chave : "x",
  };
  const antes = Object.fromEntries(Object.keys(ambiente).map((k) => [k, Deno.env.get(k)]));
  const aplicar = (v: Record<string, string | undefined>) => {
    for (const [k, x] of Object.entries(v)) x === undefined ? Deno.env.delete(k) : Deno.env.set(k, x);
  };
  aplicar(ambiente);
  const chamadas: string[] = [];
  let gravado: unknown = null;
  let liberada: unknown = null;
  const liberadas: Array<Record<string, unknown>> = [];
  const gravadas: unknown[] = [];
  let pedido: unknown = null;
  let modelo: unknown = null;
  const original = globalThis.fetch;
  globalThis.fetch = (async (alvo: Request | URL | string, init?: RequestInit) => {
    const req = new Request(alvo, init);
    const u = new URL(req.url);
    const json = (d: unknown) => new Response(JSON.stringify(d), { headers: { "Content-Type": "application/json" } });
    chamadas.push(`${req.method} ${u.host === "banco.invalid" ? decodeURIComponent(u.pathname) : u.host}`);
    if (u.host === "api.elevenlabs.io") {
      modelo = (await req.formData()).get("model_id");
      if (c.servico) return c.servico();
      return json({ text: "Bom dia. Oi.", audio_duration_secs: 1.5, words: [
        { text: "Bom", type: "word", start: 0, end: 0.4, speaker_id: "speaker_0" },
        { text: " ", type: "spacing", start: 0.4, end: 0.5, speaker_id: "speaker_0" },
        { text: "dia.", type: "word", start: 0.5, end: 1, speaker_id: "speaker_0" },
        { text: "Oi.", type: "word", start: 1.2, end: 1.5, speaker_id: "speaker_1" },
      ] });
    }
    if (c.semBanco && u.pathname.includes("/rpc/")) {
      return new Response(JSON.stringify({ code: "PGRST202", message: "Could not find the function" }), { status: 404 });
    }
    if (u.pathname.endsWith("/rpc/gravacao_registrar_escuta")) {
      pedido = await req.json();
      return json(c.decisao ?? { permitido: true, escuta_id: ID });
    }
    if (u.pathname.endsWith("/rpc/transcricao_concluir")) { gravado = await req.json(); gravadas.push(gravado); return json(c.gravou ?? true); }
    if (u.pathname.endsWith("/rpc/transcricao_falhar")) { liberada = await req.json(); liberadas.push(liberada as Record<string, unknown>); return new Response(null, { status: 204 }); }
    if (u.pathname.endsWith("/rpc/token_cron_valido")) return json(c.tarefa?.tokenVale ?? true);
    if (u.pathname.endsWith("/rpc/transcricao_pendentes")) return json(c.tarefa?.fila ?? []);
    if (u.pathname.endsWith("/rpc/transcricao_reservar")) {
      const { p_gravacao, p_usuario } = await req.json();
      if (c.tarefa) assertEquals(p_usuario, null);
      return json(c.tarefa?.vagas?.[p_gravacao] ?? c.vaga ?? { situacao: "reservada", reserva: RESERVA });
    }
    if (c.tarefa?.semArquivo && u.pathname.endsWith("/rpc/gravacao_arquivo")) {
      const { p_gravacao } = await req.json();
      return json({ caminho: c.tarefa.semArquivo.includes(p_gravacao) ? null : `recordings/${LIGACAO}/a.webm`, call_session_id: LIGACAO });
    }
    await req.body?.cancel();
    if (u.pathname.endsWith("/rpc/gravacao_arquivo")) {
      return json({ caminho: "caminho" in c ? c.caminho : `recordings/${LIGACAO}/a.webm`, call_session_id: "ligacao" in c ? c.ligacao : LIGACAO });
    }
    if (u.pathname.endsWith("/call_transcriptions")) return json(c.guardados ?? []);
    if (u.pathname === "/auth/v1/user") return json({ id: ID, aud: "authenticated" });
    if (u.pathname.startsWith("/storage/")) return new Response("audio");
    return json([]);
  }) as typeof fetch;
  try {
    const res = await handler(new Request("http://localhost/x", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${c.tarefa ? "ab".repeat(32) : "t"}` },
      body: JSON.stringify(c.tarefa ? { trigger: "cron" } : { recordingId: ID, filePath: "recordings/do-cliente.webm" }),
    }));
    return { status: res.status, corpo: await res.json(), chamadas, gravado, gravadas, liberada, liberadas, pedido, modelo };
  } finally {
    globalThis.fetch = original;
    aplicar(antes);
  }
}

const TRECHOS = [
  { speaker: "speaker_0", text: "Bom dia.", start_time: 0, end_time: 1 },
  { speaker: "speaker_1", text: "Oi.", start_time: 1.2, end_time: 1.5 },
];

Deno.test("com permissao: registra o pedido, usa o arquivo do banco e guarda o texto", async () => {
  const r = await transcrever();
  assertEquals([r.status, r.corpo.success, r.corpo.text], [200, true, "Bom dia.\nOi."]);
  assertEquals(r.pedido, { p_gravacao: ID, p_finalidade: "transcrever" });
  assertEquals(r.modelo, "scribe_v3");
  assertEquals(r.gravado, { p_gravacao: ID, p_reserva: RESERVA, p_trechos: TRECHOS, p_segundos: 1.5 });
  assertEquals(r.liberada, null);
  assertEquals(r.chamadas.filter((c) => c.includes("/storage/")), [
    `GET /storage/v1/object/call-recordings/recordings/${LIGACAO}/a.webm`,
  ]);
  const ordem = (t: string) => r.chamadas.findIndex((c) => c.includes(t));
  assertEquals(ordem("gravacao_registrar_escuta") < ordem("/storage/"), true);
  assertEquals(ordem("transcricao_reservar") < ordem("/storage/"), true);
  assertEquals(ordem("/storage/") < ordem("elevenlabs"), true);
});

Deno.test("gravacao sem ligacao tambem fica guardada", async () => {
  const r = await transcrever({ ligacao: null });
  assertEquals(r.status, 200);
  assertEquals(r.gravado, { p_gravacao: ID, p_reserva: RESERVA, p_trechos: TRECHOS, p_segundos: 1.5 });
});

Deno.test("sem permissao: 403, e o audio nao e baixado nem enviado", async () => {
  const r = await transcrever({ decisao: { permitido: false, motivo: "SEM_PERMISSAO" } });
  assertEquals([r.status, r.corpo.code], [403, "SEM_PERMISSAO"]);
  assertEquals(r.chamadas, ["GET /auth/v1/user", "POST /rest/v1/rpc/gravacao_registrar_escuta"]);
});

Deno.test("publicada antes da migration: 500, sem ler, enviar nem guardar nada", async () => {
  const r = await transcrever({ semBanco: true });
  assertEquals([r.status, r.corpo.success], [500, false]);
  assertEquals(r.chamadas, ["GET /auth/v1/user", "POST /rest/v1/rpc/gravacao_registrar_escuta"]);
});

Deno.test("gravacao inexistente: 404", async () => {
  const r = await transcrever({ decisao: { permitido: false, motivo: "NAO_ENCONTRADA" } });
  assertEquals([r.status, r.corpo.code], [404, "NAO_ENCONTRADA"]);
});

Deno.test("ja transcrita: devolve o texto guardado sem enviar nem pagar de novo", async () => {
  const r = await transcrever({ vaga: { situacao: "pronta" }, guardados: TRECHOS });
  assertEquals([r.status, r.corpo.reaproveitada, r.corpo.text], [200, true, "Bom dia.\nOi."]);
  assertEquals(r.chamadas.some((c) => c.includes("elevenlabs") || c.includes("/storage/")), false);
  assertEquals(r.gravado, null);
});

Deno.test("sem a chave do servico: 503 claro, sem ler o audio", async () => {
  const r = await transcrever({ chave: undefined });
  assertEquals([r.status, r.corpo.code], [503, "UPSTREAM_UNAVAILABLE"]);
  assertEquals(r.chamadas, ["GET /auth/v1/user"]);
});

Deno.test("montarTrechos: sem words guarda o texto inteiro; resposta vazia nao inventa trecho", () => {
  assertEquals(montarTrechos({ text: " tudo junto ", words: [] }), [
    { speaker: "Speaker", text: "tudo junto", start_time: 0, end_time: 0 },
  ]);
  assertEquals(montarTrechos({ text: "", words: null }), []);
  assertEquals(montarTrechos({ words: [{ text: "a", start: 1, end: 2 }, { text: " " }, { text: "b", start: 3, end: 4 }] }), [
    { speaker: "Speaker", text: "a b", start_time: 1, end_time: 4 },
  ]);
});

Deno.test("pedido simultaneo: 409, sem ler nem enviar o audio e sem mexer na vaga de quem chegou antes", async () => {
  const r = await transcrever({ vaga: { situacao: "enviando" } });
  assertEquals([r.status, r.corpo.code], [409, "TRANSCRICAO_EM_ANDAMENTO"]);
  assertEquals(r.chamadas.some((c) => c.includes("elevenlabs") || c.includes("/storage/")), false);
  assertEquals([r.gravado, r.liberada], [null, null]);
});

Deno.test("sem fala: diz isso, guarda como cobrada e nao repete", async () => {
  for (const corpo of [{ text: "", words: [], audio_duration_secs: 42 }, { text: "  ", audio_duration_secs: 42 }]) {
    const r = await transcrever({ servico: () => Response.json(corpo) });
    assertEquals([r.status, r.corpo.code, r.gravado], [422, "SEM_FALA", null]);
    assertEquals(r.liberada, { p_gravacao: ID, p_reserva: RESERVA, p_desfecho: "sem_fala", p_segundos: 42 });
  }
  assertEquals((await transcrever({ vaga: { situacao: "sem_fala" } })).corpo.code, "SEM_FALA");
});

Deno.test("falha do servico: a vaga volta, e o gasto so conta quando pode ter sido cobrado", async () => {
  const casos: Array<[() => Response, string]> = [
    [() => new Response("x", { status: 401 }), "servico_recusou"],
    [() => new Response("x", { status: 402 }), "servico_recusou"],
    [() => new Response("x", { status: 429 }), "servico_recusou"],
    [() => new Response("x", { status: 400 }), "nao_cobrado"],
    [() => new Response("x", { status: 500 }), "incerto"],
    [() => { throw new DOMException("prazo", "TimeoutError"); }, "incerto"],
  ];
  for (const [servico, desfecho] of casos) {
    const r = await transcrever({ servico });
    assertEquals([r.status, r.corpo.code], [503, "UPSTREAM_UNAVAILABLE"]);
    assertEquals(r.liberada, { p_gravacao: ID, p_reserva: RESERVA, p_desfecho: desfecho, p_segundos: null });
  }
});

Deno.test("teto do mes: 429 com o motivo, sem ler nem enviar o audio", async () => {
  const r = await transcrever({ vaga: { situacao: "sem_texto" } });
  assertEquals([r.status, r.corpo.code], [429, "TETO_DO_MES"]);
  assertEquals(r.corpo.error.includes("no mês que vem"), true);
  assertEquals(r.chamadas.some((c) => c.includes("elevenlabs") || c.includes("/storage/")), false);
});

Deno.test("teto mal configurado: 503 com o motivo, sem ler nem enviar o audio", async () => {
  const r = await transcrever({ vaga: { situacao: "configuracao_invalida" } });
  assertEquals([r.status, r.corpo.code], [503, "CONFIGURACAO_INVALIDA"]);
  assertEquals(r.chamadas.some((c) => c.includes("elevenlabs") || c.includes("/storage/")), false);
});

const [G1, G2, G3] = ["1", "2", "3"].map((n) => `4444444${n}-4444-4444-8444-444444444444`);
const enviados = (r: { chamadas: string[] }) => r.chamadas.filter((c) => c.includes("elevenlabs")).length;

Deno.test("tarefa agendada: transcreve a fila sem pessoa, e o teto so marca", async () => {
  const r = await transcrever({ tarefa: { fila: [G1, G2, G3], vagas: { [G2]: { situacao: "sem_texto" } } } });
  assertEquals([r.status, r.corpo], [200, { transcritas: 2, TETO_DO_MES: 1 }]);
  assertEquals(r.gravadas.map((g) => (g as { p_gravacao: string }).p_gravacao), [G1, G3]);
  assertEquals(r.chamadas.some((c) => c.includes("/auth/v1/user") || c.includes("gravacao_registrar_escuta")), false);
});

Deno.test("tarefa agendada: arquivo ausente conta como tentativa e nao segura a fila", async () => {
  const r = await transcrever({ tarefa: { fila: [G1, G2], semArquivo: [G1] } });
  assertEquals(r.corpo, { SEM_AUDIO: 1, transcritas: 1 });
  assertEquals(r.liberadas, [{ p_gravacao: G1, p_reserva: RESERVA, p_desfecho: "nao_cobrado", p_segundos: null }]);
});

Deno.test("tarefa agendada: servico recusando para na primeira", async () => {
  const r = await transcrever({ tarefa: { fila: [G1, G2, G3] }, servico: () => new Response("x", { status: 401 }) });
  assertEquals([r.corpo, enviados(r)], [{ UPSTREAM_UNAVAILABLE: 1 }, 1]);
});

Deno.test("tarefa agendada: teto mal configurado para na primeira, sem enviar", async () => {
  const r = await transcrever({ tarefa: { fila: [G1, G2, G3], vagas: { [G1]: { situacao: "configuracao_invalida" } } } });
  assertEquals([r.corpo, enviados(r)], [{ CONFIGURACAO_INVALIDA: 1 }, 0]);
});

Deno.test("tarefa agendada: sem a chave do servico nao reserva nada", async () => {
  const r = await transcrever({ tarefa: { fila: [G1] }, chave: undefined });
  assertEquals([r.status, r.corpo.motivo], [200, "servico nao configurado"]);
  assertEquals(r.chamadas, ["POST /rest/v1/rpc/token_cron_valido"]);
});

Deno.test("token que o banco nao reconhece cai no caminho de quem esta logado", async () => {
  const r = await transcrever({ tarefa: { fila: [G1], tokenVale: false } });
  assertEquals(r.status, 422);
  assertEquals(r.chamadas, ["POST /rest/v1/rpc/token_cron_valido", "GET /auth/v1/user"]);
});

Deno.test("reserva perdida para outra chamada: nao diz que transcreveu", async () => {
  const r = await transcrever({ gravou: false });
  assertEquals([r.status, r.corpo.code], [409, "TRANSCRICAO_EM_ANDAMENTO"]);
});

Deno.test("caminho que sobe de pasta ou arquivo ausente: 404, sem reservar nem ler", async () => {
  for (const caminho of [null, `recordings/${LIGACAO}/../../bitrix/2025/08/1.mp3`]) {
    const r = await transcrever({ caminho });
    assertEquals([r.status, r.corpo.code], [404, "SEM_AUDIO"]);
    assertEquals(r.chamadas.some((c) => c.includes("reservar") || c.includes("/storage/")), false);
  }
});
