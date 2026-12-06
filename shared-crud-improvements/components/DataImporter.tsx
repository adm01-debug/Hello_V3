/**
 * 📊 COMPONENT: Data Importer
 * 
 * Funcionalidade: Import CSV/Excel com validação, preview e relatório
 * Formatos: .csv, .xlsx, .xls
 * Uso: 11 dos 16 sistemas
 * 
 * @example
 * <DataImporter
 *   schema={produtoSchema}
 *   onImport={handleImport}
 *   templateUrl="/templates/produtos.csv"
 * />
 */

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Upload, 
  FileText, 
  AlertCircle, 
  CheckCircle2, 
  Download,
  FileSpreadsheet,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { importCSV, generateCSVTemplate, downloadCSVTemplate } from '@/lib/csvImporter';
import { importExcel, generateExcelTemplate, downloadExcelTemplate } from '@/lib/excelImporter';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';

export interface DataImporterProps<T> {
  /** Zod schema para validação */
  schema: z.ZodSchema<T>;
  /** Callback quando dados são importados */
  onImport: (data: T[]) => Promise<void>;
  /** URL do template CSV (opcional) */
  templateUrl?: string;
  /** Nome da entidade (ex: "produtos", "clientes") */
  entityName?: string;
  /** Permitir ambos CSV e Excel */
  allowedFormats?: ('csv' | 'excel')[];
  /** Exemplos para template */
  templateExamples?: Partial<T>[];
  /** Schema Zod tipado para template */
  templateSchema?: z.ZodObject<any>;
}

