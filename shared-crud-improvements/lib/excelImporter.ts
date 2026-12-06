/**
 * 📈 LIB: Excel Importer
 * 
 * Funcionalidade: Import Excel (.xlsx, .xls) com validação e preview
 * Biblioteca: SheetJS (xlsx)
 * Uso: 11 dos 16 sistemas precisam
 * 
 * @example
 * const result = await importExcel(file, produtoSchema);
 * console.log(`Sheet: ${result.sheetName}, ${result.success.length} linhas válidas`);
 */

import * as XLSX from 'xlsx';
import { z } from 'zod';
import { ImportError, ImportResult } from './csvImporter';

export interface ExcelImportOptions {
  /** Nome da planilha para importar (default: primeira) */
  sheetName?: string;
  /** Índice da planilha (0-based, default: 0) */
  sheetIndex?: number;
  /** Linha inicial (1-based, default: 1 = primeira linha após header) */
  startRow?: number;
  /** Linha final (1-based, optional) */
  endRow?: number;
  /** Range específico (ex: 'A1:D100') */
  range?: string;
  /** Transformar dados antes da validação */
  transform?: (row: any) => any;
  /** Headers customizados (se Excel não tem header) */
  customHeaders?: string[];
}

export interface ExcelSheet {
  name: string;
  index: number;
  rowCount: number;
  columnCount: number;
}

export interface ExcelImportResult<T> extends ImportResult<T> {
  sheetName: string;
  sheets: ExcelSheet[];
}

/**
 * Importa arquivo Excel com validação Zod
 */
export async function importExcel<T>(
  file: File,
  schema: z.ZodSchema<T>,
  options: ExcelImportOptions = {}
): Promise<ExcelImportResult<T>> {
  const {
    sheetName,
    sheetIndex = 0,
    startRow = 1,
    endRow,
    range,
    transform,
    customHeaders,
  } = options;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { 
          type: 'array',
          cellDates: true, // Converter datas automaticamente
          cellNF: false,
          cellText: false,
        });
        
        // Obter informações de todas as sheets
        const sheets: ExcelSheet[] = workbook.SheetNames.map((name, index) => {
          const sheet = workbook.Sheets[name];
          const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1');
          
          return {
            name,
            index,
            rowCount: range.e.r - range.s.r + 1,
            columnCount: range.e.c - range.s.c + 1,
          };
        });

        // Selecionar sheet para importar
        let targetSheet;
        let targetSheetName;

        if (sheetName) {
          targetSheet = workbook.Sheets[sheetName];
          targetSheetName = sheetName;
          if (!targetSheet) {
            throw new Error(`Planilha "${sheetName}" não encontrada`);
          }
        } else {
          targetSheetName = workbook.SheetNames[sheetIndex];
          targetSheet = workbook.Sheets[targetSheetName];
        }

        // Configurar opções de conversão
        const sheetToJsonOptions: any = {
          header: customHeaders ? customHeaders : 1,
          defval: null,
          blankrows: false,
          raw: false, // Converter para string primeiro
        };

        // Aplicar range se especificado
        if (range) {
          sheetToJsonOptions.range = range;
        } else if (startRow > 1 || endRow) {
          const sheetRange = XLSX.utils.decode_range(targetSheet['!ref'] || 'A1');
          sheetRange.s.r = startRow - 1; // -1 porque é 0-based
          if (endRow) {
            sheetRange.e.r = endRow - 1;
          }
          sheetToJsonOptions.range = XLSX.utils.encode_range(sheetRange);
        }

        // Converter para JSON
        const jsonData = XLSX.utils.sheet_to_json(targetSheet, sheetToJsonOptions);
        
        const success: T[] = [];
        const errors: ImportError[] = [];
        let skippedCount = 0;

        jsonData.forEach((row: any, index: number) => {
          // Pular linhas completamente vazias
          const hasAnyValue = Object.values(row).some(v => 
            v !== null && v !== undefined && v !== ''
          );

          if (!hasAnyValue) {
            skippedCount++;
            return;
          }

          // Normalizar headers (lowercase, sem acentos)
          const normalizedRow: any = {};
          Object.keys(row).forEach(key => {
            const normalizedKey = key
              .trim()
              .toLowerCase()
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '');
            normalizedRow[normalizedKey] = row[key];
          });

          // Aplicar transformação customizada
          const transformedRow = transform ? transform(normalizedRow) : normalizedRow;

          try {
            // Validar com Zod
            const validated = schema.parse(transformedRow);
            success.push(validated);
          } catch (error) {
            if (error instanceof z.ZodError) {
              error.errors.forEach((err) => {
                errors.push({
                  row: index + (startRow || 1) + 1, // +1 para linha do Excel (1-based)
                  field: err.path.join('.'),
                  value: err.path.reduce((obj, key) => obj?.[key], transformedRow),
                  error: err.message,
                  rowData: transformedRow,
                });
              });
            } else {
              errors.push({
                row: index + (startRow || 1) + 1,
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
          total: jsonData.length,
          validCount: success.length,
          errorCount: errors.length,
          skippedCount,
          sheetName: targetSheetName,
          sheets,
        });
      } catch (error) {
        reject(error);
      }
    };
    
    reader.onerror = () => {
      reject(new Error('Erro ao ler arquivo Excel'));
    };

    reader.readAsArrayBuffer(file);
  });
}

