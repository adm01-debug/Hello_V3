/**
 * Le uma consulta do PostgREST em paginas de 1000 linhas, em vez de pedir tudo
 * num `.limit(5000)` unico (etapa 238).
 *
 * O PostgREST tem teto de linhas por resposta (`max-rows`, 1000 no Supabase):
 * um `limit(5000)` nao devolve 5000 linhas, devolve 1000 e mente ao usuario
 * dizendo que exportou tudo. Aqui a paginacao e explicita e para quando a
 * pagina vem incompleta.
 */
const TAMANHO_PAGINA = 1000;

interface ConsultaPaginavel {
  range: (
    de: number,
    ate: number,
  ) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>;
}

export async function lerTodasAsPaginas<T>(
  montarConsulta: () => ConsultaPaginavel,
  maxLinhas = 50_000,
): Promise<T[]> {
  const linhas: T[] = [];
  for (let de = 0; de < maxLinhas; de += TAMANHO_PAGINA) {
    const { data, error } = await montarConsulta().range(de, de + TAMANHO_PAGINA - 1);
    if (error) throw new Error(error.message);
    const pagina = (data ?? []) as T[];
    linhas.push(...pagina);
    if (pagina.length < TAMANHO_PAGINA) break;
  }
  return linhas;
}
