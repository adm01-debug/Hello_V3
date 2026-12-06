/**
 * Componente CSV Importer
 * 
 * Features:
 * - Upload de arquivo CSV
 * - Validação com Zod schema
 * - Preview dos dados
 * - Lista de erros
 * - Progress bar
 * - Download de template
 * - Confirmação antes de importar
 * 
 * @example
 * ```tsx
 * <CSVImporter
 *   schema={produtoSchema}
 *   onImport={handleImport}
 *   templateUrl="/templates/produtos.csv"
 *   sampleData={[{ nome: 'Produto 1', preco: 100 }]}
 * />
 * ```
 */

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Upload,
  FileText,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Download,
  X,
  FileSpreadsheet,
} from 'lucide-react';
import { z } from 'zod';
import {
  importCSV,
  generateCSVTemplate,
  downloadCSVTemplate,
  ImportResult,
  ImportOptions,
} from '@/lib/csvImporter';
import { cn } from '@/lib/utils';

interface CSVImporterProps<T> {
  /** Zod schema para validação */
  schema: z.ZodSchema<T>;
  /** Callback quando importação é confirmada */
  onImport: (data: T[]) => Promise<void>;
  /** URL do template (opcional) */
  templateUrl?: string;
  /** Dados de exemplo para gerar template */
  sampleData?: T[];
  /** Opções de importação */
  options?: ImportOptions;
  /** Título customizado */
  title?: string;
  /** Descrição customizada */
  description?: string;
  /** Colunas para preview */
  previewColumns?: string[];
}

