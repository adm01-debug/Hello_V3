/**
 * 📊 LIB: CSV Importer
 * 
 * Funcionalidade: Import CSV com validação, preview e relatório de erros
 * Biblioteca: PapaParse (já disponível via Lovable)
 * Uso: 11 dos 16 sistemas precisam
 * 
 * @example
 * const result = await importCSV(file, produtoSchema);
 * console.log(`${result.success.length} válidos, ${result.errors.length} erros`);
 */

import Papa from 'papaparse';
import { z } from 'zod';

export interface ImportError {
  row: number;
  field: string;
  value: any;
  error: string;
  rowData?: Record<string, any>;
}

export interface ImportResult<T> {
  success: T[];
  errors: ImportError[];
  total: number;
  validCount: number;
  errorCount: number;
  skippedCount: number;
}

export interface CSVImportOptions {
  /** Pular primeira linha (header) - default: true */
  skipFirstRow?: boolean;
  /** Delimitador customizado - default: auto-detect */
  delimiter?: string;
  /** Encoding do arquivo - default: UTF-8 */
  encoding?: string;
  /** Permitir linhas vazias - default: false */
  allowEmptyLines?: boolean;
  /** Transformar dados antes da validação */
  transform?: (row: any) => any;
}

/**
 * Importa arquivo CSV com validação Zod
 */
export async function importCSV<T>(
  file: File,
  schema: z.ZodSchema<T>,
  options: CSVImportOptions = {}
): Promise<ImportResult<T>> {
  const {
    skipFirstRow = true,
    delimiter,
    encoding = 'UTF-8',
    allowEmptyLines = false,
    transform,
  } = options;

  return new Promise((resolve, reject) => {
    const success: T[] = [];
    const errors: ImportError[] = [];
    let skippedCount = 0;

    Papa.parse(file, {
      header: skipFirstRow,
      skipEmptyLines: !allowEmptyLines,
      delimiter: delimiter,
      encoding: encoding,
      transformHeader: (header) => {
        // Normalizar headers: trim, lowercase, remover acentos
        return header
          .trim()
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
      },
      complete: (results) => {
        const totalRows = results.data.length;

        results.data.forEach((row: any, index: number) => {
          // Pular linhas completamente vazias
          const hasAnyValue = Object.values(row).some(v => 
            v !== null && v !== undefined && v !== ''
          );

          if (!hasAnyValue) {
            skippedCount++;
            return;
          }

          // Aplicar transformação customizada
          const transformedRow = transform ? transform(row) : row;

          try {
            // Validar com Zod
            const validated = schema.parse(transformedRow);
            success.push(validated);
          } catch (error) {
            if (error instanceof z.ZodError) {
              error.errors.forEach((err) => {
                errors.push({
                  row: index + (skipFirstRow ? 2 : 1), // +2 se tem header (linha 1 = header)
                  field: err.path.join('.'),
                  value: err.path.reduce((obj, key) => obj?.[key], transformedRow),
                  error: err.message,
                  rowData: transformedRow,
                });
              });
            } else {
              // Erro desconhecido
              errors.push({
                row: index + (skipFirstRow ? 2 : 1),
                field: 'unknown',
                value: transformedRow,
                error: 'Erro desconhecido ao processar linha',
                rowData: transformedRow,
              });
            }
          }
        });

        resolve({
          success,
          errors,
          total: totalRows,
          validCount: success.length,
          errorCount: errors.length,
          skippedCount,
        });
      },
      error: (error) => {
        reject(new Error(`Erro ao ler arquivo CSV: ${error.message}`));
      },
    });
  });
}

/**
 * Gera CSV de template a partir de um schema Zod
 */
export function generateCSVTemplate<T extends z.ZodObject<any>>(
  schema: T,
  examples?: Partial<z.infer<T>>[]
): string {
  const shape = schema.shape;
  const headers = Object.keys(shape);

  // Criar linhas de exemplo
  const exampleRows = examples?.map(example => {
    return headers.map(header => example[header] ?? '').join(',');
  }) ?? [];

  // Montar CSV
  const csv = [
    headers.join(','),
    ...exampleRows,
  ].join('\n');

  return csv;
}

/**
 * Download de template CSV
 */
export function downloadCSVTemplate(
  filename: string,
  csvContent: string
): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  URL.revokeObjectURL(url);
}

/**
 * Helpers para validação comum
 */
export const csvHelpers = {
  /**
   * Converte string para número, lidando com vírgula decimal
   */
  toNumber: (value: string | number): number => {
    if (typeof value === 'number') return value;
    return parseFloat(value.replace(',', '.'));
  },

  /**
   * Converte string para boolean
   */
  toBoolean: (value: string | boolean): boolean => {
    if (typeof value === 'boolean') return value;
    const str = value.toLowerCase().trim();
    return ['true', 'sim', 's', 'yes', 'y', '1'].includes(str);
  },

  /**
   * Converte string para data
   */
  toDate: (value: string | Date): Date => {
    if (value instanceof Date) return value;
    
    // Tentar formatos: DD/MM/YYYY, YYYY-MM-DD, ISO
    const formats = [
      /(\d{2})\/(\d{2})\/(\d{4})/, // DD/MM/YYYY
      /(\d{4})-(\d{2})-(\d{2})/, // YYYY-MM-DD
    ];

    for (const format of formats) {
      const match = value.match(format);
      if (match) {
        if (format === formats[0]) {
          // DD/MM/YYYY
          return new Date(`${match[3]}-${match[2]}-${match[1]}`);
        } else {
          // YYYY-MM-DD
          return new Date(value);
        }
      }
    }

    // Tentar parsing direto
    const date = new Date(value);
    if (!isNaN(date.getTime())) return date;

    throw new Error(`Data inválida: ${value}`);
  },

  /**
   * Limpa string (trim, normalize)
   */
  cleanString: (value: string): string => {
    return value.trim().normalize('NFC');
  },
};
