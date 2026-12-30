// O botao "Limpeza do Banco" so tira contador tecnico: registro de login, alerta e bloqueio ficam.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { capturarHandler } from "../../_shared/__tests__/capture-handler.ts";

const handler = await capturarHandler(() => import("../index.ts"));

Deno.test("nao apaga nada direto: usa a rotina do banco", async () => {
  for (const k of ["SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"]) Deno.env.set(k, "x");
  Deno.env.set("SUPABASE_URL", "http://banco.invalid");
  const apagados: string[] = [];
  const rotinas: string[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = (async (alvo: Request | URL | string, init?: RequestInit) => {
    const req = new Request(alvo, init);
    const u = new URL(req.url);
    await req.body?.cancel();
    if (req.method === "DELETE") apagados.push(u.pathname);
    // `get_user_role` e a conferencia de papel (E196); as rotinas de limpeza sao as outras.
    const rpc = u.pathname.split("/rpc/")[1];
    if (rpc && rpc !== "get_user_role") rotinas.push(rpc);
    const json = (d: unknown) => new Response(JSON.stringify(d), { headers: { "Content-Type": "application/json" } });
    if (u.pathname === "/auth/v1/user") return json({ id: "u1", aud: "authenticated" });
    // Papel agora vem da RPC (E196), nao de leitura direta de `user_roles`.
    if (u.pathname.includes("/rpc/get_user_role")) return json("admin");
    return json([]);
  }) as typeof fetch;
  try {
    const res = await handler(new Request("http://localhost/x", { method: "POST", headers: { Authorization: "Bearer t" } }));
    assertEquals([res.status, Object.keys((await res.json()).results)], [200, ["webauthn_challenges", "medidas_tecnicas"]]);
    assertEquals([apagados, rotinas], [[], ["cleanup_expired_challenges", "cleanup_old_logs"]]);
  } finally {
    globalThis.fetch = original;
  }
});