/**
 * Lê apenas informações das sheets (sem processar dados)
 */
export async function getExcelSheets(file: File): Promise<ExcelSheet[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array', sheetStubs: true });
        
        const sheets: ExcelSheet[] = workbook.SheetNames.map((name, index) => {
          const sheet = workbook.Sheets[name];
          const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1');
          
          return {
            name,
            index,
            rowCount: range.e.r - range.s.r + 1,
            columnCount: range.e.c - range.s.c + 1,
          };
        });
        
        resolve(sheets);
      } catch (error) {
        reject(error);
      }
    };
    
    reader.onerror = () => reject(new Error('Erro ao ler arquivo'));
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Gera template Excel a partir de schema Zod
 */
export function generateExcelTemplate<T extends z.ZodObject<any>>(
  schema: T,
  sheetName: string = 'Dados',
  examples?: Partial<z.infer<T>>[]
): ArrayBuffer {
  const shape = schema.shape;
  const headers = Object.keys(shape);

  // Criar dados de exemplo
  const data = examples?.map(example => {
    return headers.reduce((obj, header) => {
      obj[header] = example[header] ?? '';
      return obj;
    }, {} as any);
  }) ?? [
    // Linha de exemplo vazia
    headers.reduce((obj, header) => {
      obj[header] = '';
      return obj;
    }, {} as any)
  ];

  // Criar workbook
  const workbook = XLSX.utils.book_new();
  const worksheet = XLSX.utils.json_to_sheet(data);
  
  // Ajustar largura das colunas
  const colWidths = headers.map(h => ({ wch: Math.max(h.length + 2, 15) }));
  worksheet['!cols'] = colWidths;

  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  
  // Converter para ArrayBuffer
  const excelBuffer = XLSX.write(workbook, { 
    type: 'array', 
    bookType: 'xlsx' 
  });
  
  return excelBuffer;
}

/**
 * Download de template Excel
 */
export function downloadExcelTemplate(
  filename: string,
  templateBuffer: ArrayBuffer
): void {
  const blob = new Blob([templateBuffer], { 
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
  });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  URL.revokeObjectURL(url);
}

/**
 * Helpers específicos para Excel
 */
export const excelHelpers = {
  /**
   * Converte número serial Excel para Date
   */
  serialToDate: (serial: number): Date => {
    // Excel conta dias desde 1900-01-01 (com bug do 1900 ser bissexto)
    const excelEpoch = new Date(1899, 11, 30);
    return new Date(excelEpoch.getTime() + serial * 86400000);
  },

  /**
   * Detecta se valor é número serial de data Excel
   */
  isExcelDate: (value: any): boolean => {
    return typeof value === 'number' && value > 25569 && value < 73050;
  },

  /**
   * Converte valor Excel para tipo apropriado
   */
  parseExcelValue: (value: any): any => {
    if (value === null || value === undefined || value === '') return null;
    
    // Se for número serial de data
    if (excelHelpers.isExcelDate(value)) {
      return excelHelpers.serialToDate(value);
    }
    
    // Se for string que parece data
    if (typeof value === 'string') {
      const dateMatch = value.match(/(\d{2})\/(\d{2})\/(\d{4})/);
      if (dateMatch) {
        return new Date(`${dateMatch[3]}-${dateMatch[2]}-${dateMatch[1]}`);
      }
    }
    
    return value;
  },
};