export function CSVImporter<T extends Record<string, any>>({
  schema,
  onImport,
  templateUrl,
  sampleData,
  options,
  title = 'Importar CSV',
  description = 'Faça upload de um arquivo CSV para importar dados',
  previewColumns,
}: CSVImporterProps<T>) {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportResult<T> | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showErrors, setShowErrors] = useState(true);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    // Validar extensão
    if (!selectedFile.name.endsWith('.csv')) {
      alert('Por favor, selecione um arquivo CSV');
      return;
    }

    setFile(selectedFile);
    setIsProcessing(true);
    setProgress(10);

    try {
      const importResult = await importCSV(selectedFile, schema, options);
      setResult(importResult);
      setProgress(50);
    } catch (error) {
      console.error('Erro ao ler CSV:', error);
      alert('Erro ao processar arquivo. Verifique o formato e tente novamente.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!result || result.success.length === 0) return;

    setIsImporting(true);
    setProgress(60);

    try {
      await onImport(result.success);
      setProgress(100);

      // Reset após 2 segundos
      setTimeout(() => {
        setFile(null);
        setResult(null);
        setProgress(0);
        // Reset input
        const input = document.getElementById('csv-file-input') as HTMLInputElement;
        if (input) input.value = '';
      }, 2000);
    } catch (error) {
      console.error('Erro ao importar:', error);
      alert('Erro ao importar dados. Tente novamente.');
    } finally {
      setIsImporting(false);
    }
  };

  const handleCancel = () => {
    setFile(null);
    setResult(null);
    setProgress(0);
    const input = document.getElementById('csv-file-input') as HTMLInputElement;
    if (input) input.value = '';
  };

  const handleDownloadTemplate = () => {
    const template = generateCSVTemplate(schema, sampleData);
    downloadCSVTemplate('template.csv', template);
  };

  const renderPreview = () => {
    if (!result || result.success.length === 0) return null;

    const previewData = result.success.slice(0, 5);
    const columns = previewColumns || Object.keys(previewData[0]);

    return (
      <div className="mt-4">
        <h4 className="text-sm font-medium mb-2">Preview (5 primeiros registros)</h4>
        <div className="border rounded-lg overflow-auto max-h-64">
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((col) => (
                  <TableHead key={col} className="whitespace-nowrap">
                    {col}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {previewData.map((row, i) => (
                <TableRow key={i}>
                  {columns.map((col) => (
                    <TableCell key={col} className="whitespace-nowrap">
                      {String(row[col] ?? '')}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  };

  const renderErrors = () => {
    if (!result || result.errors.length === 0) return null;

    return (
      <Collapsible open={showErrors} onOpenChange={setShowErrors} className="mt-4">
        <CollapsibleTrigger asChild>
          <Button variant="outline" className="w-full" size="sm">
            <AlertCircle className="h-4 w-4 mr-2" />
            Ver {result.errors.length} Erros
            <ChevronDown className={cn(
              "h-4 w-4 ml-auto transition-transform",
              showErrors && "transform rotate-180"
            )} />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-2">
          <div className="max-h-60 overflow-y-auto border rounded-lg p-3 bg-muted/50">
            {result.errors.slice(0, 20).map((err, i) => (
              <div key={i} className="text-sm mb-2 pb-2 border-b last:border-0">
                <div className="font-medium text-destructive">
                  Linha {err.row}, campo "{err.field}"
                </div>
                <div className="text-muted-foreground">
                  Valor: {String(err.value)}
                </div>
                <div className="text-muted-foreground">
                  Erro: {err.error}
                </div>
                {err.suggestion && (
                  <div className="text-xs text-blue-600 mt-1">
                    💡 {err.suggestion}
                  </div>
                )}
              </div>
            ))}
            {result.errors.length > 20 && (
              <div className="text-sm text-muted-foreground text-center mt-2">
                + {result.errors.length - 20} erros...
              </div>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Upload */}
        {!result && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="csv-file-input">Selecione o arquivo CSV</Label>
              <div className="flex gap-2">
                <Input
                  id="csv-file-input"
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  disabled={isProcessing}
                  className="flex-1"
                />
                {(templateUrl || sampleData) && (
                  <Button
                    variant="outline"
                    onClick={handleDownloadTemplate}
                    disabled={isProcessing}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Template
                  </Button>
                )}
              </div>
            </div>

            {isProcessing && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Processando arquivo...</span>
                  <span>{progress}%</span>
                </div>
                <Progress value={progress} />
              </div>
            )}
          </div>
        )}

        {/* Resultado */}
        {result && (
          <div className="space-y-4">
            {/* Status */}
            <Alert
              variant={result.errors.length === 0 ? 'default' : 'destructive'}
            >
              {result.errors.length === 0 ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <AlertTitle>Arquivo válido!</AlertTitle>
                  <AlertDescription>
                    {result.success.length} registros prontos para importar
                  </AlertDescription>
                </>
              ) : (
                <>
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Atenção</AlertTitle>
                  <AlertDescription>
                    {result.success.length} registros válidos, {result.errors.length} com erros
                    ({result.stats.successRate.toFixed(1)}% de sucesso)
                  </AlertDescription>
                </>
              )}
            </Alert>

            {/* Stats */}
            <div className="flex gap-2">
              <Badge variant="default">
                ✓ {result.success.length} Válidos
              </Badge>
              {result.errors.length > 0 && (
                <Badge variant="destructive">
                  ✗ {result.errors.length} Erros
                </Badge>
              )}
              <Badge variant="outline">
                📊 Total: {result.total}
              </Badge>
            </div>

            {/* Preview */}
            {renderPreview()}

            {/* Erros */}
            {renderErrors()}

            {/* Progress durante import */}
            {isImporting && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Importando dados...</span>
                  <span>{progress}%</span>
                </div>
                <Progress value={progress} />
              </div>
            )}
          </div>
        )}
      </CardContent>

      <CardFooter className="flex gap-2">
        {result && (
          <>
            <Button
              variant="outline"
              onClick={handleCancel}
              disabled={isImporting}
              className="flex-1"
            >
              <X className="h-4 w-4 mr-2" />
              Cancelar
            </Button>
            <Button
              onClick={handleConfirmImport}
              disabled={isImporting || result.success.length === 0}
              className="flex-1"
            >
              <Upload className="h-4 w-4 mr-2" />
              Importar {result.success.length} Registros
            </Button>
          </>
        )}
      </CardFooter>
    </Card>
  );
}