export function DataImporter<T>({
  schema,
  onImport,
  templateUrl,
  entityName = 'registros',
  allowedFormats = ['csv', 'excel'],
  templateExamples,
  templateSchema,
}: DataImporterProps<T>) {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<any>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showErrors, setShowErrors] = useState(false);

  const acceptedExtensions = allowedFormats.map(f => 
    f === 'csv' ? '.csv' : '.xlsx,.xls'
  ).join(',');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setIsImporting(true);
    setProgress(10);
    setResult(null);

    try {
      const fileExtension = selectedFile.name.split('.').pop()?.toLowerCase();
      let importResult;

      if (fileExtension === 'csv') {
        setProgress(30);
        importResult = await importCSV(selectedFile, schema);
        setProgress(50);
      } else if (fileExtension === 'xlsx' || fileExtension === 'xls') {
        setProgress(30);
        importResult = await importExcel(selectedFile, schema);
        setProgress(50);
      } else {
        throw new Error('Formato de arquivo não suportado');
      }

      setResult(importResult);
      
      if (importResult.errors.length === 0) {
        toast.success(`${importResult.success.length} ${entityName} válidos!`);
      } else {
        toast.warning(`${importResult.success.length} válidos, ${importResult.errors.length} com erros`);
      }
    } catch (error: any) {
      console.error('Erro ao ler arquivo:', error);
      toast.error(error.message || 'Erro ao processar arquivo');
      setFile(null);
    } finally {
      setIsImporting(false);
      setProgress(0);
    }
  };

  const handleConfirmImport = async () => {
    if (!result || result.success.length === 0) return;

    setIsImporting(true);
    setProgress(60);

    try {
      await onImport(result.success);
      setProgress(100);
      
      toast.success(`${result.success.length} ${entityName} importados com sucesso!`);
      
      setTimeout(() => {
        setFile(null);
        setResult(null);
        setProgress(0);
      }, 2000);
    } catch (error: any) {
      console.error('Erro ao importar:', error);
      toast.error(error.message || 'Erro ao importar dados');
    } finally {
      setIsImporting(false);
    }
  };

  const handleDownloadTemplate = () => {
    const schema = templateSchema || (schema as z.ZodObject<any>);
    
    if (allowedFormats.includes('csv')) {
      const csvContent = generateCSVTemplate(schema, templateExamples as any);
      downloadCSVTemplate(`template_${entityName}.csv`, csvContent);
    } else if (allowedFormats.includes('excel')) {
      const excelBuffer = generateExcelTemplate(schema, 'Dados', templateExamples as any);
      downloadExcelTemplate(`template_${entityName}.xlsx`, excelBuffer);
    }
    
    toast.success('Template baixado com sucesso!');
  };

  const handleClear = () => {
    setFile(null);
    setResult(null);
    setProgress(0);
    setShowErrors(false);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Importar {entityName}
          </span>
          
          {(templateUrl || templateSchema) && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadTemplate}
            >
              <Download className="h-4 w-4 mr-2" />
              Baixar Template
            </Button>
          )}
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Upload área */}
        <div className="flex gap-2">
          <label className="flex-1">
            <Input
              type="file"
              accept={acceptedExtensions}
              onChange={handleFileChange}
              disabled={isImporting}
              className="cursor-pointer"
            />
          </label>
          
          {file && !isImporting && (
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClear}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Formatos aceitos */}
        <div className="flex gap-2">
          {allowedFormats.includes('csv') && (
            <Badge variant="outline">
              <FileText className="h-3 w-3 mr-1" />
              CSV
            </Badge>
          )}
          {allowedFormats.includes('excel') && (
            <Badge variant="outline">
              <FileSpreadsheet className="h-3 w-3 mr-1" />
              Excel
            </Badge>
          )}
        </div>

        {/* Progress bar */}
        {isImporting && progress > 0 && progress < 100 && (
          <Progress value={progress} />
        )}

        {/* Resultado da validação */}
        {result && (
          <div className="space-y-4">
            <Alert variant={result.errors.length > 0 ? 'destructive' : 'default'}>
              {result.errors.length === 0 ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <AlertTitle>Validação bem-sucedida!</AlertTitle>
                  <AlertDescription>
                    {result.success.length} {entityName} válidos encontrados
                  </AlertDescription>
                </>
              ) : (
                <>
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Validação concluída com erros</AlertTitle>
                  <AlertDescription>
                    <div className="mt-2 space-y-1">
                      <div>✅ {result.success.length} {entityName} válidos</div>
                      <div>❌ {result.errors.length} erros encontrados</div>
                      {result.skippedCount > 0 && (
                        <div>⏭️ {result.skippedCount} linhas vazias ignoradas</div>
                      )}
                    </div>
                  </AlertDescription>
                </>
              )}
            </Alert>

            {/* Tabela de erros */}
            {result.errors.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold">Erros de Validação</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowErrors(!showErrors)}
                  >
                    {showErrors ? 'Ocultar' : 'Mostrar'} Detalhes
                  </Button>
                </div>

                {showErrors && (
                  <ScrollArea className="h-64 border rounded-md">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-20">Linha</TableHead>
                          <TableHead className="w-32">Campo</TableHead>
                          <TableHead>Erro</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {result.errors.slice(0, 50).map((err: any, i: number) => (
                          <TableRow key={i}>
                            <TableCell className="font-mono">{err.row}</TableCell>
                            <TableCell className="font-medium">{err.field}</TableCell>
                            <TableCell className="text-sm text-destructive">
                              {err.error}
                              {err.value !== undefined && (
                                <span className="text-muted-foreground ml-2">
                                  (valor: {String(err.value)})
                                </span>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    
                    {result.errors.length > 50 && (
                      <div className="p-2 text-center text-sm text-muted-foreground border-t">
                        + {result.errors.length - 50} erros não exibidos
                      </div>
                    )}
                  </ScrollArea>
                )}
              </div>
            )}

            {/* Botão de importação */}
            {result.success.length > 0 && (
              <Button 
                onClick={handleConfirmImport} 
                disabled={isImporting}
                className="w-full"
                size="lg"
              >
                {isImporting ? (
                  <>Importando...</>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Importar {result.success.length} {entityName}
                    {result.errors.length > 0 && ' (ignorar erros)'}
                  </>
                )}
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
