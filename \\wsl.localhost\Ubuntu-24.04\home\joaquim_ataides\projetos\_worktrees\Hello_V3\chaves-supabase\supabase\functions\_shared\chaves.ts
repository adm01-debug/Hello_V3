// Leitura unica das chaves do Supabase nas edge functions (E061/E062/E063).
//
// O caminho novo entrega as chaves em SUPABASE_SECRET_KEYS / SUPABASE_PUBLISHABLE_KEYS,
// em JSON: {"default": "<chave>"} ou, se houver mais de uma, uma lista de objetos
// {"name": "default", "secret": "<chave>"} (o formato que o gateway aceita em x-sb-keys).
// Quando o JSON novo falta ou nao tem a chave, vale a variavel antiga. Nenhuma
// funcao le Deno.env direto: trocar a chave no dia do corte e mudar so aqui.

export type Ambiente = {
  obter: (nome: string, padrao?: string) => string | undefined;
};

const DENO_ENV: Ambiente = { obter: (nome, padrao) => Deno.env.get(nome) ?? padrao };

function doJson(env: Ambiente, nome: string): string | null {
  const bruto = env.obter(nome)?.trim();
  if (!bruto) return null;
  let valor: unknown;
  try {
    valor = JSON.parse(bruto);
  } catch {
    console.error(`[chaves] ${nome} nao e JSON valido; usando a variavel antiga`);
    return null;
  }
  const achados: string[] = [];
  const considerar = (nomeItem: unknown, segredo: unknown) => {
    if (typeof segredo === 'string' && segredo.trim() && typeof nomeItem === 'string' && nomeItem === 'default') {
      achados.push(segredo.trim());
    }
  };
  if (Array.isArray(valor)) {
    for (const item of valor) {
      if (item && typeof item === 'object') {
        const o = item as Record<string, unknown>;
        considerar(o.name ?? o.nome, o.secret ?? o.value ?? o.key);
      }
    }
  } else if (valor && typeof valor === 'object') {
    const o = valor as Record<string, unknown>;
    if (typeof o.default === 'string') considerar('default', o.default);
    else if (Array.isArray(o.keys)) {
      for (const item of o.keys) {
        if (item && typeof item === 'object') {
          const x = item as Record<string, unknown>;
          considerar(x.name ?? x.nome, x.secret ?? x.value ?? x.key);
        }
      }
    }
  } else if (typeof valor === 'string') {
    considerar('default', valor);
  }
  return achados[0] ?? null;
}

function ler(env: Ambiente, obrigatorio: boolean, json: string, antiga: string): string | undefined {
  const nova = doJson(env, json);
  if (nova) return nova;
  const velha = env.obter(antiga)?.trim();
  if (velha) return velha;
  if (obrigatorio) throw new Error(`[chaves] nenhuma chave configurada: ${json} e ${antiga} estao ausentes`);
  return undefined;
}

/** Chave de servico (service_role). Lanca erro claro se nao houver nenhuma configurada. */
export function chaveServico(env: Ambiente = DENO_ENV): string {
  return ler(env, true, 'SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY')!;
}

/** Versao que devolve undefined em vez de lancar, para quem testa a ausencia. */
export function chaveServicoOuNula(env: Ambiente = DENO_ENV): string | undefined {
  return ler(env, false, 'SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY');
}

/** Chave publica (anon/publishable). Lanca erro claro se nao houver nenhuma configurada. */
export function chavePublica(env: Ambiente = DENO_ENV): string {
  return ler(env, true, 'SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY')!;
}

export function chavePublicaOuNula(env: Ambiente = DENO_ENV): string | undefined {
  return ler(env, false, 'SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY');
}
