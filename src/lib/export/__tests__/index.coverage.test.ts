import { describe, it, expect, vi, beforeEach } from 'vitest';
import { exportToCSV, exportToJSON, exportToHTML, type ExportColumn } from '../index';

// E163: as tres saidas de arquivo do sistema (CSV, JSON, HTML) devem recusar.

describe('export/index — exportacao desativada', () => {
  let criouUrl = 0;
  let clicou = 0;

  beforeEach(() => {
    criouUrl = 0;
    clicou = 0;
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => {
      criouUrl += 1;
      return 'blob:mock';
    });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {
      clicou += 1;
    });
  });

  const columns: ExportColumn[] = [
    { key: 'name', label: 'Nome' },
    { key: 'amount', label: 'Valor', format: (v) => `R$ ${v}` },
  ];

  const data = [
    { name: 'Ana "A"', amount: 10 },
    { name: 'Bob', amount: 20 },
  ];

  it('exportToCSV recusa e nao baixa', () => {
    expect(() => exportToCSV(data, columns, 'report')).toThrow(/desativada/i);
    expect(criouUrl).toBe(0);
    expect(clicou).toBe(0);
  });

  it('exportToJSON recusa e nao baixa', () => {
    expect(() => exportToJSON(data, 'data')).toThrow(/desativada/i);
    expect(criouUrl).toBe(0);
    expect(clicou).toBe(0);
  });

  it('exportToHTML recusa e nao baixa', () => {
    expect(() => exportToHTML(data, columns, 'Title <x> & "y"', 'report')).toThrow(/desativada/i);
    expect(criouUrl).toBe(0);
    expect(clicou).toBe(0);
  });
});
