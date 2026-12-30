import { describe, it, expect, vi, beforeEach } from 'vitest';
import fc from 'fast-check';
import { exportToCSV, exportacaoEstaDesativada, type ExportColumn } from '@/lib/export';

// E163: o Hello guarda o dado e nao o tira do sistema. Nenhum destes caminhos
// pode gerar arquivo; todos precisam falhar explicitamente.

let arquivosGerados = 0;

beforeEach(() => {
  arquivosGerados = 0;
  vi.spyOn(URL, 'createObjectURL').mockImplementation(() => {
    arquivosGerados += 1;
    return 'blob:mock';
  });
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {
    arquivosGerados += 1;
  });
});

const cols: ExportColumn[] = [
  { key: 'a', label: 'Coluna A' },
  { key: 'b', label: 'Coluna B' },
];

describe('exportToCSV — a exportacao esta desativada (E163)', () => {
  it('recusa gerar CSV mesmo com dados validos', () => {
    expect(() => exportToCSV([{ a: 'x', b: 'y' }], cols, 'test')).toThrow(/desativada/i);
    expect(arquivosGerados).toBe(0);
  });

  it('recusa independentemente do conteudo (aspas, quebras de linha, ponto-e-virgula)', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 40 }), fc.string({ maxLength: 40 }), (a, b) => {
        expect(() => exportToCSV([{ a, b }], cols, 'test')).toThrow(/desativada/i);
      }),
      { numRuns: 200, seed: 42 },
    );
    expect(arquivosGerados).toBe(0);
  });

  it('lista vazia tambem nao vira arquivo', () => {
    expect(() => exportToCSV([], cols, 'test')).toThrow(/desativada/i);
    expect(arquivosGerados).toBe(0);
  });

  it('sinaliza que a exportacao esta desativada', () => {
    expect(exportacaoEstaDesativada()).toBe(true);
  });
});
