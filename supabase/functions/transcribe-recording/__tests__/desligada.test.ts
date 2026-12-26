// Desligada por padrao: a voz do cliente nao sai. Ligada, so transcreve quem pode ouvir, e o
// arquivo e o do banco, nunca o que o cliente mandar. Toda a rede passa por um fetch falso.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";

const URL_BASE = "http://banco.invalid";
const ID = "11111111-1111-4111-8111-111111111111";
const handler = await capturarHandler(() => import("../index.ts"));

async function transcrever(ligada: string | undefined, permitido: boolean) {
  const antes: Record<string, string | undefined> = {};
  const ambiente: Record<string, string | undefined> = {
    SUPABASE_URL: URL_BASE, SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "servico",
    ELEVENLABS_API_KEY: "x", TRANSCRICAO_GRAVACAO: ligada,
  };
  for (const [k, v] of Object.entries(ambiente)) {
    antes[k] = Deno.env.get(k);
    v === undefined ? Deno.env.delete(k) : Deno.env.set(k, v);
  }
  const chamadas: string[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = (async (alvo: Request | URL | string, init?: RequestInit) => {
    const req = new Request(alvo, init);
    const u = new URL(req.url);
    await req.body?.cancel();
    const json = (d: unknown) => new Response(JSON.stringify(d), { headers: { "Content-Type": "application/json" } });
    chamadas.push(u.host === "banco.invalid" ? decodeURIComponent(u.pathname) : u.host);
    if (u.pathname === "/auth/v1/user") return json({ id: ID, aud: "authenticated" });
    if (u.pathname.endsWith("/rpc/gravacao_registrar_escuta")) {
      return json(permitido ? { permitido: true, escuta_id: ID } : { permitido: false, motivo: "SEM_PERMISSAO" });
    }
    if (u.pathname.endsWith("/call_recordings")) {
      return json(u.search.includes("file_path") ? { file_path: "recordings/do-banco.webm" } : null);
    }
    if (u.pathname.startsWith("/storage/")) return new Response("audio");
    return json({ text: "ola", words: [] });
  }) as typeof fetch;
  try {
    const res = await handler(new Request("http://localhost/x", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer t" },
      body: JSON.stringify({ recordingId: ID, filePath: "recordings/do-cliente.webm" }),
    }));
    return { status: res.status, corpo: await res.json(), chamadas };
  } finally {
    globalThis.fetch = original;
    for (const [k, v] of Object.entries(antes)) v === undefined ? Deno.env.delete(k) : Deno.env.set(k, v);
  }
}

Deno.test("desligada (padrao ou qualquer valor que nao seja 'ligada'): 503 e so a sessao e lida", async () => {
  for (const valor of [undefined, "", "desligada", "true"]) {
    const r = await transcrever(valor, true);
    assertEquals([r.status, r.corpo.code], [503, "TRANSCRICAO_DESLIGADA"]);
    assertEquals(r.chamadas, ["/auth/v1/user"]);
  }
});

Deno.test("ligada, sem permissao de ouvir: 403 e o audio nao e baixado nem enviado", async () => {
  const r = await transcrever("ligada", false);
  assertEquals([r.status, r.corpo.code], [403, "SEM_PERMISSAO"]);
  assertEquals(r.chamadas, ["/auth/v1/user", "/rest/v1/rpc/gravacao_registrar_escuta"]);
});

Deno.test("ligada, com permissao: usa o arquivo do banco e ignora o do cliente", async () => {
  const r = await transcrever("ligada", true);
  assertEquals([r.status, r.corpo.success], [200, true]);
  assertEquals(r.chamadas.filter((c) => c.startsWith("/storage/")), [
    "/storage/v1/object/call-recordings/recordings/do-banco.webm",
  ]);
  assertEquals(r.chamadas.includes("api.elevenlabs.io"), true);
});
