// Harness de teste das edges: backend Supabase falso + injeção de falha no terceiro.
// Não é arquivo de teste (não declara Deno.test) — é utilitário compartilhado.
//
// Uso: comBackendFalso({ tabelas, rpc, falhas }, async (registro) => { ... })

export type Registro = { metodo: string; url: string; corpo: string | null };

export type Falha = {
  /** Trecho da URL que dispara a falha (ex.: "api.resend.com"). */
  contem: string;
  /** "timeout" derruba o fetch; "corpo-invalido" devolve 200 sem JSON; ausente = resposta normal. */
  tipo?: "timeout" | "abort" | "corpo-invalido";
  status?: number;
  body?: unknown;
  headers?: Record<string, string>;
};

export type Cenario = {
  tabelas?: Record<string, { status?: number; body?: unknown }>;
  /** Resposta de INSERT/PATCH por tabela (ex.: a linha criada com o id). */
  insercoes?: Record<string, unknown>;
  rpc?: Record<string, { status?: number; body?: unknown }>;
  usuario?: { id: string; email?: string; user_metadata?: Record<string, unknown> };
  /** Caminhos chamados pela edge no terceiro. O primeiro que casa com a URL responde. */
  falhas?: Falha[];
};

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function urlDe(input: unknown): string {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  if (input instanceof Request) return input.url;
  return String(input);
}

/**
 * Fila das trocas de `fetch`. Dois testes podem rodar ao mesmo tempo no mesmo
 * processo (arquivos diferentes em paralelo) e o `finally` de um restauraria o
 * `fetch` que o outro ja tinha trocado — o de fora voltava a falar com a rede de
 * verdade e quebrava com "fetch failed" no meio da suite. Um de cada vez.
 */
let fila: Promise<unknown> = Promise.resolve();

/**
 * Troca `globalThis.fetch` por um roteador de teste, roda `fn` e restaura o fetch
 * original no `finally` (sem isso os testes seguintes herdam o mock).
 */
export function comBackendFalso<T>(
  cenario: Cenario,
  fn: (registro: Registro[]) => Promise<T>,
): Promise<T> {
  const vez = fila.then(() => executar(cenario, fn));
  fila = vez.catch(() => {});
  return vez;
}

async function executar<T>(
  cenario: Cenario,
  fn: (registro: Registro[]) => Promise<T>,
): Promise<T> {
  const original = globalThis.fetch;
  const registro: Registro[] = [];
  const usuario = cenario.usuario ?? {
    id: "u-teste-1",
    email: "dono@exemplo.com",
    user_metadata: { full_name: "Dono Teste" },
  };

  const router = async (input: unknown, init?: RequestInit): Promise<Response> => {
    const url = urlDe(input);
    const metodo = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
    registro.push({
      metodo,
      url,
      corpo: typeof init?.body === "string" ? init.body : null,
    });

    const falha = cenario.falhas?.find((f) => url.includes(f.contem));
    if (falha) {
      if (falha.tipo === "timeout") {
        throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
      }
      if (falha.tipo === "abort") {
        throw new DOMException("The user aborted a request.", "AbortError");
      }
      if (falha.tipo === "corpo-invalido") {
        return new Response("isto nao e json", {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return json(falha.body ?? { error: "falha simulada" }, falha.status ?? 500, falha.headers ?? {});
    }

    if (/\/auth\/v1\/user/.test(url)) return json(usuario);

    const rpc = /\/rest\/v1\/rpc\/([\w.-]+)/.exec(url);
    if (rpc) {
      // `get_user_role` e a fonte do papel (requireRole). Sem cenario explicito ela
      // seria tratada como um "check" qualquer e devolveria um objeto, que nunca e
      // um papel valido: quem sobe backend falso sem falar de papel receberia 403
      // por acidente. O padrao e "agent", um usuario comum logado.
      const padrao: { status?: number; body?: unknown } = rpc[1] === 'get_user_role'
        ? { body: 'agent' }
        : { body: { allowed: true, remaining: 9, permitido: true } };
      const r: { status?: number; body?: unknown } = cenario.rpc?.[rpc[1]] ?? padrao;
      return json(r.body ?? {}, r.status ?? 200);
    }

    const tabela = /\/rest\/v1\/([\w.-]+)/.exec(url);
    if (tabela) {
      const inserida = cenario.insercoes?.[tabela[1]];
      if (inserida !== undefined && metodo !== "GET") return json(inserida, 201);
      const r = cenario.tabelas?.[tabela[1]];
      if (!r) return json([], 200);
      return json(r.body ?? [], r.status ?? 200);
    }

    return json({}, 200);
  };

  globalThis.fetch = router as unknown as typeof fetch;
  try {
    return await fn(registro);
  } finally {
    globalThis.fetch = original;
  }
}

/** Escritas de negócio (tabelas), sem contar as RPCs de controle como o rate limit. */
export function escritasDeNegocio(registro: Registro[]): Registro[] {
  return registro.filter(
    (r) =>
      ["POST", "PATCH", "PUT", "DELETE"].includes(r.metodo) &&
      /\/rest\/v1\//.test(r.url) &&
      !/\/rest\/v1\/rpc\//.test(r.url),
  );
}

/** Chamadas feitas ao terceiro cuja URL contém o trecho informado. */
export function chamadasDe(registro: Registro[], contem: string): Registro[] {
  return registro.filter((r) => r.url.includes(contem));
}