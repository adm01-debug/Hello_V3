// Banco simulado que respeita quem pede, para testar leitura por acesso nas funcoes.
//
// Com a chave de servico toda linha aparece; com a sessao da pessoa, so o que `enxerga` permite.
import { capturarHandler } from "./capture-handler.ts";

type Linha = Record<string, unknown>;
export type Cenario = {
  corpo: unknown;
  /** O que existe nas tabelas. */
  linhas: Record<string, Linha[]>;
  /** A pessoa enxerga essas linhas? */
  enxerga: boolean;
  /** Banco ainda sem a migration que cria a regra. */
  semRegra?: boolean;
  /** Resposta do servico de IA. */
  ia?: unknown;
};

const USUARIO = "Bearer sessao-da-pessoa";
const AMBIENTE: Record<string, string> = {
  SUPABASE_URL: "http://banco.invalid", SUPABASE_ANON_KEY: "publica", SUPABASE_SERVICE_ROLE_KEY: "servico",
  DEEPSEEK_API_KEY: "x", OPENROUTER_API_KEY: "x",
};

export async function chamar(importar: () => Promise<unknown>, c: Cenario) {
  const handler = await capturarHandler(importar);
  const antes = Object.fromEntries(Object.keys(AMBIENTE).map((k) => [k, Deno.env.get(k)]));
  for (const [k, v] of Object.entries(AMBIENTE)) Deno.env.set(k, v);
  const gravacoes: string[] = [];
  const enviadoParaIa: string[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = (async (alvo: Request | URL | string, init?: RequestInit) => {
    const req = new Request(alvo, init);
    const u = new URL(req.url);
    const corpo = await req.text();
    const json = (d: unknown, status = 200) =>
      new Response(JSON.stringify(d), { status, headers: { "Content-Type": "application/json" } });
    if (u.host !== "banco.invalid") {
      enviadoParaIa.push(corpo);
      return json(c.ia ?? {});
    }
    const pessoa = req.headers.get("Authorization") === USUARIO;
    if (u.pathname === "/auth/v1/user") return json({ id: "u1", aud: "authenticated" });
    if (u.pathname === "/rest/v1/rpc/check_rate_limit") return json({ allowed: true });
    if (u.pathname === "/rest/v1/rpc/ia_reservar") return json({ permitido: true });
    if (u.pathname === "/rest/v1/rpc/ligacao_ouvivel") return c.semRegra
      ? json({ code: "PGRST202", message: "Could not find the function" }, 404)
      : json(!pessoa || c.enxerga);
    if (u.pathname.startsWith("/storage/")) {
      return pessoa && !c.enxerga ? json({ error: "not_found", message: "Object not found" }, 400) : new Response("arquivo");
    }
    const tabela = u.pathname.replace("/rest/v1/", "");
    const umaSo = (req.headers.get("Accept") ?? "").includes("vnd.pgrst.object");
    if (req.method !== "GET") {
      gravacoes.push(tabela);
      return json(umaSo ? { id: "novo" } : [{ id: "novo" }], 201);
    }
    const todas = c.linhas[tabela] ?? [];
    const linhas = pessoa && !c.enxerga ? [] : todas;
    if (!umaSo) return json(linhas);
    return linhas.length === 1 ? json(linhas[0]) : json({ code: "PGRST116", message: "0 rows" }, 406);
  }) as typeof fetch;
  try {
    const res = await handler(new Request("http://localhost/x", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: USUARIO },
      body: JSON.stringify(c.corpo),
    }));
    const texto = await res.text();
    return { status: res.status, texto, corpo: JSON.parse(texto), gravacoes, enviadoParaIa };
  } finally {
    globalThis.fetch = original;
    for (const [k, v] of Object.entries(antes)) v === undefined ? Deno.env.delete(k) : Deno.env.set(k, v);
  }
}
