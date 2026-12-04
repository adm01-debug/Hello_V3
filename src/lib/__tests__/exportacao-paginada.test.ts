import { describe, it, expect, vi } from 'vitest';
import { lerTodasAsPaginas } from '../exportacao-paginada';

function consultaCom(total: number) {
  const faixas: Array<[number, number]> = [];
  const montar = () => ({
    range: vi.fn((de: number, ate: number) => {
      faixas.push([de, ate]);
      const fim = Math.min(ate + 1, total);
      const data = Array.from({ length: Math.max(0, fim - de) }, (_, i) => ({ id: de + i }));
      return Promise.resolve({ data, error: null });
    }),
  });
  return { montar, faixas };
}

describe('lerTodasAsPaginas', () => {
  it('percorre todas as paginas e nao perde a ultima linha parcial', async () => {
    const { montar, faixas } = consultaCom(2500);
    const linhas = await lerTodasAsPaginas<{ id: number }>(montar);
    expect(linhas).toHaveLength(2500);
    expect(linhas[2499].id).toBe(2499);
    expect(faixas).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
  });

  it('para na primeira pagina quando ela vem incompleta', async () => {
    const { montar, faixas } = consultaCom(10);
    const linhas = await lerTodasAsPaginas<{ id: number }>(montar);
    expect(linhas).toHaveLength(10);
    expect(faixas).toHaveLength(1);
  });

  it('propaga o erro do banco em vez de exportar pela metade', async () => {
    const montar = () => ({
      range: () => Promise.resolve({ data: null, error: { message: 'permissao negada' } }),
    });
    await expect(lerTodasAsPaginas(montar)).rejects.toThrow('permissao negada');
  });
});
