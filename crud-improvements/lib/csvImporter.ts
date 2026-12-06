/**
 * CSV Importer Library
 * 
 * Biblioteca robusta para importação de arquivos CSV com:
 * - Validação usando Zod
 * - Detecção automática de delimitador
 * - Mapeamento de colunas
 * - Relatório de erros detalhado
 * - Suporte a encoding UTF-8 e ISO-8859-1
 * 
 * @example
 * ```tsx
 * import { importCSV, generateCSVTemplate } from '@/lib/csvImporter';
 * import { z } from 'zod';
 * 
 * const schema = z.object({
 *   nome: z.string().min(1),
 *   email: z.string().email(),
 *   idade: z.coerce.number().int().positive(),
 * });
 * 
 * const result = await importCSV(file, schema);
 * console.log(result.success); // Registros válidos
 * console.log(result.errors); // Erros encontrados
 * ```
 */

import Papa from 'papaparse';
import { z } from 'zod';

export interface ImportResult<T> {
  success: T[];
  errors: ImportError[];
  total: number;
  stats: {
    successCount: number;
    errorCount: number;
    successRate: number;
  };
}

export interface ImportError {
  row: number;
  field: string;
  value: any;
  error: string;
  suggestion?: string;
}

export interface ImportOptions {
  /** Pular primeira linha (header) */
  skipFirstRow?: boolean;
  /** Delimitador customizado (auto-detecta se não informado) */
  delimiter?: string;
  /** Encoding do arquivo */
  encoding?: 'UTF-8' | 'ISO-8859-1';
  /** Mapeamento de nomes de colunas */
  columnMapping?: Record<string, string>;
  /** Transformações customizadas antes da validação */
  transformers?: Record<string, (value: any) => any>;
  /** Limite de erros antes de abortar */
  maxErrors?: number;
}

/**
 * Importa e valida arquivo CSV
 */
export async function importCSV<T>(
  file: File,
  schema: z.ZodSchema<T>,
  options: ImportOptions = {}
): Promise<ImportResult<T>> {
  const {
    skipFirstRow = false,
    delimiter,
    encoding = 'UTF-8',
    columnMapping = {},
    transformers = {},
    maxErrors = Infinity,
  } = options;

  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: 'greedy',
      delimiter: delimiter,
      encoding: encoding,
      transformHeader: (header) => {
        // Aplicar mapeamento de colunas
        return columnMapping[header] || header.trim();
      },
      complete: (results) => {
        const success: T[] = [];
        const errors: ImportError[] = [];
        let processedRows = 0;

        // Processar cada linha
        results.data.forEach((row: any, index: number) => {
          processedRows++;
          
          // Pular primeira linha se configurado
          if (skipFirstRow && index === 0) return;

          // Aplicar transformações customizadas
          const transformedRow = { ...row };
          Object.keys(transformers).forEach((key) => {
            if (key in transformedRow) {
              transformedRow[key] = transformers[key](transformedRow[key]);
            }
          });

          // Validar com Zod
          try {
            const validated = schema.parse(transformedRow);
            success.push(validated);
          } catch (error) {
            if (error instanceof z.ZodError) {
              error.errors.forEach((err) => {
                errors.push({
                  row: index + 1,
                  field: err.path.join('.'),
                  value: row[err.path[0]],
                  error: err.message,
                  suggestion: generateSuggestion(err),
                });
              });
            }

            // Abortar se atingir limite de erros
            if (errors.length >= maxErrors) {
              return resolve({
                success,
                errors,
                total: processedRows,
                stats: calculateStats(success.length, errors.length),
              });
            }
          }
        });

        resolve({
          success,
          errors,
          total: processedRows,
          stats: calculateStats(success.length, errors.length),
        });
      },
      error: (error) => {
        reject(new Error(`Erro ao ler CSV: ${error.message}`));
      },
    });
  });
}

/**
 * Gera sugestão de correção baseada no erro
 */
function generateSuggestion(error: z.ZodIssue): string | undefined {
  switch (error.code) {
    case 'invalid_type':
      return `Esperado tipo ${error.expected}, recebido ${error.received}`;
    case 'too_small':
      if (error.type === 'string') {
        return `Mínimo de ${error.minimum} caracteres`;
      }
      return `Valor mínimo: ${error.minimum}`;
    case 'too_big':
      if (error.type === 'string') {
        return `Máximo de ${error.maximum} caracteres`;
      }
      return `Valor máximo: ${error.maximum}`;
    case 'invalid_string':
      if (error.validation === 'email') {
        return 'Use formato: usuario@dominio.com';
      }
      if (error.validation === 'url') {
        return 'Use formato: https://exemplo.com';
      }
      return undefined;
    default:
      return undefined;
  }
}

/**
 * Calcula estatísticas da importação
 */
function calculateStats(successCount: number, errorCount: number) {
  const total = successCount + errorCount;
  return {
    successCount,
    errorCount,
    successRate: total > 0 ? (successCount / total) * 100 : 0,
  };
}

/**
 * Gera template CSV para download
 */
export function generateCSVTemplate<T>(
  schema: z.ZodSchema<T>,
  exampleData?: T[]
): string {
  // Extrair campos do schema Zod
  const fields = extractSchemaFields(schema);
  
  // Criar header
  const header = fields.join(',');
  
  // Adicionar exemplos se fornecidos
  if (exampleData && exampleData.length > 0) {
    const rows = exampleData.map((item) => {
      return fields.map((field) => {
        const value = (item as any)[field];
        // Escapar valores com vírgula ou aspas
        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value ?? '';
      }).join(',');
    });
    
    return [header, ...rows].join('\n');
  }
  
  return header;
}

/**
 * Extrai campos de um Zod schema
 */
function extractSchemaFields(schema: z.ZodSchema): string[] {
  if (schema instanceof z.ZodObject) {
    return Object.keys(schema.shape);
  }
  return [];
}

/**
 * Baixa template CSV
 */
export function downloadCSVTemplate(
  filename: string,
  content: string
): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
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
 * Valida formato CSV antes de processar
 */
export async function validateCSVFormat(file: File): Promise<{
  isValid: boolean;
  error?: string;
}> {
  return new Promise((resolve) => {
    Papa.parse(file, {
      preview: 1,
      complete: (results) => {
        if (results.errors.length > 0) {
          resolve({
            isValid: false,
            error: results.errors[0].message,
          });
        } else {
          resolve({ isValid: true });
        }
      },
      error: (error) => {
        resolve({
          isValid: false,
          error: error.message,
        });
      },
    });
  });
}

/**
 * Detecta delimitador usado no CSV
 */
export async function detectCSVDelimiter(
  file: File
): Promise<string> {
  return new Promise((resolve) => {
    Papa.parse(file, {
      preview: 5,
      delimitersToGuess: [',', ';', '\t', '|'],
      complete: (results) => {
        resolve((results.meta as any).delimiter || ',');
      },
    });
  });
}

/**
 * Converte array de objetos para CSV
 */
export function arrayToCSV<T extends Record<string, any>>(
  data: T[],
  columns?: string[]
): string {
  if (data.length === 0) return '';

  const cols = columns || Object.keys(data[0]);
  const header = cols.join(',');
  
  const rows = data.map((row) => {
    return cols.map((col) => {
      const value = row[col];
      if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value ?? '';
    }).join(',');
  });

  return [header, ...rows].join('\n');
}

/**
 * Exporta dados para CSV
 */
export function exportToCSV<T extends Record<string, any>>(
  data: T[],
  filename: string,
  columns?: string[]
): void {
  const csv = arrayToCSV(data, columns);
  downloadCSVTemplate(filename, csv);
}
