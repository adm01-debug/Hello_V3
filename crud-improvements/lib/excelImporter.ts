/**
 * Excel Importer Library
 * 
 * Biblioteca para importação de arquivos Excel (.xlsx, .xls)
 * Usa SheetJS (xlsx) para processar arquivos
 * 
 * @example
 * ```tsx
 * import { importExcel, exportToExcel } from '@/lib/excelImporter';
 * 
 * const result = await importExcel(file, schema);
 * exportToExcel(data, 'export.xlsx');
 * ```
 */

import * as XLSX from 'xlsx';
import { z } from 'zod';
import { ImportResult, ImportError, ImportOptions } from './csvImporter';

/**
 * Importa e valida arquivo Excel
 */
export async function importExcel<T>(
  file: File,
  schema: z.ZodSchema<T>,
  options: ImportOptions & { sheetName?: string } = {}
): Promise<ImportResult<T>> {
  const {
    sheetName,
    columnMapping = {},
    transformers = {},
    maxErrors = Infinity,
  } = options;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });

        // Selecionar sheet
        const sheet = sheetName
          ? workbook.Sheets[sheetName]
          : workbook.Sheets[workbook.SheetNames[0]];

        if (!sheet) {
          reject(new Error('Sheet não encontrada'));
          return;
        }

        // Converter para JSON
        const jsonData = XLSX.utils.sheet_to_json(sheet, {
          raw: false, // Converte datas para string
          defval: undefined, // Células vazias como undefined
        });

        const success: T[] = [];
        const errors: ImportError[] = [];

        // Processar cada linha
        jsonData.forEach((row: any, index: number) => {
          // Aplicar mapeamento de colunas
          const mappedRow: any = {};
          Object.keys(row).forEach((key) => {
            const mappedKey = columnMapping[key] || key.trim();
            mappedRow[mappedKey] = row[key];
          });

          // Aplicar transformações
          Object.keys(transformers).forEach((key) => {
            if (key in mappedRow) {
              mappedRow[key] = transformers[key](mappedRow[key]);
            }
          });

          // Validar
          try {
            const validated = schema.parse(mappedRow);
            success.push(validated);
          } catch (error) {
            if (error instanceof z.ZodError) {
              error.errors.forEach((err) => {
                errors.push({
                  row: index + 2, // +2 porque linha 1 é header
                  field: err.path.join('.'),
                  value: mappedRow[err.path[0]],
                  error: err.message,
                });
              });
            }

            if (errors.length >= maxErrors) {
              resolve({
                success,
                errors,
                total: jsonData.length,
                stats: {
                  successCount: success.length,
                  errorCount: errors.length,
                  successRate: (success.length / jsonData.length) * 100,
                },
              });
              return;
            }
          }
        });

        resolve({
          success,
          errors,
          total: jsonData.length,
          stats: {
            successCount: success.length,
            errorCount: errors.length,
            successRate:
              jsonData.length > 0 ? (success.length / jsonData.length) * 100 : 0,
          },
        });
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = () => {
      reject(new Error('Erro ao ler arquivo'));
    };

    reader.readAsArrayBuffer(file);
  });
}

/**
 * Exporta dados para Excel
 */
export function exportToExcel<T extends Record<string, any>>(
  data: T[],
  filename: string,
  options: {
    sheetName?: string;
    columns?: string[];
    columnHeaders?: Record<string, string>;
  } = {}
): void {
  const { sheetName = 'Sheet1', columns, columnHeaders = {} } = options;

  if (data.length === 0) {
    throw new Error('Nenhum dado para exportar');
  }

  // Selecionar colunas
  const cols = columns || Object.keys(data[0]);

  // Preparar dados com headers customizados
  const exportData = data.map((row) => {
    const exportRow: any = {};
    cols.forEach((col) => {
      const header = columnHeaders[col] || col;
      exportRow[header] = row[col];
    });
    return exportRow;
  });

  // Criar workbook e worksheet
  const worksheet = XLSX.utils.json_to_sheet(exportData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  // Ajustar largura das colunas
  const maxWidth = 50;
  const colWidths = cols.map((col) => {
    const header = columnHeaders[col] || col;
    const values = data.map((row) => String(row[col] || ''));
    const maxLength = Math.max(
      header.length,
      ...values.map((v) => v.length)
    );
    return { wch: Math.min(maxLength + 2, maxWidth) };
  });
  worksheet['!cols'] = colWidths;

  // Download
  XLSX.writeFile(workbook, filename);
}

/**
 * Exporta múltiplas sheets
 */
export function exportToExcelMultiSheet(
  sheets: Array<{
    name: string;
    data: Record<string, any>[];
  }>,
  filename: string
): void {
  if (sheets.length === 0) {
    throw new Error('Nenhuma sheet para exportar');
  }

  const workbook = XLSX.utils.book_new();

  sheets.forEach(({ name, data }) => {
    const worksheet = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(workbook, worksheet, name);
  });

  XLSX.writeFile(workbook, filename);
}

/**
 * Lista sheets disponíveis no arquivo
 */
export async function listExcelSheets(file: File): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        resolve(workbook.SheetNames);
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Valida arquivo Excel
 */
export async function validateExcelFormat(file: File): Promise<{
  isValid: boolean;
  error?: string;
  sheets?: string[];
}> {
  try {
    const sheets = await listExcelSheets(file);
    return {
      isValid: true,
      sheets,
    };
  } catch (error) {
    return {
      isValid: false,
      error: error instanceof Error ? error.message : 'Erro desconhecido',
    };
  }
}

/**
 * Gera template Excel
 */
export function generateExcelTemplate<T>(
  schema: z.ZodSchema<T>,
  filename: string,
  exampleData?: T[]
): void {
  // Extrair campos do schema
  const fields = extractSchemaFields(schema);

  // Criar dados de exemplo
  const data = exampleData || [
    fields.reduce((acc, field) => {
      acc[field] = `exemplo_${field}`;
      return acc;
    }, {} as any),
  ];

  exportToExcel(data, filename, { columns: fields });
}

function extractSchemaFields(schema: z.ZodSchema): string[] {
  if (schema instanceof z.ZodObject) {
    return Object.keys(schema.shape);
  }
  return [];
}
