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
};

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
      return json({ text: "Bom dia. Oi.", words: [
        { text: "Bom", type: "word", start: 0, end: 0.4, speaker_id: "speaker_0" },
        { text: " ", type: "spacing", start: 0.4, end: 0.5, speaker_id: "speaker_0" },
        { text: "dia.", type: "word", start: 0.5, end: 1, speaker_id: "speaker_0" },
        { text: "Oi.", type: "word", start: 1.2, end: 1.5, speaker_id: "speaker_1" },
      ] });
    }
    if (u.pathname.endsWith("/rpc/gravacao_registrar_escuta")) {
      pedido = await req.json();
      return json(c.decisao ?? { permitido: true, escuta_id: ID });
    }
    if (u.pathname.endsWith("/call_transcriptions")) {
      if (req.method === "GET") return json(c.guardados ?? []);
      gravado = await req.json();
      return new Response(null, { status: 201 });
    }
    await req.body?.cancel();
    if (u.pathname === "/auth/v1/user") return json({ id: ID, aud: "authenticated" });
    if (u.pathname.endsWith("/call_recordings")) {
      return json({ file_path: "recordings/do-banco.webm", call_session_id: "ligacao" in c ? c.ligacao : LIGACAO });
    }
    if (u.pathname.startsWith("/storage/")) return new Response("audio");
    return json([]);
  }) as typeof fetch;
  try {
    const res = await handler(new Request("http://localhost/x", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer t" },
      body: JSON.stringify({ recordingId: ID, filePath: "recordings/do-cliente.webm" }),
    }));
    return { status: res.status, corpo: await res.json(), chamadas, gravado, pedido, modelo };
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
  assertEquals(r.gravado, TRECHOS.map((t) => ({ ...t, call_session_id: LIGACAO, gravacao_id: ID })));
  assertEquals(r.chamadas.filter((c) => c.includes("/storage/")), [
    "GET /storage/v1/object/call-recordings/recordings/do-banco.webm",
  ]);
  const ordem = (t: string) => r.chamadas.findIndex((c) => c.includes(t));
  assertEquals(ordem("gravacao_registrar_escuta") < ordem("/storage/"), true);
  assertEquals(ordem("/storage/") < ordem("elevenlabs"), true);
});

Deno.test("gravacao sem ligacao tambem fica guardada", async () => {
  const r = await transcrever({ ligacao: null });
  assertEquals(r.status, 200);
  assertEquals(r.gravado, TRECHOS.map((t) => ({ ...t, call_session_id: null, gravacao_id: ID })));
});

Deno.test("sem permissao: 403, e o audio nao e baixado nem enviado", async () => {
  const r = await transcrever({ decisao: { permitido: false, motivo: "SEM_PERMISSAO" } });
  assertEquals([r.status, r.corpo.code], [403, "SEM_PERMISSAO"]);
  assertEquals(r.chamadas, ["GET /auth/v1/user", "POST /rest/v1/rpc/gravacao_registrar_escuta"]);
});

Deno.test("gravacao inexistente: 404", async () => {
  const r = await transcrever({ decisao: { permitido: false, motivo: "NAO_ENCONTRADA" } });
  assertEquals([r.status, r.corpo.code], [404, "NAO_ENCONTRADA"]);
});

Deno.test("ja transcrita: devolve o texto guardado sem enviar nem pagar de novo", async () => {
  const r = await transcrever({ guardados: TRECHOS });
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
