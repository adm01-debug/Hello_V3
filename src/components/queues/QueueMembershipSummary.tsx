import { AlertTriangle, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useCallQueuesOverview } from '@/hooks/useCallQueuesOverview';

/**
 * Membros ativos x cadastrados por fila. O cartao de cada fila mostra so os
 * ativos; aqui aparece quantos estao cadastrados e desativados, numero que vem
 * agregado do banco por `get_call_queues_overview`.
 */
export function QueueMembershipSummary() {
  const { data, isLoading, isError, error } = useCallQueuesOverview();

  const comInativos = (data ?? []).filter((q) => q.inactive_members > 0).length;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 flex-wrap">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-4 w-4" aria-hidden="true" />
            Membros por fila (ativos x cadastrados)
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            Agregado no banco por <code>get_call_queues_overview</code>. Os cartões acima contam apenas
            membros ativos, então agente desativado não aparece lá.
          </p>
        </div>
        {!isLoading && !isError && comInativos > 0 && (
          <Badge variant="secondary">{comInativos} fila(s) com membro desativado</Badge>
        )}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex items-center gap-2 text-destructive text-sm">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            <span>Não foi possível carregar o resumo de membros: {(error as Error)?.message}</span>
          </div>
        ) : (data ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhuma fila cadastrada. Assim que a primeira fila existir, este resumo passa a mostrar
            quantos agentes estão ativos e quantos estão apenas cadastrados nela.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fila</TableHead>
                  <TableHead className="text-right">Prioridade</TableHead>
                  <TableHead className="text-right">Ativos</TableHead>
                  <TableHead className="text-right">Cadastrados</TableHead>
                  <TableHead className="text-right">Desativados</TableHead>
                  <TableHead>Situação da fila</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data ?? []).map((q) => (
                  <TableRow key={q.id}>
                    <TableCell className="font-medium">{q.name}</TableCell>
                    <TableCell className="text-right">{q.priority}</TableCell>
                    <TableCell className="text-right">{q.active_members}</TableCell>
                    <TableCell className="text-right">{q.total_members}</TableCell>
                    <TableCell className="text-right">
                      {q.inactive_members > 0 ? (
                        <Badge variant="secondary">{q.inactive_members}</Badge>
                      ) : (
                        '0'
                      )}
                    </TableCell>
                    <TableCell>
                      {q.is_active ? (
                        <Badge>Ativa</Badge>
                      ) : (
                        <Badge variant="outline">Inativa</Badge>
                      )}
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
