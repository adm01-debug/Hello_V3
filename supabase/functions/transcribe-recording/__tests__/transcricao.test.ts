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
      return json({ text: "Bom dia. Oi.", words: [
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
    if (u.pathname.endsWith("/rpc/transcricao_concluir")) { gravado = await req.json(); return json(c.gravou ?? true); }
    if (u.pathname.endsWith("/rpc/transcricao_falhar")) { liberada = await req.json(); return new Response(null, { status: 204 }); }
    await req.body?.cancel();
    if (u.pathname.endsWith("/rpc/transcricao_reservar")) return json(c.vaga ?? { situacao: "reservada", reserva: RESERVA });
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
      headers: { "Content-Type": "application/json", Authorization: "Bearer t" },
      body: JSON.stringify({ recordingId: ID, filePath: "recordings/do-cliente.webm" }),
    }));
    return { status: res.status, corpo: await res.json(), chamadas, gravado, liberada, pedido, modelo };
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
  assertEquals(r.gravado, { p_gravacao: ID, p_reserva: RESERVA, p_trechos: TRECHOS });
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
  assertEquals(r.gravado, { p_gravacao: ID, p_reserva: RESERVA, p_trechos: TRECHOS });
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

Deno.test("resposta vazia do servico e falha: nada guardado e a vaga volta", async () => {
  for (const corpo of [{ text: "", words: [] }, { text: "  " }, {}]) {
    const r = await transcrever({ servico: () => Response.json(corpo) });
    assertEquals([r.status, r.corpo.code, r.corpo.success], [502, "TRANSCRICAO_VAZIA", undefined]);
    assertEquals(r.gravado, null);
    assertEquals(r.liberada, { p_gravacao: ID, p_reserva: RESERVA });
  }
});

Deno.test("servico recusa: 503 e a vaga volta para nova tentativa", async () => {
  const r = await transcrever({ servico: () => new Response("x", { status: 401 }) });
  assertEquals([r.status, r.corpo.code], [503, "UPSTREAM_UNAVAILABLE"]);
  assertEquals(r.liberada, { p_gravacao: ID, p_reserva: RESERVA });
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
