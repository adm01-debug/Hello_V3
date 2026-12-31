import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Activity, AlertTriangle, Search } from "lucide-react";
import type { IndexUsageRow } from "./types";

interface Props {
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  rows?: IndexUsageRow[];
}

/**
 * Uso por indice, vindo da funcao `get_index_usage` (SECURITY DEFINER com guarda
 * de admin). E a contraparte do cartao de indices ociosos: aquele so mostra os
 * que nunca foram usados e passam de 1 MB; aqui aparece a varredura de todos.
 *
 * A view `public.index_usage` existe no banco desde sempre e nao tinha nenhum
 * consumidor -- ela nao pode receber grant direto para `authenticated` porque le
 * `pg_stat_user_indexes`, que nao tem RLS.
 */
export function IndexUsageCard({ isLoading, isError, error, rows }: Props) {
  const [filtro, setFiltro] = useState("");

  const filtradas = useMemo(() => {
    const termo = filtro.trim().toLowerCase();
    const base = rows ?? [];
    if (termo.length === 0) return base;
    return base.filter(
      (r) =>
        r.indexname.toLowerCase().includes(termo) ||
        r.tablename.toLowerCase().includes(termo),
    );
  }, [rows, filtro]);

  const semUso = useMemo(() => (rows ?? []).filter((r) => r.index_scans === 0).length, [rows]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 flex-wrap">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary-text" />
            Uso por índice
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            Varreduras acumuladas desde o último reset das estatísticas do Postgres. Fonte:{" "}
            <code>get_index_usage</code>, o mesmo conteúdo da view <code>public.index_usage</code>.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {rows && rows.length > 0 && (
            <Badge variant={semUso > 0 ? "secondary" : "outline"}>
              {semUso} sem nenhuma varredura
            </Badge>
          )}
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              aria-label="Filtrar por índice ou tabela"
              placeholder="Filtrar índice ou tabela"
              className="pl-8 w-56"
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
            />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : isError ? (
          <div className="flex items-center gap-2 text-destructive text-sm">
            <AlertTriangle className="h-4 w-4" />
            <span>Não foi possível carregar o uso de índices: {error?.message}</span>
          </div>
        ) : (rows ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhum índice com estatística em <code>public</code>. Isso acontece quando as estatísticas
            do Postgres foram zeradas há pouco ou quando a sessão não tem papel de administrador — a
            função só responde para admin.
          </p>
        ) : filtradas.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum índice bate com &ldquo;{filtro}&rdquo;.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Índice</TableHead>
                  <TableHead>Tabela</TableHead>
                  <TableHead className="text-right">Varreduras</TableHead>
                  <TableHead className="text-right">Linhas lidas</TableHead>
                  <TableHead className="text-right">Linhas buscadas</TableHead>
                  <TableHead className="text-right">Tamanho</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtradas.map((r) => (
                  <TableRow key={`${r.schemaname}.${r.indexname}`}>
                    <TableCell className="font-mono text-xs">{r.indexname}</TableCell>
                    <TableCell className="font-mono text-xs">{r.tablename}</TableCell>
                    <TableCell className="text-right">
                      {r.index_scans === 0 ? (
                        <Badge variant="secondary">0</Badge>
                      ) : (
                        r.index_scans.toLocaleString("pt-BR")
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {r.tuples_read.toLocaleString("pt-BR")}
                    </TableCell>
                    <TableCell className="text-right">
                      {r.tuples_fetched.toLocaleString("pt-BR")}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {r.index_size_pretty}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
